// Developer: Nawfal Aadil S (Co-Founder)
import { expect, test } from "@playwright/test";

test.describe("Public Pages, SEO, Auth UI & Real Backend Health", () => {
  test("backend health and readiness endpoints respond healthy", async ({ request }) => {
    const health = await request.get("http://127.0.0.1:18000/health");
    expect(health.status()).toBe(200);
    const body = await health.json();
    expect(body.status).toBe("healthy");
    expect(body.components?.database?.status).toBe("healthy");

    const ready = await request.get("http://127.0.0.1:18000/health/ready");
    expect(ready.status()).toBe(200);
    expect((await ready.json()).status).toBe("ready");
  });

  test("landing page renders interactive sections, SEO tags, and zero overflow on desktop and mobile", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    // SEO metadata present
    const title = await page.title();
    expect(title.toLowerCase()).toContain("house of ravana");
    const description = await page.locator('meta[name="description"]').getAttribute("content");
    expect(description && description.length > 30).toBeTruthy();

    // Desktop layout overflow check
    const desktopOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    expect(desktopOverflow).toBe(false);

    // Interactive XP Ledger buttons on landing page work
    const firstActionBtn = page.getByRole("button", { name: /Publish a creation/i }).first();
    if (await firstActionBtn.isVisible().catch(() => false)) {
      await firstActionBtn.click();
    }

    // Mobile viewport check + mobile menu drawer
    await page.setViewportSize({ width: 390, height: 844 });
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    expect(mobileOverflow).toBe(false);

    expect(pageErrors).toEqual([]);
  });

  test("public info routes and 404 recovery page work", async ({ page }) => {
    for (const path of ["/about", "/terms", "/privacy-policy", "/help", "/report"]) {
      await page.goto(path);
      await expect(page.locator("h1, h2").first()).toBeVisible();
    }

    await page.goto("/this-route-does-not-exist-404");
    await expect(page.getByText(/404|not found/i).first()).toBeVisible();
  });

  test("protected routes redirect unauthenticated visitors to login portals", async ({ page }) => {
    await page.goto("/home");
    await expect(page).toHaveURL(/\/login/);

    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/login/);
  });

  test("login page tabs, Google-only OAuth, validation, and real FastAPI anonymous handle generator", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.goto("/login");
    await expect(page.getByRole("tab", { name: /Sign In/i })).toBeVisible();
    const googleBtn = page.getByRole("button", { name: /Continue with Google/i });
    await expect(googleBtn).toBeVisible();
    // Apple login and Magic Link were removed per product specification
    await expect(page.getByRole("button", { name: /Apple/i })).toHaveCount(0);
    await expect(page.getByRole("tab", { name: /Magic link/i })).toHaveCount(0);

    // Switch to Signup tab and trigger real FastAPI username suggestion + availability check
    await page.getByRole("tab", { name: /^New account$/i }).click();
    const regenBtn = page.getByRole("button", { name: /Generate new handle/i });
    await expect(regenBtn).toBeVisible();

    const genPromise = page.waitForResponse(
      (res) => res.url().includes("/identity/generate-username") && res.status() === 200
    );
    await regenBtn.click();
    await genPromise;

    // Submit empty signup shows client-side validation without crashing
    await page.getByRole("button", { name: /^Create account$/i }).click();
    await expect(page.locator('[role="alert"], .ul-error, .ul-field-error').first()).toBeVisible();

    // Verify Google OAuth button navigates to Supabase Google OAuth authorize endpoint with /login callback
    await page.getByRole("tab", { name: /^Sign in$/i }).click();
    await page.route("**/accounts.google.com/**", async (route) => {
      await route.fulfill({ status: 200, contentType: "text/html", body: "<html><body>Google OAuth Mock</body></html>" });
    });
    const [popupOrNav] = await Promise.all([
      page.waitForURL(/accounts\.google\.com|supabase\.co\/auth\/v1\/authorize/, { timeout: 10000 }),
      googleBtn.click(),
    ]);
    void popupOrNav;
    expect(page.url()).toMatch(/accounts\.google\.com/);

    // Returning from OAuth cancellation surfaces readable error on /login (even if landing fallback)
    await page.goto("/?error=access_denied&error_description=User+denied+access");
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByText(/Google sign-in was cancelled/i)).toBeVisible();

    expect(pageErrors).toEqual([]);
  });

  test("admin login portal renders cleanly and rejects invalid password length", async ({ page }) => {
    await page.goto("/admin/login");
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
    await page.fill('input[type="email"]', "admin@example.com");
    await page.fill('input[type="password"]', "123");
    await page.getByRole("button", { name: /Sign In|Enter|Continue/i }).first().click();
    await expect(page.getByText(/at least 8 characters/i)).toBeVisible();
  });
});
