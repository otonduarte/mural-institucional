"use client";

import { useState, useEffect } from "react";
import { LogIn, UserPlus, AlertTriangle, Mail, Lock, User as UserIcon, Camera, KeyRound } from "lucide-react";
import { auth, db } from "@/lib/firebase";
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, onAuthStateChanged, User, sendEmailVerification, sendPasswordResetEmail, updateProfile } from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { muralService } from "@/services/muralService";

export default function LoginGuard({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isClient, setIsClient] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  
  // States do formulário
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [fullName, setFullName] = useState("");
  const [profilePhoto, setProfilePhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mockAuthenticated, setMockAuthenticated] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsClient(true);
    // Se a API key for fictícia, não tentamos ouvir o Firebase
    const isMockMode = !process.env.NEXT_PUBLIC_FIREBASE_API_KEY || process.env.NEXT_PUBLIC_FIREBASE_API_KEY.includes("COLOQUE_SUA");
    if (isMockMode) {
      setIsLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setIsLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    
    const isMockMode = !process.env.NEXT_PUBLIC_FIREBASE_API_KEY || process.env.NEXT_PUBLIC_FIREBASE_API_KEY.includes("COLOQUE_SUA");

    // MOCK BYPASS (Modo de Simulação)
    if (isMockMode) {
       setMockAuthenticated(true);
       return; 
    }

    setIsSubmitting(true);

    try {
      if (isLoginMode) {
        // Modo Entrar
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        // Modo Criar Conta
        if (!email.toLowerCase().endsWith("@rioeduca.net")) {
          throw new Error("O e-mail deve pertencer ao domínio @rioeduca.net.");
        }

        if (!fullName.trim()) {
          throw new Error("Por favor, informe seu nome completo.");
        }

        if (!displayName.trim()) {
          throw new Error("Por favor, informe seu nome de usuário.");
        }

        // Validações de senha
        if (password.length < 6) {
          throw new Error("A senha deve ter pelo menos 6 caracteres.");
        }
        if (password !== confirmPassword) {
          throw new Error("As senhas não coincidem. Digite novamente.");
        }

        // Verificação na Whitelist (Coleção 'whitelist' no Firestore)
        const whitelistDoc = await getDoc(doc(db, "whitelist", email.toLowerCase()));
        if (!whitelistDoc.exists()) {
          throw new Error("E-mail não está na lista VIP. Fale com a Coordenação.");
        }

        // Cria a conta
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        
        // Upload da foto e atualização do perfil
        let photoURL = "";
        if (profilePhoto) {
          setSuccessMsg("Fazendo upload da foto...");
          try {
            photoURL = await muralService.uploadMedia(profilePhoto);
          } catch (uploadError) {
            console.warn("Não foi possível subir a foto de perfil.", uploadError);
          }
        }

        await updateProfile(userCredential.user, {
          displayName: displayName.trim(),
          photoURL: photoURL || null
        });

        // Salva o usuário no Firestore (para exportação e outros fins)
        await setDoc(doc(db, "users", userCredential.user.uid), {
          email: email.toLowerCase(),
          displayName: displayName.trim(),
          fullName: fullName.trim(),
          createdAt: new Date().toISOString()
        });
        
        // Envia email de verificação como registro
        try {
          await sendEmailVerification(userCredential.user);
          setSuccessMsg("Conta criada com sucesso! Um e-mail de registro foi enviado para você.");
        } catch (emailErr) {
          console.warn("Erro ao enviar e-mail de verificação:", emailErr);
        }
      }
    } catch (error: unknown) {
      const err = error as { message?: string; code?: string };
      console.error(error);
      if (err.message?.includes("auth/invalid-credential")) {
        setErrorMsg("E-mail ou senha incorretos.");
      } else if (err.message?.includes("auth/email-already-in-use")) {
        setErrorMsg("Esta conta já existe. Tente fazer o Login.");
      } else if (err.message?.includes("auth/weak-password")) {
        setErrorMsg("A senha deve ter pelo menos 6 caracteres.");
      } else {
        setErrorMsg("Ocorreu um erro. Tente novamente.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email) {
      setErrorMsg("Por favor, preencha o seu e-mail para recuperar a senha.");
      return;
    }
    setErrorMsg("");
    setSuccessMsg("");
    setIsSubmitting(true);
    try {
      await sendPasswordResetEmail(auth, email);
      setSuccessMsg("E-mail de recuperação enviado! Verifique sua caixa de entrada.");
    } catch (error: unknown) {
      const err = error as { message?: string; code?: string };
      console.error(error);
      if (err.message?.includes("auth/user-not-found")) {
        setErrorMsg("E-mail não encontrado no sistema.");
      } else {
        setErrorMsg("Erro ao tentar recuperar a senha.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setProfilePhoto(file);
      setPhotoPreview(URL.createObjectURL(file));
    }
  };

  if (!isClient || isLoading) return null;

  if (user || mockAuthenticated) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-brand-bg flex flex-col items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-brand-gold via-brand-brown to-brand-navy" />
      <div className="absolute -right-20 -top-20 w-96 h-96 bg-brand-turquoise/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -left-20 -bottom-20 w-80 h-80 bg-brand-gold/10 rounded-full blur-3xl pointer-events-none" />

      <div className="bg-white p-8 sm:p-10 rounded-[2.5rem] shadow-[0_8px_40px_-12px_rgba(21,49,85,0.1)] max-w-[420px] w-full z-10 border border-white/50 flex flex-col items-center">
        
        <div className="w-28 h-28 sm:w-32 sm:h-32 flex items-center justify-center mb-2 overflow-visible">
          <img src="/logo-presenca.png" alt="Logo Presença" className="w-full h-full object-contain scale-[1.1]" />
        </div>
        
        <h1 className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-lg sm:text-[22px] font-extrabold tracking-[0.15em] uppercase text-center mb-1 bg-gradient-to-r from-[#8E5331] via-[#D19B65] to-[#763C22] text-transparent bg-clip-text leading-tight">
          <span>Mural</span>
          <span className="whitespace-nowrap">
            Presença Confirmada
          </span>
        </h1>
        <p className="text-center text-sm text-gray-500 mb-6 font-medium">Mural Colaborativo do Programa Presença</p>

        {errorMsg && (
          <div className="w-full bg-red-50 text-red-600 p-3 rounded-xl text-sm mb-6 text-center border border-red-100 flex items-center gap-2 justify-center animate-in fade-in slide-in-from-top-2">
            <AlertTriangle size={16} className="shrink-0" />
            <span className="leading-tight">{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="w-full bg-green-50 text-green-700 p-3 rounded-xl text-sm mb-6 text-center border border-green-100 flex items-center gap-2 justify-center animate-in fade-in slide-in-from-top-2">
            <span className="leading-tight">{successMsg}</span>
          </div>
        )}

        {/* Abas */}
        <div className="flex w-full bg-gray-100 p-1 rounded-xl mb-6">
          <button 
            type="button"
            onClick={() => { setIsLoginMode(true); setErrorMsg(""); setSuccessMsg(""); }}
            className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all ${isLoginMode ? 'bg-white text-brand-navy shadow-sm' : 'text-gray-500 hover:text-brand-navy'}`}
          >
            Entrar
          </button>
          <button 
            type="button"
            onClick={() => { setIsLoginMode(false); setErrorMsg(""); setSuccessMsg(""); }}
            className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all ${!isLoginMode ? 'bg-white text-brand-navy shadow-sm' : 'text-gray-500 hover:text-brand-navy'}`}
          >
            Criar Conta
          </button>
        </div>

        <form onSubmit={handleAuth} className="w-full flex flex-col gap-4">
          {!isLoginMode && (
            <div className="flex flex-col items-center gap-3 mb-2 animate-in fade-in slide-in-from-top-2">
              <label className="relative cursor-pointer group">
                <div className="w-20 h-20 rounded-full border-2 border-dashed border-gray-300 flex items-center justify-center bg-gray-50 overflow-hidden group-hover:border-brand-turquoise group-hover:bg-brand-turquoise/5 transition-all">
                  {photoPreview ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={photoPreview} alt="Perfil" className="w-full h-full object-cover" />
                  ) : (
                    <Camera size={24} className="text-gray-400 group-hover:text-brand-turquoise transition-colors" />
                  )}
                </div>
                <input 
                  type="file" 
                  accept="image/*" 
                  className="hidden" 
                  onChange={handlePhotoChange}
                />
              </label>
              <span className="text-xs text-gray-500 font-medium">Foto de Perfil (Opcional)</span>
            </div>
          )}

          {!isLoginMode && (
            <div className="relative animate-in fade-in slide-in-from-top-2 mb-2">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <UserIcon size={18} className="text-gray-400" />
              </div>
              <input 
                type="text" 
                placeholder="Nome Completo"
                required
                className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-brand-turquoise focus:ring-2 focus:ring-brand-turquoise/20 outline-none transition-all text-sm placeholder:text-gray-400"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>
          )}

          {!isLoginMode && (
            <div className="relative animate-in fade-in slide-in-from-top-2">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <UserIcon size={18} className="text-gray-400" />
              </div>
              <input 
                type="text" 
                placeholder="Nome para o perfil"
                required
                className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-brand-turquoise focus:ring-2 focus:ring-brand-turquoise/20 outline-none transition-all text-gray-700"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </div>
          )}

          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Mail size={18} className="text-gray-400" />
            </div>
            <input 
              type="email" 
              placeholder="seu.email@rioeduca.net"
              required
              className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-brand-turquoise focus:ring-2 focus:ring-brand-turquoise/20 outline-none transition-all text-gray-700"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Lock size={18} className="text-gray-400" />
            </div>
            <input 
              type="password" 
              placeholder={isLoginMode ? "Sua senha" : "Crie uma senha (mín 6 dig.)"}
              required
              minLength={6}
              className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-brand-turquoise focus:ring-2 focus:ring-brand-turquoise/20 outline-none transition-all text-gray-700"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {!isLoginMode && (
            <div className="relative animate-in fade-in slide-in-from-top-2">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Lock size={18} className="text-gray-400" />
              </div>
              <input 
                type="password" 
                placeholder="Confirme sua senha"
                required
                minLength={6}
                className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-brand-turquoise focus:ring-2 focus:ring-brand-turquoise/20 outline-none transition-all text-gray-700"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>
          )}

          {isLoginMode && (
            <div className="flex justify-end mt-[-8px]">
              <button 
                type="button" 
                onClick={handleForgotPassword}
                disabled={isSubmitting}
                className="text-xs text-brand-turquoise hover:text-brand-navy font-semibold flex items-center gap-1 transition-colors"
              >
                <KeyRound size={12} /> Esqueci minha senha
              </button>
            </div>
          )}

          <button 
            type="submit"
            disabled={isSubmitting}
            className="w-full mt-2 bg-[#2F2F2F] hover:bg-black text-white py-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-md hover:shadow-lg hover:-translate-y-0.5 disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <span className="animate-pulse">Aguarde...</span>
            ) : isLoginMode ? (
              <><LogIn size={18} /> Acessar Mural</>
            ) : (
              <><UserPlus size={18} /> Registrar Acesso</>
            )}
          </button>
        </form>

        <p className="text-[11px] text-center text-gray-400 mt-6 max-w-xs uppercase tracking-wide leading-relaxed">
          {isLoginMode ? "Acesso exclusivo com contas da lista VIP." : "O e-mail deve estar previamente cadastrado pela coordenação."}
        </p>
      </div>
    </div>
  );
}
