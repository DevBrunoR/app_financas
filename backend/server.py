from fastapi import FastAPI, APIRouter, HTTPException, Cookie, Header, Response
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr, field_validator
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext
import jwt
import httpx
from emergentintegrations.llm.chat import LlmChat, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Security
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
JWT_SECRET = os.environ.get('JWT_SECRET', 'your-secret-key-change-in-production')
JWT_ALGORITHM = 'HS256'
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# ==================== MODELS ====================

class User(BaseModel):
    user_id: str
    email: str
    name: str
    picture: Optional[str] = None
    created_at: datetime

class UserRegister(BaseModel):
    email: EmailStr
    password: str
    name: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class GoogleSessionRequest(BaseModel):
    session_id: str

class Expense(BaseModel):
    expense_id: str
    user_id: str
    description: str
    amount: float
    category: str
    date: str
    is_auto_categorized: bool = False
    created_at: datetime

    @field_validator('amount')
    @classmethod
    def amount_must_be_positive(cls, v):
        if v <= 0:
            raise ValueError('Amount must be positive')
        return v

class ExpenseCreate(BaseModel):
    description: str
    amount: float
    category: Optional[str] = None
    date: str
    auto_categorize: bool = False

    @field_validator('amount')
    @classmethod
    def amount_must_be_positive(cls, v):
        if v <= 0:
            raise ValueError('Amount must be positive')
        return v

class ExpenseUpdate(BaseModel):
    description: Optional[str] = None
    amount: Optional[float] = None
    category: Optional[str] = None
    date: Optional[str] = None

class Category(BaseModel):
    category_id: str
    user_id: str
    name: str
    icon: str
    color: str
    is_default: bool = False
    created_at: datetime

class CategoryCreate(BaseModel):
    name: str
    icon: str
    color: str

class AITipsRequest(BaseModel):
    period: str = "month"  # week, month, year

class CategoryReportItem(BaseModel):
    category: str
    total: float
    count: int
    percentage: float

class SummaryReport(BaseModel):
    total_expenses: float
    total_count: int
    average_expense: float
    period_start: str
    period_end: str
    by_category: List[CategoryReportItem]

# ==================== HELPERS ====================

def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(days=7)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(authorization: Optional[str] = Header(None), session_token: Optional[str] = Cookie(None)) -> User:
    """Get current user from session_token cookie or Authorization header"""
    token = None
    
    # Try cookie first
    if session_token:
        token = session_token
    # Fallback to Authorization header
    elif authorization and authorization.startswith('Bearer '):
        token = authorization.replace('Bearer ', '')
    
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    # Check if it's a session token (from Google OAuth)
    session_doc = await db.user_sessions.find_one({"session_token": token}, {"_id": 0})
    if session_doc:
        # Verify expiry
        expires_at = session_doc["expires_at"]
        if isinstance(expires_at, str):
            expires_at = datetime.fromisoformat(expires_at)
        if expires_at.tzinfo is None:
            expires_at = expires_at.replace(tzinfo=timezone.utc)
        if expires_at < datetime.now(timezone.utc):
            raise HTTPException(status_code=401, detail="Session expired")
        
        # Get user
        user_doc = await db.users.find_one({"user_id": session_doc["user_id"]}, {"_id": 0})
        if not user_doc:
            raise HTTPException(status_code=404, detail="User not found")
        return User(**user_doc)
    
    # Try JWT token
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("user_id")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
        
        user_doc = await db.users.find_one({"user_id": user_id}, {"_id": 0})
        if not user_doc:
            raise HTTPException(status_code=404, detail="User not found")
        return User(**user_doc)
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def categorize_with_ai(description: str, amount: float) -> str:
    """Use Gemini to categorize expense"""
    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"categorize_{uuid.uuid4().hex[:8]}",
            system_message="You are a financial assistant that categorizes expenses. Respond with ONLY the category name in lowercase, no explanation. Categories: alimentacao, transporte, moradia, saude, educacao, lazer, compras, contas, outros."
        ).with_model("gemini", "gemini-3-flash-preview")
        
        user_message = UserMessage(
            text=f"Categorize this expense: {description} - R$ {amount:.2f}"
        )
        
        response = await chat.send_message(user_message)
        category = response.strip().lower()
        
        # Validate category
        valid_categories = ["alimentacao", "transporte", "moradia", "saude", "educacao", "lazer", "compras", "contas", "outros"]
        if category not in valid_categories:
            category = "outros"
        
        return category
    except Exception as e:
        logger.error(f"Error categorizing with AI: {e}")
        return "outros"

async def get_savings_tips(user_id: str, period: str) -> str:
    """Get AI-powered savings tips"""
    try:
        # Get expenses for the period
        if period == "week":
            start_date = (datetime.now() - timedelta(days=7)).strftime("%Y-%m-%d")
        elif period == "year":
            start_date = (datetime.now() - timedelta(days=365)).strftime("%Y-%m-%d")
        else:  # month
            start_date = (datetime.now() - timedelta(days=30)).strftime("%Y-%m-%d")
        
        expenses = await db.expenses.find(
            {"user_id": user_id, "date": {"$gte": start_date}},
            {"_id": 0}
        ).to_list(1000)
        
        # Calculate totals by category
        category_totals = {}
        total_amount = 0
        for exp in expenses:
            cat = exp["category"]
            amount = exp["amount"]
            category_totals[cat] = category_totals.get(cat, 0) + amount
            total_amount += amount
        
        # Build context
        context = f"Total gasto: R$ {total_amount:.2f}\n"
        context += "Gastos por categoria:\n"
        for cat, amount in sorted(category_totals.items(), key=lambda x: x[1], reverse=True):
            percentage = (amount / total_amount * 100) if total_amount > 0 else 0
            context += f"- {cat}: R$ {amount:.2f} ({percentage:.1f}%)\n"
        
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"tips_{uuid.uuid4().hex[:8]}",
            system_message="Você é um consultor financeiro brasileiro que dá dicas práticas e personalizadas de economia. Seja direto, empático e focado em ações concretas. Máximo 3 dicas em uma resposta curta (2-3 parágrafos)."
        ).with_model("gemini", "gemini-3-flash-preview")
        
        user_message = UserMessage(
            text=f"Com base nos meus gastos do último período:\n{context}\nMe dê dicas práticas de como economizar e usar melhor meu dinheiro."
        )
        
        response = await chat.send_message(user_message)
        return response
    except Exception as e:
        logger.error(f"Error getting savings tips: {e}")
        return "Não foi possível gerar dicas no momento. Tente novamente mais tarde."

# ==================== SEED DATA ====================

async def seed_default_data():
    """Seed default categories and demo user"""
    # Check if demo user exists
    existing_user = await db.users.find_one({"email": "demo@financialflow.com"})
    if not existing_user:
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        await db.users.insert_one({
            "user_id": user_id,
            "email": "demo@financialflow.com",
            "name": "Demo User",
            "password_hash": hash_password("Demo123!@#"),
            "picture": None,
            "created_at": datetime.now(timezone.utc)
        })
        logger.info("Demo user created: demo@financialflow.com / Demo123!@#")
        
        # Create default categories for demo user
        default_categories = [
            {"name": "Alimentação", "icon": "UtensilsCrossed", "color": "#10B981"},
            {"name": "Transporte", "icon": "Car", "color": "#3B82F6"},
            {"name": "Moradia", "icon": "Home", "color": "#8B5CF6"},
            {"name": "Saúde", "icon": "Heart", "color": "#EF4444"},
            {"name": "Educação", "icon": "GraduationCap", "color": "#F59E0B"},
            {"name": "Lazer", "icon": "Smile", "color": "#EC4899"},
            {"name": "Compras", "icon": "ShoppingBag", "color": "#06B6D4"},
            {"name": "Contas", "icon": "FileText", "color": "#6366F1"},
            {"name": "Outros", "icon": "MoreHorizontal", "color": "#94A3B8"}
        ]
        
        for cat in default_categories:
            await db.categories.insert_one({
                "category_id": f"cat_{uuid.uuid4().hex[:12]}",
                "user_id": user_id,
                "name": cat["name"],
                "icon": cat["icon"],
                "color": cat["color"],
                "is_default": True,
                "created_at": datetime.now(timezone.utc)
            })

# ==================== AUTH ROUTES ====================

@api_router.post("/auth/register")
async def register(user_data: UserRegister):
    # Check if user exists
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = f"user_{uuid.uuid4().hex[:12]}"
    await db.users.insert_one({
        "user_id": user_id,
        "email": user_data.email,
        "name": user_data.name,
        "password_hash": hash_password(user_data.password),
        "picture": None,
        "created_at": datetime.now(timezone.utc)
    })
    
    # Create default categories
    default_categories = [
        {"name": "Alimentação", "icon": "UtensilsCrossed", "color": "#10B981"},
        {"name": "Transporte", "icon": "Car", "color": "#3B82F6"},
        {"name": "Moradia", "icon": "Home", "color": "#8B5CF6"},
        {"name": "Saúde", "icon": "Heart", "color": "#EF4444"},
        {"name": "Educação", "icon": "GraduationCap", "color": "#F59E0B"},
        {"name": "Lazer", "icon": "Smile", "color": "#EC4899"},
        {"name": "Compras", "icon": "ShoppingBag", "color": "#06B6D4"},
        {"name": "Contas", "icon": "FileText", "color": "#6366F1"},
        {"name": "Outros", "icon": "MoreHorizontal", "color": "#94A3B8"}
    ]
    
    for cat in default_categories:
        await db.categories.insert_one({
            "category_id": f"cat_{uuid.uuid4().hex[:12]}",
            "user_id": user_id,
            "name": cat["name"],
            "icon": cat["icon"],
            "color": cat["color"],
            "is_default": True,
            "created_at": datetime.now(timezone.utc)
        })
    
    token = create_access_token({"user_id": user_id})
    return {"token": token, "user": {"user_id": user_id, "email": user_data.email, "name": user_data.name}}

@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    user_doc = await db.users.find_one({"email": credentials.email})
    if not user_doc or not verify_password(credentials.password, user_doc["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_access_token({"user_id": user_doc["user_id"]})
    return {
        "token": token,
        "user": {
            "user_id": user_doc["user_id"],
            "email": user_doc["email"],
            "name": user_doc["name"],
            "picture": user_doc.get("picture")
        }
    }

@api_router.post("/auth/google/session")
async def google_session(request: GoogleSessionRequest, response: Response):
    """Exchange session_id for user data and set cookie"""
    try:
        async with httpx.AsyncClient() as client:
            resp = await client.get(
                "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
                headers={"X-Session-ID": request.session_id}
            )
            if resp.status_code != 200:
                raise HTTPException(status_code=401, detail="Invalid session")
            
            data = resp.json()
            email = data["email"]
            name = data["name"]
            picture = data.get("picture")
            session_token = data["session_token"]
            
            # Find or create user
            user_doc = await db.users.find_one({"email": email}, {"_id": 0})
            if not user_doc:
                user_id = f"user_{uuid.uuid4().hex[:12]}"
                await db.users.insert_one({
                    "user_id": user_id,
                    "email": email,
                    "name": name,
                    "picture": picture,
                    "created_at": datetime.now(timezone.utc)
                })
                
                # Create default categories
                default_categories = [
                    {"name": "Alimentação", "icon": "UtensilsCrossed", "color": "#10B981"},
                    {"name": "Transporte", "icon": "Car", "color": "#3B82F6"},
                    {"name": "Moradia", "icon": "Home", "color": "#8B5CF6"},
                    {"name": "Saúde", "icon": "Heart", "color": "#EF4444"},
                    {"name": "Educação", "icon": "GraduationCap", "color": "#F59E0B"},
                    {"name": "Lazer", "icon": "Smile", "color": "#EC4899"},
                    {"name": "Compras", "icon": "ShoppingBag", "color": "#06B6D4"},
                    {"name": "Contas", "icon": "FileText", "color": "#6366F1"},
                    {"name": "Outros", "icon": "MoreHorizontal", "color": "#94A3B8"}
                ]
                
                for cat in default_categories:
                    await db.categories.insert_one({
                        "category_id": f"cat_{uuid.uuid4().hex[:12]}",
                        "user_id": user_id,
                        "name": cat["name"],
                        "icon": cat["icon"],
                        "color": cat["color"],
                        "is_default": True,
                        "created_at": datetime.now(timezone.utc)
                    })
            else:
                user_id = user_doc["user_id"]
                # Update user info
                await db.users.update_one(
                    {"user_id": user_id},
                    {"$set": {"name": name, "picture": picture}}
                )
            
            # Store session
            await db.user_sessions.insert_one({
                "user_id": user_id,
                "session_token": session_token,
                "expires_at": datetime.now(timezone.utc) + timedelta(days=7),
                "created_at": datetime.now(timezone.utc)
            })
            
            # Set httpOnly cookie
            response.set_cookie(
                key="session_token",
                value=session_token,
                httponly=True,
                secure=True,
                samesite="none",
                path="/",
                max_age=7*24*60*60
            )
            
            return {
                "user": {
                    "user_id": user_id,
                    "email": email,
                    "name": name,
                    "picture": picture
                }
            }
    except Exception as e:
        logger.error(f"Google session error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/auth/me")
async def get_me(authorization: Optional[str] = Header(None), session_token: Optional[str] = Cookie(None)):
    user = await get_current_user(authorization, session_token)
    return user

@api_router.post("/auth/logout")
async def logout(session_token: Optional[str] = Cookie(None), response: Response = None):
    if session_token:
        await db.user_sessions.delete_many({"session_token": session_token})
        response.delete_cookie("session_token", path="/")
    return {"message": "Logged out"}

# ==================== EXPENSES ROUTES ====================

@api_router.get("/expenses")
async def get_expenses(authorization: Optional[str] = Header(None), session_token: Optional[str] = Cookie(None)):
    current_user = await get_current_user(authorization, session_token)
    expenses = await db.expenses.find({"user_id": current_user.user_id}, {"_id": 0}).sort("date", -1).to_list(1000)
    return expenses

@api_router.post("/expenses")
async def create_expense(expense_data: ExpenseCreate, authorization: Optional[str] = Header(None), session_token: Optional[str] = Cookie(None)):
    current_user = await get_current_user(authorization, session_token)
    
    category = expense_data.category
    is_auto_categorized = False
    
    # Auto-categorize if requested or if category is not provided
    if expense_data.auto_categorize or not category:
        category = await categorize_with_ai(expense_data.description, expense_data.amount)
        is_auto_categorized = True
    
    expense_id = f"exp_{uuid.uuid4().hex[:12]}"
    expense = {
        "expense_id": expense_id,
        "user_id": current_user.user_id,
        "description": expense_data.description,
        "amount": expense_data.amount,
        "category": category,
        "date": expense_data.date,
        "is_auto_categorized": is_auto_categorized,
        "created_at": datetime.now(timezone.utc)
    }
    
    await db.expenses.insert_one(expense)
    expense["_id"] = None
    del expense["_id"]
    return expense

@api_router.put("/expenses/{expense_id}")
async def update_expense(expense_id: str, expense_data: ExpenseUpdate, authorization: Optional[str] = Header(None), session_token: Optional[str] = Cookie(None)):
    current_user = await get_current_user(authorization, session_token)
    
    # Check if expense exists and belongs to user
    existing = await db.expenses.find_one({"expense_id": expense_id, "user_id": current_user.user_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Expense not found")
    
    update_data = {k: v for k, v in expense_data.model_dump().items() if v is not None}
    if update_data:
        await db.expenses.update_one(
            {"expense_id": expense_id, "user_id": current_user.user_id},
            {"$set": update_data}
        )
    
    updated = await db.expenses.find_one({"expense_id": expense_id}, {"_id": 0})
    return updated

@api_router.delete("/expenses/{expense_id}")
async def delete_expense(expense_id: str, authorization: Optional[str] = Header(None), session_token: Optional[str] = Cookie(None)):
    current_user = await get_current_user(authorization, session_token)
    result = await db.expenses.delete_one({"expense_id": expense_id, "user_id": current_user.user_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Expense not found")
    return {"message": "Expense deleted"}

# ==================== CATEGORIES ROUTES ====================

@api_router.get("/categories")
async def get_categories(authorization: Optional[str] = Header(None), session_token: Optional[str] = Cookie(None)):
    current_user = await get_current_user(authorization, session_token)
    categories = await db.categories.find({"user_id": current_user.user_id}, {"_id": 0}).to_list(1000)
    return categories

@api_router.post("/categories")
async def create_category(category_data: CategoryCreate, authorization: Optional[str] = Header(None), session_token: Optional[str] = Cookie(None)):
    current_user = await get_current_user(authorization, session_token)
    
    category_id = f"cat_{uuid.uuid4().hex[:12]}"
    category = {
        "category_id": category_id,
        "user_id": current_user.user_id,
        "name": category_data.name,
        "icon": category_data.icon,
        "color": category_data.color,
        "is_default": False,
        "created_at": datetime.now(timezone.utc)
    }
    
    await db.categories.insert_one(category)
    category["_id"] = None
    del category["_id"]
    return category

@api_router.delete("/categories/{category_id}")
async def delete_category(category_id: str, authorization: Optional[str] = Header(None), session_token: Optional[str] = Cookie(None)):
    current_user = await get_current_user(authorization, session_token)
    
    # Don't allow deleting default categories
    cat = await db.categories.find_one({"category_id": category_id, "user_id": current_user.user_id})
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")
    if cat.get("is_default", False):
        raise HTTPException(status_code=400, detail="Cannot delete default category")
    
    result = await db.categories.delete_one({"category_id": category_id, "user_id": current_user.user_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Category not found")
    return {"message": "Category deleted"}

# ==================== REPORTS ROUTES ====================

@api_router.get("/reports/summary")
async def get_summary_report(period: str = "month", authorization: Optional[str] = Header(None), session_token: Optional[str] = Cookie(None)):
    current_user = await get_current_user(authorization, session_token)
    
    # Calculate date range
    end_date = datetime.now().strftime("%Y-%m-%d")
    if period == "week":
        start_date = (datetime.now() - timedelta(days=7)).strftime("%Y-%m-%d")
    elif period == "year":
        start_date = (datetime.now() - timedelta(days=365)).strftime("%Y-%m-%d")
    else:  # month
        start_date = (datetime.now() - timedelta(days=30)).strftime("%Y-%m-%d")
    
    expenses = await db.expenses.find(
        {"user_id": current_user.user_id, "date": {"$gte": start_date, "$lte": end_date}},
        {"_id": 0}
    ).to_list(1000)
    
    # Calculate totals
    total_expenses = sum(exp["amount"] for exp in expenses)
    total_count = len(expenses)
    average_expense = total_expenses / total_count if total_count > 0 else 0
    
    # Group by category
    category_totals = {}
    for exp in expenses:
        cat = exp["category"]
        category_totals[cat] = category_totals.get(cat, {"total": 0, "count": 0})
        category_totals[cat]["total"] += exp["amount"]
        category_totals[cat]["count"] += 1
    
    by_category = [
        {
            "category": cat,
            "total": data["total"],
            "count": data["count"],
            "percentage": (data["total"] / total_expenses * 100) if total_expenses > 0 else 0
        }
        for cat, data in category_totals.items()
    ]
    by_category.sort(key=lambda x: x["total"], reverse=True)
    
    return {
        "total_expenses": total_expenses,
        "total_count": total_count,
        "average_expense": average_expense,
        "period_start": start_date,
        "period_end": end_date,
        "by_category": by_category
    }

# ==================== AI ROUTES ====================

@api_router.post("/ai/savings-tips")
async def get_ai_savings_tips(request: AITipsRequest, authorization: Optional[str] = Header(None), session_token: Optional[str] = Cookie(None)):
    current_user = await get_current_user(authorization, session_token)
    tips = await get_savings_tips(current_user.user_id, request.period)
    return {"tips": tips}

# ==================== STARTUP ====================

@app.on_event("startup")
async def startup_event():
    await seed_default_data()
    logger.info("Application started successfully")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)