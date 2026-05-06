# Stride — team task manager

A clean, Linear-inspired team task manager: projects, members with per-project
roles, tasks with priorities and due dates, and a kanban board with
drag-and-drop status changes.

| Layer | Stack |
|---|---|
| Backend | FastAPI · SQLAlchemy 2 (async) · PostgreSQL · Alembic · Poetry |
| Frontend | Next.js 15 (App Router) · TypeScript · Tailwind CSS · `@dnd-kit` |
| Auth | JWT (HS256, Bearer in `Authorization` header) |

## Features

- Email + password auth (signup, login, JWT)
- Projects with **per-project role** (admin / member)
- **Invitations**: admin invites by email → invitee sees it on their dashboard → accepts → becomes a member
- Tasks with `status`, `priority`, `assignee`, `due_date`
- **Kanban board** with drag-and-drop between columns and within a column (Linear-style)
- Sidebar shows the current project and your role on it (Admin / Member)
- Dashboard with open / overdue / by-status counts

## Permission model (per project)

| Action | Admin | Member |
|---|:-:|:-:|
| Create project | ✅ (becomes admin automatically) | ✅ (becomes admin of *their* project) |
| Edit / delete project | ✅ owner only for delete | ❌ |
| Send invitation, change roles, remove members | ✅ | ❌ |
| Create / edit / delete *any* task | ✅ | ❌ |
| Update **status / position** of tasks assigned to them (drag-drop) | ✅ | ✅ |
| View board, comment | ✅ | ✅ |

The project creator is automatically the admin AND owner. Owner cannot be
demoted or removed by other admins.

---

## Prerequisites

- **Python 3.11+**
- **Poetry 1.8+** — install with `pipx install poetry` or `brew install poetry`
- **Node 20+** and **npm**
- **PostgreSQL 14+** (locally or any hosted provider)

---

## 1. Set up PostgreSQL

For local development on macOS:

```bash
brew install postgresql@16
brew services start postgresql@16

createdb stride
psql -d stride -c "CREATE ROLE postgres WITH LOGIN SUPERUSER PASSWORD 'postgres';"
```

Verify:

```bash
psql -U postgres -d stride -c "\dt"
```

If your local Postgres user is different from `postgres:postgres`, edit
`backend/.env` → `DATABASE_URL` to match (e.g.
`postgresql+asyncpg://postgres@localhost:5432/stride`).

---

## 2. Backend

```bash
cd backend
./dev_start.sh
```

That script does the following:

1. Verifies Postgres is listening on `:5432`.
2. Runs `poetry install` (idempotent).
3. Runs `./migration.sh`, which applies any pending Alembic migrations.
4. Starts `uvicorn app.main:app --reload --port 8000`.

API docs (only when `ENVIRONMENT=local`): http://localhost:8000/docs

### Stop / restart

```bash
./dev_stop.sh    # kills whatever is listening on :8000
./dev_start.sh   # restart
```

### Manual commands

```bash
cd backend
poetry install
poetry run alembic upgrade head
poetry run uvicorn app.main:app --reload --port 8000
```

### Migrations

After changing a model in `app/models.py`:

```bash
poetry run alembic revision --autogenerate -m "describe change"
./migration.sh
```

Migration files use the `<12-char-hex>_<snake_case_description>.py` convention.

### Environment variables

All env vars are declared in `app/core/config.py` (via `pydantic-settings`).
Nothing reads `os.environ` directly — add a new var to `Settings` once and
it's available everywhere as `settings.YOUR_VAR`.

`backend/.env` defaults:

```
ENVIRONMENT=local
DATABASE_URL=postgresql+asyncpg://postgres:postgres@localhost:5432/stride
SECRET_KEY=<random>
ACCESS_TOKEN_EXPIRE_MINUTES=10080
FRONTEND_ORIGIN=http://localhost:3000
```

> The app accepts plain `postgresql://` and `postgres://` URLs and rewrites
> them to `postgresql+asyncpg://` automatically — handy when a hosted provider
> hands you a connection string in either format.

---

## 3. Frontend

In a **second terminal**:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:3000.

`.env.local` is committed with `NEXT_PUBLIC_API_URL=http://localhost:8000`.
Point this at your backend URL when deploying.

---

## 4. End-to-end smoke test

Open **two browser windows / profiles** so you can sign in as two different users.

1. **User A** — sign up at http://localhost:3000/signup → create a project → kanban board opens.
2. **User B** — sign up in the second window.
3. **User A** → open the project → **Members** → type B's email → **Send invitation**.
4. **User B** → reload dashboard → **Pending invitations** card appears → **Accept**.
5. The project shows up in B's projects list. Click it.
6. **User A** drags a card into another column → it moves.
7. **User A** assigns a card to **B**, then **B** drags that card → status updates.
8. **User B** tries to drag a card *not* assigned to them → backend rejects with 403.

---

## Deployment

Stride is a vanilla two-service app (FastAPI + Next.js) plus a Postgres
database — it'll run on any host that supports Python and Node.

### Backend

- **Build**: `poetry install --no-root` (Poetry 1.8+ required for `package-mode = false`)
- **Start**: `alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- **Required env**:
  - `DATABASE_URL` — Postgres connection string (any of `postgresql://`, `postgres://`, or `postgresql+asyncpg://`)
  - `SECRET_KEY` — long random string for JWT signing
  - `ENVIRONMENT=prod` — disables `/docs` and tightens pool sizes
  - `FRONTEND_ORIGIN` — your frontend's origin, e.g. `https://stride.example.com` (used for CORS)
  - `ACCESS_TOKEN_EXPIRE_MINUTES=10080` — optional, defaults to 7 days

### Frontend

- **Build**: `npm ci && npm run build`
- **Start**: `npm run start -- --port $PORT --hostname 0.0.0.0`
- **Required env (build-time, since `NEXT_PUBLIC_*` is baked into the bundle)**:
  - `NEXT_PUBLIC_API_URL` — your backend's public URL, e.g. `https://api.stride.example.com`

### Database

Provision a Postgres instance, set `DATABASE_URL` on the backend, and the
startup command above will run migrations automatically. Migrations are
idempotent — `alembic upgrade head` is safe to run on every deploy.

---

## Project layout

```
stride/
├── backend/                              # FastAPI app
│   ├── app/
│   │   ├── main.py                       # FastAPI + lifespan + CORS + global exception handler
│   │   ├── models.py                     # ALL SQLAlchemy models in one file
│   │   ├── core/
│   │   │   ├── config.py                 # Settings (single source of env vars)
│   │   │   ├── database.py               # async engine + get_db dependency
│   │   │   ├── logging_config.py
│   │   │   └── security.py               # JWT + bcrypt helpers
│   │   ├── api/routers/routers.py        # central router aggregator
│   │   ├── auth/                         # router.py, service.py, schemas.py
│   │   ├── users/                        # router.py, service.py, schemas.py
│   │   ├── projects/                     # router.py, service.py, schemas.py, dependencies.py
│   │   ├── tasks/                        # router.py, service.py, schemas.py
│   │   └── invitations/                  # router.py, service.py, schemas.py
│   ├── alembic/
│   │   ├── env.py                        # async-first
│   │   └── versions/
│   ├── alembic.ini
│   ├── pyproject.toml
│   ├── dev_start.sh                      # postgres-check → install → migrate → uvicorn
│   ├── dev_stop.sh                       # kill process on :8000
│   └── migration.sh                      # alembic upgrade head (skips if at head)
└── frontend/
    └── src/
        ├── app/
        │   ├── login/, signup/           # public auth pages
        │   ├── (app)/                    # auth-guarded routes
        │   │   ├── layout.tsx            # sidebar w/ role badge for current project
        │   │   ├── dashboard/page.tsx
        │   │   └── projects/
        │   │       ├── page.tsx          # list + create
        │   │       └── [id]/page.tsx     # kanban board
        │   ├── layout.tsx
        │   └── page.tsx                  # redirects based on auth
        ├── components/
        │   ├── kanban/                   # KanbanBoard, KanbanColumn, TaskCard
        │   ├── TaskModal.tsx
        │   ├── MembersPanel.tsx
        │   ├── InvitationsCard.tsx
        │   ├── Avatar.tsx
        │   └── PriorityBadge.tsx
        └── lib/
            ├── api.ts                    # typed fetch client
            ├── auth-context.tsx          # JWT in localStorage
            ├── current-project-context.tsx
            └── types.ts
```

---

## Database schema

```
users(id, email UNIQUE, password_hash, full_name, created_at, updated_at)

projects(id, name, description, owner_id → users, created_at, updated_at)

project_members(id, project_id → projects, user_id → users, role, joined_at)
  UNIQUE(project_id, user_id)

invitations(id, project_id → projects, invitee_id → users,
            inviter_id → users, role, created_at)
  UNIQUE(project_id, invitee_id)

tasks(id, project_id → projects, title, description,
      status [todo|in_progress|in_review|done],
      priority [low|medium|high|urgent],
      assignee_id → users (nullable),
      created_by → users,
      due_date, position FLOAT, created_at, updated_at)
  INDEX(project_id, status, position)
```

`position` is a `double precision` so we can drop a card between two existing
ones (`(prev + next) / 2`) without renumbering — that's what makes drag-drop
ordering smooth.

---

## API endpoints

```
POST   /api/auth/signup
POST   /api/auth/login
GET    /api/auth/me

GET    /api/users/search?q=<query>

GET    /api/projects
POST   /api/projects
GET    /api/projects/{id}
PATCH  /api/projects/{id}                            # admin
DELETE /api/projects/{id}                            # owner only

GET    /api/projects/{id}/members
PATCH  /api/projects/{id}/members/{user_id}          # admin (change role)
DELETE /api/projects/{id}/members/{user_id}          # admin

POST   /api/projects/{id}/invitations                # admin: send invite by email
GET    /api/projects/{id}/invitations                # admin: list pending
DELETE /api/projects/{id}/invitations/{inv_id}       # admin: cancel
GET    /api/invitations                              # invitee: my pending invites
POST   /api/invitations/{inv_id}/accept              # invitee: accept → become member
POST   /api/invitations/{inv_id}/decline             # invitee: decline

GET    /api/projects/{id}/tasks
POST   /api/projects/{id}/tasks                      # admin
PATCH  /api/tasks/{id}                               # admin OR (assignee → status/position only)
DELETE /api/tasks/{id}                               # admin
```

---

## Troubleshooting

**`Connection refused on :5432`** → Postgres isn't running:
```bash
brew services start postgresql@16
```

**`relation "X" does not exist`** → migrations didn't run:
```bash
cd backend && ./migration.sh
```

**`500 / Something went wrong`** in the browser → look at the **uvicorn terminal**.
The browser only sees a generic 500 because of the global exception handler;
the real Python traceback is in the backend log.

**CORS / preflight errors after editing `main.py`** → fully restart uvicorn,
`--reload` doesn't always re-apply middleware:
```bash
cd backend && ./dev_stop.sh && ./dev_start.sh
```
Then hard-reload the browser (`Cmd+Shift+R`) to clear the cached preflight.

**Drag-drop "doesn't work"** → check Network tab. If `PATCH /api/tasks/{id}`
returns 200, drag works (the modal click after drag is suppressed). If it
fails, see the uvicorn log.
