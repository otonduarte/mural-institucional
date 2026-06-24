"use client";

import { X, HelpCircle, GraduationCap } from "lucide-react";
import { useEffect, useState } from "react";

interface GuideModalProps {
  onClose: () => void;
}

const PARAGRAPHS = [
  "Boas-vindas! Este manual foi criado para ajudar você a entender e utilizar a nossa plataforma de forma simples e direta. Acompanhe o passo a passo a seguir para aproveitar todas as funcionalidades.",
  "1. Acesso Inicial\nEm seu primeiro acesso, escolha a opção de cadastro e preencha os dados solicitados. A plataforma aceita apenas o seu endereço de correio eletrônico institucional (@rioeduca.net). Cadastro feito, agora informe esse mesmo endereço e a sua senha.",
  "2. A Página Principal\nAo entrar, a página central exibirá as publicações mais recentes. Você pode deslizar a tela para baixo para visualizar tudo o que as pessoas participantes estão compartilhando. No topo da tela, existe um botão para iniciar uma apresentação em tela cheia com as imagens e os vídeos publicados.",
  "3. Criando uma Publicação\nPara compartilhar uma experiência, encontre o botão redondo com um símbolo de adição, localizado no canto inferior da tela. Ao tocar nele, uma janela se abrirá. Escreva a sua mensagem e, se quiser, anexe uma imagem ou um vídeo do seu dispositivo. Um detalhe importante: os vídeos podem ter no máximo um minuto de duração. Caso o seu vídeo seja maior, o próprio sistema permite que você faça recortes para que ele caiba nesse limite de tempo. Depois, basta confirmar o envio.",
  "4. Edição de Perfil\nSe desejar alterar a sua foto ou o nome que aparece para as outras pessoas, clique na sua imagem atual (ou nas iniciais do seu nome) no canto superior da tela. Uma janela de perfil vai se abrir. Nela, é possível escolher uma nova foto do seu dispositivo e modificar o modo como o seu nome será apresentado no sistema.",
  "5. Interagindo com as Publicações\nAbaixo de cada mensagem na página principal, existem duas opções para interagir com as outras pessoas:\n• Apoiar: Representado por um ícone de punho erguido. Serve para demonstrar que você gostou ou apoia a publicação.\n• Comentar: Representado por um balão de diálogo. Ao clicar, você pode escrever uma resposta ou acrescentar uma observação sobre aquela publicação.",
  "6. Fechar o Sistema\nQuando terminar de usar, você pode sair do seu perfil clicando na sua foto (ou nas iniciais do seu nome) no canto superior da tela e escolhendo a opção de saída.",
  "Este espaço foi feito para aproximar todo mundo. Aproveite bastante!"
];

export default function GuideModal({ onClose }: GuideModalProps) {
  const [visibleIndexes, setVisibleIndexes] = useState<number[]>([]);

  useEffect(() => {
    // Animação em cascata dos parágrafos
    const timers = PARAGRAPHS.map((_, index) => {
      return setTimeout(() => {
        setVisibleIndexes((prev) => [...prev, index]);
      }, 800 + index * 1200); // Aparece o primeiro rápido, depois demora 1.2s para cada novo
    });

    return () => timers.forEach(clearTimeout);
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-brand-navy/60 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[85vh] shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-300">
        <div className="px-6 py-5 border-b border-gray-100 flex justify-between items-center bg-brand-navy text-white">
          <div className="flex items-center gap-3">
            <div className="bg-brand-gold/20 p-2 rounded-xl text-brand-gold">
              <GraduationCap size={24} />
            </div>
            <h2 className="text-xl font-bold">Guia de Navegação</h2>
          </div>
          <button 
            onClick={onClose}
            className="text-white/70 hover:text-white bg-white/10 hover:bg-white/20 p-2 rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-6 md:p-8 overflow-y-auto flex flex-col gap-6 text-gray-700 bg-gray-50/50">
          <div className="flex justify-center mb-2">
            <div className="w-16 h-16 rounded-full bg-brand-turquoise/10 flex items-center justify-center text-brand-turquoise">
              <HelpCircle size={32} />
            </div>
          </div>
          
          {PARAGRAPHS.map((text, index) => {
            const isVisible = visibleIndexes.includes(index);
            const lines = text.split('\n');
            
            return (
              <div 
                key={index} 
                className={`transition-all duration-1000 transform ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}
              >
                {lines.map((line, i) => (
                  <p 
                    key={i} 
                    className={`${i === 0 && line.match(/^[0-9]\./) ? 'font-bold text-brand-navy text-lg mb-1' : 'leading-relaxed text-[15px]'} ${line.startsWith('•') ? 'ml-4 mt-1' : ''}`}
                  >
                    {line}
                  </p>
                ))}
              </div>
            );
          })}
        </div>
        
        <div className="p-5 border-t border-gray-100 bg-white flex justify-end">
          <button 
            onClick={onClose}
            className="px-6 py-3 bg-brand-navy text-white font-bold rounded-xl hover:bg-[#0a1a2e] transition-colors"
          >
            Entendi, vamos lá!
          </button>
        </div>
      </div>
    </div>
  );
}
