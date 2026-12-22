# Sudarshan Lama — Personal Portfolio

A personal portfolio website built with React 19, TypeScript, Vite, Tailwind CSS v4, Framer Motion, Three.js, and an Express.js backend (`server.ts`) with PostgreSQL persistence. Ready for split full-stack hosting (**Cloudflare Pages** frontend + **Node/Express** backend + **PostgreSQL**) or single-host Docker deployment.

## Key Features
- **Portfolio Frontend (`src/`)**: Digital ID landing card with interactive 3D portrait, About, scroll-storytelling Education, separate Certificates section, Skills with visual mastery bars, GameHub Arcade (featured project), Journey, Contact form, Résumé PDF modal, and AI Portfolio Assistant.
- **Express Backend (`server.ts`)**:
  - Server-side owner authentication (`scrypt` salted password hashing, brute-force rate limiting, opaque SHA-256-hashed Bearer sessions with expiration and logout)
  - Persistent storage adapter (`server/storage.ts`) supporting **PostgreSQL** (`DATABASE_URL`) in production and atomic file storage fallback in local development
  - `/api/chat` powered by server-side `@google/genai` Interactions API (`gemini-helium`) with grounded fallback clearly labeled when offline/unconfigured
  - `/api/contact` with AES-256-GCM encryption, honeypot spam guard, rate limiting, verified SMTP/FormSubmit delivery (never fakes success)
  - Persistent profile photo upload/preview/reset with MIME + binary magic-byte validation and transparent PNG preservation
  - Owner Dashboard modal (accessible via the subtle `Owner` lock icon in the footer)

---

## Local Development

```bash
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:3000`.

### Type Check & Production Build
```bash
npm run lint
npm run build
NODE_ENV=production npm start
```

---

## Database Setup (PostgreSQL)

Run the idempotent schema once (also executed automatically when `DATABASE_URL` is configured):
```bash
psql "$DATABASE_URL" -f server/schema.sql
```

---

## Deployment

See **[DEPLOYMENT.md](./DEPLOYMENT.md)** for full step-by-step instructions covering:
- **Frontend**: Cloudflare Pages (`npm run build` → `dist/`, headers via `public/_headers`, SPA redirects via `public/_redirects`)
- **Backend**: Render (`render.yaml`), Railway, Fly.io, or Docker (`Dockerfile`)
- **GitHub Pages** (static frontend only — `.github/workflows/deploy.yml` detects `bun.lock` or `package-lock.json` automatically; GitHub Pages does not execute Express)
- **Custom Domain & HTTPS**

---

## Environment Variables

Copy `.env.example` to `.env` (never commit `.env` to Git). All `VITE_*` variables are public client configuration; keep `OWNER_PASSWORD`, `CONTACT_SECRET`, `ADMIN_API_TOKEN`, `GEMINI_API_KEY`, `DATABASE_URL`, and `SMTP_PASS` strictly on the backend server.

Generate strong random secrets:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```
