import { useState, useCallback, useEffect } from 'react';
import { X, Save, Camera, Check, AlertTriangle } from 'lucide-react';
import Cropper from 'react-easy-crop';
import { updateProfile, User } from 'firebase/auth';
import { muralService } from '@/services/muralService';
import getCroppedImg from '@/utils/cropImage';
import { db } from '@/lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User | null;
}

export default function ProfileModal({ isOpen, onClose, currentUser }: ProfileModalProps) {
  const [displayName, setDisplayName] = useState('');
  const [fullName, setFullName] = useState('');
  const [photoURL, setPhotoURL] = useState('');
  const [selectedFileUrl, setSelectedFileUrl] = useState('');
  const [isCropping, setIsCropping] = useState(false);
  
  // Cropper states
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<any>(null);
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (isOpen && currentUser) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDisplayName(currentUser.displayName || currentUser.email?.split('@')[0] || '');
      setPhotoURL(currentUser.photoURL || '');
      setFullName('');
      setSelectedFileUrl('');
      setIsCropping(false);
      setErrorMsg('');
      setSuccessMsg('');
      setZoom(1);
      setCrop({ x: 0, y: 0 });

      // Busca o nome completo no Firestore
      if (currentUser.uid) {
        getDoc(doc(db, 'users', currentUser.uid)).then(userDoc => {
          if (userDoc.exists()) {
            setFullName(userDoc.data().fullName || '');
          }
        }).catch(err => console.error("Erro ao buscar dados do usuário", err));
      }
    }
  }, [isOpen, currentUser]);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const onCropComplete = useCallback((croppedArea: any, croppedAreaPixels: any) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFileUrl(URL.createObjectURL(file));
      setIsCropping(true);
      setZoom(1);
      setCrop({ x: 0, y: 0 });
    }
  };

  const handleCancelCrop = () => {
    setSelectedFileUrl('');
    setIsCropping(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    
    if (!displayName.trim()) {
      setErrorMsg('O nome de usuário não pode ficar vazio.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg('');
    setSuccessMsg('Atualizando perfil...');

    try {
      let finalPhotoUrl = photoURL;

      // Se o usuário selecionou uma nova foto e fez o crop
      if (selectedFileUrl && croppedAreaPixels) {
        setSuccessMsg('Recortando e enviando foto...');
        const croppedFile = await getCroppedImg(selectedFileUrl, croppedAreaPixels);
        finalPhotoUrl = await muralService.uploadMedia(croppedFile);
      }

      setSuccessMsg('Salvando informações...');
      
      // 1. Atualizar o Firebase Auth
      await updateProfile(currentUser, {
        displayName: displayName.trim(),
        photoURL: finalPhotoUrl || null
      });

      // 1.5. Atualizar ou Criar documento no Firestore com Nome Completo
      await setDoc(doc(db, "users", currentUser.uid), {
        email: currentUser.email?.toLowerCase() || '',
        displayName: displayName.trim(),
        fullName: fullName.trim(),
        updatedAt: new Date().toISOString()
      }, { merge: true });

      // 2. Atualizar todos os posts antigos
      if (currentUser.email) {
        setSuccessMsg('Atualizando foto no Mural...');
        await muralService.updateAllUserPostsProfile(
          currentUser.email,
          displayName.trim(),
          finalPhotoUrl
        );
      }

      setSuccessMsg('Perfil atualizado com sucesso!');
      
      // Dá um tempo para o usuário ler a mensagem de sucesso e fecha o modal
      setTimeout(() => {
        onClose();
        // Recarrega a janela para garantir que a interface re-renderize as mudanças
        window.location.reload();
      }, 1500);

    } catch (error: unknown) {
      console.error(error);
      setErrorMsg('Ocorreu um erro ao atualizar o perfil. Tente novamente.');
      setSuccessMsg('');
    } finally {
      if (!successMsg.includes('sucesso')) {
        setIsSubmitting(false);
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-brand-navy/60 backdrop-blur-sm transition-opacity" onClick={!isSubmitting ? onClose : undefined} />
      
      <div className="relative bg-white w-full max-w-md rounded-[2rem] shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="h-2 w-full bg-gradient-to-r from-brand-gold via-brand-brown to-brand-navy" />
        
        <div className="flex justify-between items-center p-6 border-b border-gray-100">
          <h2 className="text-xl font-bold text-brand-navy">
            {isCropping ? 'Ajustar Imagem' : 'Editar Perfil'}
          </h2>
          <button type="button" onClick={onClose} disabled={isSubmitting} className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors disabled:opacity-50">
            <X size={20} />
          </button>
        </div>

        {isCropping && selectedFileUrl ? (
          // === TELA DE CROP ===
          <div className="flex flex-col bg-gray-900">
            <div className="relative w-full h-80 bg-black">
              <Cropper
                image={selectedFileUrl}
                crop={crop}
                zoom={zoom}
                aspect={1} // Proporção 1:1 (quadrado perfeito)
                cropShape="round" // Mostra a máscara circular
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={onCropComplete}
              />
            </div>
            
            <div className="p-6 bg-white flex flex-col gap-4">
              <div>
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 block">
                  Ajustar Zoom
                </label>
                <input
                  type="range"
                  value={zoom}
                  min={1}
                  max={3}
                  step={0.1}
                  aria-labelledby="Zoom"
                  onChange={(e) => setZoom(Number(e.target.value))}
                  className="w-full accent-brand-turquoise h-2 bg-gray-200 rounded-full appearance-none cursor-pointer"
                />
              </div>

              <div className="flex gap-3 mt-2">
                <button
                  type="button"
                  onClick={handleCancelCrop}
                  className="flex-1 py-3 bg-gray-100 text-gray-600 rounded-xl font-semibold hover:bg-gray-200 transition-colors"
                >
                  Cancelar Ajuste
                </button>
                <button
                  type="button"
                  onClick={() => setIsCropping(false)}
                  className="flex-1 py-3 bg-brand-turquoise text-white rounded-xl font-semibold hover:bg-teal-600 transition-colors flex justify-center items-center gap-2"
                >
                  <Check size={18} /> Confirmar Corte
                </button>
              </div>
            </div>
          </div>
        ) : (
          // === TELA DE EDIÇÃO ===
          <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-5">
            {errorMsg && (
              <div className="bg-red-50 text-red-600 p-3 rounded-xl text-sm flex items-center gap-2 border border-red-100">
                <AlertTriangle size={16} className="shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="bg-green-50 text-green-700 p-3 rounded-xl text-sm flex items-center gap-2 border border-green-100">
                <div className="w-4 h-4 border-2 border-green-700/30 border-t-green-700 rounded-full animate-spin shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            <div className="flex flex-col items-center gap-3">
              <label className="relative cursor-pointer group">
                <div className="w-24 h-24 rounded-full border-4 border-gray-100 flex items-center justify-center bg-gray-50 overflow-hidden group-hover:border-brand-turquoise transition-all shadow-sm">
                  {selectedFileUrl && croppedAreaPixels ? (
                    <div className="text-xs text-brand-turquoise font-bold text-center p-2 leading-tight">
                      Nova<br/>Foto
                    </div>
                  ) : photoURL ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={photoURL} alt="Perfil" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-3xl font-bold text-gray-300">
                      {displayName.substring(0, 2).toUpperCase()}
                    </span>
                  )}
                  
                  {/* Overlay Escuro para hover */}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white">
                    <Camera size={24} />
                    <span className="text-[10px] font-bold uppercase mt-1">Alterar</span>
                  </div>
                </div>
                <input 
                  type="file" 
                  accept="image/*" 
                  className="hidden" 
                  onChange={handlePhotoChange}
                  disabled={isSubmitting}
                />
              </label>
            </div>

            <div>
              <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5 block pl-1">
                Nome Completo
              </label>
              <input 
                type="text" 
                placeholder="Seu Nome Completo"
                disabled={isSubmitting}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-brand-turquoise focus:ring-2 focus:ring-brand-turquoise/20 outline-none transition-all text-gray-700 font-medium mb-4"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
              
              <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5 block pl-1">
                Nome de Usuário (Na Plataforma)
              </label>
              <input 
                type="text" 
                placeholder="Seu Nome Curto"
                required
                disabled={isSubmitting}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-brand-turquoise focus:ring-2 focus:ring-brand-turquoise/20 outline-none transition-all text-gray-700 font-medium"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
              <p className="text-[11px] text-gray-400 mt-2 px-1">
                Seu e-mail <strong>{currentUser?.email}</strong> é imutável.
              </p>
            </div>

            <div className="mt-2">
              <button 
                type="submit"
                disabled={isSubmitting || !displayName.trim()}
                className="w-full bg-brand-navy hover:bg-black disabled:bg-gray-300 disabled:cursor-not-allowed text-white px-6 py-3.5 rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-md"
              >
                {isSubmitting ? 'Salvando...' : <><Save size={18} /> Salvar Alterações</>}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
