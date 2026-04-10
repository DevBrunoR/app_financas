import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Wallet, LayoutDashboard, Receipt, BarChart3, FolderOpen, User, LogOut, Menu } from 'lucide-react';
import { Button } from './ui/button';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from './ui/sheet';

const Layout = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  const handleLogout = async () => {
    await logout();
    toast.success('Logout realizado com sucesso!');
    navigate('/');
  };

  const navigation = [
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard, testId: 'nav-dashboard' },
    { name: 'Despesas', href: '/expenses', icon: Receipt, testId: 'nav-expenses' },
    { name: 'Relatórios', href: '/reports', icon: BarChart3, testId: 'nav-reports' },
    { name: 'Categorias', href: '/categories', icon: FolderOpen, testId: 'nav-categories' },
    { name: 'Perfil', href: '/profile', icon: User, testId: 'nav-profile' },
  ];

  const NavLinks = ({ mobile = false }) => (
    <>
      {navigation.map((item) => {
        const isActive = location.pathname === item.href;
        return (
          <Link
            key={item.name}
            to={item.href}
            data-testid={item.testId}
            onClick={() => mobile && setMobileMenuOpen(false)}
            className={`
              flex items-center gap-3 px-4 py-3 rounded-xl font-medium
              transition-all duration-200
              ${
                isActive
                  ? 'bg-gradient-to-r from-emerald-500 to-emerald-600 text-white shadow-md'
                  : 'text-[#022C22]/70 hover:bg-gray-100 hover:text-[#022C22]'
              }
            `}
          >
            <item.icon className="w-5 h-5" />
            <span>{item.name}</span>
          </Link>
        );
      })}
      {mobile && (
        <Button
          onClick={handleLogout}
          variant="ghost"
          data-testid="mobile-logout-btn"
          className="w-full justify-start gap-3 px-4 py-3 text-[#022C22]/70 hover:bg-gray-100 hover:text-[#022C22]"
        >
          <LogOut className="w-5 h-5" />
          Sair
        </Button>
      )}
    </>
  );

  return (
    <div className="min-h-screen bg-[#F6F9F8]">
      {/* Header */}
      <header className="sticky top-0 z-50 glass-effect border-b border-gray-200/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
                <SheetTrigger asChild className="lg:hidden">
                  <Button variant="ghost" size="icon" data-testid="mobile-menu-btn">
                    <Menu className="w-6 h-6" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" className="w-72">
                  <div className="flex flex-col gap-2 mt-8">
                    <NavLinks mobile={true} />
                  </div>
                </SheetContent>
              </Sheet>

              <Link to="/dashboard" className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-cyan-500 flex items-center justify-center">
                  <Wallet className="w-6 h-6 text-white" />
                </div>
                <h1 className="text-xl font-bold text-[#022C22] hidden sm:block" style={{ fontFamily: 'Outfit' }}>
                  Financial Flow
                </h1>
              </Link>
            </div>

            <div className="flex items-center gap-4">
              <div className="hidden sm:flex items-center gap-2">
                <div className="text-right">
                  <p className="text-sm font-medium text-[#022C22]">{user?.name}</p>
                  <p className="text-xs text-[#022C22]/60">{user?.email}</p>
                </div>
                {user?.picture && (
                  <img src={user.picture} alt={user.name} className="w-10 h-10 rounded-full" />
                )}
              </div>
              <Button
                onClick={handleLogout}
                variant="ghost"
                size="icon"
                data-testid="logout-btn"
                className="hidden lg:flex"
              >
                <LogOut className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex gap-8">
          {/* Sidebar - Desktop */}
          <aside className="hidden lg:block w-64 flex-shrink-0">
            <nav className="sticky top-24 space-y-2">
              <NavLinks />
            </nav>
          </aside>

          {/* Main Content */}
          <main className="flex-1 min-w-0">{children}</main>
        </div>
      </div>
    </div>
  );
};

export default Layout;