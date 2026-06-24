"use client";

import { useState, useEffect, useRef } from "react";
import AdminGuard, { SUPER_ADMINS } from "@/components/admin/AdminGuard";
import Header from "@/components/layout/Header";
import { auth } from "@/lib/firebase";
import { getWhitelist, addToWhitelist, removeFromWhitelist, addMultipleToWhitelist, getAdmins, addAdmin, removeAdmin } from "@/services/adminService";
import { Users, UserPlus, FileSpreadsheet, Trash2, Search, Loader2, RefreshCw, CheckCircle2, ShieldCheck, ArrowLeft, Crown } from "lucide-react";
import Link from "next/link";

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState<'whitelist' | 'admins'>('whitelist');
  const [emails, setEmails] = useState<string[]>([]);
  const [adminEmails, setAdminEmails] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [newEmail, setNewEmail] = useState("");
  const [search, setSearch] = useState("");
  
  // States para feedbacks visuais
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchData = async () => {
    setIsLoading(true);
    const [whitelist, admins] = await Promise.all([getWhitelist(), getAdmins()]);
    setEmails(whitelist);
    setAdminEmails(admins);
    setIsLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail.trim() || !newEmail.includes("@")) return;
    
    setIsActionLoading(true);
    setErrorMsg("");
    setSuccessMsg("");
    
    try {
      if (activeTab === 'whitelist') {
        await addToWhitelist(newEmail);
        setSuccessMsg(`O e-mail ${newEmail.toLowerCase()} foi adicionado com sucesso!`);
      } else {
        await addAdmin(newEmail);
        setSuccessMsg(`O e-mail ${newEmail.toLowerCase()} agora é um administrador!`);
      }
      setNewEmail("");
      await fetchData();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      setErrorMsg(err.message || "Erro ao adicionar e-mail.");
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleRemoveItem = async (emailToRemove: string) => {
    if (activeTab === 'admins' && SUPER_ADMINS.includes(emailToRemove.toLowerCase())) {
      setErrorMsg("Este é um Super Administrador e não pode ser removido do sistema.");
      return;
    }

    if (!window.confirm(`ATENÇÃO: Deseja remover os privilégios de ${emailToRemove}?`)) return;
    
    setErrorMsg("");
    setSuccessMsg("");
    try {
      if (activeTab === 'whitelist') {
        await removeFromWhitelist(emailToRemove);
        setSuccessMsg(`Acesso bloqueado para ${emailToRemove}.`);
      } else {
        await removeAdmin(emailToRemove);
        setSuccessMsg(`Privilégios de administrador removidos de ${emailToRemove}.`);
      }
      await fetchData();
    } catch (err) {
      setErrorMsg("Erro ao remover o e-mail.");
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    setIsUploading(true);
    setErrorMsg("");
    setSuccessMsg("");
    
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const text = event.target?.result as string;
        const lines = text.split(/[\r\n,;]+/);
        const extractedEmails = lines
          .map(line => line.trim().toLowerCase())
          .filter(line => line.includes("@") && (line.endsWith(".net") || line.endsWith(".com") || line.endsWith(".br") || line.endsWith(".org")));
        
        if (extractedEmails.length === 0) {
          throw new Error("Nenhum e-mail válido encontrado no arquivo.");
        }

        const addedCount = await addMultipleToWhitelist(extractedEmails);
        setSuccessMsg(`${addedCount} e-mails importados e autorizados com sucesso!`);
        await fetchData();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } catch (err: any) {
        setErrorMsg(err.message || "Erro ao ler o arquivo CSV.");
      } finally {
        setIsUploading(false);
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
    };
    reader.readAsText(file);
  };

  const handleDownloadUsers = async () => {
    if (!auth.currentUser) return;
    
    setIsDownloading(true);
    setErrorMsg("");
    setSuccessMsg("");
    
    try {
      const token = await auth.currentUser.getIdToken();
      
      const response = await fetch('/api/export-users', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Falha ao gerar o arquivo');
      }
      
      // Criar blob e forçar download
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'usuarios_programa_presenca.csv';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      setSuccessMsg("Planilha exportada com sucesso!");
    } catch (err: any) {
      setErrorMsg(err.message || "Erro ao baixar a base de usuários.");
    } finally {
      setIsDownloading(false);
    }
  };

  const displayedEmails = activeTab === 'whitelist' ? emails : [...SUPER_ADMINS, ...adminEmails].filter((v, i, a) => a.indexOf(v) === i);
  const filteredEmails = displayedEmails.filter(e => e.toLowerCase().includes(search.toLowerCase()));

  return (
    <AdminGuard>
      <div className="min-h-screen bg-brand-bg flex flex-col font-sans relative pb-20">
        <Header />
        
        <main className="flex-grow w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 relative z-10">
          
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-4">
            <div>
              <Link href="/" className="inline-flex items-center text-sm font-semibold text-brand-navy/60 hover:text-brand-brown mb-2 transition-colors">
                <ArrowLeft size={16} className="mr-1" /> Voltar ao Mural
              </Link>
              <h1 className="text-3xl font-extrabold text-brand-navy flex items-center gap-3">
                Cofre do Administrador <ShieldCheck className="text-brand-turquoise" size={28} />
              </h1>
              <p className="text-gray-600 font-medium mt-1">Gerencie acessos e permissões especiais da plataforma.</p>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-4 items-center">
              <div className="bg-white px-5 py-3 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
                <div className="w-12 h-12 bg-brand-gold/10 rounded-full flex items-center justify-center text-brand-gold">
                  <Users size={24} />
                </div>
                <div>
                  <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Acessos Totais</p>
                  <p className="text-2xl font-black text-brand-navy leading-none">{displayedEmails.length}</p>
                </div>
              </div>
              
              <button
                onClick={handleDownloadUsers}
                disabled={isDownloading}
                className="bg-brand-navy hover:bg-black disabled:bg-gray-400 text-white px-5 py-4 rounded-2xl shadow-sm transition-all flex items-center gap-2 font-bold"
              >
                {isDownloading ? <Loader2 size={20} className="animate-spin" /> : <FileSpreadsheet size={20} />}
                Baixar Planilha de Usuários
              </button>
            </div>
          </div>

          {/* Abas */}
          <div className="flex gap-3 mb-8 overflow-x-auto pb-2">
            <button 
              onClick={() => { setActiveTab('whitelist'); setSearch(""); setErrorMsg(""); setSuccessMsg(""); }}
              className={`px-6 py-3 rounded-xl font-bold flex items-center gap-2 transition-all whitespace-nowrap ${activeTab === 'whitelist' ? 'bg-brand-navy text-white shadow-md' : 'bg-white text-gray-500 border border-gray-200 hover:bg-gray-50'}`}
            >
              <Users size={18} />
              Lista VIP de Acessos
            </button>
            <button 
              onClick={() => { setActiveTab('admins'); setSearch(""); setErrorMsg(""); setSuccessMsg(""); }}
              className={`px-6 py-3 rounded-xl font-bold flex items-center gap-2 transition-all whitespace-nowrap ${activeTab === 'admins' ? 'bg-brand-navy text-white shadow-md' : 'bg-white text-gray-500 border border-gray-200 hover:bg-gray-50'}`}
            >
              <Crown size={18} />
              Administradores do Sistema
            </button>
          </div>

          {/* Feedback Messages */}
          {successMsg && (
            <div className="mb-6 bg-green-50 border border-green-200 text-green-700 p-4 rounded-2xl flex items-center gap-3 shadow-sm animate-in fade-in slide-in-from-top-2">
              <CheckCircle2 size={24} className="shrink-0 text-green-500" />
              <p className="font-medium">{successMsg}</p>
            </div>
          )}
          {errorMsg && (
            <div className="mb-6 bg-red-50 border border-red-200 text-red-700 p-4 rounded-2xl flex items-center gap-3 shadow-sm animate-in fade-in slide-in-from-top-2">
              <p className="font-medium">{errorMsg}</p>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
            
            {/* Card: Add Single */}
            <div className={`bg-white rounded-[2rem] p-8 shadow-sm border border-gray-100 ${activeTab === 'whitelist' ? 'lg:col-span-2' : 'lg:col-span-3'}`}>
              <h2 className="text-xl font-extrabold text-brand-navy mb-4 flex items-center gap-2">
                {activeTab === 'whitelist' ? <UserPlus size={22} className="text-brand-turquoise" /> : <Crown size={22} className="text-brand-turquoise" />}
                {activeTab === 'whitelist' ? 'Autorizar Novo E-mail' : 'Promover a Administrador'}
              </h2>
              <p className="text-sm text-gray-500 mb-6 font-medium">
                {activeTab === 'whitelist' ? 'Libere acesso a um novo usuário imediatamente.' : 'Dê poderes totais de gestão para este e-mail.'}
              </p>
              
              <form onSubmit={handleAddSubmit} className="flex flex-col sm:flex-row gap-3">
                <input 
                  type="email" 
                  required
                  placeholder="nome@rioeduca.net"
                  className="flex-grow px-5 py-4 bg-gray-50 border border-gray-200 rounded-2xl focus:bg-white focus:border-brand-turquoise focus:ring-4 focus:ring-brand-turquoise/20 outline-none transition-all text-gray-700 font-medium"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                />
                <button 
                  type="submit"
                  disabled={isActionLoading}
                  className="bg-brand-navy hover:bg-[#0c1f38] text-white px-8 py-4 rounded-2xl font-bold transition-all shadow-md hover:shadow-lg disabled:opacity-70 flex items-center justify-center min-w-[140px]"
                >
                  {isActionLoading ? <Loader2 size={20} className="animate-spin" /> : (activeTab === 'whitelist' ? 'Liberar Acesso' : 'Tornar Admin')}
                </button>
              </form>
            </div>

            {/* Card: Bulk Upload (Only for Whitelist) */}
            {activeTab === 'whitelist' && (
              <div className="bg-gradient-to-br from-[#153155] to-[#0c1f38] rounded-[2rem] p-8 shadow-md border border-brand-navy/20 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full blur-2xl pointer-events-none" />
                
                <h2 className="text-xl font-extrabold text-white mb-4 flex items-center gap-2">
                  <FileSpreadsheet size={22} className="text-brand-turquoise" />
                  Upload em Lote (CSV)
                </h2>
                <p className="text-sm text-white/70 mb-6 font-medium leading-relaxed">
                  Anexe uma planilha com dezenas de e-mails para aprovar todo mundo de uma vez.
                </p>
                
                <input 
                  type="file" 
                  accept=".csv, .txt"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                  className="w-full bg-brand-turquoise/20 border-2 border-dashed border-brand-turquoise hover:bg-brand-turquoise text-white py-4 rounded-2xl font-bold transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isUploading ? <Loader2 size={20} className="animate-spin" /> : <><FileSpreadsheet size={18} /> Anexar Planilha</>}
                </button>
              </div>
            )}
          </div>

          {/* List Section */}
          <div className="bg-white rounded-[2rem] shadow-sm border border-gray-100 overflow-hidden flex flex-col h-[600px]">
            <div className="p-8 border-b border-gray-100 bg-white flex flex-col sm:flex-row items-center justify-between gap-4">
              <h2 className="text-2xl font-extrabold text-brand-navy">
                {activeTab === 'whitelist' ? 'Lista VIP do Presença' : 'Administradores do Sistema'}
              </h2>
              
              <div className="flex items-center gap-3 w-full sm:w-auto">
                <div className="relative flex-grow sm:flex-grow-0 sm:w-80">
                  <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input 
                    type="text" 
                    placeholder="Pesquisar por e-mail..."
                    className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-brand-turquoise focus:ring-4 focus:ring-brand-turquoise/20 outline-none text-sm text-gray-700 font-medium transition-all"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
                <button onClick={fetchData} className="p-3 text-gray-400 hover:text-brand-navy hover:bg-gray-100 rounded-xl transition-colors bg-gray-50 border border-gray-200" title="Recarregar Lista">
                  <RefreshCw size={20} className={isLoading ? "animate-spin" : ""} />
                </button>
              </div>
            </div>

            <div className="flex-grow overflow-y-auto p-4 sm:p-8 bg-gray-50/30">
              {isLoading ? (
                <div className="h-full flex items-center justify-center text-brand-navy/50 gap-3 font-semibold">
                  <Loader2 size={28} className="animate-spin text-brand-turquoise" /> Carregando base de dados...
                </div>
              ) : filteredEmails.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-gray-400 font-medium">
                  <ShieldCheck size={48} className="text-gray-200 mb-4" />
                  Nenhum e-mail registrado.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                  {filteredEmails.map(email => {
                    const isSuper = activeTab === 'admins' && SUPER_ADMINS.includes(email.toLowerCase());
                    return (
                      <div key={email} className="bg-white border border-gray-200 p-5 rounded-2xl shadow-sm hover:shadow-md hover:border-brand-turquoise/30 transition-all flex items-center justify-between group">
                        <div className="truncate pr-3" title={email}>
                          <p className="text-[15px] font-bold text-brand-navy truncate flex items-center gap-2">
                            {email} {isSuper && <span title="Super Admin (Inerente)"><Crown size={14} className="text-brand-gold" /></span>}
                          </p>
                          <div className="flex items-center gap-2 mt-1.5">
                            <span className={`w-2 h-2 rounded-full ${activeTab === 'whitelist' ? 'bg-green-500' : 'bg-brand-gold'}`}></span>
                            <span className="text-[10px] uppercase tracking-wider text-gray-500 font-bold">
                              {activeTab === 'whitelist' ? 'Autorizado' : (isSuper ? 'Super Admin' : 'Admin')}
                            </span>
                          </div>
                        </div>
                        <button 
                          onClick={() => handleRemoveItem(email)}
                          disabled={isSuper}
                          className={`p-2.5 rounded-xl transition-all sm:opacity-0 group-hover:opacity-100 focus:opacity-100 ${isSuper ? 'text-gray-200 cursor-not-allowed' : 'text-gray-300 hover:text-red-500 hover:bg-red-50'}`}
                          title={isSuper ? "Super Admin não pode ser removido" : "Remover Privilégio"}
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

        </main>
      </div>
    </AdminGuard>
  );
}
