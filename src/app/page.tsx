"use client";

import { useState, useEffect } from 'react';
import Header from '@/components/layout/Header';
import PostCard from '@/components/mural/PostCard';
import CreatePostModal, { PostData } from '@/components/mural/CreatePostModal';
import Slideshow from '@/components/mural/Slideshow';
import { Plus, Sparkles, Loader2 } from 'lucide-react';
import { muralService } from '@/services/muralService';
import { auth } from '@/lib/firebase';
import { SUPER_ADMINS } from '@/components/admin/AdminGuard';
import { getAdmins } from '@/services/adminService';

// Fallback visual caso o banco ainda não esteja conectado
const INITIAL_POSTS = [
  {
    id: '1',
    title: 'Postagem de Teste (Sem Banco de Dados)',
    content: 'Parece que as chaves do Firebase ainda não foram coladas no arquivo .env.local. Estas são postagens fictícias de fallback para que você possa continuar visualizando a interface.\n\nAbra o arquivo .env.local na raiz do projeto e substitua os textos "COLOQUE_SUA_CHAVE_AQUI" pelos dados reais do Google.',
    authorName: 'Sistema',
    authorEmail: 'sistema@rioeduca.net',
    createdAt: new Date().toLocaleDateString('pt-BR'),
    timestamp: Date.now(),
    likes: 0,
    comments: [],
    isOwner: false,
  }
];

export default function MuralPage() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [posts, setPosts] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSlideshowOpen, setIsSlideshowOpen] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [postToEdit, setPostToEdit] = useState<any>(null);
  const [isSystemAdmin, setIsSystemAdmin] = useState(false);

  const currentUser = auth.currentUser;
  const isMockEnv = !process.env.NEXT_PUBLIC_FIREBASE_API_KEY || process.env.NEXT_PUBLIC_FIREBASE_API_KEY.includes("COLOQUE_SUA");

  useEffect(() => {
    const checkAdmin = async () => {
      if (isMockEnv) {
        setIsSystemAdmin(true);
        return;
      }
      if (currentUser?.email) {
        const email = currentUser.email.toLowerCase();
        if (SUPER_ADMINS.includes(email)) {
          setIsSystemAdmin(true);
          return;
        }
        try {
          const admins = await getAdmins();
          setIsSystemAdmin(admins.includes(email));
        } catch (e) {
          setIsSystemAdmin(false);
        }
      }
    };
    checkAdmin();
  }, [currentUser, isMockEnv]);

  useEffect(() => {
    if (isMockEnv) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPosts(INITIAL_POSTS);
      setIsLoading(false);
      return;
    }
    
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const unsubscribe = muralService.subscribeToPosts((fetchedPosts) => {
      if (fetchedPosts.length > 0) {
        setPosts(fetchedPosts.map(p => ({
          ...p,
          // Verifica se o usuário atual é o dono do post
          isOwner: p.authorEmail === currentUser?.email
        })));
      }
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [currentUser, isMockEnv]);

  const handleDoubleClick = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('article') || (e.target as HTMLElement).closest('button') || (e.target as HTMLElement).closest('header')) {
      return;
    }
    setPostToEdit(null);
    setIsModalOpen(true);
  };

  const handleCreateOrUpdatePost = async (postData: PostData) => {
    try {
      let finalImageUrl = postData.imageUrl;
      
      // Se houver um arquivo físico, pede pro service fazer o upload real na nuvem
      if (postData.file) {
        finalImageUrl = await muralService.uploadMedia(postData.file, postData.trimStart, postData.trimEnd);
      }

      if (postToEdit) {
        await muralService.updatePost(postToEdit.id, {
          title: postData.title,
          content: postData.content,
          imageUrl: finalImageUrl,
          mediaType: postData.mediaType || 'image',
        });
        
        if (isMockEnv) {
           setPosts(posts.map(p => p.id === postToEdit.id ? { ...p, ...postData, imageUrl: finalImageUrl } : p));
        }
      } else {
        const newPostData = {
          title: postData.title,
          content: postData.content,
          imageUrl: finalImageUrl || "",
          mediaType: postData.mediaType || 'image',
          authorName: isMockEnv ? 'Usuário Teste' : (currentUser?.displayName || currentUser?.email?.split('@')[0] || 'Desconhecido'),
          authorEmail: currentUser?.email || 'mock@rioeduca.net',
          authorPhotoUrl: currentUser?.photoURL || null,
          createdAt: new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' }),
          timestamp: Date.now(),
          likes: 0,
          likedBy: [],
          comments: []
        };
        
        await muralService.createPost(newPostData);
        
        if (isMockEnv) {
          setPosts([{ ...newPostData, id: Date.now().toString(), isOwner: true }, ...posts]);
        }
      }
    } catch(e) {
      alert("Erro ao salvar postagem. Verifique a conexão com a internet ou as chaves do Firebase.");
    } finally {
      setIsModalOpen(false);
    }
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const handleEdit = (post: any) => {
    setPostToEdit(post);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if(confirm('Tem certeza que deseja apagar esta postagem? Essa ação não pode ser desfeita.')) {
      try {
        await muralService.deletePost(id);
        if (isMockEnv) setPosts(posts.filter(p => p.id !== id));
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } catch (error: any) {
        alert("Erro ao excluir postagem.");
      }
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-brand-bg flex items-center justify-center">
        <Loader2 className="animate-spin text-brand-navy" size={48} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brand-bg flex flex-col font-sans relative" onDoubleClick={handleDoubleClick}>
      <Header onOpenSlideshow={posts.length > 0 ? () => setIsSlideshowOpen(true) : undefined} />
      
      {/* Background Decorativo com a Logo */}
      <div className="fixed top-20 inset-x-0 bottom-0 pointer-events-none z-0 overflow-hidden">
        <div 
          className="absolute inset-0 opacity-[0.15] mix-blend-multiply"
          style={{
            backgroundImage: "url('/logo-presenca.png')",
            backgroundPosition: 'center 55%',
            backgroundSize: 'contain',
            backgroundRepeat: 'no-repeat',
            margin: '4vh 5vh'
          }}
        />
        <div className="absolute -top-[10%] -left-[10%] w-[40%] h-[40%] rounded-full bg-brand-turquoise opacity-10 blur-[100px]" />
        <div className="absolute top-[60%] -right-[10%] w-[50%] h-[50%] rounded-full bg-brand-gold opacity-10 blur-[120px]" />
      </div>

      <main className="flex-grow w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 select-none relative z-10">
        
        <div className="flex justify-center mb-10 pointer-events-none">
          <div className="bg-white/60 backdrop-blur-sm text-brand-navy/80 font-medium text-sm py-2.5 px-6 rounded-full border border-brand-navy/10 flex items-center gap-2 shadow-sm animate-pulse">
            <Sparkles size={16} className="text-brand-gold" />
            <span>Dica: Dê um duplo clique no fundo para afixar uma postagem!</span>
          </div>
        </div>

        <div className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-6">
          {posts.map(post => (
            <PostCard 
              key={post.id} 
              post={{...post, isOwner: post.isOwner || isSystemAdmin}} 
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          ))}
        </div>

      </main>

      <button 
        onClick={() => { setPostToEdit(null); setIsModalOpen(true); }}
        className="fixed bottom-8 right-8 z-40 w-16 h-16 bg-brand-turquoise hover:bg-brand-navy text-white rounded-full flex items-center justify-center shadow-[0_8px_30px_rgb(0,0,0,0.15)] hover:shadow-[0_12px_40px_rgba(21,49,85,0.4)] hover:-translate-y-1 transition-all duration-300"
        title="Adicionar nova postagem"
      >
        <Plus size={32} />
      </button>

      {/* Slideshow */}
      {isSlideshowOpen && (
        <Slideshow posts={posts} onClose={() => setIsSlideshowOpen(false)} />
      )}

      {/* Modal de Criação */}
      <CreatePostModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onSubmit={handleCreateOrUpdatePost}
        initialData={postToEdit}
      />
    </div>
  );
}
