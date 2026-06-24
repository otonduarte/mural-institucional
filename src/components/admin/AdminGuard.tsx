"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { ShieldAlert } from "lucide-react";

// A lista mestra de Administradores configurada pelo usuário
export const SUPER_ADMINS = [
  "oton.silva@rioeduca.net",
  "ana.cgoncalves01@rioeduca.net",
  "ivana.cousaquiviti@rioeduca.net"
];

export default function AdminGuard({ children }: { children: React.ReactNode }) {
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    // Se o ambiente estiver rodando sem chave (Modo de Simulação Local)
    const isMockMode = !process.env.NEXT_PUBLIC_FIREBASE_API_KEY || process.env.NEXT_PUBLIC_FIREBASE_API_KEY.includes("COLOQUE_SUA");
    if (isMockMode) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIsAuthorized(true);
      setIsLoading(false);
      return;
    }

    // Escuta a sessão do usuário logado
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user && user.email) {
        const email = user.email.toLowerCase();
        if (SUPER_ADMINS.includes(email)) {
          setIsAuthorized(true);
        } else {
          try {
            const { getAdmins } = await import('@/services/adminService');
            const dynamicAdmins = await getAdmins();
            setIsAuthorized(dynamicAdmins.includes(email));
          } catch (e) {
            setIsAuthorized(false);
          }
        }
      } else {
        setIsAuthorized(false);
      }
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-brand-bg flex items-center justify-center">
        <div className="animate-pulse flex flex-col items-center">
          <div className="w-12 h-12 border-4 border-brand-turquoise border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-brand-navy font-semibold tracking-wider">Verificando credenciais corporativas...</p>
        </div>
      </div>
    );
  }

  // Se a pessoa não estiver na lista de admins
  if (!isAuthorized) {
    return (
      <div className="min-h-screen bg-brand-bg flex items-center justify-center p-4">
        <div className="bg-white p-8 sm:p-12 rounded-[2.5rem] shadow-xl max-w-md w-full text-center border-t-[8px] border-red-500">
          <div className="w-24 h-24 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6">
            <ShieldAlert size={48} className="text-red-500" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-brand-navy mb-3">Acesso Negado</h2>
          <p className="text-gray-600 mb-8 font-medium">
            Esta área é um Cofre Restrito para a coordenação do Programa Presença. O seu e-mail não possui privilégios de administrador.
          </p>
          <button 
            onClick={() => router.push('/')}
            className="bg-brand-navy text-white px-6 py-4 rounded-xl font-bold hover:bg-brand-brown transition-all w-full shadow-md"
          >
            Voltar para o Mural
          </button>
        </div>
      </div>
    );
  }

  // Se for autorizado, renderiza o Painel!
  return <>{children}</>;
}
