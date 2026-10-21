# Deploy

Deploying is hard to undo, so be sure and keep a way back. If the environment has a platform-specific deploy skill (e.g. Vercel's `deploy-to-vercel` for putting an app on Vercel; by default it deploys a preview, going to production only when the user explicitly asks), use it for the concrete operations. Commands and actions on real environments only with the user's explicit consent.

## Before deploying

- [ ] All checks green (the check steps in this skill's main workflow).
- [ ] Production build succeeds locally (`build`, then run the build).
- [ ] Production env vars listed and set on the platform; no secrets in the repo.
- [ ] DB migration prepared and tried on a copy; DB backup taken before running on real data.
- [ ] Debug mode off, HTTPS on, CORS and domain configured correctly.
- [ ] Rollback known: previous release restorable, migration has a down path or a backup.

## Choosing a deploy method

| Project type | Suggestion |
|---|---|
| Static web / Next.js / Vite | Frontend hosting (Vercel, Netlify, Cloudflare Pages...) connected to the git repo |
| API / backend | Container platform or PaaS (Render, Railway, Fly.io...), or Docker on a VPS |
| Project needing its own server | VPS + Docker/Compose, reverse proxy (Nginx/Caddy), automatic HTTPS certificates |
| Mobile app | Release build (EAS Build with Expo, Gradle/Xcode for native), sign the app, upload to TestFlight/Play Console |
| Desktop app | Package per platform (PyInstaller, jpackage, Electron/Tauri builder, installer), test on a clean machine |

Choose by scale, budget, and what the user already knows; ask if unclear.

## Workflow

1. Cut a release from the checked main branch, tag the version.
2. Deploy to staging/preview first if available.
3. Run migration (if any) in order: backup, migrate, deploy compatible code.
4. Post-deploy check: page/endpoint alive (health check), login, one main flow, no unusual errors in logs. For web, rerun the automated-browser scenario against the real URL (set `BASE_URL`).
5. Monitor for a while: error logs, response time, resource usage.
6. On incident: roll back to the previous release, restore data if needed, then investigate.

## For submissions / course projects

- Ensure another machine can run it: README with install requirements, run command, sample accounts, sample data or a DB init script.
- Attach the UAT scenario table with real results filled in.
- Try a run from scratch in a clean folder (fresh clone, install dependencies, run) to be sure no file or hidden config is missing.
