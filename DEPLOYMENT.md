# Full-Stack Production Deployment Guide

This guide deploys **every feature** of Sudarshan Lama's portfolio as a real full-stack application:

| Layer | Recommended Service | Purpose |
| :--- | :--- | :--- |
| **Frontend** | **Cloudflare Pages** | Global HTTPS hosting for the Vite React build (`dist/`) |
| **Backend API** | **Render** (or Railway / Fly.io / VPS) | Runs `server.ts` (Express, auth, Gemini, SMTP, uploads) |
| **Database** | **PostgreSQL** (Render Postgres / Neon / Supabase) | Stores owner credential hash, sessions, encrypted messages, and uploaded profile photos |
| **AI Assistant** | **Gemini API** (server-side only) | Powers `/api/chat` via `GEMINI_API_KEY` |
| **Email Delivery** | **SMTP** (e.g., Gmail App Password, Brevo, Resend SMTP) | Delivers `/api/contact` messages to `RECIPIENT_EMAIL` |

---

## 1. Deploy the PostgreSQL Database & Express Backend

### Option A: Render Blueprint (`render.yaml` included)
1. Push your repository to GitHub (`https://github.com/sudarshanlama19/Portfolio`).
2. In **Render Dashboard → New → Blueprint**, connect your GitHub repository.
3. Render automatically reads `render.yaml` and creates:
   - `sudarshan-portfolio-db` (managed PostgreSQL)
   - `sudarshan-portfolio-api` (Node.js Express web service)
   - Auto-generated `CONTACT_SECRET` and `ADMIN_API_TOKEN`
4. Fill in these environment variables in the Render service dashboard:
   - `SITE_URL` — your frontend domain, e.g. `https://sudarshanlama.com`
   - `ALLOWED_ORIGINS` — comma-separated allowed frontend origins, e.g. `https://sudarshanlama.com,https://www.sudarshanlama.com,https://your-project.pages.dev`
   - `OWNER_PASSWORD` — your strong owner sign-in password (minimum 12 characters). *Alternatively, leave blank and complete the one-time first-run setup inside the site's Owner modal.*
   - `GEMINI_API_KEY` — your Gemini API key (keeps AI replies server-side)
   - `RECIPIENT_EMAIL` — `sudarshanlama09@gmail.com`
   - `SMTP_HOST`, `SMTP_PORT` (`587` or `465`), `SMTP_USER`, `SMTP_PASS` — SMTP credentials for direct email delivery
   - `GAMEHUB_URL` — live URL for GameHub Arcade (optional)
5. Deploy. Render will run `npm install && npm run build`, start `npm start`, and check `/api/health`.

### Option B: Docker / Railway / Fly.io / VPS
Build and run the included `Dockerfile`:
```bash
docker build -t sudarshan-portfolio .
docker run -d \
  -p 3000:3000 \
  -e NODE_ENV=production \
  -e DATABASE_URL="postgresql://user:pass@host:5432/portfolio" \
  -e DATABASE_SSL="true" \
  -e CONTACT_SECRET="$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")" \
  -e OWNER_PASSWORD="replace-with-strong-password" \
  -e SITE_URL="https://sudarshanlama.com" \
  -e ALLOWED_ORIGINS="https://sudarshanlama.com,https://www.sudarshanlama.com" \
  sudarshan-portfolio
```

---

## 2. Database Schema & Migrations

When `DATABASE_URL` is set, `server.ts` **automatically** executes `server/schema.sql` on startup using idempotent `CREATE TABLE IF NOT EXISTS` statements.

To run or inspect the migration manually:
```bash
psql "$DATABASE_URL" -f server/schema.sql
```

Tables created:
- `owner_credentials` — singleton `scrypt` hashed owner password (only used when `OWNER_PASSWORD` / `OWNER_PASSWORD_HASH` env vars are unset)
- `owner_sessions` — SHA-256 hashed opaque session tokens with expiration timestamps
- `contact_messages` — AES-256-GCM encrypted contact submissions with per-message random salt, IV, auth tag, and delivery channel
- `profile_assets` — persistent PNG/JPEG/WebP profile photo bytes (preserves transparency across redeploys)

### Optional Backup Command
```bash
pg_dump "$DATABASE_URL" --no-owner --no-acl -f portfolio-backup-$(date +%F).sql
```

---

## 3. Deploy the Frontend to Cloudflare Pages

1. Go to **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**.
2. Select `sudarshanlama19/Portfolio` (`main` branch).
3. Configure build settings:
   - **Framework preset**: `Vite`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
4. Add environment variables (**Production** and **Preview**):
   - `NODE_VERSION` = `22`
   - `BASE_PATH` = `/`
   - `VITE_SITE_URL` = `https://your-domain.com`
   - `VITE_API_BASE_URL` = `https://your-backend-url.onrender.com` (no trailing slash)
   - `VITE_GAMEHUB_URL` = *(optional live URL for GameHub Arcade)*
   - `VITE_EMAILJS_SERVICE_ID`, `VITE_EMAILJS_TEMPLATE_ID`, `VITE_EMAILJS_PUBLIC_KEY` *(optional static fallback)*
5. Click **Save and Deploy**. Cloudflare automatically serves `public/_headers` (security headers) and `public/_redirects` (SPA fallback).

> **Important:** Do **not** place `GEMINI_API_KEY`, `OWNER_PASSWORD`, `CONTACT_SECRET`, `SMTP_PASS`, `DATABASE_URL`, or `ADMIN_API_TOKEN` in Cloudflare Pages `VITE_*` variables. They belong **only** on the Node/Express backend host.

---

## 4. Custom Domain & HTTPS

1. **Frontend domain** (`your-domain.com` + `www.your-domain.com`):
   - In Cloudflare Pages → **Custom domains**, add both domains. Cloudflare provisions TLS/HTTPS automatically.
2. **Backend API subdomain** (`api.your-domain.com`):
   - In Render/Railway → **Custom Domains**, add `api.your-domain.com` and add the provided `CNAME` record in Cloudflare DNS (DNS only / grey cloud while issuing SSL, then proxy if desired).
3. **Sync origins after connecting domains**:
   - Cloudflare Pages: set `VITE_SITE_URL=https://your-domain.com` and `VITE_API_BASE_URL=https://api.your-domain.com`, then trigger a redeploy.
   - Backend host: set `SITE_URL=https://your-domain.com` and `ALLOWED_ORIGINS=https://your-domain.com,https://www.your-domain.com`.
   - Replace `https://your-domain.com` in `public/robots.txt` and `public/sitemap.xml`.

---

## 5. GitHub Pages (Static Frontend Only)

The included `.github/workflows/deploy.yml` builds and publishes **only** the static Vite frontend (`dist/`). GitHub Pages **cannot run `server.ts` / Express**.
If you use GitHub Pages, set `VITE_API_BASE_URL` in **GitHub → Settings → Secrets and variables → Actions → Variables** to point at your deployed Express backend, or configure `VITE_EMAILJS_*` for browser-only contact delivery.

---

## 6. Post-Deployment Production Checklist

- [ ] `GET https://api.your-domain.com/api/health` returns `status: "ok"`, `storage: "postgres"`, `persistentStorage: true`.
- [ ] Confirm `aiConfigured: true` (if using Gemini) and `emailConfigured: true` (if using SMTP).
- [ ] Open the frontend in a browser → verify zero console errors and all images load cleanly.
- [ ] Test **Owner Sign In** from the footer lock icon (password verified by backend; refresh clears in-memory session as designed).
- [ ] Upload a transparent PNG profile photo inside **Owner Dashboard → Profile Photo** and verify it persists after a server restart/redeploy.
- [ ] Submit a test contact form message and verify delivery to your email inbox **and** appearance in **Owner Dashboard → Inbox**.
- [ ] Test the AI chat widget (`Ask a question`) and verify Gemini responses arrive from `/api/chat`.
- [ ] Verify unknown routes refresh cleanly without 404 errors on Cloudflare Pages.
