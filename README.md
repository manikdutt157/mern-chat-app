# MERN Chat App

Real-time chat app (React/Vite + Express + Socket.IO + MongoDB) with authenticated WebSockets and attachment sharing.

## Prerequisites

- Node.js 20+
- MongoDB running on `127.0.0.1:27017` (or a MongoDB Atlas URI)

A local MongoDB 7.0 server is already downloaded into `.mongodb/` (gitignored) and configured to use `.mongodb-data/`.

## Configuration

Copy `.env.example` to `.env` and set a strong `JWT_SECRET`:

```bash
cp .env.example .env
openssl rand -hex 32   # paste into JWT_SECRET
```

| Variable | Description |
| --- | --- |
| `PORT` | Backend port (default `5000`) |
| `MONGO_DB_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret used to sign auth cookies (required, >= 32 random chars) |
| `NODE_ENV` | `development` or `production` (production sets `Secure` cookies and HSTS) |
| `CLIENT_URL` | Exact frontend origin allowed by CORS/Socket.IO |
| `TRUST_PROXY` | Set to `1` only behind a trusted reverse proxy (for rate limiting) |

Never commit `.env`.

## Start MongoDB (local binary)

```bash
mkdir -p .mongodb-data
.mongodb/bin/mongod --dbpath .mongodb-data --bind_ip 127.0.0.1 --port 27017 \
  --logpath .mongodb-data/mongod.log --fork
```

Stop it with:

```bash
.mongodb/bin/mongod --dbpath .mongodb-data --shutdown
```

## Run in development

```bash
npm install
npm --prefix frontend install
npm run dev
```

- Frontend: http://localhost:3000 (Vite proxies `/api` and `/socket.io` to port 5000)
- Backend: http://localhost:5000

## Run in production

```bash
npm install
npm --prefix frontend install
npm run build
NODE_ENV=production CLIENT_URL=https://your-domain.example npm start
```

Set `NODE_ENV=production` and serve over HTTPS: auth cookies are `Secure`, `HttpOnly`, `SameSite=Strict`. If behind a reverse proxy, also set `TRUST_PROXY=1`. The backend serves `frontend/dist` automatically.

## Deploy to Vercel

The repository is configured for a single Vercel deployment:

- **Root Directory:** project root
- **Framework Preset:** Other (set by `vercel.json`)
- **Build Command:** `npm run build`
- **Output Directory:** `frontend/dist`
- `api/[...route].js` exposes the Express + Socket.IO server as a Vercel Function for `/api/*` (including WebSocket upgrades at `/api/socket.io`).

Set these environment variables in Vercel (Project Settings → Environment Variables):

| Variable | Value |
| --- | --- |
| `MONGO_DB_URI` | Complete MongoDB Atlas URI (no quotes, no placeholders; URL-encode special characters in credentials) |
| `JWT_SECRET` | Strong random secret (>= 32 chars) |
| `NODE_ENV` | `production` |
| `CLIENT_URL` | Exact deployed Vercel origin, e.g. `https://your-app.vercel.app` |
| `TRUST_PROXY` | `1` (recommended on Vercel for rate limiting) |

Do **not** set `VITE_API_URL` or `VITE_SOCKET_URL` for a single Vercel deployment — leave them unset so the frontend calls same-origin `/api/*`.

Vercel Functions support WebSockets, but this app keeps online-user/socket mappings in process memory; multi-instance delivery needs shared state such as Redis, so realtime presence/messages are reliable only when all users hit the same function instance.

## Security measures

- Passwords hashed with bcrypt; input validation on signup/login; constant-time comparison even for unknown users.
- JWT in `HttpOnly`, `SameSite=Strict` cookie (`Secure` in production); invalid/forged tokens rejected with 401.
- Socket.IO connections authenticate the same JWT cookie; the client-supplied `userId` query parameter is ignored; unused unauthenticated group-chat handlers removed.
- Authorization checks on messages, attachment downloads (only conversation participants), and deletes (only the sender); ObjectId validation to prevent CastErrors.
- Strict file upload allowlist (images, PDF, DOC/DOCX, TXT), 5 MB size limit, filename sanitization, `X-Content-Type-Options: nosniff`, no binary data in JSON responses.
- Helmet security headers, CORS restricted to `CLIENT_URL`, `express-mongo-sanitize`, request size limits, and rate limiting on API/auth endpoints.
- Dependencies updated; `npm audit` reports 0 vulnerabilities in both `backend` and `frontend`.

## Note on legacy files

Four historical PDFs are still tracked in `backend/uploads/` from the original version. They are no longer used by the app (attachments are stored in MongoDB). If they contain private data, remove them from version control (`git rm --cached backend/uploads/*`) and rotate/delete any sensitive content.
