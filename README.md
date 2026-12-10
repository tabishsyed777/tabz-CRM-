# CRM - Customer Relationship Management

A modern, full-stack CRM built with Next.js 14, React 18, TypeScript, Prisma, PostgreSQL, and Tailwind CSS.

## Features

- **Authentication & Roles**: Admin, Manager, Sales Rep with RBAC
- **Leads & Contacts**: Full CRUD, search, filters, tags, custom fields
- **Companies & Deals**: Pipeline management with drag-and-drop board
- **Tasks & Activities**: Follow-up reminders, notes, activity timeline
- **Dashboard**: Pipeline value, conversion rates, lead sources, overdue tasks
- **AI Features**: Lead scoring, contact summaries, follow-up drafts (with graceful degradation)
- **CSV Import/Export**: Duplicate detection, large file support
- **Meta Ads Integration** (Phase 5): Lead import, CAPI send-back
- **Security**: bcrypt passwords, CSRF protection, audit logging, input validation
- **Responsive**: Mobile-first, dark mode, keyboard accessible

## Tech Stack

| Layer | Technology |
|-------|------------|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript |
| Database | PostgreSQL + Prisma ORM |
| Auth | NextAuth.js (Credentials + JWT) |
| Styling | Tailwind CSS + shadcn/ui |
| State | TanStack Query |
| Drag & Drop | @dnd-kit |
| Forms | React Hook Form + Zod |
| AI | Vercel AI SDK |
| Testing | Vitest + Playwright |

## Quick Start

### Prerequisites

- Node.js 20+
- PostgreSQL 16+ (or Docker)
- pnpm (recommended) or npm

### Installation

```bash
# Clone and navigate
cd crm-app

# Install dependencies
pnpm install

# Start database (using Docker)
docker-compose up -d

# Copy environment file
cp .env.example .env.local

# Update DATABASE_URL in .env.local if needed
# Default: postgresql://crm_user:crm_password@localhost:5432/crm

# Generate Prisma client
pnpm db:generate

# Run migrations
pnpm db:migrate

# Seed database with demo data
pnpm db:seed

# Start development server
pnpm dev
```

Visit `http://localhost:3000` - you'll be redirected to `/login`

### Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@demo.com | password123 |
| Manager | manager@demo.com | password123 |
| Sales Rep | rep1@demo.com | password123 |
| Sales Rep | rep2@demo.com | password123 |

## Project Structure

```
crm-app/
├── prisma/
│   ├── schema.prisma      # Database schema
│   ├── seed.ts            # Demo data
│   └── migrations/
├── src/
│   ├── app/               # Next.js App Router pages
│   │   ├── (auth)/        # Login, register
│   │   ├── (dashboard)/   # Protected dashboard routes
│   │   └── api/           # API routes
│   ├── components/
│   │   ├── ui/            # shadcn/ui components
│   │   ├── layout/        # Sidebar, Header, MobileNav
│   │   ├── leads/         # Lead-specific components
│   │   ├── pipeline/      # Pipeline board components
│   │   ├── tasks/         # Task components
│   │   ├── dashboard/     # Dashboard widgets
│   │   ├── common/        # Shared components (DataTable, etc.)
│   │   └── ai/            # AI feature components
│   ├── lib/               # Core utilities
│   │   ├── auth.ts        # NextAuth configuration
│   │   ├── prisma.ts      # Prisma client
│   │   ├── permissions.ts # RBAC helpers
│   │   ├── ai.ts          # AI service wrapper
│   │   ├── csv.ts         # Import/export utilities
│   │   └── audit.ts       # Audit logging
│   ├── hooks/             # Custom React hooks
│   ├── types/             # TypeScript types
│   └── middleware.ts      # Auth & RBAC middleware
├── tests/                 # Test files
├── docker-compose.yml     # Local PostgreSQL + Redis
└── package.json
```

## Environment Variables

```env
# Database
DATABASE_URL="postgresql://crm_user:crm_password@localhost:5432/crm"

# Auth
NEXTAUTH_SECRET="generate-with-openssl-rand-base64-32"
NEXTAUTH_URL="http://localhost:3000"

# AI (optional - uses mock if not configured)
AI_PROVIDER="openai"
AI_API_KEY="sk-..."
AI_MODEL="gpt-4o-mini"
AI_TIMEOUT_MS="8000"

# Meta Ads (Phase 5)
META_APP_ID=""
META_APP_SECRET=""
META_WEBHOOK_VERIFY_TOKEN=""
META_ACCESS_TOKEN=""
META_PIXEL_ID=""

# Feature Flags
ENABLE_META_ADS="false"
ENABLE_AI_FEATURES="true"
```

## Development

### Database Commands

```bash
# Generate Prisma client
pnpm db:generate

# Push schema changes (development)
pnpm db:push

# Create migration
pnpm db:migrate

# Open Prisma Studio
pnpm db:studio

# Seed database
pnpm db:seed
```

### Testing

```bash
# Unit tests
pnpm test

# Watch mode
pnpm test:watch

# E2E tests
pnpm test:e2e

# Coverage
pnpm test:coverage
```

### Linting

```bash
pnpm lint
```

## API Routes

### Leads
- `GET /api/leads` - List with pagination, search, filters
- `POST /api/leads` - Create lead
- `GET /api/leads/[id]` - Get lead with relations
- `PUT /api/leads/[id]` - Update lead
- `DELETE /api/leads/[id]` - Soft delete lead

### Contacts
- `GET /api/contacts` - List contacts
- `POST /api/contacts` - Create contact
- `GET /api/contacts/[id]` - Get contact
- `PUT /api/contacts/[id]` - Update contact
- `DELETE /api/contacts/[id]` - Soft delete

### Deals
- `GET /api/deals` - List deals
- `POST /api/deals` - Create deal
- `GET /api/deals/[id]` - Get deal
- `PUT /api/deals/[id]` - Update deal (stage changes tracked)
- `DELETE /api/deals/[id]` - Soft delete

### Tasks
- `GET /api/tasks` - List tasks with filters
- `POST /api/tasks` - Create task
- `GET /api/tasks/[id]` - Get task
- `PUT /api/tasks/[id]` - Update task
- `DELETE /api/tasks/[id]` - Delete task

### AI Features
- `POST /api/ai/score` - Score a lead
- `POST /api/ai/summary` - Summarize contact history
- `POST /api/ai/followup` - Draft follow-up message

### Import/Export
- `POST /api/import` - CSV import (multipart/form-data)
- `GET /api/export?entityType=leads` - CSV export

## Permissions Matrix

| Permission | Admin | Manager | Sales Rep |
|------------|-------|---------|-----------|
| Read all records | ✅ | ✅ (team) | Own only |
| Create | ✅ | ✅ | ✅ |
| Update | ✅ | ✅ (team) | Own only |
| Delete | ✅ | ❌ | ❌ |
| Import/Export | ✅ | ✅ | ❌ |
| Reports | ✅ | ✅ | ✅ |
| Settings | ✅ | ❌ | ❌ |
| User Management | ✅ | ❌ | ❌ |
| AI Features | ✅ | ✅ | ✅ |

## Deployment

### Vercel (Recommended)

1. Push to GitHub
2. Import project in Vercel
3. Add environment variables
4. Deploy

### Docker

```bash
# Build image
docker build -t crm-app .

# Run with docker-compose (production)
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

## Testing Checklist

### Phase 1: Requirements & Architecture
- [ ] Database schema reviewed
- [ ] Wireframes approved
- [ ] Design system confirmed

### Phase 2: Auth, Leads, Contacts
- [ ] Login works for all roles
- [ ] RBAC enforced on API and UI
- [ ] Lead CRUD + search + filters
- [ ] Contact CRUD + company linking
- [ ] CSV import/export with duplicates

### Phase 3: Pipeline, Tasks, Dashboard
- [ ] Drag-and-drop pipeline board
- [ ] Task management with due dates
- [ ] Dashboard stats and charts
- [ ] Real-time updates

### Phase 4: AI Features
- [ ] Lead scoring with reasons
- [ ] Contact summary + next action
- [ ] Follow-up drafts (approval required)
- [ ] Graceful degradation when AI down

### Phase 5: Meta Ads
- [ ] Lead import with campaign data
- [ ] Cost per qualified lead/won deal
- [ ] CAPI send-back with consent

### Phase 6: Hardening
- [ ] All critical tests pass
- [ ] Security audit complete
- [ ] Performance benchmarks met
- [ ] Backup/restore verified

## License

MIT