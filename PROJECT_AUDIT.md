# PROJECT_AUDIT.md — TaskFlow v2

> **Audit date:** 2026-11-23  
> **Last commit:** `a5c6340` — *feat(web): complete frontend migration to v2 monorepo* (Aug 7, 2026)  
> **Work paused:** ~3.5 months ago

---

## 1. Project Overview & Original Goal

### What Is This?

TaskFlow v2 is an **AI-powered Kanban board for team-based project management**. It is a ground-up rewrite of a v1 prototype (still present under [`frontend/`](file:///home/xcaliber/Projects/TaskFlow-v2/frontend) as JSX source), migrated into a production-grade monorepo architecture.

### Target User

Small to mid-size development teams who need a Trello/Linear-style board with:

- Collaborative real-time task management (drag-and-drop Kanban)
- AI-powered task generation (break a project goal into tasks via Google Gemini)
- AI sprint summaries, risk flags, and recommendations
- RBAC-based multi-member boards with roles (Owner, Admin, Editor, Viewer)
- Activity feeds, audit logs, comments, labels, attachments, and notifications

### Core Value Proposition

A self-hostable, open-source Kanban tool that layers **Gemini AI** on top of standard project management — generating tasks from goals, summarizing sprint progress, and surfacing risks automatically.

### Tech Stack

| Layer | Technology | Status |
|---|---|---|
| **Frontend** | React 19 · Vite 8 · TypeScript 5.8 · TailwindCSS v4 · Zustand 5 · Framer Motion · `@dnd-kit` | ✅ Scaffolded + migrated |
| **Backend** | FastAPI · Python 3.12+ · Prisma (`prisma-client-py`) | ✅ Core modules built |
| **Database** | PostgreSQL 16 + pgvector | ⚠️ Schema defined, no migrations run |
| **Real-time** | Socket.IO (`python-socketio`) | ✅ Server skeleton built |
| **AI** | Google Gemini (`google-genai`) | ⚠️ Mock-only (no Gemini calls) |
| **Queue** | BullMQ + Redis | ⚠️ Dependencies declared, no workers implemented |
| **Infra** | Docker Compose (Postgres + Redis), placeholders for K8s/nginx | ⚠️ Minimal |
| **Monorepo** | pnpm 11 workspaces + Turborepo 2 | ✅ Fully configured |

---

## 2. Codebase Map & Architecture

### Directory Tree

```
taskflow-v2/
├── apps/
│   ├── web/                         # React + Vite frontend (apps/web/src/)
│   │   ├── src/
│   │   │   ├── app/                 # App.tsx (router), main.tsx (entry)
│   │   │   ├── features/            # Feature-grouped components
│   │   │   │   ├── ai/              # AIGenerateModal, AISummaryModal
│   │   │   │   ├── auth/            # AuthAside (login/register sidebar art)
│   │   │   │   ├── board/           # KanbanBoard, TaskModal, ActivityFeed, MembersModal, CreateBoardModal
│   │   │   │   ├── command/         # CommandMenu (⌘K palette)
│   │   │   │   └── landing/         # Hero, Features, AISpotlight, KanbanDemo, Footer, etc.
│   │   │   ├── layouts/             # AppLayout, Sidebar, Topbar
│   │   │   ├── pages/               # Dashboard, BoardPage, MyTasks, Calendar, Team, Settings, Login, Register, Landing, NotFound
│   │   │   ├── stores/              # Zustand: authStore, boardStore, boardDetailStore, uiStore
│   │   │   ├── services/            # api.ts (Axios), socket.ts (Socket.IO client)
│   │   │   ├── hooks/               # useWorkspace (aggregate tasks across boards)
│   │   │   ├── routes/              # ProtectedRoute, PublicOnlyRoute
│   │   │   ├── lib/                 # mockData.ts (403 lines of mock data)
│   │   │   └── styles/              # index.css (TailwindCSS v4 + design tokens)
│   │   └── package.json
│   │
│   ├── api/                         # FastAPI backend (apps/api/src/)
│   │   ├── src/
│   │   │   ├── main.py              # FastAPI app, router registration, Socket.IO mount
│   │   │   ├── config/settings.py   # Pydantic Settings (env-based config)
│   │   │   ├── core/
│   │   │   │   ├── database.py      # Prisma async client singleton
│   │   │   │   ├── dependencies.py  # get_current_user, require_board_member, require_board_admin
│   │   │   │   ├── exceptions.py    # AppException hierarchy + global handlers
│   │   │   │   └── security.py      # JWT (access + refresh w/ family rotation), bcrypt hashing
│   │   │   ├── modules/
│   │   │   │   ├── auth/            # ✅ Full CRUD: register, login, refresh, logout, me
│   │   │   │   ├── boards/          # ✅ Full CRUD: list, create, get, update, delete + member management
│   │   │   │   ├── tasks/           # ✅ Full CRUD: list, create, update, move, delete
│   │   │   │   ├── columns/         # ✅ Full CRUD: create, update, delete, reorder
│   │   │   │   ├── comments/        # ✅ Full CRUD: list, create, update, delete (threaded)
│   │   │   │   ├── notifications/   # ✅ List + mark-read (from DB)
│   │   │   │   ├── analytics/       # ✅ Activity feed per board
│   │   │   │   ├── ai/              # ⚠️ MOCK only: generate tasks + sprint summary (hardcoded data)
│   │   │   │   ├── search/          # ❌ Empty __init__.py
│   │   │   │   ├── users/           # ❌ Empty __init__.py
│   │   │   │   ├── audit/           # ❌ Empty __init__.py
│   │   │   │   ├── permissions/     # ❌ Empty __init__.py
│   │   │   │   ├── labels/          # ❌ Empty __init__.py
│   │   │   │   └── attachments/     # ❌ Empty __init__.py
│   │   │   ├── sockets/server.py    # Socket.IO: auth, board:join/leave, emit_to_board helper
│   │   │   ├── workers/             # ❌ Empty (BullMQ worker stubs)
│   │   │   ├── events/              # ❌ Empty (domain event bus)
│   │   │   └── models/              # ❌ Empty
│   │   ├── tests/                   # ❌ Only empty __init__.py
│   │   └── pyproject.toml           # FastAPI + deps (prisma, jose, passlib, socketio, genai, bullmq)
│   │
│   ├── notification-worker/         # ❌ Scaffolded only (empty __init__.py files, pyproject.toml)
│   ├── ai-worker/                   # ❌ Scaffolded only (empty __init__.py)
│   └── scheduler/                   # ❌ Scaffolded only (empty __init__.py)
│
├── packages/                        # Shared monorepo packages (all ✅ populated)
│   ├── types/        (683 LOC)      # 13 TS modules: User, Board, Task, Comment, AI, Notification, etc.
│   ├── constants/    (287 LOC)      # RBAC roles/permissions (60+), priorities, socket events, error codes, limits
│   ├── utils/        (165 LOC)      # cn(), dates, colors, ids
│   ├── validation/   (277 LOC)      # Zod schemas: auth, board, task, comment, label, common
│   ├── ui/           (600 LOC)      # 10 React components: Button, Input, Modal, Avatar, Badge, Skeleton, Spinner, Tooltip, ConfirmDialog, PromptDialog
│   └── config/       (66 LOC)       # getEnvVar(), requireEnvVar()
│
├── prisma/
│   └── schema.prisma                # ✅ 33 models, 714+ lines (comprehensive production schema)
│   └── migrations/                  # ❌ Empty (.gitkeep only — no migrations have been run)
│
├── frontend/                        # 🔒 Legacy v1 code (JSX, React Context) — reference only
├── imports/                         # 📄 Original design docs: schema.dbml, implementation plans, blueprint .docx
├── todos/                           # 📝 Implementation plans and task tracking (6 files)
├── docs/ADR/                        # ❌ Empty (Architecture Decision Records placeholder)
├── infrastructure/                  # ❌ All .gitkeep placeholders (docker/, k8s/, nginx/, scripts/)
│
├── docker-compose.yml               # ✅ PostgreSQL 16 + Redis 7 (dev services)
├── .env.example                     # ✅ All env vars documented
├── .env                             # ⚠️ Committed to repo (contains credentials — see §5)
├── package.json                     # Root monorepo config
├── turbo.json                       # Turborepo pipeline config
├── pnpm-workspace.yaml              # Workspace definition
├── tsconfig.json                    # Strict TS base config
└── README.md                        # ✅ Setup instructions
```

### Data Flow (High-Level)

```
┌─────────────────────────────────────────────────────────┐
│                   React Frontend (Vite)                  │
│  Zustand Stores → Pages/Features → Axios API Client     │
│                           │             │                │
│                  Socket.IO Client    REST calls          │
│                      (realtime)      (/api/v1)           │
└──────────────────────────┼──────────────┼────────────────┘
                           │              │
                    ┌──────▼──────────────▼──────┐
                    │     FastAPI Backend         │
                    │  Socket.IO mount at /ws     │
                    │  Routes under /api/v1       │
                    │                             │
                    │  Modules: auth, boards,     │
                    │  tasks, columns, comments,  │
                    │  notifications, analytics,  │
                    │  ai (mock)                  │
                    │                             │
                    │  Prisma Client (async) ─────┼──► PostgreSQL 16
                    │  Redis (planned) ───────────┼──► Redis 7
                    └─────────────────────────────┘
                              │
                    (not yet wired)
                              │
            ┌─────────────────┼─────────────────┐
            │                 │                 │
     notification-worker  ai-worker        scheduler
       (BullMQ stub)    (RAG stub)       (cron stub)
```

**Current state:** The frontend runs entirely on **mock data** ([`mockData.ts`](file:///home/xcaliber/Projects/TaskFlow-v2/apps/web/src/lib/mockData.ts)). The backend API is functional code but has never been connected to a live database (no Prisma migrations exist). The two halves have not been integrated.

---

## 3. What Is Done (Completed Features)

### ✅ Monorepo Infrastructure
- pnpm workspaces + Turborepo pipeline fully configured ([`turbo.json`](file:///home/xcaliber/Projects/TaskFlow-v2/turbo.json), [`pnpm-workspace.yaml`](file:///home/xcaliber/Projects/TaskFlow-v2/pnpm-workspace.yaml))
- TypeScript strict mode with composite project references — `turbo typecheck` passes 12/12
- ESLint, Prettier, Husky + lint-staged pre-commit hooks
- VS Code workspace settings + extension recommendations

### ✅ Shared Packages (6 packages, ~2,078 LOC total)
- **`@taskflow/types`** — 100+ TypeScript interfaces covering all 33 DB models
- **`@taskflow/constants`** — RBAC with 60+ granular permissions, priorities, socket events, error codes, limits
- **`@taskflow/utils`** — `cn()`, date formatting, color generation, ID generation
- **`@taskflow/validation`** — Zod schemas for auth, boards, tasks, comments, labels
- **`@taskflow/ui`** — 10 React components (Button, Input, Modal, Avatar, Badge, Skeleton, Spinner, Tooltip, ConfirmDialog, PromptDialog)
- **`@taskflow/config`** — Cross-runtime env utilities

### ✅ Prisma Schema ([`prisma/schema.prisma`](file:///home/xcaliber/Projects/TaskFlow-v2/prisma/schema.prisma))
- 33 models, 714+ lines — comprehensive production schema
- Covers: Users, OAuth, RefreshTokens, EmailVerification, Roles, Permissions, Boards, BoardMembers, Columns, Tasks, Subtasks, TaskRecurrence, TaskDependency, TaskVersions, Milestones, Approvals, Labels, TaskLabels, Comments, Mentions, Reactions, Attachments, Notifications, TaskTransitions, Activities, AuditLogs, AIInsights, Embeddings, KnowledgeDocuments, KnowledgeChunks, CustomFields, CustomFieldValues
- Uses `prisma-client-py` (async) targeting PostgreSQL

### ✅ Backend API — Core Modules ([`apps/api/`](file:///home/xcaliber/Projects/TaskFlow-v2/apps/api))
| Module | Routes | Implementation |
|---|---|---|
| **Auth** | `POST /register`, `POST /login`, `POST /refresh`, `GET /me`, `POST /logout`, `POST /logout-all` | Full JWT access+refresh rotation with token family reuse detection; bcrypt password hashing |
| **Boards** | `GET /boards`, `POST /boards`, `GET /boards/:id`, `PATCH /boards/:id`, `DELETE /boards/:id` | Full CRUD with soft-delete, default column creation |
| **Members** | `GET /boards/:id/members`, `POST /boards/:id/members`, `DELETE /boards/:id/members/:uid` | Invite by email, role assignment, owner protection |
| **Tasks** | `GET /boards/:id/tasks`, `POST /boards/:id/tasks`, `PATCH /tasks/:id`, `POST /tasks/:id/move`, `DELETE /tasks/:id` | Full CRUD with filtering, positional ordering, activity logging, transition tracking |
| **Columns** | `POST /boards/:id/columns`, `PATCH /columns/:id`, `DELETE /columns/:id`, `POST /boards/:id/columns/reorder` | Full CRUD with reordering |
| **Comments** | `GET /tasks/:id/comments`, `POST /tasks/:id/comments`, `PATCH /comments/:id`, `DELETE /comments/:id` | Threaded replies, author-only edit/delete |
| **Notifications** | `GET /notifications`, `POST /notifications/:id/read`, `POST /notifications/read-all` | List + mark-read |
| **Analytics** | `GET /boards/:id/activities` | Activity feed per board |
| **AI** | `POST /boards/:id/ai/generate`, `GET /boards/:id/ai/summary` | **Mock data only** — returns hardcoded suggestions |
| **Health** | `GET /api/health` | Basic health check |

- Core infrastructure: Pydantic Settings, Prisma async client, global exception handlers, dependency injection (`get_current_user`, `require_board_member`, `require_board_admin`)
- Socket.IO server: JWT-authenticated connections, board room join/leave, `emit_to_board()` broadcast helper

### ✅ Frontend — Full UI Migration ([`apps/web/`](file:///home/xcaliber/Projects/TaskFlow-v2/apps/web))
| Feature | Status |
|---|---|
| **Landing page** | 8 polished sections: Hero, Features, AISpotlight, HowItWorks, KanbanDemo, FinalCTA, Footer, Navbar |
| **Auth pages** | Login + Register with form validation, AuthAside branding panel |
| **Dashboard** | Stats cards, recent boards, task distribution charts, activity timeline |
| **Kanban Board** | Full `@dnd-kit` drag-and-drop, column management, task cards with priority/due-date badges |
| **Task Modal** | Create/edit tasks with title, description, priority, assignee, due date |
| **My Tasks** | Aggregated task list across all boards |
| **Calendar** | Monthly calendar view with task due dates |
| **Team** | Member list across workspace |
| **Settings** | User profile settings page |
| **Command Menu** | ⌘K command palette |
| **AI Modals** | Generate tasks from goals, sprint summary viewer |
| **Layouts** | Sidebar navigation, Topbar with search/notifications, responsive AppLayout |
| **Route Guards** | ProtectedRoute + PublicOnlyRoute components |

- State management: Zustand stores (auth, boards, boardDetail, ui)
- All pages lazy-loaded with Suspense for code-splitting
- Toast notifications via `react-hot-toast`
- **All running on mock data** — Axios client is set up but stores call `mockData.ts` functions

### ✅ Docker Compose ([`docker-compose.yml`](file:///home/xcaliber/Projects/TaskFlow-v2/docker-compose.yml))
- PostgreSQL 16 (Alpine) with health check
- Redis 7 (Alpine) with health check

### ✅ Documentation
- [`README.md`](file:///home/xcaliber/Projects/TaskFlow-v2/README.md) — Setup instructions, tech stack table, scripts reference
- [`.env.example`](file:///home/xcaliber/Projects/TaskFlow-v2/.env.example) — All env vars documented with descriptions

---

## 4. What Is Pending (Incomplete or In-Progress Work)

### 4.1 Half-Built Features & Empty Modules

| Item | Location | Status |
|---|---|---|
| **Search module** | [`apps/api/src/modules/search/__init__.py`](file:///home/xcaliber/Projects/TaskFlow-v2/apps/api/src/modules/search/__init__.py) | Empty (0 bytes) |
| **Users module** (profile updates, avatar upload) | [`apps/api/src/modules/users/__init__.py`](file:///home/xcaliber/Projects/TaskFlow-v2/apps/api/src/modules/users/__init__.py) | Empty (0 bytes) |
| **Audit module** (audit log queries) | [`apps/api/src/modules/audit/__init__.py`](file:///home/xcaliber/Projects/TaskFlow-v2/apps/api/src/modules/audit/__init__.py) | Empty (0 bytes) |
| **Permissions module** (RBAC enforcement) | [`apps/api/src/modules/permissions/__init__.py`](file:///home/xcaliber/Projects/TaskFlow-v2/apps/api/src/modules/permissions/__init__.py) | Empty (0 bytes) |
| **Labels module** (label CRUD, task labeling) | [`apps/api/src/modules/labels/__init__.py`](file:///home/xcaliber/Projects/TaskFlow-v2/apps/api/src/modules/labels/__init__.py) | Empty (0 bytes) |
| **Attachments module** (file upload/S3) | [`apps/api/src/modules/attachments/__init__.py`](file:///home/xcaliber/Projects/TaskFlow-v2/apps/api/src/modules/attachments/__init__.py) | Empty (0 bytes) |
| **Workers** (BullMQ job processing) | [`apps/api/src/workers/__init__.py`](file:///home/xcaliber/Projects/TaskFlow-v2/apps/api/src/workers/__init__.py) | Empty |
| **Events** (domain event bus) | [`apps/api/src/events/__init__.py`](file:///home/xcaliber/Projects/TaskFlow-v2/apps/api/src/events/__init__.py) | Empty |
| **Models** (Pydantic domain models) | [`apps/api/src/models/__init__.py`](file:///home/xcaliber/Projects/TaskFlow-v2/apps/api/src/models/__init__.py) | Empty |
| **Notification Worker** | [`apps/notification-worker/`](file:///home/xcaliber/Projects/TaskFlow-v2/apps/notification-worker) | Scaffolded only — pyproject.toml + empty `__init__.py` files |
| **AI Worker** (embeddings/RAG) | [`apps/ai-worker/`](file:///home/xcaliber/Projects/TaskFlow-v2/apps/ai-worker) | Scaffolded only — single empty `__init__.py` |
| **Scheduler** (recurring jobs) | [`apps/scheduler/`](file:///home/xcaliber/Projects/TaskFlow-v2/apps/scheduler) | Scaffolded only — single empty `__init__.py` |
| **AI module — real Gemini integration** | [`apps/api/src/modules/ai/router.py`](file:///home/xcaliber/Projects/TaskFlow-v2/apps/api/src/modules/ai/router.py) | Returns hardcoded mock data; `google-genai` is a dependency but never imported/used |
| **Socket.IO broadcasts** | [`apps/api/src/sockets/server.py`](file:///home/xcaliber/Projects/TaskFlow-v2/apps/api/src/sockets/server.py) | `emit_to_board()` exists but is never called from service layer |
| **Frontend ↔ Backend integration** | Stores in [`apps/web/src/stores/`](file:///home/xcaliber/Projects/TaskFlow-v2/apps/web/src/stores) | All stores use mock data functions; no real API calls |
| **Database migrations** | [`prisma/migrations/`](file:///home/xcaliber/Projects/TaskFlow-v2/prisma/migrations) | Only `.gitkeep` — no migration has ever been run |
| **Database seed** | Root `package.json` references `prisma/seed.ts` | File does not exist |
| **Tests** | [`apps/api/tests/`](file:///home/xcaliber/Projects/TaskFlow-v2/apps/api/tests) | Only empty `__init__.py`; no test files anywhere in the repo |
| **CI/CD** | [`.github/workflows/`](file:///home/xcaliber/Projects/TaskFlow-v2/.github/workflows) | Only `.gitkeep` — no pipeline configured |
| **Infrastructure configs** | [`infrastructure/`](file:///home/xcaliber/Projects/TaskFlow-v2/infrastructure) | All subdirectories contain only `.gitkeep` |
| **ADRs** | [`docs/ADR/`](file:///home/xcaliber/Projects/TaskFlow-v2/docs/ADR) | Only `.gitkeep` |

### 4.2 TODO / FIXME / HACK / NOTE Comments

**No TODO/FIXME/HACK/NOTE comments exist in project source code** (excluding vendored dependencies in `node_modules/` and `.venv/`). The codebase is clean of inline markers — all pending work is implicit (empty modules, mock data).

### 4.3 Git History — Where Work Stopped

The repo has **5 commits**, representing a clear 3-phase migration:

| # | Hash | Date | Summary |
|---|---|---|---|
| 1 | `fa28906` | — | Initial commit (GitHub template) |
| 2 | `faad3a8` | — | Initial commit (v1 frontend code) |
| 3 | `bdf2b19` | Jul 22, 2026 | **Phase 1:** Scaffold monorepo foundation — pnpm/Turbo, app skeletons, 6 package stubs, Prisma placeholder, TS/ESLint/Prettier/Husky, design system CSS |
| 4 | `a963966` | Jul 27, 2026 | **Phase 2:** Populate shared packages — 100+ types, RBAC constants, Zod schemas, 10 UI components, utility functions |
| 5 | `a5c6340` | Aug 7, 2026 | **Phase 3:** Complete frontend migration — all v1 JSX → TSX, React Context → Zustand, native DnD → @dnd-kit, mock data services, **plus** full backend API core modules (auth, boards, tasks, columns, comments, notifications, analytics, AI mock, Socket.IO) |

**Work stopped at the end of Phase 3.** The frontend migration is complete (zero TS errors). Backend API modules were written. The critical next step — running `prisma migrate dev` to create the actual database and wiring the frontend to the real API — was never done.

---

## 5. Technical Debt, Bugs & Areas for Improvement

### 🔴 Critical Issues

| Issue | Location | Impact |
|---|---|---|
| **`.env` committed to git with credentials** | [`.env`](file:///home/xcaliber/Projects/TaskFlow-v2/.env) | The root `.env` file is tracked in git and contains what appears to be real credential/token data. The `.gitignore` lists `.env` but the file was committed before the ignore rule took effect. **Must be removed from git history.** |
| **No database migrations** | [`prisma/migrations/`](file:///home/xcaliber/Projects/TaskFlow-v2/prisma/migrations) | The 33-model schema exists but has never been applied. The app cannot run against a real database. |
| **No tests whatsoever** | Entire repo | Zero test files for backend or frontend. No unit, integration, or e2e tests. |
| **No CI/CD pipeline** | [`.github/workflows/`](file:///home/xcaliber/Projects/TaskFlow-v2/.github/workflows) | Only `.gitkeep`. No automated checks run on push/PR. |

### 🟡 Significant Gaps

| Issue | Details |
|---|---|
| **Frontend runs entirely on mock data** | All Zustand stores ([`authStore.ts`](file:///home/xcaliber/Projects/TaskFlow-v2/apps/web/src/stores/authStore.ts), [`boardStore.ts`](file:///home/xcaliber/Projects/TaskFlow-v2/apps/web/src/stores/boardStore.ts), [`boardDetailStore.ts`](file:///home/xcaliber/Projects/TaskFlow-v2/apps/web/src/stores/boardDetailStore.ts)) call functions from [`mockData.ts`](file:///home/xcaliber/Projects/TaskFlow-v2/apps/web/src/lib/mockData.ts) instead of the Axios API client. Auth auto-logs in as "Alex" with a fake token. |
| **AI is fully mocked** | The AI module ([`ai/router.py`](file:///home/xcaliber/Projects/TaskFlow-v2/apps/api/src/modules/ai/router.py)) returns hardcoded suggestions from `_MOCK_TASKS` and `_MOCK_SUMMARY`. `google-genai` is installed but never used. |
| **Socket.IO not integrated with services** | `emit_to_board()` exists in [`server.py`](file:///home/xcaliber/Projects/TaskFlow-v2/apps/api/src/sockets/server.py) but is never called from task/column/comment services — no real-time updates are emitted. |
| **6 empty API modules** | search, users, audit, permissions, labels, attachments — all scaffolded but contain no code. |
| **3 empty worker apps** | notification-worker, ai-worker, scheduler — declared in monorepo but no implementation. |
| **Missing `prisma/seed.ts`** | Referenced in [`package.json`](file:///home/xcaliber/Projects/TaskFlow-v2/package.json) (`"seed": "npx tsx prisma/seed.ts"`) but file does not exist. |
| **Hardcoded JWT secret in settings default** | [`settings.py`](file:///home/xcaliber/Projects/TaskFlow-v2/apps/api/src/config/settings.py) line 17: `jwt_secret: str = "dev-secret-change-in-production-min-32-chars!!"` — acceptable for dev but needs enforcement for production. |
| **API base URL mismatch** | [`api.ts`](file:///home/xcaliber/Projects/TaskFlow-v2/apps/web/src/services/api.ts) defaults to `http://localhost:5050/api` but the API runs on port 8000. The Vite env var `VITE_API_URL` corrects this, but the fallback is wrong. |
| **`docker-compose.yml` DB credentials differ from `.env.example`** | Compose uses `taskflow/taskflow_dev`, while `.env.example` uses `postgres/postgres`. Will cause connection failures if not aligned. |

### 🟢 Code Quality Notes

| Observation | Details |
|---|---|
| **TypeScript is strict** | `strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`, `noPropertyAccessFromIndexSignature` all enabled. Good. |
| **Python code quality** | Ruff configured with comprehensive rules (`E,F,I,N,W,UP,B,SIM,RUF`). mypy strict mode declared. Code is clean. |
| **Good separation of concerns** | Backend follows router → service → database pattern consistently. |
| **Missing rate limiting** | No middleware for API rate limiting — mentioned in the mock AI task suggestions (meta-irony). |
| **No error retry / circuit breaker** | External service calls (future Gemini, Redis, RabbitMQ) have no resilience patterns. |
| **Legacy `frontend/` directory** | The original v1 JSX code is still in the repo. Should be removed or archived now that migration is complete. |

---

## 6. Recommended Next Steps (Action Plan)

### P0 — Immediate: Get It Running

- [ ] **Remove `.env` from git history** — Use `git filter-branch` or `git filter-repo` to purge credentials from history. Rotate any exposed secrets.
- [ ] **Align database credentials** — Make `docker-compose.yml` and `.env.example` use the same Postgres user/password/db name.
- [ ] **Run `docker compose up -d`** — Start PostgreSQL and Redis.
- [ ] **Run `prisma migrate dev`** — Generate and apply the initial migration from the 33-model schema.
- [ ] **Create `prisma/seed.ts`** — Seed default roles (Owner, Admin, Editor, Viewer), permissions, and a test user.
- [ ] **Fix API base URL fallback** — Change `api.ts` default from `localhost:5050` to `localhost:8000`.
- [ ] **Verify backend starts** — Run `pnpm dev:api` and confirm `/api/health` returns `200`.
- [ ] **Verify frontend starts** — Run `pnpm dev:web` and confirm Vite serves on `:5173`.

### P1 — Core: Wire Frontend to Real Backend

- [ ] **Replace mock data in Zustand stores with real API calls** — Update `authStore` (login/register/me via `/api/v1/auth/*`), `boardStore` (fetch boards), `boardDetailStore` (fetch board detail, create/update/delete tasks).
- [ ] **Wire Socket.IO broadcasts** — Call `emit_to_board()` from task, column, and comment services after mutations. Handle events in frontend stores to update UI in real-time.
- [ ] **Integrate real Gemini AI** — Replace mock data in `ai/router.py` with actual `google-genai` API calls for task generation and sprint summaries.
- [ ] **Implement the Users module** — Profile updates, avatar upload, password change.
- [ ] **Implement the Labels module** — CRUD for labels, task-label association.
- [ ] **Implement the Search module** — Full-text search across boards, tasks, and comments.

### P2 — Hardening: Tests, CI/CD, and Infrastructure

- [ ] **Write backend tests** — Use `pytest` + `pytest-asyncio` + `httpx` for API integration tests. Start with auth and board flows.
- [ ] **Write frontend tests** — Add Vitest for unit testing stores and components.
- [ ] **Set up CI/CD** — Create GitHub Actions workflow for lint, typecheck, test, and build on push/PR.
- [ ] **Implement remaining empty modules** — attachments (S3), audit (log queries), permissions (RBAC middleware).
- [ ] **Build worker apps** — Implement notification-worker (email sending via BullMQ), ai-worker (embedding pipeline), scheduler (recurring tasks/reminders).
- [ ] **Add Dockerfiles** — Create production Dockerfiles for API, web, and workers in `infrastructure/docker/`.
- [ ] **Remove legacy `frontend/` directory** — All code has been migrated to `apps/web/`.
- [ ] **Add rate limiting** — Use `slowapi` or similar middleware on the FastAPI app.
- [ ] **Write ADRs** — Document key architectural decisions in `docs/ADR/`.

---

*Generated by codebase audit on 2026-11-23. All claims based on actual files and code in the repository.*
