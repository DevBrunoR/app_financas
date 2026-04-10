import React from 'react';
import Layout from '../components/Layout';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { useAuth } from '../context/AuthContext';
import { User, Mail, Calendar, LogOut } from 'lucide-react';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';

const Profile = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    toast.success('Logout realizado com sucesso!');
    navigate('/');
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  };

  return (
    <Layout>
      <div data-testid="profile-page" className="space-y-8">
        <div>
          <h2
            className="text-4xl sm:text-5xl font-bold text-[#022C22] tracking-tight"
            style={{ fontFamily: 'Outfit' }}
          >
            Perfil
          </h2>
          <p className="text-base text-[#022C22]/70 mt-2">Gerencie suas informações pessoais</p>
        </div>

        <div className="max-w-2xl">
          <Card className="bg-white rounded-2xl border border-gray-200 p-8">
            <div className="flex items-start gap-6 mb-8">
              {user?.picture ? (
                <img
                  src={user.picture}
                  alt={user.name}
                  className="w-24 h-24 rounded-full border-4 border-emerald-500"
                />
              ) : (
                <div className="w-24 h-24 rounded-full bg-gradient-to-br from-emerald-500 to-cyan-500 flex items-center justify-center">
                  <User className="w-12 h-12 text-white" />
                </div>
              )}
              <div className="flex-1">
                <h3 className="text-2xl font-bold text-[#022C22] mb-1" style={{ fontFamily: 'Outfit' }}>
                  {user?.name}
                </h3>
                <p className="text-[#022C22]/60">Usuário ativo</p>
              </div>
            </div>

            <div className="space-y-6">
              <div className="flex items-center gap-4 p-4 rounded-xl bg-gray-50">
                <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                  <Mail className="w-6 h-6 text-emerald-600" />
                </div>
                <div className="flex-1">
                  <p className="text-sm text-[#022C22]/60 mb-1">Email</p>
                  <p className="font-medium text-[#022C22]">{user?.email}</p>
                </div>
              </div>

              <div className="flex items-center gap-4 p-4 rounded-xl bg-gray-50">
                <div className="w-12 h-12 rounded-xl bg-cyan-500/10 flex items-center justify-center">
                  <User className="w-6 h-6 text-cyan-600" />
                </div>
                <div className="flex-1">
                  <p className="text-sm text-[#022C22]/60 mb-1">ID do Usuário</p>
                  <p className="font-medium text-[#022C22] font-mono text-sm">{user?.user_id}</p>
                </div>
              </div>

              {user?.created_at && (
                <div className="flex items-center gap-4 p-4 rounded-xl bg-gray-50">
                  <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                    <Calendar className="w-6 h-6 text-emerald-600" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-[#022C22]/60 mb-1">Membro desde</p>
                    <p className="font-medium text-[#022C22]">{formatDate(user.created_at)}</p>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-8 pt-8 border-t border-gray-200">
              <Button
                data-testid="profile-logout-btn"
                onClick={handleLogout}
                variant="outline"
                className="w-full border-2 border-red-200 text-red-600 hover:bg-red-50 hover:border-red-300 rounded-xl py-6 font-semibold"
              >
                <LogOut className="w-5 h-5 mr-2" />
                Sair da Conta
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </Layout>
  );
};

export default Profile;