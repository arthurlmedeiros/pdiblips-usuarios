# Usuários — PDI Blips

## Visão Geral

Módulo de gestão de usuários e roles. Permite ao `admin_geral` criar novos usuários no sistema e atribuir roles. A criação de usuários utiliza uma Edge Function Deno para evitar quebrar a sessão do administrador.

---

## Arquivos

| Arquivo | Descrição |
|---------|-----------|
| `src/pages/Usuarios.tsx` | Página principal — lista usuários cadastrados com roles e ações |
| `src/hooks/useUsuarios.ts` | Leitura de `pdi_profiles` + `pdi_roles` e invocação da Edge Function |
| `supabase/functions/create-user/index.ts` | Edge Function Deno para criar usuário com service role |

---

## Contexto Técnico

### Tabelas Envolvidas

| Tabela | Descrição |
|--------|-----------|
| `pdi_profiles` | Perfil de usuário sincronizado com `auth.users` — campos: `id` (= auth uid), `nome`, `email`, `avatar_url` |
| `pdi_roles` | Roles por usuário — campos: `user_id`, `role` (enum `pdi_role`) |

### Enum de Roles

```ts
type pdi_role = 'admin_geral' | 'admin_ceo' | 'admin_diretor' | 'gerente'
```

### Por que Edge Function?

A criação de usuário via `supabase.auth.admin.createUser()` requer a **service role key** (chave secreta). Se chamada diretamente no cliente, exporia a chave no frontend.

Além disso, chamar `auth.signUp()` do cliente **substitui a sessão atual** do administrador, forçando logout.

A Edge Function resolve ambos os problemas:
- Executa com service role no servidor (Deno runtime no Supabase)
- Não afeta a sessão do administrador no cliente

### Edge Function: `create-user`

```ts
// supabase/functions/create-user/index.ts
// Recebe: { email, password, nome, role }
// Executa: supabaseAdmin.auth.admin.createUser(...)
// Retorna: { user } ou { error }
```

Invocação no cliente:
```ts
const { data, error } = await supabase.functions.invoke('create-user', {
  body: { email, password, nome, role }
})
```

A função também insere o `pdi_profile` e o `pdi_role` inicial do novo usuário.

### Acesso

Rota `/app/usuarios` restrita a `admin_geral`. Ocultar no sidebar e bloquear via `ProtectedRoute` para outros roles.

---

## Imports

```ts
import { useUsuarios } from '@usuarios/hooks/useUsuarios'
```

---

## Restrições

1. **Nunca usar `auth.admin.*` no cliente** — sempre via Edge Function com service role
2. **Acesso exclusivo `admin_geral`** — validar tanto na UI quanto via RLS/Edge Function
3. **Trigger automático**: o banco tem trigger que cria `pdi_profile` e role `gerente` no signup — a Edge Function não deve duplicar essa lógica se o trigger já existir; verificar antes de inserir manualmente
4. **Sem auto-remoção**: `admin_geral` não pode remover a si mesmo nem rebaixar seu próprio role

---

## Modo Standalone vs Delegado

**Standalone**: clonar para trabalhar na gestão de usuários e Edge Function de criação. Requer configuração do `SUPABASE_SERVICE_ROLE_KEY` no painel de Edge Functions do Supabase.

**Delegado**: o orquestrador injeta este módulo ao coordenar tarefas que envolvam provisionamento de acesso junto com criação de colaboradores (organograma).
