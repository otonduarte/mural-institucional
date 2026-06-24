# Mural de Trajetórias

Ferramenta colaborativa para o **Programa PRESENÇA** da Secretaria Municipal de Educação do Rio de Janeiro (SME-RIO).

## 🎯 O que é

O Mural de Trajetórias é uma plataforma onde participantes do Programa PRESENÇA podem registrar, compartilhar e colaborar em relatos e materiais relacionados ao programa educacional. Um espaço de memória coletiva e desenvolvimento comunitário.

## 🛠️ Stack Tecnológico

- **Frontend**: Next.js 14 + React 18 + Tailwind CSS
- **Backend / Banco de dados**: Supabase (PostgreSQL + Authentication)
- **Hospedagem**: Vercel
- **Armazenamento de mídia**: Cloudinary
- **Autenticação**: Supabase Auth
- **Versionamento**: Git + GitHub

## 📦 Pré-requisitos

- Node.js 18+
- npm ou yarn
- Git
- Conta Supabase (com projeto criado)
- Chaves de acesso: Supabase ANON_KEY, URL, Cloudinary

## 🚀 Início rápido

### 1. Clone o repositório

```bash
git clone https://github.com/[sua-org]/mural-presenca.git
cd mural-presenca
```

### 2. Instale as dependências

```bash
npm install
```

### 3. Configure as variáveis de ambiente

```bash
cp .env.example .env.local
```

Abra `.env.local` e preencha com suas chaves reais:

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=seu_anon_key_aqui
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=seu_cloud_name
NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET=seu_upload_preset
```

### 4. Inicie o servidor de desenvolvimento

```bash
npm run dev
```

Acesse [http://localhost:3000](http://localhost:3000)

## 📁 Estrutura do Projeto

```
mural-presenca/
├── public/              # Imagens públicas, favicon
├── src/
│   ├── components/      # Componentes React reutilizáveis
│   │   ├── Header.jsx
│   │   ├── TrajectoryCard.jsx
│   │   └── ...
│   ├── pages/           # Páginas da aplicação
│   │   ├── index.jsx    # Home / Feed
│   │   ├── [id].jsx     # Detalhe da trajetória
│   │   └── ...
│   ├── services/        # Integrações (Supabase, Cloudinary)
│   │   └── supabase.js
│   ├── utils/           # Funções auxiliares
│   ├── styles/          # Estilos globais
│   ├── hooks/           # React Hooks customizados
│   └── app.jsx          # Componente raiz
├── docs/                # Documentação técnica
│   ├── ARCHITECTURE.md
│   └── DATABASE.md
├── .env.example         # Template de variáveis
├── .gitignore           # Arquivos ignorados pelo Git
├── package.json
├── next.config.js
└── README.md            # Este arquivo
```

## 🔒 Segurança

### Princípios aplicados

- **RLS (Row Level Security)**: Ativado em todas as tabelas do Supabase — cada usuário vê apenas seus próprios dados.
- **Variáveis de ambiente**: Chaves sensíveis nunca são commitadas (`.gitignore` protege `.env.local`).
- **ANON_KEY vs SERVICE_ROLE**: Frontend usa apenas `NEXT_PUBLIC_SUPABASE_ANON_KEY` (pública). `SERVICE_ROLE` fica protegida no backend.
- **HTTPS**: Comunicação criptografada com Supabase e Cloudinary.
- **2FA**: Recomendado em contas administrativas.

Veja `docs/ARCHITECTURE.md` e `docs/DATABASE.md` para detalhes técnicos.

## 📝 Conformidade

Este projeto segue:

- **LGPD** (Lei Geral de Proteção de Dados) — Política de Privacidade publicada no app.
- **Acessibilidade**: WCAG 2.1 (quando possível).
- **Padrões de órgão público**: Rastreabilidade de mudanças via Git.

## 🔄 Como contribuir

1. Crie uma branch para sua feature:
   ```bash
   git checkout -b feature/minha-feature
   ```

2. Faça alterações e teste localmente:
   ```bash
   npm run dev
   ```

3. Commit com mensagem clara:
   ```bash
   git commit -m "Adiciona componente de trajetória com validação"
   ```

4. Push para a branch:
   ```bash
   git push origin feature/minha-feature
   ```

5. Abra um Pull Request no GitHub.

### Commits

Escreva mensagens descritivas:

- ✅ `"Ativa RLS no Supabase para tabela trajetorias"`
- ✅ `"Corrige erro ao deletar trajetória em mobile"`
- ✅ `"Adiciona integração com Cloudinary para upload"`
- ❌ `"fix"` ou `"update"` (evite)

## 📚 Documentação técnica

- **`docs/ARCHITECTURE.md`**: Fluxo de dados, componentes principais, decisões de design.
- **`docs/DATABASE.md`**: Schema do Supabase, RLS policies, estrutura de tabelas.

Leia antes de fazer mudanças estruturais.

## 🚢 Deploy

O projeto está conectado à **Vercel** com auto-deploy:

1. Faça push para a branch `main`
2. Vercel detecta automaticamente
3. Executa build e publica em poucos minutos
4. Acesse em `https://mural-presenca-confirmada.vercel.app`

Para configurações específicas, veja `vercel.json` ou painel da Vercel.

## 🐛 Relatar bugs

Abra uma **Issue** no GitHub com:

- Descrição clara do problema
- Passos para reproduzir
- Screenshots (se aplicável)
- Seu ambiente (navegador, OS, etc.)

## 📞 Contato

**Programa PRESENÇA:**  
Email: [inserir-email-sme-rio]

**Questões técnicas:**  
Abra uma Issue no GitHub ou contate o time técnico.

---

## 📜 Licença

Este projeto é disponibilizado sob a licença [MIT / Inserir licença] — consulte o arquivo `LICENSE` para detalhes.

---

**Última atualização:** Junho 2026  
**Versão:** 1.0.0  
**Mantido por:** SME-RIO
