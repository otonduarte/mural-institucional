import { Calendar, MessageCircle, Send, Film, Heart, MoreVertical, Edit2, Trash2, X } from 'lucide-react';
import { FaFistRaised } from 'react-icons/fa';
import { useState, useEffect } from 'react';

import { auth } from '@/lib/firebase';
import { muralService } from '@/services/muralService';

interface Comment {
  id: string;
  author: string;
  text: string;
}

interface PostCardProps {
  post: {
    id: string;
    title: string;
    content: string;
    imageUrl?: string;
    mediaType?: 'image' | 'video';
    authorName: string;
    authorPhotoUrl?: string;
    createdAt: string;
    isOwner: boolean;
    likes: number;
    likedBy?: { email: string, name: string }[];
    comments: Comment[];
  };
  onEdit: (post: PostCardProps['post']) => void;
  onDelete: (id: string) => void;
}

export default function PostCard({ post, onEdit, onDelete }: PostCardProps) {
  const currentUser = auth.currentUser;
  const currentUserEmail = currentUser?.email || '';
  const currentUserName = currentUser ? (currentUser.displayName || currentUser.email?.split('@')[0] || 'Anônimo') : 'Você';

  const initialLikedBy = post.likedBy || [];
  const initialHasLiked = currentUserEmail ? initialLikedBy.some(u => u.email === currentUserEmail) : false;

  const [likes, setLikes] = useState(post.likedBy ? initialLikedBy.length : (post.likes || 0));
  const [hasLiked, setHasLiked] = useState(initialHasLiked);
  const [likedByState, setLikedByState] = useState(initialLikedBy);
  const [showLikers, setShowLikers] = useState(false);

  const [comments, setComments] = useState<Comment[]>(post.comments || []);
  const [showComments, setShowComments] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [imgLoaded, setImgLoaded] = useState(false);

  // Sincroniza estado se vier atualização externa do Firebase
  useEffect(() => {
    const freshLikedBy = post.likedBy || [];
    setLikedByState(freshLikedBy);
    setLikes(post.likedBy ? freshLikedBy.length : (post.likes || 0));
    setHasLiked(currentUserEmail ? freshLikedBy.some(u => u.email === currentUserEmail) : false);
    setComments(post.comments || []);
  }, [post.likedBy, post.likes, post.comments, currentUserEmail]);

  const handleLike = async () => {
    let newLikedBy = [...likedByState];
    let newLikes = likes;
    let newHasLiked = hasLiked;

    if (hasLiked) {
      newLikedBy = newLikedBy.filter(u => u.email !== currentUserEmail);
      newLikes--;
      newHasLiked = false;
    } else {
      if (currentUserEmail) {
        newLikedBy.push({ email: currentUserEmail, name: currentUserName });
      }
      newLikes++;
      newHasLiked = true;
    }

    setLikedByState(newLikedBy);
    setLikes(newLikes);
    setHasLiked(newHasLiked);
    
    try {
      if (post.id) {
        await muralService.updatePost(post.id, { likedBy: newLikedBy, likes: newLikes });
      }
    } catch (e) {
      // rollback
      setLikedByState(likedByState);
      setLikes(likes);
      setHasLiked(hasLiked);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    
    const currentUser = auth.currentUser;
    const authorName = currentUser ? (currentUser.displayName || currentUser.email?.split('@')[0] || 'Anônimo') : 'Você';
    
    const newCommentObj = { id: Date.now().toString(), author: authorName, text: newComment };
    const newComments = [...comments, newCommentObj];
    
    setComments(newComments);
    setNewComment('');
    
    try {
      if (post.id) {
        await muralService.updatePost(post.id, { comments: newComments });
      }
    } catch (e) {
      setComments(comments); // rollback
    }
  };

  return (
    <article className="break-inside-avoid mb-6 bg-white rounded-2xl shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] hover:shadow-[0_8px_30px_-4px_rgba(21,49,85,0.1)] transition-all duration-300 overflow-hidden border border-gray-100 flex flex-col group">
      
      {/* Header do Card (Autor e Ações) */}
      <div className="p-4 flex justify-between items-start border-b border-gray-50 bg-[#fafafa]">
        <div className="flex items-center gap-3">
          {post.authorPhotoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img 
              src={post.authorPhotoUrl} 
              alt={post.authorName} 
              className="w-10 h-10 rounded-full border-2 border-brand-turquoise object-cover shrink-0" 
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-brand-turquoise/10 border-2 border-brand-turquoise flex items-center justify-center text-brand-navy font-bold text-sm shrink-0">
              {post.authorName.charAt(0)}
            </div>
          )}
          <div>
            <p className="font-semibold text-brand-navy text-sm">{post.authorName}</p>
            <div className="flex items-center text-xs text-gray-500 mt-0.5 gap-1.5">
              <Calendar size={12} className="text-brand-gold" />
              <span>{post.createdAt}</span>
            </div>
          </div>
        </div>
        
        {/* Ações visíveis apenas se for o autor */}
        {post.isOwner && (
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button onClick={() => onEdit(post)} className="p-1.5 text-gray-400 hover:text-brand-turquoise hover:bg-brand-turquoise/10 rounded-lg transition-colors" title="Editar">
              <Edit2 size={16} />
            </button>
            <button onClick={() => onDelete(post.id)} className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors" title="Excluir">
              <Trash2 size={16} />
            </button>
          </div>
        )}
      </div>

      {/* Mídia Responsiva (Imagem ou Vídeo) */}
      {post.imageUrl && (
        <div className="w-full bg-brand-bg/30 border-y border-gray-100 relative">
          {post.mediaType === 'video' ? (
            <div className="relative">
              <video 
                src={post.imageUrl}
                className="w-full max-h-[70vh] object-contain bg-black"
                controls
                preload="metadata"
                playsInline
              />
              <span className="absolute top-3 left-3 bg-black/70 text-white px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 pointer-events-none">
                <Film size={12} /> Vídeo
              </span>
            </div>
          ) : (
            <>
              {!imgLoaded && (
                <div className="w-full h-48 bg-gradient-to-r from-gray-100 via-gray-200 to-gray-100 animate-pulse flex items-center justify-center">
                  <div className="w-8 h-8 border-3 border-brand-turquoise/30 border-t-brand-turquoise rounded-full animate-spin" />
                </div>
              )}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img 
                src={post.imageUrl} 
                alt={post.title}
                className={`w-full h-auto max-h-[70vh] object-cover transition-opacity duration-500 ${imgLoaded ? 'opacity-100' : 'opacity-0 absolute'}`}
                onLoad={() => setImgLoaded(true)}
              />
            </>
          )}
        </div>
      )}

      {/* Conteúdo de Texto */}
      <div className="p-5">
        <h2 className="text-lg font-bold text-brand-navy mb-2 leading-tight group-hover:text-brand-turquoise transition-colors">
          {post.title}
        </h2>
        <p className="text-gray-600 text-sm leading-relaxed whitespace-pre-wrap">
          {post.content}
        </p>
      </div>

      {/* Ações Sociais (Reações e Comentários) */}
      <div className="px-5 pb-4 flex items-center gap-4 border-t border-gray-50 pt-3">
        <div className="relative" onMouseEnter={() => setShowLikers(true)} onMouseLeave={() => setShowLikers(false)}>
          <button 
            onClick={handleLike}
            className={`flex items-center gap-1.5 transition-colors ${hasLiked ? 'text-brand-brown' : 'text-gray-400 hover:text-brand-brown'}`}
            title="Apoiar publicação"
          >
            <FaFistRaised size={18} className={hasLiked ? 'scale-110 transition-transform' : ''} />
            <span className="text-sm font-medium">{likes}</span>
          </button>
          
          {showLikers && likedByState.length > 0 && (
            <div className="absolute bottom-full left-0 mb-2 w-48 bg-gray-900 text-white text-xs rounded-xl p-3 shadow-xl z-10 animate-in fade-in slide-in-from-bottom-2">
              <p className="font-bold mb-2 border-b border-gray-700 pb-1.5">Apoiado por:</p>
              <div className="max-h-32 overflow-y-auto pr-1 flex flex-col gap-1.5 custom-scrollbar">
                {likedByState.map((user, idx) => (
                  <span key={idx} className="truncate text-gray-300 hover:text-white transition-colors">{user.name}</span>
                ))}
              </div>
            </div>
          )}
        </div>
        
        <button 
          onClick={() => setShowComments(!showComments)}
          className={`flex items-center gap-1.5 transition-colors ${showComments ? 'text-brand-turquoise' : 'text-gray-400 hover:text-brand-turquoise'}`}
          title="Ver comentários"
        >
          <MessageCircle size={18} />
          <span className="text-sm font-medium">{comments.length}</span>
        </button>
      </div>

      {/* Seção de Comentários Expandida */}
      {showComments && (
        <div className="px-5 pb-5 bg-gray-50/50 border-t border-gray-100 flex flex-col gap-3 pt-3">
          <div className="flex flex-col gap-2 max-h-32 overflow-y-auto pr-1">
            {comments.map(c => (
              <div key={c.id} className="bg-white p-2.5 rounded-xl border border-gray-100 shadow-sm text-sm">
                <span className="font-bold text-brand-navy mr-2">{c.author}:</span>
                <span className="text-gray-600">{c.text}</span>
              </div>
            ))}
            {comments.length === 0 && (
              <p className="text-xs text-center text-gray-400 py-2">Nenhum comentário ainda. Puxe assunto!</p>
            )}
          </div>
          
          <form onSubmit={handleAddComment} className="flex items-center gap-2 mt-1">
            <input 
              type="text" 
              placeholder="Adicione um comentário..."
              className="flex-1 text-sm px-3 py-2 rounded-xl border border-gray-200 outline-none focus:border-brand-turquoise transition-colors bg-white"
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
            />
            <button 
              type="submit"
              disabled={!newComment.trim()}
              className="p-2 bg-brand-turquoise text-white rounded-xl disabled:bg-gray-300 transition-colors"
            >
              <Send size={14} />
            </button>
          </form>
        </div>
      )}

      {/* Detalhe Institucional */}
      <div className="h-1.5 w-full bg-gradient-to-r from-brand-gold via-brand-brown to-brand-navy" />
    </article>
  );
}
