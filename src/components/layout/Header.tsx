"use client";

import { LogOut, ShieldCheck, Play } from 'lucide-react';
import { auth } from '@/lib/firebase';
import { signOut } from 'firebase/auth';
import Link from 'next/link';
import { SUPER_ADMINS } from '@/components/admin/AdminGuard';
import { usePathname } from 'next/navigation';
import { useState, useEffect } from 'react';
import ProfileModal from '@/components/layout/ProfileModal';
import GuideModal from '@/components/layout/GuideModal';
import { HelpCircle } from 'lucide-react';

interface HeaderProps {
  onOpenSlideshow?: () => void;
}

export default function Header({ onOpenSlideshow }: HeaderProps = {}) {
  const isMock = !process.env.NEXT_PUBLIC_FIREBASE_API_KEY || process.env.NEXT_PUBLIC_FIREBASE_API_KEY.includes("COLOQUE_SUA");
  
  const user = auth.currentUser;
  const rawEmail = user?.email || "mock@rioeduca.net";
  const userName = isMock ? "Usuário Teste" : (user?.displayName || rawEmail.split('@')[0]);
  const userInitials = userName.substring(0, 2).toUpperCase();
  const userPhoto = user?.photoURL;
  const pathname = usePathname();
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isGuideModalOpen, setIsGuideModalOpen] = useState(false);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);

  useEffect(() => {
    if (isMock) {
      setIsSuperAdmin(true);
      return;
    }
    const checkAdmin = async () => {
      if (!rawEmail || rawEmail === "mock@rioeduca.net") return;
      const email = rawEmail.toLowerCase();
      if (SUPER_ADMINS.includes(email)) {
        setIsSuperAdmin(true);
        return;
      }
      try {
        const { getAdmins } = await import('@/services/adminService');
        const dynamicAdmins = await getAdmins();
        setIsSuperAdmin(dynamicAdmins.includes(email));
      } catch (e) {
        setIsSuperAdmin(false);
      }
    };
    checkAdmin();
  }, [rawEmail, isMock]);

  const handleLogout = () => {
    if (isMock) {
      window.location.reload(); // Recarrega a página para limpar a simulação
      return;
    }
    signOut(auth);
  };

  return (
    <header className="bg-white border-b-[6px] border-brand-brown sticky top-0 z-50 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-14 h-14 flex items-center justify-center overflow-visible">
            <img src="/logo-presenca.png" alt="Programa Presença" className="w-full h-full object-contain scale-[1.2]" />
          </div>
          <div className="hidden sm:block">
            <h1 className="text-lg sm:text-xl lg:text-2xl font-extrabold tracking-[0.15em] uppercase bg-gradient-to-r from-[#A56843] via-[#E2B785] to-[#A56843] text-transparent bg-clip-text drop-shadow-sm">
              Mural Presença Confirmada
            </h1>
          </div>
        </div>
        
        <div className="flex items-center gap-3 sm:gap-4">
          {/* Ações Visíveis Apenas na Página Principal */}
          {pathname === '/' && (
            <div className="flex items-center gap-2 mr-2">
              <button 
                onClick={() => setIsGuideModalOpen(true)}
                className="hidden sm:flex items-center gap-2 bg-brand-bg hover:bg-gray-200 text-brand-navy px-4 py-2.5 rounded-xl font-bold transition-all border border-gray-200 group"
                title="Guia de Navegação"
              >
                <HelpCircle size={18} className="text-brand-turquoise group-hover:scale-110 transition-transform" />
                <span className="text-sm">Como usar</span>
              </button>

              {onOpenSlideshow && (
                <button 
                  onClick={onOpenSlideshow}
                  className="hidden sm:flex items-center gap-2 bg-brand-bg hover:bg-gray-200 text-brand-navy px-4 py-2.5 rounded-xl font-bold transition-all border border-gray-200 group"
                  title="Iniciar Apresentação"
                >
                  <Play size={18} className="text-brand-turquoise group-hover:scale-110 transition-transform" />
                  <span className="text-sm">Apresentação</span>
                </button>
              )}
            </div>
          )}

          <button 
            onClick={() => setIsProfileModalOpen(true)}
            className="flex items-center gap-2 hover:bg-gray-50 p-1.5 pr-3 rounded-full transition-colors"
            title="Editar Perfil"
          >
            {userPhoto ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img 
                src={userPhoto} 
                alt={userName} 
                className="w-10 h-10 rounded-full border-2 border-brand-brown/20 object-cover shrink-0" 
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-brand-brown/10 border-2 border-brand-brown/20 flex items-center justify-center text-brand-brown font-bold text-sm shrink-0">
                {userInitials}
              </div>
            )}
            <div className="hidden sm:flex flex-col items-start ml-1 text-left">
              <span className="text-gray-900 text-sm font-semibold">{userName}</span>
              <span className="text-gray-500 text-[10px] uppercase tracking-wider font-bold">Editar Perfil</span>
            </div>
          </button>
          
          {isSuperAdmin && pathname !== '/admin' && (
            <Link 
              href="/admin"
              title="Painel do Administrador"
              className="p-2 text-brand-turquoise hover:text-white hover:bg-brand-turquoise rounded-full transition-all"
            >
              <ShieldCheck size={20} />
            </Link>
          )}

          <button 
            onClick={handleLogout}
            title="Sair do sistema"
            className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-full transition-all"
          >
            <LogOut size={20} />
          </button>
        </div>
      </div>

      {isProfileModalOpen && (
        <ProfileModal 
          isOpen={isProfileModalOpen} 
          onClose={() => setIsProfileModalOpen(false)} 
          currentUser={user}
        />
      )}

      {/* Modal do Guia de Uso */}
      {isGuideModalOpen && (
        <GuideModal onClose={() => setIsGuideModalOpen(false)} />
      )}
    </header>
  );
}
