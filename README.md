# 🐜 Antvestor

Stock moves explained simply, for everyday ("ant") investors. See **why a stock
went up or down today** in one sentence (Easy) or with the full drivers
(Advanced), next to a market mood, macro and economic-calendar panel.

- **How it works:** [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- **Design brief (screens, data, rules):** [docs/DESIGN_BRIEF.md](docs/DESIGN_BRIEF.md)
- **What we are building, phase by phase:** [ROADMAP.md](ROADMAP.md)

> Not financial advice. For education and entertainment only.

## Run locally

Web app (Node 22):

```bash
cd apps/web
npm ci
npm run dev          # http://localhost:3000
npm run lint && npm run typecheck && npm run build
```

Pipeline (Python 3.12+):

```bash
cd pipeline
uv sync --locked --extra dev   # uv: https://docs.astral.sh/uv/
source .venv/bin/activate
ruff check . && mypy ant_pipeline tests && pytest
```

Database: once Supabase is connected to GitHub, new files in `supabase/migrations/` run by
themselves after a merge to `main`. See "Database changes" in `docs/ARCHITECTURE.md`.

Adding a package? Read [docs/PACKAGES.md](docs/PACKAGES.md) first.

Secrets: copy `.env.example` to `.env` for local runs. Never commit real keys.

## Copyright

© 2026 Dongmin Shin. All rights reserved. See [LICENSE](LICENSE).
