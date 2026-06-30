# AGENTS.md

## Cursor Cloud specific instructions

This is a single product: **VH Motors** — a Next.js (App Router) + Supabase car
dealership tracker. The whole UI lives in `components/car-tracker-app.tsx`; data,
auth, and file storage are provided by Supabase. Standard scripts are in
`package.json` (`dev`, `build`, `start`, `lint`).

The npm dependency install (`npm install`) is handled by the startup update
script, so it is not repeated here.

### Services

| Service | Required | How to run | Port |
|---|---|---|---|
| Next.js dev server | Yes | `npm run dev` | 3000 |
| Local Supabase stack (Postgres + Auth + Storage) | Yes (for any real feature: login, CRUD, uploads) | `supabase start` (needs Docker) | API `54321`, DB `54322`, Studio `54323` |

The app reads `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` from
`.env.local`. Without them the UI loads but shows a "Missing Supabase
environment variables" message and no feature works.

### Bringing up the environment from a fresh VM

Docker and the Supabase CLI are preinstalled in the snapshot, but **no daemons
are running on boot**, so they must be started each session:

1. Start the Docker daemon (it is not auto-started; needs `fuse-overlayfs` +
   legacy iptables, already configured in `/etc/docker/daemon.json`):
   ```bash
   sudo dockerd > /tmp/dockerd.log 2>&1 &
   sudo chmod 666 /var/run/docker.sock   # allow non-root docker access this session
   ```
2. Start the local Supabase stack (pulls images on first run, ~1 min):
   ```bash
   supabase start
   ```
3. Apply the schema **and grant role privileges** (idempotent):
   ```bash
   ./scripts/setup-local-supabase.sh
   ```
   Gotcha: applying `supabase/schema.sql` directly via `psql -U postgres` does
   NOT grant the `anon`/`authenticated` roles table access the way hosted
   Supabase does automatically. Skipping the grants causes
   `permission denied for table dealer_purchases` at runtime even after a
   successful login. The helper script handles both schema + grants.
4. `.env.local` already points at the local stack with the standard local anon
   key (gitignored; persists in the VM snapshot). Local Supabase keys are fixed
   defaults, so they stay valid across restarts.
5. Run the app: `npm run dev`, then open http://localhost:3000.

### Notes

- Email confirmations are disabled in `supabase/config.toml`
  (`enable_confirmations = false`), so a new sign-up logs in immediately — no
  email step needed for testing.
- There is no automated test suite in this repo; verify changes via `npm run
  lint`, `npm run build`, and manual UI testing.
- Mailpit (captured outgoing email) is at http://127.0.0.1:54324 and Supabase
  Studio at http://127.0.0.1:54323 if you need to inspect auth/data.
