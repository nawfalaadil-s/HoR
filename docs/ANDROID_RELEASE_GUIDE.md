# House of Ravana — Android Build & Google Play Release Guide

This guide covers building, testing, signing, and publishing the **House of Ravana & Cassie** Android application (`com.houseofravana.app`) **without installing or opening Android Studio**. All Android compilation and release bundle signing run in the cloud via **Codemagic**.

---

## 1. Architecture Overview

- **Package ID:** `com.houseofravana.app`
- **App Name:** `House of Ravana`
- **Web Bundle:** Vite 7 + React 18 + TypeScript (`frontend/dist`)
- **Native Runtime:** Capacitor 9 (`frontend/android`)
- **Backend:** Existing FastAPI deployment on Render (`/api/cassie` & `/api/v1`)
- **Auth & Realtime:** Existing Supabase Auth (PKCE + Chrome Custom Tabs + Android Keystore secure storage via `capacitor-secure-storage-plugin`)

---

## 2. Local Development & Capacitor Sync (No Android Studio Required)

### Install Dependencies
```bash
cd frontend
npm install
```

### Environment Variables (`frontend/.env` or CI variables)
For native Android builds, `VITE_API_BASE` **must** be the full HTTPS URL of your deployed Render backend (not a relative `/api/cassie` path):

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_anon_key
VITE_API_BASE=https://your-backend-service.onrender.com/api/cassie
VITE_PUBLIC_WEB_URL=https://houseofravana.app
VITE_ENABLE_TEST_LOGIN=false
```

> **Security:** Never place `SUPABASE_SERVICE_ROLE_KEY`, `OPENAI_API_KEY`, database passwords, or keystore passwords in `frontend/.env` or `VITE_*` variables.

### Build Frontend & Synchronize Capacitor
```bash
cd frontend
npm run build:capacitor
npx cap sync android
# Or combined:
npm run android:sync
```

### Regenerate Android Launcher Icons & Splash Screens
If you update `frontend/assets/logo.svg`:
```bash
cd frontend
npm run android:assets
```

---

## 3. Testing on a Physical Android Device (Without Android Studio)

1. Download the `app-debug.apk` artifact from the Codemagic `android-debug-preview` build (or transfer it to your phone).
2. On your Android device:
   - Enable **Developer Options** → **USB Debugging** (for `adb`) or enable **Install unknown apps** for your browser/file manager.
3. Install directly from your terminal using Android Platform Tools (`adb`), or tap the APK on your phone:
   ```bash
   adb install -r app-debug.apk
   ```
4. **Test Checklist on Device:**
   - Cold launch splash screen -> smooth transition into app
   - Email/Password login, Magic Link OTP, and Google OAuth (Chrome Custom Tabs -> `com.houseofravana.app://auth/callback`)
   - Kill and reopen app to verify Android Keystore session persistence
   - Admin account login + TOTP MFA verification
   - 5-tab mobile bottom navigation (`Home`, `Explore`, `Quests`, `Cassie`, `Profile`)
   - Cassie AI chat: soft keyboard resize, auto-scroll, retry on network drop, clear chat, memory consent toggle
   - Hardware Back button: closes drawer/dialogs/games first, shows exit confirmation on root tab
   - Camera / photo library picker in Profile Settings & Photo Albums
   - Airplane mode toggle to verify offline banner & React Query reconnect behavior
   - Account export & permanent account deletion flow

---

## 4. Required External Configuration (Supabase, Render, Vercel, Firebase)

### A. Supabase Auth Redirect URLs
In **Supabase Dashboard → Authentication → URL Configuration → Redirect URLs**, add:
- `com.houseofravana.app://auth/callback`
- `com.houseofravana.app://reset-password`
- `https://houseofravana.app/**`
- `https://houseofravana.com/**`

Ensure **Google OAuth** provider is enabled under **Authentication → Providers → Google**, and that your Supabase project supports PKCE flow (enabled by default in Supabase v2).

### B. Render Backend CORS Configuration
In your Render FastAPI service environment variables, ensure `CORS_ALLOWED_ORIGINS` includes the Capacitor Android origin (`https://localhost`):
```text
CORS_ALLOWED_ORIGINS=https://houseofravana.app,https://www.houseofravana.app,https://houseofravana.com,https://www.houseofravana.com,https://localhost,capacitor://localhost
```
(This is also included in the updated default list in `backend/app/core/config.py`.)

### C. Android App Links Verification (`assetlinks.json` on Vercel)
To enable verified `https://houseofravana.app` App Links without an OS disambiguation prompt, host `frontend/public/.well-known/assetlinks.json` on Vercel containing your Play App Signing SHA-256 fingerprint:
```json
[
  {
    "relation": ["delegate_permission/common.handle_all_urls"],
    "target": {
      "namespace": "android_app",
      "package_name": "com.houseofravana.app",
      "sha256_cert_fingerprints": [
        "YOUR_PLAY_APP_SIGNING_SHA256_FINGERPRINT"
      ]
    }
  }
]
```

### D. Firebase Cloud Messaging (Push Notifications)
1. Create a Firebase project in the Firebase Console and add an Android app with package name **`com.houseofravana.app`**.
2. Download `google-services.json` (do **not** commit this file to git — `frontend/android/.gitignore` ignores it).
3. Base64-encode `google-services.json` and store it in Codemagic as `GOOGLE_SERVICES_JSON_BASE64`:
   ```bash
   base64 -w 0 google-services.json
   ```
4. **Backend Push Endpoint Requirement (Not Yet Implemented):**
   - The frontend already integrates `@capacitor/push-notifications` (`frontend/src/services/pushNotifications.ts`) for permissions, FCM token receipt, foreground/tap routing, and logout unregistration.
   - The existing FastAPI backend does **not** currently expose a device-token storage table or FCM dispatch endpoint. To deliver remote push notifications from the backend, add a future migration + authenticated endpoints:
     - `POST /api/v1/notifications/devices` (`{ token, platform: "android" }`) bound to `current_user.id`
     - `DELETE /api/v1/notifications/devices` on logout / account deletion
     - Server-side FCM HTTP v1 dispatch triggered when notifications/messages are created.

---

## 5. Release Signing Keystore Generation (One-Time Setup)

Generate a private upload keystore locally using Java `keytool` (included with any JDK; no Android Studio needed):

```bash
keytool -genkeypair -v \
  -keystore houseofravana-upload.jks \
  -alias hor-upload-key \
  -keyalg RSA -keysize 2048 -validity 10000
```

> **CRITICAL:** Back up `houseofravana-upload.jks` and its passwords in a secure password manager. **Never commit `.jks` or `.keystore` files to GitHub.**

Base64-encode the keystore for Codemagic:
```bash
base64 -w 0 houseofravana-upload.jks
```

---

## 6. Connecting Codemagic & Running Cloud Builds

1. Sign in to [Codemagic](https://codemagic.io) with your GitHub account and add the **House of Ravana** repository.
2. Codemagic will automatically detect the root `codemagic.yaml`.
3. Under **Team / Application Settings → Environment Variables**, create two groups:

   **Group 1: `hor_android_env`**
   - `VITE_SUPABASE_URL` = your Supabase URL
   - `VITE_SUPABASE_PUBLISHABLE_KEY` = your Supabase anon/publishable key
   - `VITE_API_BASE` = `https://<your-render-backend>.onrender.com/api/cassie`
   - `VITE_PUBLIC_WEB_URL` = `https://houseofravana.app`
   - `VITE_ENABLE_TEST_LOGIN` = `false`
   - `ANDROID_VERSION_CODE` = `1` (increment for every Play Store upload)
   - `ANDROID_VERSION_NAME` = `1.0.0`

   **Group 2: `hor_android_signing`** (mark all as **Secret**)
   - `ANDROID_KEYSTORE_BASE64` = base64 string of `houseofravana-upload.jks`
   - `ANDROID_KEYSTORE_PASSWORD` = keystore password
   - `ANDROID_KEY_ALIAS` = `hor-upload-key`
   - `ANDROID_KEY_PASSWORD` = key password
   - `GOOGLE_SERVICES_JSON_BASE64` = (optional) base64 of `google-services.json`
   - `GCLOUD_SERVICE_ACCOUNT_CREDENTIALS` = (optional) Google Play Console API JSON for automated Internal Testing upload

4. Run the **`android-debug-preview`** workflow for QA APKs, or **`android-play-release`** on `main` / `v*` tags to produce the signed **`app-release.aab`** and **`app-release.apk`**.

---

## 7. Publishing to Google Play Store (Internal Testing First)

1. Open [Google Play Console](https://play.google.com/console) → **Create app**:
   - **App name:** House of Ravana
   - **Default language:** English (India) / English (United States)
   - **App or game:** App
   - **Free or paid:** Free
2. Enroll in **Play App Signing** (required for new apps — your upload key signs the AAB uploaded from Codemagic).
3. Complete **App Content** declarations (see `docs/PLAY_STORE_LISTING.md` for ready-to-paste copy):
   - **Privacy Policy URL:** `https://houseofravana.app/privacy-policy`
   - **Account Deletion URL & In-App Flow:** In-app via **Settings → Account Security & Data Rights → Request Account Deletion** (requires typing `DELETE`). Also provide a web deletion link (`https://houseofravana.app/security`).
   - **App Access:** Provide a non-admin demo test account if login is required for review.
   - **Data Safety:** Declare email, username, optional profile photo/bio, user-generated posts/messages, optional Cassie AI prompts (disclosed as processed via OpenAI `gpt-4o-mini`), and encrypted in-transit/at-rest storage with zero ad tracking or data selling.
   - **User-Generated Content (UGC) & AI Policy:** Document in-app Report modal (`ReportModal.tsx`), block/unfriend, moderation audit logs, and Cassie AI safety/crisis disclosure.
   - **Content Rating (IARC):** Complete questionnaire (social community + AI chat + casual mini-games).
4. Upload `app-release.aab` to **Testing → Internal testing**, add internal testers, verify OAuth/deep links/push/upload on physical Android devices, and then promote to **Closed testing** (if required by Play account rules) and **Production**.
