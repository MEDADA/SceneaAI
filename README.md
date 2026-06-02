# AI Generation Hub

AI model creation platform MVP with a user-facing creator app and a separate operations admin app.

## Requirements

- Node.js 20 or newer
- npm

## Install

```powershell
git clone <repository-url>
cd ai-codex
npm install
Copy-Item .env.example .env
npm run prisma:generate
npm run db:push
npm run db:seed
```

The project uses a local SQLite database by default. The database file is created locally and is not committed.

## Start

Open two terminals in the repository root:

```powershell
npm run dev:web
```

```powershell
npm run dev:admin
```

Then open:

- Creator app: http://127.0.0.1:3000
- Admin app: http://127.0.0.1:3001

## Provider Configuration

The app can boot without real provider credentials. Add credentials to `.env` only when testing real models:

- `VOLCENGINE_ARK_API_KEY`: text, image, and video generation
- `VOLCENGINE_TTS_APP_ID`: Volcengine TTS application ID
- `VOLCENGINE_TTS_ACCESS_TOKEN`: Volcengine TTS access token

Never commit `.env`. Use `.env.example` as the configuration template.

## Verification

With both apps running:

```powershell
npm run verify:mvp
npm run verify:mvp:flow
npm run verify:pricing
npm run verify:admin-ops
npm run verify:orders
```

## Structure

```text
app/                 Creator app
apps/admin/          Operations admin app
packages/database/   Shared Prisma client and business data helpers
prisma/              Schema and seed script
docs/                PRD, roadmap, technical notes, and acceptance report
```
