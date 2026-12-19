# Security Incident Response Plan — House of Ravana

> **Developer:** Nawfal Aadil S (Co-Founder)

**Target Context:** Invite-Only Beta (India) · Dual-Store Architecture (FastAPI + Supabase)

---

## 1. Severity Classification

| Severity | Examples | Initial Triage Target |
|---|---|---|
| **P0 — Critical** | Secret/key leak (`SUPABASE_SERVICE_ROLE_KEY`, `JWT_SECRET_KEY`, `OPENAI_API_KEY`), auth/MFA bypass, cross-user private data/DM exposure, active DB compromise | Immediate (< 30 mins) |
| **P1 — High** | Account takeover, ban evasion via token replay, abusive scraping, privilege escalation attempt | < 2 hours |
| **P2 — Medium** | Rate-limit bypass, isolated XSS/CSRF regression, elevated error rates / abuse spam | < 24 hours |

---

## 2. Immediate Containment Playbook

1. **Credential / Token Compromise:**
   - Rotate compromised secret immediately per [SECRET_ROTATION_CHECKLIST.md](./SECRET_ROTATION_CHECKLIST.md).
   - Flush Redis session/refresh keys to force re-authentication of affected users.
   - Rotating `SUPABASE_JWT_SECRET` invalidates Supabase HS256 sessions; revoke active users via Supabase Auth Admin (`POST /auth/v1/admin/users/{id}/logout`).
2. **Compromised User or Admin Account:**
   - Execute `POST /api/cassie/admin/users/{user_id}/ban` (revokes local refresh tokens, marks `profiles.is_banned = true`, invalidates security cache, and calls Supabase Auth Admin logout).
   - Inspect `public.admin_role_log_view` and `public.moderation_log` via `GET /api/cassie/admin/audit-logs`.
3. **Database / RLS Regression:**
   - Disable vulnerable endpoint or pause traffic cleanly at reverse proxy / Cloudflare.
   - Apply forward remediation SQL or paired `rollback/28_rollback.sql` / `rollback/27_rollback.sql` after snapshot verification.

---

## 3. Evidence Preservation & Notification (India CERT-In / DPDPA)

- Preserve immutable server logs (`cassie.security`), `admin_role_log`, `moderation_log`, Redis/proxy access logs, and timestamps in UTC + IST (`+05:30`).
- **Counsel & Regulatory Escalation:** Engage qualified legal counsel immediately to evaluate notification obligations under **CERT-In cyber incident directions** and **India DPDPA breach reporting** rules (Board + affected Data Principals) whenever personal data breach or unauthorized access is confirmed.
- Internal incident & security contact: `support@houseofravana.app`.
