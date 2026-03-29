# S Ball — team site

Next.js app for a travel softball team: public roster and schedule, authenticated stats and Team hub (gallery + chat), and staff tools backed by Supabase.

## Setup

1. **Environment** — Copy [`.env.local.example`](.env.local.example) to `.env.local` and fill in Supabase and optional notification keys.
2. **Database** — Follow [SETUP.md](SETUP.md) for migrations, auth URLs, and storage.
3. **Run locally** — `npm install` then `npm run dev` and open [http://localhost:3000](http://localhost:3000).

## Deploy

See [DEPLOY.md](DEPLOY.md) for production Supabase, Vercel, and post-deploy checks.

## Scripts

| Command            | Description                |
|--------------------|----------------------------|
| `npm run dev`      | Development server         |
| `npm run build`    | Production build           |
| `npm run lint`     | ESLint                     |
| `npm run typecheck`| TypeScript (`tsc --noEmit`)|
| `npm run test`     | Vitest                     |
| `npm run format`   | Prettier (write)           |
| `npm run format:check` | Prettier (check only)  |

To generate typed `Database` for Supabase queries:

```bash
npx supabase gen types typescript --project-id YOUR_PROJECT_REF > lib/supabase/database.types.ts
```

## CI

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs lint, typecheck, tests, and build on push and pull requests (requires a git repository).
