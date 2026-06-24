import { collection, addDoc, updateDoc, deleteDoc, doc, getDocs, query, orderBy, onSnapshot, where, writeBatch } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '@/lib/firebase';

// Comprime e redimensiona imagens antes do upload para economizar espaço e acelerar carregamento
const compressImage = (file: File, maxWidth = 1200, quality = 0.75): Promise<File> => {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new window.Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        
        // Redimensiona se for maior que maxWidth
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d')!;
        ctx.drawImage(img, 0, 0, width, height);
        
        canvas.toBlob(
          (blob) => {
            if (blob) {
              resolve(new File([blob], file.name, { type: 'image/jpeg' }));
            } else {
              resolve(file);
            }
          },
          'image/jpeg',
          quality
        );
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  });
};

// Comprime vídeos reduzindo resolução para 720p, controlando o bitrate e permitindo corte (trim)
const compressVideo = (file: File, trimStart?: number, trimEnd?: number, maxHeight = 720, videoBitrate = 1_500_000): Promise<File> => {
  return new Promise((resolve) => {
    // Se o vídeo já for pequeno (< 5MB) e não precisar de corte, não comprime
    if (!trimStart && !trimEnd && file.size < 5 * 1024 * 1024) {
      resolve(file);
      return;
    }

    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';

    video.onloadedmetadata = () => {
      let width = video.videoWidth;
      let height = video.videoHeight;

      // Redimensiona mantendo proporção se for maior que maxHeight
      if (height > maxHeight) {
        width = Math.round((width * maxHeight) / height);
        height = maxHeight;
      }
      // Garante dimensões pares (exigido por alguns codecs)
      width = width % 2 === 0 ? width : width - 1;
      height = height % 2 === 0 ? height : height - 1;

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d')!;

      // Verifica se o navegador suporta MediaRecorder com WebM
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : MediaRecorder.isTypeSupported('video/webm;codecs=vp8')
        ? 'video/webm;codecs=vp8'
        : 'video/webm';

      const stream = canvas.captureStream(30); // 30fps

      interface HTMLVideoElementWithCapture extends HTMLVideoElement {
        captureStream?(): MediaStream;
        mozCaptureStream?(): MediaStream;
      }
      
      const vid = video as HTMLVideoElementWithCapture;
      let mediaStream: MediaStream | null = null;
      if (typeof vid.captureStream === 'function') {
        mediaStream = vid.captureStream();
      } else if (typeof vid.mozCaptureStream === 'function') {
        mediaStream = vid.mozCaptureStream();
      }

      if (mediaStream) {
        const audioTracks = mediaStream.getAudioTracks();
        audioTracks.forEach(track => stream.addTrack(track));
      }

      const recorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: videoBitrate,
      });

      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        // Só usa o vídeo comprimido se for realmente menor que o original
        if (blob.size < file.size) {
          resolve(new File([blob], file.name.replace(/\.[^.]+$/, '.webm'), { type: 'video/webm' }));
        } else {
          resolve(file); // Mantém o original se a compressão não ajudou
        }
        URL.revokeObjectURL(video.src);
      };

      // Define os tempos reais de corte
      const start = trimStart || 0;
      const end = trimEnd || video.duration;

      // Função que desenha os frames no canvas
      const drawFrame = () => {
        if (video.paused || video.ended || video.currentTime >= end) {
          if (recorder.state === 'recording') {
            recorder.stop();
            video.pause();
          }
          return;
        }
        ctx.drawImage(video, 0, 0, width, height);
        requestAnimationFrame(drawFrame);
      };

      recorder.start();
      video.currentTime = start;
      
      // Quando a busca do tempo inicial terminar, toca o vídeo e grava
      video.onseeked = () => {
        video.play().then(() => {
          drawFrame();
        });
      };
      
      // Dispara o seek caso onseeked não seja chamado de imediato (se start for 0)
      if (start === 0) {
        video.play().then(() => {
          drawFrame();
        });
      }

      // Timeout de segurança: se o vídeo travar, para a gravação
      setTimeout(() => {
        if (recorder.state === 'recording') {
          recorder.stop();
          video.pause();
        }
      }, ((end - start) + 5) * 1000);
    };

    video.onerror = () => {
      resolve(file); // Se falhar, envia o original
    };

    video.src = URL.createObjectURL(file);
  });
};

export interface Post {
  id?: string;
  title: string;
  content: string;
  imageUrl?: string;
  mediaType?: 'image' | 'video';
  authorName: string;
  authorEmail: string;
  authorPhotoUrl?: string | null;
  createdAt: string;
  timestamp: number;
  likes: number; // mantido para compatibilidade com posts antigos
  likedBy?: { email: string, name: string }[];
  comments: unknown[];
}

const POSTS_COLLECTION = 'mural_posts';

export const muralService = {
  // Conecta ao banco de dados e ouve as alterações em tempo real
  subscribeToPosts: (callback: (posts: Post[]) => void) => {
    // Se não tivermos chaves do Firebase configuradas, não tenta conectar para não quebrar o site
    if (!process.env.NEXT_PUBLIC_FIREBASE_API_KEY || process.env.NEXT_PUBLIC_FIREBASE_API_KEY.includes('COLOQUE_SUA')) {
      return () => {}; // Retorna função de unsubscribe vazia
    }

    try {
      const q = query(collection(db, POSTS_COLLECTION), orderBy('timestamp', 'desc'));
      return onSnapshot(q, (snapshot) => {
        const posts: Post[] = [];
        snapshot.forEach((doc) => {
          posts.push({ id: doc.id, ...doc.data() } as Post);
        });
        callback(posts);
      });
    } catch (error) {
      console.warn("Firebase não configurado ou erro na conexão:", error);
      return () => {};
    }
  },

  // Cria um novo post no Firestore
  createPost: async (postData: Omit<Post, 'id'>) => {
    if (!process.env.NEXT_PUBLIC_FIREBASE_API_KEY || process.env.NEXT_PUBLIC_FIREBASE_API_KEY.includes('COLOQUE_SUA')) return;
    try {
      const docRef = await addDoc(collection(db, POSTS_COLLECTION), postData);
      return docRef.id;
    } catch (error) {
      console.error("Erro ao criar post:", error);
      throw error;
    }
  },

  // Atualiza dados de um post (ex: curtidas, texto ou comentários)
  updatePost: async (id: string, updateData: Partial<Post>) => {
    if (!process.env.NEXT_PUBLIC_FIREBASE_API_KEY || process.env.NEXT_PUBLIC_FIREBASE_API_KEY.includes('COLOQUE_SUA')) return;
    try {
      const postRef = doc(db, POSTS_COLLECTION, id);
      await updateDoc(postRef, updateData);
    } catch (error) {
      console.error("Erro ao atualizar post:", error);
      throw error;
    }
  },

  // Apaga um post permanentemente
  deletePost: async (id: string) => {
    if (!process.env.NEXT_PUBLIC_FIREBASE_API_KEY || process.env.NEXT_PUBLIC_FIREBASE_API_KEY.includes('COLOQUE_SUA')) return;
    try {
      const postRef = doc(db, POSTS_COLLECTION, id);
      await deleteDoc(postRef);
    } catch (error) {
      console.error("Erro ao deletar post:", error);
      throw error;
    }
  },

  // Envia a imagem ou vídeo do computador do usuário para a nuvem
  uploadMedia: async (file: File, trimStart?: number, trimEnd?: number): Promise<string> => {
    if (!process.env.NEXT_PUBLIC_FIREBASE_API_KEY || process.env.NEXT_PUBLIC_FIREBASE_API_KEY.includes('COLOQUE_SUA')) {
      return URL.createObjectURL(file);
    }
    
    try {
      const isVideo = file.type.startsWith('video/');
      let fileToUpload = file;
      let fileExtension = file.name.split('.').pop() || 'bin';
      
      // Comprime imagens e vídeos antes de enviar
      if (isVideo) {
        fileToUpload = await compressVideo(file, trimStart, trimEnd);
        fileExtension = fileToUpload.type.includes('webm') ? 'webm' : fileExtension;
      } else {
        fileToUpload = await compressImage(file);
        fileExtension = 'jpg';
      }
      
      const folder = isVideo ? 'videos' : 'images';
      const fileName = `${folder}/${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExtension}`;
      const storageRef = ref(storage, fileName);
      
      const snapshot = await uploadBytes(storageRef, fileToUpload);
      const downloadURL = await getDownloadURL(snapshot.ref);
      return downloadURL;
    } catch (error) {
      console.error("Erro ao fazer upload da mídia:", error);
      throw error;
    }
  },

  // Mantendo retrocompatibilidade
  uploadImage: async (file: File): Promise<string> => {
    return muralService.uploadMedia(file);
  },

  // Atualiza o nome e a foto em todas as postagens antigas do usuário
  updateAllUserPostsProfile: async (authorEmail: string, newName: string, newPhotoUrl: string): Promise<void> => {
    if (!process.env.NEXT_PUBLIC_FIREBASE_API_KEY || process.env.NEXT_PUBLIC_FIREBASE_API_KEY.includes('COLOQUE_SUA')) {
      return;
    }
    try {
      const postsRef = collection(db, POSTS_COLLECTION);
      const q = query(postsRef, where('authorEmail', '==', authorEmail));
      const querySnapshot = await getDocs(q);
      
      // Usa batch para atualizar todos os posts de uma vez
      const batch = writeBatch(db);
      
      querySnapshot.forEach((document) => {
        const docRef = doc(db, POSTS_COLLECTION, document.id);
        batch.update(docRef, {
          authorName: newName,
          authorPhotoUrl: newPhotoUrl
        });
      });
      
      await batch.commit();
      console.log(`Atualizou o perfil em ${querySnapshot.size} postagens antigas.`);
    } catch (error) {
      console.error("Erro ao atualizar postagens antigas com o novo perfil:", error);
      throw error;
    }
  }
};
