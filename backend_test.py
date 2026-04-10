#!/usr/bin/env python3
"""
Backend API Testing for Financial Flow App
Tests all API endpoints including auth, expenses, categories, reports, and AI features
"""

import requests
import sys
import json
from datetime import datetime, timedelta
import time

class FinancialFlowAPITester:
    def __init__(self, base_url="https://financial-flow-11.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.jwt_token = None
        self.session_token = None
        self.test_user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details="", response_data=None):
        """Log test results"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name}")
        else:
            print(f"❌ {name} - {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details,
            "response_data": response_data
        })

    def test_jwt_auth(self):
        """Test JWT authentication flow"""
        print("\n🔐 Testing JWT Authentication...")
        
        # Test login with demo credentials
        login_data = {
            "email": "demo@financialflow.com",
            "password": "Demo123!@#"
        }
        
        try:
            response = requests.post(f"{self.base_url}/auth/login", json=login_data)
            if response.status_code == 200:
                data = response.json()
                if "token" in data and "user" in data:
                    self.jwt_token = data["token"]
                    self.test_user_id = data["user"]["user_id"]
                    self.log_test("JWT Login", True, f"User ID: {self.test_user_id}")
                else:
                    self.log_test("JWT Login", False, "Missing token or user in response")
            else:
                self.log_test("JWT Login", False, f"Status {response.status_code}: {response.text}")
        except Exception as e:
            self.log_test("JWT Login", False, f"Exception: {str(e)}")

        # Test /auth/me endpoint
        if self.jwt_token:
            try:
                headers = {"Authorization": f"Bearer {self.jwt_token}"}
                response = requests.get(f"{self.base_url}/auth/me", headers=headers)
                if response.status_code == 200:
                    user_data = response.json()
                    if "user_id" in user_data and user_data["email"] == "demo@financialflow.com":
                        self.log_test("JWT Auth Verification", True)
                    else:
                        self.log_test("JWT Auth Verification", False, "Invalid user data returned")
                else:
                    self.log_test("JWT Auth Verification", False, f"Status {response.status_code}")
            except Exception as e:
                self.log_test("JWT Auth Verification", False, f"Exception: {str(e)}")

    def test_categories_api(self):
        """Test categories CRUD operations"""
        print("\n📂 Testing Categories API...")
        
        if not self.jwt_token:
            self.log_test("Categories API", False, "No JWT token available")
            return

        headers = {"Authorization": f"Bearer {self.jwt_token}"}

        # Test GET categories
        try:
            response = requests.get(f"{self.base_url}/categories", headers=headers)
            if response.status_code == 200:
                categories = response.json()
                if isinstance(categories, list) and len(categories) > 0:
                    self.log_test("Get Categories", True, f"Found {len(categories)} categories")
                    # Check if default categories exist
                    category_names = [cat.get("name", "") for cat in categories]
                    expected_categories = ["Alimentação", "Transporte", "Moradia"]
                    has_defaults = any(cat in category_names for cat in expected_categories)
                    if has_defaults:
                        self.log_test("Default Categories Present", True)
                    else:
                        self.log_test("Default Categories Present", False, f"Categories: {category_names}")
                else:
                    self.log_test("Get Categories", False, "Empty or invalid categories list")
            else:
                self.log_test("Get Categories", False, f"Status {response.status_code}")
        except Exception as e:
            self.log_test("Get Categories", False, f"Exception: {str(e)}")

        # Test POST new category
        try:
            new_category = {
                "name": "Teste Categoria",
                "icon": "TestTube",
                "color": "#FF5733"
            }
            response = requests.post(f"{self.base_url}/categories", json=new_category, headers=headers)
            if response.status_code == 200:
                created_cat = response.json()
                if "category_id" in created_cat:
                    self.log_test("Create Category", True, f"Created category ID: {created_cat['category_id']}")
                    
                    # Test DELETE category (only if it's not default)
                    if not created_cat.get("is_default", False):
                        try:
                            delete_response = requests.delete(
                                f"{self.base_url}/categories/{created_cat['category_id']}", 
                                headers=headers
                            )
                            if delete_response.status_code == 200:
                                self.log_test("Delete Category", True)
                            else:
                                self.log_test("Delete Category", False, f"Status {delete_response.status_code}")
                        except Exception as e:
                            self.log_test("Delete Category", False, f"Exception: {str(e)}")
                else:
                    self.log_test("Create Category", False, "Missing category_id in response")
            else:
                self.log_test("Create Category", False, f"Status {response.status_code}: {response.text}")
        except Exception as e:
            self.log_test("Create Category", False, f"Exception: {str(e)}")

    def test_expenses_api(self):
        """Test expenses CRUD operations"""
        print("\n💰 Testing Expenses API...")
        
        if not self.jwt_token:
            self.log_test("Expenses API", False, "No JWT token available")
            return

        headers = {"Authorization": f"Bearer {self.jwt_token}"}

        # Test GET expenses
        try:
            response = requests.get(f"{self.base_url}/expenses", headers=headers)
            if response.status_code == 200:
                expenses = response.json()
                self.log_test("Get Expenses", True, f"Found {len(expenses)} expenses")
            else:
                self.log_test("Get Expenses", False, f"Status {response.status_code}")
        except Exception as e:
            self.log_test("Get Expenses", False, f"Exception: {str(e)}")

        # Test POST new expense (manual categorization)
        try:
            new_expense = {
                "description": "Teste Almoço Restaurante",
                "amount": 25.50,
                "category": "alimentacao",
                "date": datetime.now().strftime("%Y-%m-%d"),
                "auto_categorize": False
            }
            response = requests.post(f"{self.base_url}/expenses", json=new_expense, headers=headers)
            if response.status_code == 200:
                created_expense = response.json()
                if "expense_id" in created_expense:
                    expense_id = created_expense["expense_id"]
                    self.log_test("Create Expense (Manual)", True, f"Created expense ID: {expense_id}")
                    
                    # Test DELETE expense
                    try:
                        delete_response = requests.delete(f"{self.base_url}/expenses/{expense_id}", headers=headers)
                        if delete_response.status_code == 200:
                            self.log_test("Delete Expense", True)
                        else:
                            self.log_test("Delete Expense", False, f"Status {delete_response.status_code}")
                    except Exception as e:
                        self.log_test("Delete Expense", False, f"Exception: {str(e)}")
                else:
                    self.log_test("Create Expense (Manual)", False, "Missing expense_id in response")
            else:
                self.log_test("Create Expense (Manual)", False, f"Status {response.status_code}: {response.text}")
        except Exception as e:
            self.log_test("Create Expense (Manual)", False, f"Exception: {str(e)}")

        # Test POST new expense with AI categorization
        try:
            ai_expense = {
                "description": "Pizza delivery para jantar",
                "amount": 35.00,
                "date": datetime.now().strftime("%Y-%m-%d"),
                "auto_categorize": True
            }
            response = requests.post(f"{self.base_url}/expenses", json=ai_expense, headers=headers)
            if response.status_code == 200:
                created_expense = response.json()
                if "expense_id" in created_expense and created_expense.get("is_auto_categorized"):
                    self.log_test("Create Expense (AI Categorization)", True, 
                                f"AI categorized as: {created_expense.get('category')}")
                else:
                    self.log_test("Create Expense (AI Categorization)", False, "AI categorization failed")
            else:
                self.log_test("Create Expense (AI Categorization)", False, f"Status {response.status_code}")
        except Exception as e:
            self.log_test("Create Expense (AI Categorization)", False, f"Exception: {str(e)}")

    def test_reports_api(self):
        """Test reports API"""
        print("\n📊 Testing Reports API...")
        
        if not self.jwt_token:
            self.log_test("Reports API", False, "No JWT token available")
            return

        headers = {"Authorization": f"Bearer {self.jwt_token}"}

        # Test summary reports for different periods
        for period in ["week", "month", "year"]:
            try:
                response = requests.get(f"{self.base_url}/reports/summary?period={period}", headers=headers)
                if response.status_code == 200:
                    summary = response.json()
                    required_fields = ["total_expenses", "total_count", "average_expense", "by_category"]
                    if all(field in summary for field in required_fields):
                        self.log_test(f"Summary Report ({period})", True, 
                                    f"Total: R$ {summary['total_expenses']:.2f}, Count: {summary['total_count']}")
                    else:
                        self.log_test(f"Summary Report ({period})", False, "Missing required fields")
                else:
                    self.log_test(f"Summary Report ({period})", False, f"Status {response.status_code}")
            except Exception as e:
                self.log_test(f"Summary Report ({period})", False, f"Exception: {str(e)}")

    def test_ai_tips_api(self):
        """Test AI savings tips API"""
        print("\n🤖 Testing AI Tips API...")
        
        if not self.jwt_token:
            self.log_test("AI Tips API", False, "No JWT token available")
            return

        headers = {"Authorization": f"Bearer {self.jwt_token}"}

        try:
            tips_request = {"period": "month"}
            response = requests.post(f"{self.base_url}/ai/savings-tips", json=tips_request, headers=headers)
            if response.status_code == 200:
                tips_data = response.json()
                if "tips" in tips_data and isinstance(tips_data["tips"], str) and len(tips_data["tips"]) > 10:
                    self.log_test("AI Savings Tips", True, f"Generated {len(tips_data['tips'])} characters of tips")
                else:
                    self.log_test("AI Savings Tips", False, "Invalid or empty tips response")
            else:
                self.log_test("AI Savings Tips", False, f"Status {response.status_code}")
        except Exception as e:
            self.log_test("AI Savings Tips", False, f"Exception: {str(e)}")

    def test_error_handling(self):
        """Test error handling and edge cases"""
        print("\n⚠️ Testing Error Handling...")

        # Test unauthorized access
        try:
            response = requests.get(f"{self.base_url}/expenses")
            if response.status_code == 401:
                self.log_test("Unauthorized Access Protection", True)
            else:
                self.log_test("Unauthorized Access Protection", False, f"Expected 401, got {response.status_code}")
        except Exception as e:
            self.log_test("Unauthorized Access Protection", False, f"Exception: {str(e)}")

        # Test invalid login
        try:
            invalid_login = {"email": "invalid@test.com", "password": "wrongpassword"}
            response = requests.post(f"{self.base_url}/auth/login", json=invalid_login)
            if response.status_code == 401:
                self.log_test("Invalid Login Rejection", True)
            else:
                self.log_test("Invalid Login Rejection", False, f"Expected 401, got {response.status_code}")
        except Exception as e:
            self.log_test("Invalid Login Rejection", False, f"Exception: {str(e)}")

    def run_all_tests(self):
        """Run all backend tests"""
        print("🚀 Starting Financial Flow Backend API Tests...")
        print(f"Testing against: {self.base_url}")
        
        start_time = time.time()
        
        # Run test suites
        self.test_jwt_auth()
        self.test_categories_api()
        self.test_expenses_api()
        self.test_reports_api()
        self.test_ai_tips_api()
        self.test_error_handling()
        
        end_time = time.time()
        duration = end_time - start_time
        
        # Print summary
        print(f"\n📊 Test Summary:")
        print(f"Tests run: {self.tests_run}")
        print(f"Tests passed: {self.tests_passed}")
        print(f"Tests failed: {self.tests_run - self.tests_passed}")
        print(f"Success rate: {(self.tests_passed/self.tests_run*100):.1f}%")
        print(f"Duration: {duration:.2f} seconds")
        
        # Return success if all critical tests pass
        critical_tests = [
            "JWT Login",
            "JWT Auth Verification", 
            "Get Categories",
            "Get Expenses",
            "Create Expense (Manual)"
        ]
        
        passed_tests = [result["test"] for result in self.test_results if result["success"]]
        critical_passed = all(test in passed_tests for test in critical_tests)
        
        if critical_passed and self.tests_passed >= (self.tests_run * 0.8):  # 80% pass rate
            print("✅ Backend tests PASSED")
            return 0
        else:
            print("❌ Backend tests FAILED")
            return 1

def main():
    tester = FinancialFlowAPITester()
    return tester.run_all_tests()

if __name__ == "__main__":
    sys.exit(main())