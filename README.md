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
```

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
