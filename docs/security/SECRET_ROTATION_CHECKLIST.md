# Secret Rotation Checklist — House of Ravana

> **Developer:** Nawfal Aadil S (Co-Founder)

**Status:** Pending Manual Owner Action  
**Rule:** Do **not** print actual secret values into logs, terminals, documentation, or commits. Do **not** rewrite Git history automatically without explicit team sign-off.

---

## 1. Historical Exposure Summary (Observed in Repository History)

- Git history contains historical commits tracking `.env` files (`House of Ravana/backend/.env`, `anking-project/.env`, `anking-project/backend/.env`, `anking-project/frontend/.env`), and prior documentation/test artifacts referenced project URLs and keys before repository sanitization.
- Active tracked `.env.example` templates contain placeholders only, `.gitignore` excludes all `.env` / `.env.*` files (except `*.example`), and CI workflows + local scans confirm **0 secrets** in `backend/app/`, `backend/alembic/`, `backend/tests/`, `frontend/src/`, `frontend/public/`, and `frontend/dist/`.

---

## 2. Mandatory Credential Rotation Steps (Owner Action Required Before Beta)

| Credential | Where to Rotate | Deployment Target to Update | Old Value Invalidated? |
|---|---|---|---|
| `SECRET_KEY` / `JWT_SECRET_KEY` | Generate two independent 64-char CSPRNG secrets (`python -c "import secrets; print(secrets.token_urlsafe(48))"`) | Backend runtime secret manager / `.env` | Pending Owner Action |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase Dashboard -> Project Settings -> API -> Rotate Service Role Secret | Backend `SUPABASE_SERVICE_ROLE_KEY` (never frontend!) | Pending Owner Action |
| `SUPABASE_JWT_SECRET` | Supabase Dashboard -> Project Settings -> API -> JWT Settings -> Generate New JWT Secret | Backend `SUPABASE_JWT_SECRET` + Supabase JWKS refresh | Pending Owner Action |
| `OPENAI_API_KEY` | OpenAI Platform -> API Keys -> Create New Key -> Revoke Old Key | Backend `OPENAI_API_KEY` (never frontend!) | Pending Owner Action |
| `DATABASE_URL` / `POSTGRES_PASSWORD` | Supabase Database Settings &/or managed PostgreSQL / Docker host `.env` | Backend `DATABASE_URL` / `POSTGRES_PASSWORD` | Pending Owner Action |
| Any Seeded Test Accounts | Supabase Auth -> Users | Remove or reset passwords for any historical QA accounts | Pending Owner Action |

---

## 3. Post-Rotation Verification Checklist

- [ ] Confirm old `SUPABASE_SERVICE_ROLE_KEY` returns `401` on PostgREST/Auth Admin.
- [ ] Confirm old `OPENAI_API_KEY` returns `401` on OpenAI API.
- [ ] Restart backend service with rotated secrets and run `pytest` / smoke login test.
- [ ] Run production frontend build (`npm run build`) and verify zero service-role or OpenAI keys appear in `dist/`.
