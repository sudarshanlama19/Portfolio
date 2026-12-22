# Sudarshan Lama — Personal Portfolio

A personal portfolio website built with React 19, Vite, TypeScript, Tailwind CSS v4, Framer Motion, and an optional Express backend (`server.ts`). It is fully portable and ready to host on any custom domain without platform lock-in.

## What's Inside
- **Frontend (`src/`)**: Digital ID landing card with interactive 3D portrait, About, scroll-storytelling Education, Certificates, Skills with visual mastery bars, GameHub Arcade project card with 3D hover tilt & spotlight, Journey, Contact form, Résumé PDF modal, and optional AI chat widget.
- **Backend (`server.ts`)**: Optional Node/Express server providing `/api/contact` (AES-256-GCM encrypted storage, rate limiting, honeypot, optional SMTP/FormSubmit dispatch), `/api/chat` (Gemini API with grounded fallback), `/api/health`, and token-protected admin endpoints.

---

## Local Development

```bash
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:3000`.

To verify a production build locally:

```bash
npm run build
npm run lint
npm start
```

---

## Environment Variables

Copy `.env.example` to `.env` (never commit `.env` to Git).

### Frontend (public — safe to include in static builds)
| Variable | Purpose |
| --- | --- |
| `VITE_SITE_URL` | Your public site URL (no trailing slash). Also injects `<link rel="canonical">` and `og:url` at build time. |
| `VITE_API_BASE_URL` | Optional URL of a separately hosted Express backend. Leave empty when served from the same domain. |
| `VITE_GAMEHUB_URL` | Live URL for GameHub Arcade. When set, the Launch and Preview buttons appear automatically. |
| `VITE_EMAILJS_SERVICE_ID` / `TEMPLATE_ID` / `PUBLIC_KEY` | Optional EmailJS keys for direct browser contact emails (useful on static-only hosts). |

### Backend (private — server only)
| Variable | Purpose |
| --- | --- |
| `PORT` | Server port (defaults to `3000`). |
| `NODE_ENV` | Set to `production` when deployed. |
| `SITE_URL` | Your live site origin for CORS, CSP, and email referrers. |
| `ALLOWED_ORIGINS` | Comma-separated extra origins allowed to call `/api/*`. |
| `GAMEHUB_URL` | Same live URL for GameHub Arcade so CSP allows previewing it. |
| `DATA_DIR` | Writable folder for encrypted contact records (defaults to `./data` in dev, `/tmp/data` in prod). |
| `CONTACT_SECRET` | Random secret (min 16 chars) for encrypting stored contact messages across restarts. |
| `ADMIN_API_TOKEN` | Random Bearer token protecting `GET /api/contact/messages` and profile photo upload/reset routes. |
| `GEMINI_API_KEY` | Optional key for the AI assistant endpoint. When unset, a built-in grounded responder answers visitor questions. |
| `RECIPIENT_EMAIL` / `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` | Optional SMTP settings for sending contact form emails directly. |

Generate strong secrets locally:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

---

## Deploying to Your Own Host & Custom Domain

### Option A: Static Hosting (Vercel, Netlify, Cloudflare Pages)
Best if you want free, fast global hosting. Pair with EmailJS (`VITE_EMAILJS_*`) or FormSubmit fallback for the contact form, or deploy `server.ts` separately (e.g., Render/Railway) and set `VITE_API_BASE_URL`.

1. Push the repository to GitHub (confirm `.env`, `dist/`, `node_modules/`, and `data/` are ignored).
2. Import the repository in **Vercel**, **Netlify**, or **Cloudflare Pages**.
   - Build command: `npm run build`
   - Output directory: `dist`
   - SPA fallback configs are already included (`vercel.json`, `netlify.toml`, `public/_redirects`, `public/404.html`).
3. Add your `VITE_*` environment variables in the host dashboard.
4. Deploy.

### Option B: Full-Stack Node Hosting / VPS (Render, Railway, Fly.io, Ubuntu + Nginx)
Runs both the built frontend and Express API from one domain:

1. Build and start:
   ```bash
   npm install
   npm run build
   NODE_ENV=production npm start
   ```
2. Configure environment variables (`SITE_URL`, `CONTACT_SECRET`, `ADMIN_API_TOKEN`, `DATA_DIR`, and optional `GEMINI_API_KEY` / `SMTP_*`).
3. If running behind Nginx or Caddy on a VPS, reverse-proxy HTTPS traffic on port `443` to `127.0.0.1:3000` and mount a persistent directory for `DATA_DIR`.

### Connecting a Custom Domain
1. In your hosting dashboard, add your domain (e.g., `your-domain.com` and `www.your-domain.com`).
2. At your domain registrar's DNS panel, add the **A**, **AAAA**, or **CNAME** records shown by your host.
3. Wait for DNS propagation and automatic HTTPS/SSL certificate activation.
4. Update `VITE_SITE_URL` / `SITE_URL` in your host dashboard, and replace `https://your-domain.com` in `public/sitemap.xml` and `public/robots.txt`, then redeploy.

---

## Subpath Hosting (e.g., GitHub Pages)
Set `BASE_PATH=/your-repo-name/` before running `npm run build`. All image paths resolve cleanly via Vite's `BASE_URL`.

---

## Pre-Push GitHub Checklist
- No `.env` files committed (`.env.example` only).
- No real API keys, SMTP passwords, or private tokens inside `src/` or `server.ts`.
- `npm run build` and `npm run lint` both pass with zero errors.
