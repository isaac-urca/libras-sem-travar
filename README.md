# Libras Sem Travar · Desafio 7 Dias

PWA mobile-first para praticar LIBRAS em **5 minutos por dia**. Esta etapa entrega apenas o
**design system**, o **shell de layout** e as **telas placeholder navegáveis** — sem autenticação,
banco de dados, player real ou pagamentos.

## Stack

- **React 18 + TypeScript** (strict)
- **Vite 5**
- **Tailwind CSS 3** (design tokens centralizados em `tailwind.config.ts`)
- **React Router 6** (`createBrowserRouter`)
- **Lucide React** (ícones)

## Como rodar

```bash
npm install
npm run dev
```

Abra `http://localhost:5173` (o servidor escuta em `0.0.0.0` para testar no celular na mesma rede).

Outros scripts:

```bash
npm run typecheck   # só valida o TypeScript
npm run build       # tsc -b + vite build
npm run preview     # serve o build de produção
npm run server      # API standalone (auth + app + admin) na porta 8787
```

## Contas de teste (produção / demonstração)

O seed `server/demo-seed.mjs` cria **1 administrador + 10 alunos** reais (login por senha
funciona) com progresso, plano e anotações diferentes — ideal para testar o app e o painel
`/admin` em produção.

```bash
npm run seed:demo          # cria/atualiza as 11 contas (idempotente)
npm run seed:demo:json     # imprime as credenciais em JSON
```

| Papel | E-mail | Senha |
| ----- | ------ | ----- |
| Admin | `admin@demo.librasemtravar.app` | `admin123` |
| Aluno 01 | `ana@demo.librasemtravar.app` | `aluno1234` |
| Aluno 02 | `bruno@demo.librasemtravar.app` | `aluno1234` |
| Aluno 03 | `carla@demo.librasemtravar.app` | `aluno1234` |
| Aluno 04 | `diego@demo.librasemtravar.app` | `aluno1234` |
| Aluno 05 | `elisa@demo.librasemtravar.app` | `aluno1234` |
| Aluno 06 | `felipe@demo.librasemtravar.app` | `aluno1234` |
| Aluno 07 | `gabi@demo.librasemtravar.app` | `aluno1234` |
| Aluno 08 | `heitor@demo.librasemtravar.app` | `aluno1234` |
| Aluno 09 | `isabel@demo.librasemtravar.app` | `aluno1234` |
| Aluno 10 | `joao@demo.librasemtravar.app` | `aluno1234` |

Personalização por variáveis de ambiente (antes de rodar o seed):

| Variável | Padrão | Efeito |
| -------- | ------ | ------ |
| `DEMO_PASSWORD` | `aluno1234` | Senha dos 10 alunos |
| `DEMO_ADMIN_PASSWORD` | `admin123` | Senha do admin |
| `DEMO_EMAIL_DOMAIN` | `demo.librasemtravar.app` | Domínio dos e-mails |
| `DEMO_RESEED` | — | `force` recria sessões e mensagens de IA |
| `DEMO_SEED` | — | `skip` desliga o seed automático no boot |

Detalhes:

- **Idempotente**: ids determinísticos com prefixo `demo-`; rodar de novo atualiza em vez de duplicar.
- **Sem e-mails reais**: o domínio padrão (`demo.librasemtravar.app`) não é usado pelo projeto —
  troque por um domínio seu se quiser testar recuperação de senha.
- **Seed automático no boot** (opcional): defina `DEMO_SEED=1` no ambiente de produção. Se o banco
  já tiver usuários demo, nada é recriado; `DEMO_SEED=skip` força o desligamento.
- **Antes de ir ao ar de verdade**: apague as contas demo
  (`DELETE FROM users WHERE id LIKE 'demo-%';`) ou defina `DEMO_SEED=skip`.

## Rotas

| Rota           | Tela                                               |
| -------------- | -------------------------------------------------- |
| `/`            | Jornada: boas-vindas, missão de hoje e trilha 7 dias |
| `/missao/:id`  | Visualizador de missão (player placeholder)        |
| `/revisao`     | Biblioteca de sinais com busca                      |
| `/progresso`   | Métricas e timeline dos 7 marcos                    |
| `/perfil`      | Perfil do aluno, tema e links institucionais        |
| `*`            | 404 amigável                                        |

## Estrutura

```
src/
├─ components/
│  ├─ layout/        # AppShell, TopBar, BottomNav
│  ├─ ui/            # Button, Card, Badge, ProgressBar, EmptyState
│  └─ mission-card.tsx
├─ contexts/         # ThemeProvider (dark/light persistido)
├─ data/             # MISSIONS, progresso e sinais mockados
├─ lib/              # cn() (clsx + tailwind-merge)
├─ pages/            # Home, Mission, Review, Progress, Profile, NotFound
├─ App.tsx           # rotas
├─ index.css         # tokens CSS + base + utilitários
└─ main.tsx
```

## Design tokens

Tudo em `tailwind.config.ts` + variáveis CSS em `src/index.css`:

- **Primária**: `primary` `#0D9488`, `primary-dark` `#0F766E`, `primary-light` `#CCFBF1`
- **Destaque**: `accent` `#F59E0B`, `accent-hover` `#D97706`, `accent-subtle` `#FEF3C7`
- **Semânticas**: `success` `#10B981`, `pending` `#94A3B8`
- **Superfícies/texto**: `surface`, `surface-card`, `surface-muted`, `content`, `content-muted`, `line`
- **Tipografia**: `text-mission`, `text-signal`, `text-guidance`, `text-label`
- **Raios**: `rounded-2xl` (cards/mídia), `rounded-xl` (botões/inputs)
- **Toque**: `h-touch` = `2.75rem` (44px mínimo)

O tema escuro usa `darkMode: "class"` e é aplicado antes do primeiro paint para evitar flicker.
