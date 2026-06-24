import { X, Send, Upload, Film, AlertTriangle, Scissors, ImageIcon } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';

export interface PostData {
  title: string;
  content: string;
  imageUrl?: string;
  file?: File;
  mediaType?: 'image' | 'video';
  trimStart?: number;
  trimEnd?: number;
}

interface CreatePostModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (postData: PostData) => void;
  initialData?: PostData | null;
}

const MAX_CLIP_SECONDS = 60;

export default function CreatePostModal({ isOpen, onClose, onSubmit, initialData }: CreatePostModalProps) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [localFile, setLocalFile] = useState<File | null>(null);
  const [mediaType, setMediaType] = useState<'image' | 'video'>('image');
  const [fileError, setFileError] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Estados do editor de corte de vídeo
  const [videoDuration, setVideoDuration] = useState(0);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(0);
  const [showTrimmer, setShowTrimmer] = useState(false);
  const [fileSizeMB, setFileSizeMB] = useState(0);
  const videoPreviewRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setTitle(initialData.title);
        setContent(initialData.content);
        setImageUrl(initialData.imageUrl || '');
        setMediaType(initialData.mediaType || 'image');
        setLocalFile(null);
      } else {
        setTitle('');
        setContent('');
        setImageUrl('');
        setLocalFile(null);
        setMediaType('image');
      }
      setFileError('');
      setShowTrimmer(false);
      setVideoDuration(0);
      setTrimStart(0);
      setTrimEnd(0);
      setUploadStatus('');
      setFileSizeMB(0);
    }
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const selectedDuration = trimEnd - trimStart;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setFileError('');
      setShowTrimmer(false);

      const isVideo = file.type.startsWith('video/');
      const isImage = file.type.startsWith('image/');

      if (!isVideo && !isImage) {
        setFileError('Formato não suportado. Use imagens (JPG, PNG) ou vídeos (MP4, MOV).');
        return;
      }

      const sizeMB = file.size / (1024 * 1024);
      setFileSizeMB(sizeMB);

      if (isVideo) {
        // Carrega os metadados do vídeo para obter a duração
        const video = document.createElement('video');
        video.preload = 'metadata';
        
        await new Promise<void>((resolve) => {
          video.onloadedmetadata = () => {
            const duration = video.duration;
            setVideoDuration(duration);
            
            if (duration > MAX_CLIP_SECONDS) {
              // Vídeo longo: mostra o editor de corte
              setTrimStart(0);
              setTrimEnd(Math.min(MAX_CLIP_SECONDS, duration));
              setShowTrimmer(true);
            } else {
              // Vídeo curto: aceita direto
              setTrimStart(0);
              setTrimEnd(duration);
              setShowTrimmer(false);
            }
            
            URL.revokeObjectURL(video.src);
            resolve();
          };
          video.onerror = () => {
            setFileError('Não foi possível ler este vídeo. Tente outro formato (MP4 é o melhor).');
            resolve();
          };
          video.src = URL.createObjectURL(file);
        });

        setMediaType('video');
      } else {
        setMediaType('image');
      }

      setLocalFile(file);
      const tempUrl = URL.createObjectURL(file);
      setImageUrl(tempUrl);
    }
  };

  const handleTrimStartChange = (value: number) => {
    const newStart = Math.min(value, trimEnd - 5); // Mínimo de 5 segundos de clipe
    setTrimStart(Math.max(0, newStart));
    
    // Se a janela ficar maior que 60s, ajusta o fim
    if (trimEnd - newStart > MAX_CLIP_SECONDS) {
      setTrimEnd(newStart + MAX_CLIP_SECONDS);
    }

    // Atualiza o preview
    if (videoPreviewRef.current) {
      videoPreviewRef.current.currentTime = newStart;
    }
  };

  const handleTrimEndChange = (value: number) => {
    const newEnd = Math.max(value, trimStart + 5); // Mínimo de 5 segundos
    setTrimEnd(Math.min(videoDuration, newEnd));

    // Se a janela ficar maior que 60s, ajusta o início
    if (newEnd - trimStart > MAX_CLIP_SECONDS) {
      setTrimStart(newEnd - MAX_CLIP_SECONDS);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    
    setIsUploading(true);
    setUploadStatus(mediaType === 'video' ? 'Comprimindo vídeo...' : 'Enviando...');
    
    try {
      await onSubmit({ 
        title, 
        content, 
        imageUrl, 
        file: localFile || undefined, 
        mediaType,
        trimStart: showTrimmer ? trimStart : 0,
        trimEnd: showTrimmer ? trimEnd : videoDuration || undefined,
      });
    } finally {
      setIsUploading(false);
      setUploadStatus('');
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-brand-navy/60 backdrop-blur-sm transition-opacity" onClick={!isUploading ? onClose : undefined} />
      
      <div className="relative bg-white w-full max-w-lg rounded-[2rem] shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in duration-200 max-h-[90vh]">
        <div className="h-2 w-full bg-gradient-to-r from-brand-gold via-brand-brown to-brand-navy" />
        
        <div className="flex justify-between items-center p-6 border-b border-gray-100">
          <h2 className="text-xl font-bold text-brand-navy">
            {initialData ? 'Editar Postagem' : 'Nova Postagem'}
          </h2>
          <button type="button" onClick={onClose} disabled={isUploading} className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors disabled:opacity-50">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4 overflow-y-auto">
          <input 
            type="text"
            placeholder="Título da publicação"
            className="w-full text-lg font-bold text-brand-navy placeholder:text-gray-300 border-none outline-none focus:ring-0 bg-transparent px-0"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            autoFocus
          />
          
          <div className="h-px w-full bg-gray-100 my-1" />

          <textarea 
            placeholder="Escreva algo inspirador..."
            className="w-full h-28 resize-none text-gray-600 placeholder:text-gray-400 border-none outline-none focus:ring-0 bg-transparent px-0"
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />
          
          {/* Anexo de Mídia */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-3 bg-brand-bg/50 p-3 rounded-xl border border-brand-gold/20">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
                className="bg-white p-2 rounded-lg text-brand-turquoise shadow-sm hover:bg-brand-turquoise hover:text-white transition-colors flex items-center gap-2 flex-shrink-0 disabled:opacity-50"
                title="Carregar imagem ou vídeo"
              >
                <Upload size={18} />
                <span className="text-xs font-semibold hidden sm:inline">Carregar mídia</span>
              </button>
              <input 
                type="file" 
                accept="image/*,video/mp4,video/quicktime,video/webm" 
                className="hidden" 
                ref={fileInputRef}
                onChange={handleFileChange}
              />
              <div className="text-gray-300 text-sm">ou</div>
              <input 
                type="text"
                placeholder="Cole o link de uma imagem"
                className="flex-1 bg-transparent border-none outline-none text-sm text-gray-600 placeholder:text-gray-400"
                value={imageUrl}
                onChange={(e) => {
                  setImageUrl(e.target.value);
                  setLocalFile(null);
                  setMediaType('image');
                  setFileError('');
                  setShowTrimmer(false);
                }}
              />
            </div>

            {/* Dica de formatos */}
            <p className="text-[10px] text-gray-400 px-2 flex items-center gap-1.5">
              <ImageIcon size={12} /> JPG, PNG
              <span className="mx-1">•</span>
              <Film size={12} /> MP4, MOV (máx 1 min — vídeos maiores podem ser cortados)
            </p>

            {/* Erro */}
            {fileError && (
              <div className="bg-red-50 text-red-600 p-2.5 rounded-xl text-xs flex items-center gap-2 border border-red-100">
                <AlertTriangle size={14} className="shrink-0" />
                {fileError}
              </div>
            )}

            {/* ===== EDITOR DE CORTE DE VÍDEO ===== */}
            {showTrimmer && imageUrl && mediaType === 'video' && (
              <div className="bg-gray-900 rounded-2xl overflow-hidden border border-gray-700 mt-1">
                {/* Preview do vídeo */}
                <div className="relative">
                  <video 
                    ref={videoPreviewRef}
                    src={imageUrl} 
                    className="w-full max-h-44 object-contain bg-black"
                    muted
                    playsInline
                  />
                  <div className="absolute top-2 left-2 bg-orange-500 text-white px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5">
                    <Scissors size={12} /> Cortar Vídeo
                  </div>
                  <div className="absolute top-2 right-2 bg-black/70 text-white px-2 py-1 rounded-lg text-[10px] font-mono">
                    {formatTime(videoDuration)}
                  </div>
                </div>
                
                {/* Controles de Corte */}
                <div className="p-4 flex flex-col gap-3">
                  <p className="text-[11px] text-gray-400 text-center font-medium">
                    ⚠️ Seu vídeo tem {formatTime(videoDuration)}. Selecione até 1 minuto para publicar.
                  </p>

                  {/* Slider de Início */}
                  <div className="flex items-center gap-3">
                    <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider w-14 shrink-0">Início</span>
                    <input 
                      type="range"
                      min={0}
                      max={videoDuration}
                      step={0.5}
                      value={trimStart}
                      onChange={(e) => handleTrimStartChange(parseFloat(e.target.value))}
                      className="flex-1 accent-brand-turquoise h-2 bg-gray-700 rounded-full appearance-none cursor-pointer"
                    />
                    <span className="text-xs text-brand-turquoise font-mono font-bold w-10 text-right">{formatTime(trimStart)}</span>
                  </div>

                  {/* Slider de Fim */}
                  <div className="flex items-center gap-3">
                    <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider w-14 shrink-0">Fim</span>
                    <input 
                      type="range"
                      min={0}
                      max={videoDuration}
                      step={0.5}
                      value={trimEnd}
                      onChange={(e) => handleTrimEndChange(parseFloat(e.target.value))}
                      className="flex-1 accent-brand-gold h-2 bg-gray-700 rounded-full appearance-none cursor-pointer"
                    />
                    <span className="text-xs text-brand-gold font-mono font-bold w-10 text-right">{formatTime(trimEnd)}</span>
                  </div>

                  {/* Barra de resumo */}
                  <div className="flex items-center justify-between bg-gray-800 px-3 py-2 rounded-xl">
                    <div className="flex items-center gap-2">
                      <Film size={14} className="text-gray-500" />
                      <span className="text-[11px] text-gray-400">Trecho selecionado:</span>
                    </div>
                    <span className={`text-sm font-bold font-mono ${selectedDuration <= MAX_CLIP_SECONDS ? 'text-green-400' : 'text-red-400'}`}>
                      {formatTime(selectedDuration)}
                    </span>
                  </div>

                  {/* Info do tamanho original */}
                  <p className="text-[10px] text-gray-500 text-center">
                    Arquivo original: {fileSizeMB.toFixed(1)}MB • Será comprimido automaticamente antes do envio
                  </p>
                </div>
              </div>
            )}

            {/* Preview simples para vídeos curtos */}
            {!showTrimmer && imageUrl && !fileError && mediaType === 'video' && (
              <div className="relative rounded-xl overflow-hidden bg-black mt-1">
                <video 
                  src={imageUrl} 
                  className="w-full max-h-48 object-contain rounded-xl"
                  controls
                  muted
                />
                <span className="absolute top-2 left-2 bg-black/70 text-white px-2 py-0.5 rounded-lg text-[10px] font-bold uppercase tracking-wider flex items-center gap-1">
                  <Film size={10} /> {formatTime(videoDuration)} • {fileSizeMB.toFixed(1)}MB
                </span>
              </div>
            )}

            {/* Preview de imagem */}
            {imageUrl && !fileError && mediaType === 'image' && (
              <span className="text-xs text-green-600 font-medium px-2 mt-1">✓ Imagem carregada</span>
            )}
          </div>

          <div className="mt-4 flex justify-end">
            <button 
              type="submit"
              disabled={!title.trim() || !content.trim() || isUploading || !!fileError || (showTrimmer && selectedDuration > MAX_CLIP_SECONDS)}
              className="bg-brand-brown hover:bg-brand-navy disabled:bg-gray-300 disabled:cursor-not-allowed text-white px-6 py-2.5 rounded-xl font-semibold flex items-center gap-2 transition-colors shadow-md"
            >
              {isUploading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>{uploadStatus || 'Enviando...'}</span>
                </>
              ) : (
                <>
                  <span>{initialData ? 'Salvar Alterações' : 'Publicar'}</span>
                  <Send size={16} />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
