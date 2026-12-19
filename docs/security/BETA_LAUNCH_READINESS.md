# Beta Launch Readiness Assessment — House of Ravana (India Invite-Only Beta)

> **Developer:** Nawfal Aadil S (Co-Founder)

**Current Verdict:** **NOT READY FOR BETA** (Codebase & SQL remediation complete and tested; **2 critical live owner/infrastructure blockers remain**).

---

## 1. Readiness Gate Checklist

| Gate | Status | Details |
|---|---|---|
| Critical Code Vulnerabilities Fixed & Tested | **READY (Code/Local)** | `H-01` through `H-10` remediated and verified in `pytest` (19 passed), PG18 `test_rls.py` (`01`–`28` passed), `vitest` (37 passed), `tsc`, `eslint`, `vite build`, and secret scans. |
| Flake8 & Bandit Static Checks | **CI-ONLY (Pending CI Run)** | Active in `.github/workflows/backend.yml`; not installed in local offline Python `.venv`. |
| Historical Credentials Rotated (`H-11`) | **BLOCKED (Owner Action)** | Owner must rotate `SECRET_KEY`/`JWT_SECRET_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_JWT_SECRET`, `OPENAI_API_KEY`, and PostgreSQL passwords at providers. |
| Cloud Supabase Migrations `24`–`28` (`H-12`) | **BLOCKED (Owner Action)** | Verified cleanly in isolated PostgreSQL 18 (`test_rls.py`), **NOT YET APPLIED** to staging/live cloud Supabase project. |
| Production Infrastructure Hardening | **PENDING INFRA** | Provision shared Redis (`REDIS_URL`), verify `TRUSTED_PROXY_COUNT`, set `ENVIRONMENT=production` & `DEBUG=False`, confirm admin AAL2 MFA enrollment in cloud Auth. |
| Dependency Security (`npm audit`) | **PASS CRITICAL** | `0` critical vulnerabilities (`npm audit --omit=dev --audit-level=critical`). Note: `react-router` / `react-router-dom` 6.x reports 1 moderate & 1 high SSR/redirect advisory (breaking v7 upgrade deferred post-beta QA). |

---

## 2. India DPDPA 2023 Legal & Privacy Verification Notes

- **Fixed in Code (`PublicInfoPage.tsx`, `PrivacySecuritySettings.tsx`, `cassie_service.py`):**
  - OpenAI (`gpt-4o-mini`) third-party processing is disclosed; Cassie persistent memory defaults to opt-in (`cassie_memory_consent=false`) with retention limits and non-clinical crisis helplines (Tele-MANAS `14416` / Kiran `1800-599-0019` / `112`).
  - No false end-to-end encryption (E2EE) claims remain; DMs are accurately documented as membership-access-controlled and TLS/at-rest protected.
  - Self-service JSON export (`GET /api/cassie/account/export`), Cassie history deletion (`DELETE /api/cassie/chat`), and verified cross-DB + storage erasure (`DELETE /api/cassie/account/delete`) are implemented and tested offline.
  - Terms & eligibility copy updated to 18+ beta scope and grievance contact (`support@houseofravana.app`).
- **Flagged for Qualified Indian Legal Counsel (Not Verifiable from Code Alone):**
  1. Formal DPDPA 2023 Section 5/6 itemized consent notice, multi-language Indian schedule translations if required, and Grievance Officer SLA verification.
  2. Verifiable parental/guardian consent flow (Section 9) if beta is ever opened to users under 18 — do **not** admit <18 users or collect government IDs without completed legal & security review.
  3. Cross-border transfer terms assessment for OpenAI (`US`) and managed cloud PostgreSQL regions.
