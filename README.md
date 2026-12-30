# SmartLife AI

**Your Life. Organized. Optimized. Intelligent.**

SmartLife AI is an AI-powered personal life management SaaS platform unifying tasks, smart scheduling, personal finance, health & fitness, daily habits, goal planning, personal analytics, and an intelligent conversational AI assistant in one workspace.

---

## Core Architecture

- **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Framer Motion, GSAP, Recharts, Lucide React, React Hook Form + Zod
- **Backend & Database:** Next.js Route Handlers, PostgreSQL, Prisma ORM
- **Authentication:** Signed JWT + PostgreSQL `Session` store (`jose` + `bcryptjs`), Google OAuth 2.0 support, Forgot/Reset Password, and Personalized Onboarding
- **AI Engine:** Server-side OpenAI streaming (`OPENAI_API_KEY`) with automatic fallback to a built-in data-grounded context engine and confirmation-gated database actions

---

## Environment Setup

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Configure the variables in `.env`:

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string (e.g. local PostgreSQL or Supabase) |
| `AUTH_SECRET` | Yes | 32+ character random secret for signing session JWTs |
| `NEXT_PUBLIC_APP_URL` | Yes | Public URL of the app (e.g. `http://localhost:3000`) |
| `OPENAI_API_KEY` | Optional | Enables live GPT streaming in the SmartLife AI Assistant |
| `OPENAI_MODEL` | Optional | Defaults to `gpt-4o-mini` |
| `GOOGLE_CLIENT_ID` | Optional | Enables Google OAuth 2.0 Sign-In |
| `GOOGLE_CLIENT_SECRET` | Optional | Enables Google OAuth 2.0 Sign-In |

---

## Running Locally

```bash
# 1. Install dependencies
npm install

# 2. Generate Prisma Client & sync schema to PostgreSQL
npx prisma generate
npx prisma db push

# 3. Start development server
npm run dev
```

Open `http://localhost:3000`, register a new account, or click **Launch Instant Demo Workspace** on `/login` to explore with clearly labeled sample data.
