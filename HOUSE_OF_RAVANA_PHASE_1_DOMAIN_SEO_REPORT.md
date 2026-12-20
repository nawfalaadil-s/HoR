# HOUSE OF RAVANA — PHASE 1 DOMAIN & TECHNICAL SEO REPORT

**Phase:** Domain Authority & Technical SEO Foundation
**Audit finding addressed:** MKT-01 — P0 (`HOUSE_OF_RAVANA_WEBSITE_MARKETING_SEO_AUDIT.md`)
**Date:** 2026-12-20
**Mode:** Read-only investigation — gate evaluation

---

## FINAL STATUS

# `BLOCKED — AUTHORITATIVE DOMAIN DECISION REQUIRED`

**No authoritative canonical domain could be established from the available project evidence. No URL, metadata, sitemap, robots, manifest, structured-data or route file was modified.**

Per the Phase 1 first gate, implementation is stopped pending explicit domain confirmation by the project owner.

---

## 1. Domain decision and evidence

### 1.1 Candidate domains found

| Candidate | Where found | Does it resolve / serve the site? | Evidence of being the *approved authoritative* domain? |
|---|---|---|---|
| `https://houseofravana.com/` | `frontend/index.html:22,25,32,35,38,46,50`; `frontend/public/robots.txt:16`; `frontend/public/sitemap.xml:4,9,14,19,24` | **No.** `nslookup houseofravana.com` → "Non-existent domain" (resolver `reliance.reliance`); `webfetch https://houseofravana.com/` → transport error, no content | **None found.** No ADR, deployment record, Vercel domain config, DNS record, or approval note identifies it as owned or canonical. Its presence in code is the very defect being corrected. |
| `https://ho-r-kohl.vercel.app/` | Publicly accessible site; confirmed by live HTTP 200 and rendered content | **Yes.** `nslookup` resolves to Vercel addresses (64.29.17.195, 216.198.79.195); pages render | **Not approved as canonical.** It is an auto-generated, non-branded Vercel hostname. The prior audit records it as temporary (MKT-16). Deployment docs describe the Vercel URL as an initial live URL, not a final domain. |
| `https://house-of-ravana.vercel.app/` | `docs/deployment/VERCEL_DEPLOYMENT.md:35,40,42` as an **example** placeholder | Not tested; differs from the actual live host | **No.** Explicitly an example ("e.g."), and not the hostname actually serving the site. |
| `houseofravana.app` | Support contact `support@houseofravana.app` in `PublicInfoPage.tsx`, `AuthContext.tsx`, and security docs | Not tested as a website | **No.** It is an email contact domain only; no declaration that it is the website domain. |
| `https://houseofavana.com/` | Public web search for `houseofravana.com` returned this unrelated home-decor business | Not tested | **No.** Unrelated third party. Confirms a name-collision risk, not ownership. |

### 1.2 What was explicitly checked and not found

- No domain decision record, ADR, or approved-canonical statement in root reports or `docs/**/*.md`.
- No `domains` field in `vercel.json`; no local `.vercel/` project configuration found.
- No GitHub Actions workflow files (`.github/**`) containing domain configuration.
- No commit message about domain, canonical URL, or SEO in Git history (`git log --all --oneline --grep='domain\|canonical\|seo' -i` → no results).
- `git log --all --oneline -S'houseofravana.com'` shows the string was introduced in legacy "add"/reconstruction commits, with no accompanying approval or ownership evidence.
- Deployment documentation treats the Vercel URL as an initial live URL and refers to production domains generically (`CORS_ALLOWED_ORIGINS`, Supabase redirect allowlists) without naming an approved public domain.
- Environment files were **not** inspected (prohibited), so no domain setting that might live there was considered.

### 1.3 Gate reasoning

The evidence shows a **broken assumption**, not an approved decision:

1. `houseofravana.com` is hardcoded in seven places but does not resolve and has no ownership evidence.
2. The only host provably serving the product is `ho-r-kohl.vercel.app`, which the project's own audit labels non-branded and temporary.
3. Deployment docs name a *different* example Vercel host.
4. Choosing either candidate unilaterally would either point all SEO signals at a dead domain again or cement a temporary hostname as canonical — exactly the two outcomes the Phase 1 gate exists to prevent.

Therefore the first gate **fails**. The owner must confirm the intended authoritative domain.

---

## 2. Files inspected (read-only)

- `HOUSE_OF_RAVANA_WEBSITE_MARKETING_SEO_AUDIT.md` (MKT-01, MKT-09, MKT-16)
- `frontend/index.html`
- `frontend/public/robots.txt`
- `frontend/public/sitemap.xml`
- `frontend/public/site.webmanifest` (served version inspected in the prior audit; local file listed)
- `frontend/public/og-image.svg` (served version inspected in the prior audit)
- `frontend/public/` full file listing: `android-chrome-192x192.svg`, `android-chrome-512x512.svg`, `apple-touch-icon.svg`, `favicon.svg`, `offline.html`, `og-image.svg`, `robots.txt`, `site.webmanifest`, `sitemap.xml`, `theme-init.js`
- `vercel.json`
- `frontend/src/routes/RouteMetadata.tsx`
- `frontend/src/routes/AppRouter.tsx` (route/indexing context)
- `docs/deployment/VERCEL_DEPLOYMENT.md`, `docs/deployment/DEPLOYMENT.md`
- `docs/security/PRODUCTION_DEPLOYMENT_CHECKLIST.md`, `docs/security/BETA_LAUNCH_READINESS.md`, `docs/security/INCIDENT_RESPONSE_PLAN.md`, `docs/security/FINAL_SECURITY_REMEDIATION_REPORT.md`, `docs/remediation/PRODUCTION_READINESS_REPORT.md`
- `README.md`
- Root-level Markdown reports (search for domain-decision language only)
- Git history: read-only `git log`, `git show --stat`, `git remote -v`

### External read-only checks
- `nslookup houseofravana.com` — non-existent domain
- `nslookup ho-r-kohl.vercel.app` — resolves (Vercel)
- `webfetch https://houseofravana.com/` — transport error
- Public web search for `houseofravana.com` — unrelated `houseofavana.com` results only

---

## 3. Files modified

**None.**

No source file, HTML file, CSS, metadata, sitemap, robots file, manifest, SVG, route file, structured data, dependency, configuration or content was created, edited or deleted in this phase. The only file written is this report, as required by §7.

---

## 4. Current URL state (before — unchanged)

| File / line | Current value |
|---|---|
| `frontend/index.html:22` | `og:url = https://houseofravana.com/` |
| `frontend/index.html:25` | `og:image = https://houseofravana.com/og-image.svg` |
| `frontend/index.html:32` | `twitter:url = https://houseofravana.com/` |
| `frontend/index.html:35` | `twitter:image = https://houseofravana.com/og-image.svg` |
| `frontend/index.html:38` | `canonical = https://houseofravana.com/` |
| `frontend/index.html:46` | JSON-LD `WebSite.url = https://houseofravana.com/` |
| `frontend/index.html:50` | JSON-LD `SearchAction.target = https://houseofravana.com/search?q={search_term_string}` |
| `frontend/public/robots.txt:16` | `Sitemap: https://houseofravana.com/sitemap.xml` |
| `frontend/public/sitemap.xml:4,9,14,19,24` | Five `<loc>` values on `https://houseofravana.com/` |

**After state:** not produced. No replacement value was chosen because the authoritative domain is unconfirmed.

---

## 5. Validation results

### 5.1 Gate/domain validation — DONE
- Confirmed `houseofravana.com` fails DNS resolution in the tested resolver and fails HTTP fetch.
- Confirmed `ho-r-kohl.vercel.app` resolves and serves the public site.
- Confirmed no approved-canonical decision exists in the inspected documentation, Git history or configuration.

### 5.2 SEO correction validation — NOT STARTED
The following were intentionally not performed because no changes were authorized:

- Sitemap XML parse check — NOT STARTED
- robots.txt sitemap URL check — NOT STARTED
- Canonical consistency check — NOT STARTED
- Open Graph / Twitter consistency check — NOT STARTED
- JSON-LD parse check — NOT STARTED
- `noindex` / protected-route indexing check — NOT STARTED
- Build / TypeScript check — NOT STARTED (no code changed)

No claim is made that Google has indexed any domain.

---

## 6. Remaining blockers

1. **P0 — Authoritative domain unconfirmed.** Required before any URL change.
2. If the owner confirms `houseofravana.com`, the domain must first actually serve the site (DNS + Vercel domain attachment). That configuration is explicitly out of scope for this agent and must be done by the owner; changing SEO URLs to a still-dead host would recreate MKT-01.
3. If the owner confirms `ho-r-kohl.vercel.app`, note that it is non-branded; the SEO corrections can proceed, but the long-term branded-domain decision remains open.
4. The `SearchAction` target `/search` is an authenticated route (`AppRouter.tsx:214`). Removing or correcting it is part of the authorized correction set but was not performed pending the gate.
5. Route-level canonical/OG metadata (`RouteMetadata.tsx`) remains globally identical across routes — part of MKT-07, to be handled only after the domain gate and under the Phase 1 authorized file list.

---

## 7. Required confirmation

Please confirm the authoritative domain before any URL changes:

- **Option A — `https://ho-r-kohl.vercel.app/`** (current live host; temporary, non-branded)
- **Option B — `https://houseofravana.com/`** (only if you own it and will make it serve the site; current DNS fails)
- **Option C — another branded domain** (please state the exact HTTPS URL)

A confirmation must state both the domain **and** that the site is (or will be) publicly served from it, so canonical, OG, Twitter, sitemap, robots, manifest, JSON-LD and SearchAction decisions can be made consistently.

---

## 8. Confirmations

- **Supabase was not accessed** at any level: no dashboard, CLI, client, API, database, schema, authentication, storage, policies, credentials, environment files, or Supabase-related requests. No Supabase configuration was read, mocked or bypassed.
- **No deployment** was performed.
- **No Git write operation** was performed: no commit, push, merge, checkout, stash or tag. Only read-only Git queries (`git log`, `git show --stat`, `git remote -v`) were run.
- **No dependency** was installed, upgraded or removed.
- **No domain registration, DNS change, or Vercel configuration change** was made or requested from any service.
- No authentication, backend, routing, content, layout or feature change was made.

---

## 9. STOP CONDITION

This phase stops at the failed first gate. No Phase 1 implementation was performed. No Phase 2 work (positioning, signup redesign, performance, analytics, social media) was started. Await explicit domain confirmation and authorization.
