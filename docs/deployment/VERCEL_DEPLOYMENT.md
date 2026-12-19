# Vercel Frontend Deployment Guide (`frontend/`)

**Developer:** Nawfal Aadil S (Co-Founder)

## 1. Project Import Settings in Vercel

1. Go to <https://vercel.com/new> and import your GitHub repository.
2. Under **Configure Project**:
   - **Root Directory:** `frontend` *(recommended; root `vercel.json` also supports importing `.` if needed)*
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - **Install Command:** `npm install`

SPA routing, asset caching, PWA service worker cache headers, and security headers are preconfigured in [`frontend/vercel.json`](../../frontend/vercel.json).

---

## 2. Environment Variables (Vercel Dashboard → Settings → Environment Variables)

| Name | Value |
| --- | --- |
| `VITE_SUPABASE_URL` | `https://<YOUR_PROJECT_ID>.supabase.co` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Your Supabase publishable/anon key |
| `VITE_SUPABASE_ANON_KEY` | Same Supabase publishable/anon key |
| `VITE_SUPABASE_PROJECT_ID` | Your Supabase project ID |
| `VITE_API_BASE` | Your deployed FastAPI backend URL (e.g. `https://api.yourdomain.com`) |

> `normalizeApiBase()` in `frontend/src/services/apiClient.ts` automatically appends `/api/cassie` if you pass your bare backend domain as `VITE_API_BASE`.

---

## 3. Post-Deploy CORS & OAuth Allowlists

After Vercel gives you your live URL (e.g. `https://house-of-ravana.vercel.app`):

1. **Backend (`CORS_ALLOWED_ORIGINS` & `CSRF_TRUSTED_ORIGINS`):**
   Add your Vercel production domain to `CORS_ALLOWED_ORIGINS` and `CSRF_TRUSTED_ORIGINS` on your FastAPI host.
2. **Supabase Auth (`Authentication → URL Configuration`):**
   Set **Site URL** to `https://house-of-ravana.vercel.app` and add `https://house-of-ravana.vercel.app/**` to **Redirect URLs**.
3. **Google Cloud Console (if using Google Login):**
   Add `https://house-of-ravana.vercel.app` under **Authorized JavaScript origins** (keep `https://<YOUR_PROJECT_ID>.supabase.co/auth/v1/callback` under Authorized redirect URIs).
