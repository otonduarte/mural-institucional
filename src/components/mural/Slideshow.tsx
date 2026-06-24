import React, { useState, useEffect, useCallback } from 'react';
import QRCode from 'react-qr-code';
import { ChevronLeft, ChevronRight, X, Play, Pause } from 'lucide-react';
import type { Post } from '@/services/muralService';

interface SlideshowProps {
  posts: Post[];
  onClose: () => void;
}

export default function Slideshow({ posts, onClose }: SlideshowProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isAutoplay, setIsAutoplay] = useState(false);

  const handleNext = useCallback(() => {
    // Quando em autoplay, volta para o início ao chegar no fim para rodar em loop
    setCurrentIndex((prev) => (prev < posts.length - 1 ? prev + 1 : (isAutoplay ? 0 : prev)));
  }, [posts.length, isAutoplay]);

  const handlePrev = useCallback(() => {
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : prev));
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') handleNext();
      if (e.key === 'ArrowLeft') handlePrev();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, handleNext, handlePrev]);

  // Lógica de Autoplay
  useEffect(() => {
    let timeoutId: NodeJS.Timeout;

    if (isAutoplay && posts[currentIndex]) {
      // Se NÃO for vídeo, avança após 8 segundos
      if (posts[currentIndex].mediaType !== 'video') {
        timeoutId = setTimeout(() => {
          handleNext();
        }, 8000); // 8 segundos de exibição para imagens/textos
      }
      // Se for vídeo, o avanço é feito pelo evento onEnded na tag <video>
    }

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [isAutoplay, currentIndex, posts, handleNext]);

  if (posts.length === 0) return null;

  const currentPost = posts[currentIndex];

  return (
    <div className="fixed inset-0 z-[100] bg-brand-navy/95 backdrop-blur-md flex flex-col overflow-hidden">
      {/* Cabeçalho do Slideshow */}
      <div className="flex items-center justify-between p-6">
        <div className="flex items-center gap-4">
          <div className="bg-white p-2 rounded-xl shadow-lg">
            <QRCode value="https://mural-presenca.vercel.app" size={80} level="M" />
          </div>
          <div>
            <h2 className="text-white text-xl sm:text-2xl font-bold">Participe agora!</h2>
            <p className="text-white/80 text-sm">Escaneie o código com a câmera do celular</p>
          </div>
        </div>
        
        <button 
          onClick={onClose}
          className="bg-white/10 hover:bg-white/20 text-white p-3 rounded-full transition-colors backdrop-blur-sm"
          title="Fechar apresentação"
        >
          <X size={28} />
        </button>
      </div>

      {/* Área Central - Postagem */}
      <div className="flex-1 flex items-center justify-center p-4 relative">
        <button 
          onClick={handlePrev}
          disabled={currentIndex === 0}
          className="absolute left-4 sm:left-12 z-10 p-4 bg-black/30 hover:bg-black/50 disabled:opacity-30 disabled:hover:bg-black/30 text-white rounded-full transition-all backdrop-blur-sm"
        >
          <ChevronLeft size={36} />
        </button>

        <div className="w-full max-w-5xl max-h-full bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col md:flex-row transform transition-all">
          {/* Mídia (se houver) */}
          {currentPost.imageUrl && (
            <div className="md:w-1/2 bg-gray-100 flex items-center justify-center relative min-h-[300px]">
              {currentPost.mediaType === 'video' ? (
                <video 
                  src={currentPost.imageUrl} 
                  controls 
                  autoPlay={isAutoplay}
                  onEnded={() => {
                    if (isAutoplay) handleNext();
                  }}
                  className="absolute inset-0 w-full h-full object-contain bg-black"
                />
              ) : (
                <img 
                  src={currentPost.imageUrl} 
                  alt={currentPost.title} 
                  className="absolute inset-0 w-full h-full object-contain bg-gray-100"
                />
              )}
            </div>
          )}
          
          {/* Conteúdo */}
          <div className={`p-8 sm:p-12 flex flex-col ${currentPost.imageUrl ? 'md:w-1/2' : 'w-full'} overflow-y-auto max-h-[70vh]`}>
            <div className="flex items-center gap-3 mb-6">
              {currentPost.authorPhotoUrl ? (
                <img src={currentPost.authorPhotoUrl} alt="Foto" className="w-12 h-12 rounded-full border border-gray-200" />
              ) : (
                <div className="w-12 h-12 rounded-full bg-brand-brown/10 text-brand-brown font-bold flex items-center justify-center border border-brand-brown/20">
                  {currentPost.authorName?.substring(0, 2).toUpperCase() || 'AN'}
                </div>
              )}
              <div>
                <p className="font-bold text-gray-900 text-lg">{currentPost.authorName}</p>
                <p className="text-sm text-gray-500">{currentPost.createdAt}</p>
              </div>
            </div>
            
            <h1 className="text-3xl sm:text-4xl font-extrabold text-brand-navy mb-6 leading-tight">
              {currentPost.title}
            </h1>
            
            <p className="text-xl text-gray-700 whitespace-pre-wrap leading-relaxed flex-1">
              {currentPost.content}
            </p>
          </div>
        </div>

        <button 
          onClick={handleNext}
          disabled={currentIndex === posts.length - 1}
          className="absolute right-4 sm:right-12 z-10 p-4 bg-black/30 hover:bg-black/50 disabled:opacity-30 disabled:hover:bg-black/30 text-white rounded-full transition-all backdrop-blur-sm"
        >
          <ChevronRight size={36} />
        </button>
      </div>

      {/* Rodapé / Indicador de Progresso */}
      <div className="p-6 flex items-center justify-between relative">
        <div className="flex-1" />
        <div className="bg-black/40 backdrop-blur-sm px-6 py-2 rounded-full flex items-center gap-4">
          <span className="text-white/80 font-medium">
            {currentIndex + 1} <span className="opacity-50">/</span> {posts.length}
          </span>
          <div className="w-[1px] h-4 bg-white/20"></div>
          <button 
            onClick={() => setIsAutoplay(!isAutoplay)}
            className="flex items-center gap-2 text-white/80 hover:text-white transition-colors"
            title={isAutoplay ? "Pausar reprodução automática" : "Iniciar reprodução automática"}
          >
            {isAutoplay ? <Pause size={18} /> : <Play size={18} />}
            <span className="text-sm font-medium">{isAutoplay ? "Pausar" : "Auto-play"}</span>
          </button>
        </div>
        <div className="flex-1" />
      </div>
    </div>
  );
}
