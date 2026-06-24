# Database — Schema e RLS Policies

## 📊 Schema do Supabase

### Tabela: `auth.users` (gerenciada pelo Supabase)

Criada automaticamente por Supabase Auth.

| Coluna | Tipo | Notas |
|--------|------|-------|
| `id` | `uuid` | Primary key — identificador único |
| `email` | `text` | Email do usuário (único) |
| `encrypted_password` | `text` | Senha criptografada |
| `email_confirmed_at` | `timestamp` | Quando confirmou email |
| `created_at` | `timestamp` | Data de criação |

---

### Tabela: `trajetorias` (seu conteúdo principal)

Armazena os relatos e trajetórias publicadas no Mural.

| Coluna | Tipo | Constraints | Notas |
|--------|------|-------------|-------|
| `id` | `uuid` | PRIMARY KEY | Identificador único |
| `user_id` | `uuid` | FOREIGN KEY → `auth.users(id)` | Quem criou |
| `titulo` | `text` | NOT NULL | Título do relato |
| `conteudo` | `text` | — | Corpo/descrição |
| `imagem_url` | `text` | — | URL no Cloudinary (opcional) |
| `tags` | `text[]` | — | Array de tags para filtro |
| `is_published` | `boolean` | DEFAULT true | Visibilidade |
| `created_at` | `timestamp` | DEFAULT now() | Data de criação |
| `updated_at` | `timestamp` | DEFAULT now() | Última edição |
| `deleted_at` | `timestamp` | — | Soft delete (optional) |

**Índices recomendados:**
```sql
CREATE INDEX idx_trajetorias_user_id ON trajetorias(user_id);
CREATE INDEX idx_trajetorias_created_at ON trajetorias(created_at DESC);
CREATE INDEX idx_trajetorias_is_published ON trajetorias(is_published);
```

---

### Tabela: `profiles` (dados adicionais do usuário)

Armazena informações opcionais do perfil (bio, avatar, etc.).

| Coluna | Tipo | Constraints | Notas |
|--------|------|-------------|-------|
| `id` | `uuid` | PRIMARY KEY, FOREIGN KEY → `auth.users(id)` | Mesmo id do user |
| `full_name` | `text` | — | Nome completo |
| `avatar_url` | `text` | — | Avatar (URL Cloudinary) |
| `bio` | `text` | — | Breve descrição |
| `unidade_escolar` | `text` | — | Escola/unidade (SME) |
| `vinculo_funcional` | `text` | — | Papel (professor, gestor, etc.) |
| `created_at` | `timestamp` | DEFAULT now() | — |
| `updated_at` | `timestamp` | DEFAULT now() | — |

---

## 🔐 Row Level Security (RLS) Policies

### ⚠️ ATIVAÇÃO

Para cada tabela, você **deve ativar RLS**:

```sql
ALTER TABLE trajetorias ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
```

No console Supabase: Table Editor → [Tabela] → "Enable RLS"

---

### Policies para tabela `trajetorias`

#### Policy 1: SELECT (ler trajetórias)

**Nome:** `Users can select their own trajectories`

**Tipo:** SELECT  
**Condição:** `auth.uid() = user_id`

```sql
CREATE POLICY "Users can select their own trajectories"
ON trajetorias
FOR SELECT
USING (auth.uid() = user_id);
```

**O que faz:** Um usuário vê apenas as trajetórias que criou.

---

#### Policy 2: INSERT (criar trajetória)

**Nome:** `Users can insert their own trajectories`

**Tipo:** INSERT  
**Condição:** `auth.uid()::text = user_id::text`

```sql
CREATE POLICY "Users can insert their own trajectories"
ON trajetorias
FOR INSERT
WITH CHECK (auth.uid()::text = user_id::text);
```

**O que faz:** Um usuário só consegue inserir uma linha onde `user_id = seu próprio ID`.

**Por que `::text`:** Garante compatibilidade de tipo (uuid vs texto).

---

#### Policy 3: UPDATE (editar trajetória)

**Nome:** `Users can update their own trajectories`

**Tipo:** UPDATE  
**Condição:** `auth.uid() = user_id`

```sql
CREATE POLICY "Users can update their own trajectories"
ON trajetorias
FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);
```

**O que faz:** Um usuário só consegue editar suas próprias trajetórias.

---

#### Policy 4: DELETE (deletar trajetória)

**Nome:** `Users can delete their own trajectories`

**Tipo:** DELETE  
**Condição:** `auth.uid() = user_id`

```sql
CREATE POLICY "Users can delete their own trajectories"
ON trajetorias
FOR DELETE
USING (auth.uid() = user_id);
```

**O que faz:** Um usuário só consegue deletar suas próprias trajetórias.

---

### Policies para tabela `profiles`

#### Policy 1: SELECT (ler perfil)

**Nome:** `Users can view their own profile`

**Tipo:** SELECT  
**Condição:** `auth.uid() = id`

```sql
CREATE POLICY "Users can view their own profile"
ON profiles
FOR SELECT
USING (auth.uid() = id);
```

---

#### Policy 2: UPDATE (editar perfil)

**Nome:** `Users can update their own profile`

**Tipo:** UPDATE  
**Condição:** `auth.uid() = id`

```sql
CREATE POLICY "Users can update their own profile"
ON profiles
FOR UPDATE
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);
```

---

#### Policy 3: INSERT (criar perfil)

**Nome:** `Users can insert their own profile`

**Tipo:** INSERT  
**Condição:** `auth.uid()::text = id::text`

```sql
CREATE POLICY "Users can insert their own profile"
ON profiles
FOR INSERT
WITH CHECK (auth.uid()::text = id::text);
```

---

## 🧪 Testando RLS

### No console Supabase

1. Vá para **SQL Editor**
2. Cole:

```sql
-- Teste 1: Como usuário autenticado, vê seus dados?
SELECT * FROM trajetorias;

-- Teste 2: Tenta ver dados de outro usuário?
SELECT * FROM trajetorias 
WHERE user_id = 'outro-uuid-qualquer';
```

### No seu app React

```jsx
import { useEffect, useState } from 'react';
import { supabase } from '@/services/supabase';

export function TestRLS() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function test() {
      try {
        const { data, error } = await supabase
          .from('trajetorias')
          .select('*');
        
        if (error) setError(error.message);
        setData(data);
      } catch (err) {
        setError(err.message);
      }
    }
    test();
  }, []);

  return (
    <div>
      {error && <p style={{ color: 'red' }}>❌ Erro: {error}</p>}
      {data && <p style={{ color: 'green' }}>✓ Dados carregados: {data.length} linhas</p>}
    </div>
  );
}
```

---

## 🔄 Fluxo de dados (com RLS)

```
Usuário A (id: "uuid-111") tenta ler
    ↓
App: SELECT * FROM trajetorias
    ↓
Supabase verifica RLS Policy:
    "auth.uid() = user_id?"
    ↓
    Resultado: 111 = 111? SIM ✓
    ↓
Retorna apenas trajetórias onde user_id = 111
```

```
Usuário A tenta ler trajetória de Usuário B (id: "uuid-222")
    ↓
App: SELECT * FROM trajetorias WHERE user_id = 'uuid-222'
    ↓
Supabase verifica RLS Policy:
    "auth.uid() = user_id?"
    ↓
    Resultado: 111 = 222? NÃO ✗
    ↓
Bloqueia — retorna erro "row level security"
```

---

## ⚙️ Resets e migrações

### Se precisar começar do zero (dev apenas)

```sql
-- Atenção: DELETA TODOS OS DADOS!
DROP TABLE IF EXISTS trajetorias CASCADE;
DROP TABLE IF EXISTS profiles CASCADE;

-- Recriar:
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMP DEFAULT now()
);

CREATE TABLE trajetorias (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  titulo TEXT NOT NULL,
  conteudo TEXT,
  imagem_url TEXT,
  created_at TIMESTAMP DEFAULT now(),
  updated_at TIMESTAMP DEFAULT now()
);

-- Ativar RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE trajetorias ENABLE ROW LEVEL SECURITY;

-- Recriar policies...
```

---

## 📝 Boas práticas

✅ **FAÇA:**
- Ative RLS em TODAS as tabelas
- Teste as policies em desenvolvimento
- Use condições simples e diretas (`auth.uid() = user_id`)
- Documente as policies (este arquivo)

❌ **NUNCA:**
- Deixe tabelas sem RLS ("parece que está aberta só aqui")
- Crie policies muito complexas (faz perder performance)
- Confie só na lógica do frontend (RLS é o segundo firewall)
- Exponha `SERVICE_ROLE` key no código

---

**Última atualização:** Junho 2026  
**Versão do Schema:** 1.0
