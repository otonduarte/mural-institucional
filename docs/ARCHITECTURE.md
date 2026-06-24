# Arquitetura do Mural de Trajetórias

## 📐 Visão geral

O Mural de Trajetórias é uma aplicação **client-server** onde:

- **Frontend (cliente)**: Next.js renderiza a interface no navegador
- **Backend (servidor)**: Supabase gerencia banco de dados, autenticação e segurança
- **Armazenamento**: Cloudinary armazena imagens e mídia
- **Deploy**: Vercel hospeda o frontend com auto-deploy

## 🔄 Fluxo de dados

### 1. Usuário faz login

```
Usuário digita credenciais
    ↓
Frontend envia para Supabase Auth
    ↓
Supabase valida email/senha
    ↓
Supabase retorna JWT token
    ↓
Frontend salva token (localStorage)
```

### 2. Usuário abre Feed (lista de trajetórias)

```
App carrega → useEffect() chamado
    ↓
React executa: supabase.from("trajetorias").select("*")
    ↓
Frontend inclui JWT token (via Supabase client)
    ↓
Supabase recebe requisição
    ↓
RLS Policy valida: "É este user_id?"
    ↓
Se sim → retorna dados do usuário
Se não → retorna erro (permission denied)
    ↓
Frontend renderiza trajetórias na tela
```

### 3. Usuário cria nova trajetória (com imagem)

```
Usuário clica "Nova trajetória"
    ↓
Preenche título, conteúdo, seleciona imagem
    ↓
JavaScript: Upload imagem para Cloudinary
    ↓
Cloudinary retorna URL pública
    ↓
Frontend envia: { titulo, conteudo, imagem_url, user_id }
    ↓
Supabase insere na tabela "trajetorias"
    ↓
RLS Policy valida: user_id = auth.uid()
    ↓
Inserção sucede → trajetória aparece no Feed
```

## 🏗️ Componentes principais

### Estrutura de pastas em `src/`

```
src/
├── components/              # Componentes React reutilizáveis
│   ├── Header.jsx          # Cabeçalho com logo e menu
│   ├── TrajectoryCard.jsx  # Card individual de trajetória
│   ├── TrajectoryForm.jsx  # Formulário de criação/edição
│   ├── ImageUpload.jsx     # Upload para Cloudinary
│   └── Footer.jsx          # Rodapé com links
│
├── pages/ (ou app/)        # Páginas Next.js
│   ├── index.jsx           # Home / Feed principal
│   ├── [id].jsx            # Detalhe de uma trajetória
│   ├── profile.jsx         # Perfil do usuário
│   └── admin/              # Área administrativa (opcional)
│
├── services/               # Funções de integração
│   ├── supabase.js        # Inicializa Supabase client
│   ├── auth.js            # Funções de login/logout
│   ├── trajectories.js    # CRUD de trajetórias
│   └── cloudinary.js      # Upload de imagens
│
├── hooks/                  # React Hooks customizados
│   ├── useAuth.js         # Hook para autenticação
│   ├── useTrajectories.js # Hook para listar trajetórias
│   └── useUser.js         # Hook para dados do usuário
│
├── utils/                  # Funções auxiliares
│   ├── validators.js      # Validação de formulários
│   └── helpers.js         # Funções genéricas
│
├── styles/                 # Estilos globais
│   ├── globals.css
│   └── variables.css
│
└── app.jsx (ou _app.js)   # Componente raiz
```

## 🔐 Fluxo de segurança

### Autenticação

1. **Supabase Auth** gerencia credenciais
2. **JWT Token** armazenado no cliente (localStorage)
3. **Token enviado** em cada requisição (header)
4. **Supabase valida** token antes de responder

### Autorização (RLS)

1. Cada tabela tem **RLS ativado**
2. Cada linha tem um **user_id** (quem criou)
3. **Policy SELECT** bloqueia: `auth.uid() = user_id`
   - Usuário A não consegue ler dados de Usuário B
4. **Policy INSERT** valida: `auth.uid()::text = user_id::text`
   - Usuário só consegue criar linha com seu próprio user_id
5. **Policy UPDATE** e **DELETE**: idem

### Chaves de acesso

```
┌─────────────────────────────────────────┐
│         SUPABASE                        │
│                                         │
│  ANON_KEY (pública)                     │
│  ↑                                      │
│  └─ Vai no código React (Next.js)      │
│     Respeitada por RLS                  │
│                                         │
│  SERVICE_ROLE (secreta)                 │
│  ↑                                      │
│  └─ Nunca no frontend                  │
│     Só em backend/funções seguras       │
│     Ignora RLS (acesso total)           │
└─────────────────────────────────────────┘
```

## 🔌 Integrações

### Supabase

- **Database**: PostgreSQL gerenciado
- **Auth**: Login com email/senha
- **Realtime**: Atualização em tempo real (opcional)
- **Storage**: Backup de arquivos (não usado aqui)

### Cloudinary

- Upload de imagens diretamente do navegador
- Transformações (resize, compress)
- CDN global para entrega rápida

### Vercel

- Build automático ao fazer push em `main`
- Environment variables injetadas
- Logs e monitoramento

## 📊 Estados da aplicação

### User States

```jsx
// Não autenticado
auth = null

// Autenticado
auth = {
  user: { id: "uuid", email: "user@example.com" },
  session: { access_token: "jwt..." }
}
```

### Trajectories States

```jsx
// Carregando
trajectories = []
isLoading = true

// Carregado
trajectories = [
  { id: "uuid", user_id: "uuid", titulo: "Meu relato", ... },
  ...
]
isLoading = false

// Erro
error = "Erro ao carregar trajetórias"
```

## 🔄 Ciclo de vida (exemplo: criar trajetória)

```
1. Usuário clica "Nova trajetória"
   ↓
2. Modal/página de formulário abre
   ↓
3. Usuário preenche campos + seleciona imagem
   ↓
4. Clica "Publicar"
   ↓
5. Frontend valida (título não vazio, etc.)
   ↓
6. Se imagem: Upload para Cloudinary → recebe URL
   ↓
7. Frontend chama: supabase.from("trajetorias").insert({
     user_id: auth.user.id,
     titulo: "...",
     conteudo: "...",
     imagem_url: "https://cloudinary.com/..."
   })
   ↓
8. Supabase RLS Policy valida:
   - auth.uid() = user_id? SIM ✓
   ↓
9. Inserção sucede na tabela
   ↓
10. Frontend recarrega Feed
   ↓
11. Nova trajetória aparece na lista
```

## 💡 Decisões de design

### Por que RLS em vez de lógica no React?

**Resposta:** RLS protege no servidor. Se alguém contornar o React (ex: requisição direta via API), ainda fica protegido.

### Por que ANON_KEY no frontend?

**Resposta:** É pública, design intencional do Supabase. RLS faz a proteção, não a chave.

### Por que Cloudinary?

**Resposta:** Storage direto em Supabase é mais lento. Cloudinary oferece CDN global, transformações e mais flexibilidade.

### Por que Vercel?

**Resposta:** Integração nativa com Next.js, auto-deploy, and bom suporte a environment variables.

## 🚀 Performance

- **Code splitting**: Next.js faz automaticamente
- **Image optimization**: Next/Image component
- **Lazy loading**: Componentes carregados sob demanda
- **Caching**: Supabase/Cloudinary cacheiam respostas

---

**Última atualização:** Junho 2026
