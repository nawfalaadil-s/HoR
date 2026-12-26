// Developer: Nawfal Aadil S (Co-Founder)
import crypto from "node:crypto";
import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { attachSupabaseE2EMock, type E2EUserSession } from "./support/supabaseMock";

const BACKEND = "http://127.0.0.1:18000";

async function visit(page: Page, path: string) {
  await page.goto(path, { waitUntil: "domcontentloaded" });
}

async function createEphemeralSession(request: APIRequestContext): Promise<{
  session: E2EUserSession;
  password: string;
}> {
  const suffix = crypto.randomBytes(4).toString("hex");
  const username = `pwe2e_${suffix}`;
  const email = `${username}@example.com`;
  const password = `Playwright!${suffix}99`;

  const regResp = await request.post(`${BACKEND}/api/cassie/auth/register`, {
    data: { username, email, password },
  });
  expect(regResp.status()).toBe(201);
  const regData = await regResp.json();

  return {
    password,
    session: {
      userId: String(regData.user.id),
      email,
      username,
      displayName: `Traveler ${suffix}`,
      accessToken: regData.access_token,
      refreshToken: regData.refresh_token,
    },
  };
}

async function cleanupEphemeralUser(request: APIRequestContext, token: string, password: string) {
  await request
    .post(`${BACKEND}/api/cassie/account/delete`, {
      headers: { Authorization: `Bearer ${token}` },
      data: { confirm_text: "DELETE", password },
    })
    .catch(() => {});
}

test.describe("Authenticated Full-Feature E2E Journeys (Real FastAPI + Live PG17)", () => {
  test("1. Core Social Feed, Creation, Comments, Messaging, Search, Profile, Games & Albums", async ({
    page,
    request,
  }) => {
    const { session, password } = await createEphemeralSession(request);
    const pageErrors: string[] = [];
    const server500s: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));
    page.on("response", (res) => {
      if (res.status() >= 500) server500s.push(`${res.status()} ${res.url()}`);
    });

    try {
      await attachSupabaseE2EMock(page, session);

      // Home & Dashboard (verifies realtime notification channel fix under React StrictMode)
      await visit(page, "/home");
      await expect(page.getByText(new RegExp(session.displayName, "i")).first()).toBeVisible();

      await visit(page, "/dashboard");
      await expect(page.getByRole("heading").first()).toBeVisible();

      // Create & Publish -> Creations -> Post Detail -> Comment
      await visit(page, "/create");
      await page.getByLabel("Creation content").fill(`E2E Creation ${session.username}: Quiet clarity in Ravana.`);
      await page.getByRole("button", { name: /^Publish$/i }).click();
      await expect(page).toHaveURL(/\/home/);

      await visit(page, "/creations");
      await expect(page.getByText(new RegExp(`E2E Creation ${session.username}`)).first()).toBeVisible();
      await page.getByText(new RegExp(`E2E Creation ${session.username}`)).first().click();
      await expect(page).toHaveURL(/\/post\//);
      await page.getByPlaceholder("Write a comment or reply...").fill("Verified E2E comment!");
      await page.locator('form button[type="submit"]').first().click();
      await expect(page.getByText("Verified E2E comment!")).toBeVisible();

      // Like & Bookmark toggles on Post Detail
      await page.getByRole("button", { name: "Like post" }).click();
      await expect(page.getByRole("button", { name: "Unlike post" })).toBeVisible();
      await page.getByRole("button", { name: "Bookmark post" }).click();
      await expect(page.getByRole("button", { name: "Remove bookmark" })).toBeVisible();

      // Direct Messaging & Search
      await visit(page, "/messages");
      await expect(page.getByText(/Cosmic Companion/i).first()).toBeVisible();
      await page.getByText(/Cosmic Companion/i).first().click();
      const msgInput = page.getByPlaceholder("Type a message...");
      await msgInput.fill(`Hello from Playwright ${session.username}`);
      await msgInput.press("Enter");
      await expect(page.getByText(`Hello from Playwright ${session.username}`)).toBeVisible();

      await visit(page, "/search?q=Cosmic");
      await expect(page.getByText(/Cosmic Companion/i).first()).toBeVisible();

      // Relationships, Profile, Followers & Following
      await visit(page, "/relationships");
      await expect(page.locator("h1, h2").first()).toBeVisible();

      await visit(page, "/profile");
      await expect(page.getByText(new RegExp(session.username, "i")).first()).toBeVisible();

      await visit(page, `/followers/${session.userId}`);
      await expect(page.getByRole("heading", { name: /Connections/i })).toBeVisible();
      await page.getByRole("button", { name: /following/i }).click();
      await expect(page).toHaveURL(new RegExp(`/following/${session.userId}`));

      // Games (Games / Achievements / Leaderboard tabs)
      await visit(page, "/games");
      await expect(page.getByText("Snake").first()).toBeVisible();
      await page.getByRole("tab", { name: "Achievements" }).click();
      await expect(page.getByText("Sanctuary Pioneer")).toBeVisible();
      await page.getByRole("tab", { name: "Leaderboard" }).click();
      await expect(page.getByText(/Cosmic Companion/i).first()).toBeVisible();

      // Photo Albums & Cosmic Radio
      await visit(page, "/albums");
      await page.getByRole("button", { name: /New Album/i }).click();
      const albumTitle = `E2E Album ${session.username}`;
      await page.getByPlaceholder("Album title (e.g. Sanctuary Sketches)").fill(albumTitle);
      await page.locator("form button[type='submit']").first().click();
      await expect(page.getByRole("heading", { name: albumTitle })).toBeVisible();

      await visit(page, "/music");
      await expect(page.getByText(/Cosmic Radio|Ambient|Frequency/i).first()).toBeVisible();

      expect(pageErrors).toEqual([]);
      expect(server500s).toEqual([]);
    } finally {
      await page.close().catch(() => {});
      await cleanupEphemeralUser(request, session.accessToken, password);
    }
  });

  test("2. Living Kingdom, 8 Realm Locations, Guilds, Journey, Impact, Wellbeing & Cassie AI", async ({
    page,
    request,
  }) => {
    test.setTimeout(90_000);
    const { session, password } = await createEphemeralSession(request);
    const pageErrors: string[] = [];
    const server500s: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));
    page.on("response", (res) => {
      if (res.status() >= 500 && !res.url().includes("/api/cassie/chat")) {
        server500s.push(`${res.status()} ${res.url()}`);
      }
    });

    try {
      await attachSupabaseE2EMock(page, session);

      // Living Kingdom + All 8 Location Pages
      await visit(page, "/kingdom");
      await expect(page.getByText(/Sanctuary Gate/i).first()).toBeVisible();

      for (const locPath of [
        "/kingdom/sanctuary-gate",
        "/kingdom/great-hall",
        "/kingdom/guild-district",
        "/kingdom/creation-forge",
        "/kingdom/journey-garden",
        "/kingdom/cassies-library",
        "/kingdom/quest-grounds",
        "/kingdom/celebration-square",
      ]) {
        await visit(page, locPath);
        await expect(page.locator("h1").first()).toBeVisible();
        await expect(page.getByText(/404|not found/i)).toHaveCount(0);
      }

      // Verify fixed alias routes redirect without 404
      await visit(page, "/wellbeing");
      await expect(page).toHaveURL(/\/time-well-spent/);
      await visit(page, "/council");
      await expect(page).toHaveURL(/\/community-council/);
      await visit(page, "/living-kingdom");
      await expect(page).toHaveURL(/\/kingdom/);

      // Guilds: Create real guild in live PG17 & inspect detail
      await visit(page, "/guilds");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await page.getByRole("button", { name: /Create Guild/i }).click();
      const guildName = `Atelier ${session.username}`;
      await page.locator("#guild-name-input").fill(guildName);
      await page.locator("#guild-desc-input").fill("Deep E2E verification guild in PG17.");
      await page.locator("#guild-purpose-input").fill("Verify live guild creation and cascading delete cleanup.");
      const createGuildPromise = page.waitForResponse(
        (res) => res.url().includes("/guilds") && res.request().method() === "POST" && (res.status() === 200 || res.status() === 201)
      );
      await page.locator('div[role="dialog"] button[type="submit"]').click();
      await createGuildPromise;
      await expect(page).toHaveURL(/\/guilds\/atelier_/);
      await expect(page.getByText(guildName).first()).toBeVisible();

      await visit(page, "/journey");
      await expect(page.getByText(/Legacy|Contribution/i).first()).toBeVisible();

      await visit(page, "/impact");
      await expect(page.getByRole("heading", { name: /Personal & Kingdom Impact/i })).toBeVisible();

      await visit(page, "/contribution-economy");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

      // Time Well Spent: log a real session into PG17
      await visit(page, "/time-well-spent");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await page.getByRole("button", { name: /Log New Session/i }).click();
      await page.locator('input[type="number"]').first().fill("25");
      const sessionSavePromise = page.waitForResponse(
        (res) => res.url().includes("/usage-sessions") && res.request().method() === "POST" && (res.status() === 200 || res.status() === 201)
      );
      await page.getByRole("button", { name: /Save Session/i }).click();
      await sessionSavePromise;
      await expect(page.getByText("25 minutes")).toBeVisible();

      // Cassie Hub & AI Guide (verifies honest 503 disclosure when OpenAI key unset)
      await visit(page, "/cassie");
      await expect(page.getByRole("heading", { name: /CASSIE/i }).first()).toBeVisible();
      await page.getByRole("button", { name: /Open Cassie Chat/i }).click();
      await expect(page).toHaveURL(/\/cassie-guide/);
      await page.getByPlaceholder("Ask Cassie anything...").fill("How do quests work?");
      await page.getByPlaceholder("Ask Cassie anything...").press("Enter");
      await expect(page.getByText(/OpenAI API key not configured|unavailable|Greetings/i).first()).toBeVisible();

      expect(pageErrors).toEqual([]);
      expect(server500s).toEqual([]);
    } finally {
      await page.close().catch(() => {});
      await cleanupEphemeralUser(request, session.accessToken, password);
    }
  });

  test("3. Customization, i18n EN/HI, Accessibility, Mobile Responsiveness, Data Export & Permanent Account Deletion", async ({
    page,
    request,
  }) => {
    const { session, password } = await createEphemeralSession(request);
    const pageErrors: string[] = [];
    const server500s: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));
    page.on("response", (res) => {
      if (res.status() >= 500) server500s.push(`${res.status()} ${res.url()}`);
    });

    let accountDeleted = false;
    try {
      await attachSupabaseE2EMock(page, session);

      // Language Switcher (English <-> Hindi)
      await visit(page, "/language");
      await page.getByRole("button", { name: /हिन्दी|Hindi/i }).click();
      await expect(page.locator("html")).toHaveAttribute("lang", "hi");
      await page.getByRole("button", { name: /English/i }).click();
      await expect(page.locator("html")).toHaveAttribute("lang", "en");

      // Theme Studio & Profile Settings
      await visit(page, "/theme");
      await expect(page.getByRole("heading").first()).toBeVisible();

      await visit(page, "/settings/profile");
      await expect(page.locator("#legacy_title")).toBeVisible();
      await page.locator("#legacy_title").fill("Keeper of Verified Sanctuary");
      await page.locator("#bio").fill("Saved via live E2E identity verification.");
      const identityPatchPromise = page.waitForResponse(
        (res) => res.url().includes("/identity/me") && res.request().method() === "PATCH" && res.status() === 200
      );
      await page.getByRole("button", { name: /Save Changes/i }).click();
      await identityPatchPromise;

      // Accessibility Settings (real FastAPI persistence to PG17)
      await visit(page, "/accessibility");
      await expect(page.getByRole("heading", { name: /Accessibility Settings/i })).toBeVisible();
      const a11ySavePromise = page.waitForResponse(
        (res) => res.url().includes("/accessibility-preferences") && res.request().method() === "POST" && res.status() === 200
      );
      await page.getByRole("button", { name: /Save Preferences/i }).click();
      await a11ySavePromise;

      // Mobile viewport responsiveness check
      await page.setViewportSize({ width: 390, height: 844 });
      await visit(page, "/home");
      await expect(page.getByRole("heading", { name: new RegExp(session.displayName, "i") })).toBeVisible();
      const mobileOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 2
      );
      expect(mobileOverflow).toBe(false);
      await page.setViewportSize({ width: 1440, height: 900 });

      // Privacy Settings toggle (PG17) & JSON Data Export
      await visit(page, "/privacy");
      await expect(page.getByRole("heading", { name: /Privacy & AI Controls/i })).toBeVisible();
      const privateToggle = page.getByLabel("Private account");
      await expect(privateToggle).toBeEnabled();
      const privPatchPromise = page.waitForResponse(
        (res) => res.url().includes("/privacy/preferences") && res.request().method() === "PATCH" && res.status() === 200
      );
      await privateToggle.click();
      await privPatchPromise;
      await expect(privateToggle).toBeChecked();

      const [download] = await Promise.all([
        page.waitForEvent("download"),
        page.getByRole("button", { name: /Download My Data/i }).click(),
      ]);
      expect(download.suggestedFilename()).toContain(".json");

      // Permanent Account Deletion (real FastAPI + PG17 cascade erase)
      await visit(page, "/security");
      await page.getByRole("button", { name: /Request Account Deletion/i }).click();
      await page.getByLabel(/Type DELETE to confirm/i).fill("DELETE");
      await page.getByLabel(/^Password/i).fill(password);

      const deletePromise = page.waitForResponse(
        (res) => res.url().includes("/account/delete") && res.request().method() === "POST" && res.status() === 200
      );
      await page.getByRole("button", { name: /Permanently Delete My Account/i }).click();
      await deletePromise;
      accountDeleted = true;
      await expect(page).toHaveURL(/\/($|login)/);

      expect(pageErrors).toEqual([]);
      expect(server500s).toEqual([]);
    } finally {
      if (!accountDeleted) {
        await cleanupEphemeralUser(request, session.accessToken, password);
      }
    }
  });
});
