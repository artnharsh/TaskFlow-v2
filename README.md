# TaskFlow v2

> AI-powered Kanban board for team-based project management

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 19 · Vite 8 · TypeScript · TailwindCSS v4 · Zustand · Framer Motion |
| **Backend** | FastAPI · Python 3.12+ · Prisma (prisma-client-py) |
| **Database** | PostgreSQL 16 + pgvector |
| **Real-time** | Socket.IO (python-socketio) |
| **AI** | Google Gemini (google-genai) |
| **Queue** | BullMQ + Redis |
| **Monorepo** | pnpm workspaces + Turborepo |

## Project Structure

```
taskflow-v2/
├── apps/
│   ├── web/                    # React + Vite Frontend
│   ├── api/                    # FastAPI Backend
│   ├── notification-worker/    # BullMQ notification consumer
│   ├── ai-worker/              # Embedding & RAG pipeline
│   └── scheduler/              # Recurring job scheduler
├── packages/
│   ├── ui/                     # Shared React component library
│   ├── types/                  # Shared TypeScript types
│   ├── constants/              # Shared constants
│   ├── config/                 # Env config utilities
│   ├── utils/                  # Shared utility functions
│   └── validation/             # Zod validation schemas
├── prisma/                     # Shared Prisma schema
├── infrastructure/             # Docker, K8s, nginx, scripts
└── docs/                       # Documentation
```

## Getting Started

### Prerequisites

- Node.js ≥ 20
- pnpm ≥ 9
- Python ≥ 3.12
- uv (Python package manager)
- PostgreSQL 16
- Redis 7

### Setup

```bash
# Clone & install JS/TS dependencies
pnpm install

# Set up Python API
cd apps/api && uv sync && cd ../..

# Copy environment variables
cp .env.example .env

# Start development
pnpm dev:web    # Frontend on :5173
pnpm dev:api    # Backend on :8000
```

## Scripts

| Command | Description |
|---|---|
| `pnpm dev` | Start all dev servers |
| `pnpm dev:web` | Start frontend only |
| `pnpm dev:api` | Start FastAPI backend |
| `pnpm build` | Build all packages |
| `pnpm lint` | Lint all packages |
| `pnpm typecheck` | Type-check all TS packages |
| `pnpm db:migrate` | Run Prisma migrations |
| `pnpm db:studio` | Open Prisma Studio |

## License

MIT