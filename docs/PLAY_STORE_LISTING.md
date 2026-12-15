# House of Ravana — Google Play Store Listing & Compliance Reference

## Store Listing Copy

- **App Name (max 30 chars):** `House of Ravana`
- **Short Description (max 80 chars):**
  `Privacy-first living community with quests, guilds & Cassie AI companion.`
- **Category:** Social (or Lifestyle)
- **Tags:** Community, AI Companion, Privacy-First, Quests, Guilds

### Full Description
House of Ravana is a privacy-first community platform and living digital sanctuary powered by Cassie, your AI companion.

Built without advertisements, behavioral tracking, or data selling, House of Ravana lets you connect meaningfully, create, grow, and collaborate:

- **Cassie AI Companion:** Brainstorm creations, track your journey, and explore quests with transparent opt-in memory and retention controls.
- **Living Kingdom & Guilds:** Join purpose-driven guilds, take part in seasonal world events, and explore community spaces.
- **Dynamic Quests & Mini-Games:** Earn XP and achievements through daily challenges, Trivia, Snake, and Memory Match.
- **Real-World Impact & Wellbeing:** Log mindful Time Well Spent sessions, daily reflections, and community contributions.
- **Privacy & Data Sovereignty:** Export your data as JSON anytime, customize profile and messaging privacy, or permanently delete your account directly from Settings.

---

## Google Play Policy & Data Safety Checklist

| Policy Area | Implementation in App |
|---|---|
| **Target SDK** | Android API 37 (`targetSdkVersion` configured in `frontend/android/variables.gradle`, exceeds Play minimum API 35) |
| **Account Deletion** | In-app at `Settings -> Account Security & Data Rights -> Request Account Deletion` (requires typing `DELETE`, calls `POST /api/cassie/account/delete` deleting both backend & Supabase records) |
| **Data Export** | In-app JSON export via `GET /api/cassie/account/export` |
| **AI-Generated Content** | Disclosed in Cassie UI (`OpenAI gpt-4o-mini`), Privacy Settings, and Privacy Policy; includes non-medical/crisis disclaimer; users can clear Cassie chat history or disable saved memory |
| **User-Generated Content** | In-app `ReportModal` reporting, admin/moderator review & ban enforcement (`Admin.tsx`), and `allow_messages_from` privacy filter |
| **Permissions Minimization** | Only `INTERNET`, `ACCESS_NETWORK_STATE`, `VIBRATE`, `POST_NOTIFICATIONS` (optional runtime), `CAMERA` (optional `required="false"`), and `READ_MEDIA_IMAGES` (with `maxSdkVersion="32"` for legacy `READ_EXTERNAL_STORAGE`) |
| **Network Security** | `usesCleartextTraffic="false"` and `network_security_config.xml` enforcing HTTPS/TLS |
| **Secure Storage** | Auth tokens stored in Android Keystore via `capacitor-secure-storage-plugin`, never plain `localStorage`; `allowBackup="false"` |
| **Financial / Ads** | Zero ads (`AD_ID` permission not requested); no paid in-app purchases |

---

## Required Store Graphics Specs

1. **App Icon:** `512 × 512 px` PNG (export from `frontend/assets/logo.svg`)
2. **Feature Graphic:** `1024 × 500 px` PNG (dark `#0B0C10` cosmic backdrop with `House of Ravana` wordmark & `#E8DCC4` gold crest)
3. **Phone Screenshots (min 2, recommended 6–8, 16:9 or 9:16, e.g. `1080 × 2400 px`):**
   - Sanctuary Home Dashboard
   - Cassie AI Mobile Chat
   - Living Guilds & Explore
   - Quests & Mini-Games
   - Wellbeing (Time Well Spent)
   - Privacy & Data Rights Settings
4. **7-inch & 10-inch Tablet Screenshots (optional/recommended):** Responsive layout captured at tablet widths (`768px` / `1024px`).
