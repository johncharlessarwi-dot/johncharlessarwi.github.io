const { test, expect } = require("@playwright/test");

const publicRoutes = [
  "/",
  "/about",
  "/projects",
  "/updates",
  "/services",
  "/pricing",
  "/resume",
  "/contact",
  "/bizflow-ai",
  "/wpms",
];

test("main public routes render with a visible primary heading", async ({
  page,
}) => {
  for (const route of publicRoutes) {
    const response = await page.goto(route);
    expect(
      response && response.status(),
      route + " should return HTTP 200",
    ).toBe(200);
    await expect(
      page.locator("main h1").first(),
      route + " should show its main heading",
    ).toBeVisible();
  }
});

test("mobile navigation opens, exposes the primary CTA and closes on outside tap", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  const menu = page.locator("#menu");
  const nav = page.locator("#nav");
  await menu.click();
  await expect(menu).toHaveAttribute("aria-expanded", "true");
  await expect(nav.locator(".navbtn")).toBeVisible();
  await page.locator("header .brand").click();
  await expect(menu).toHaveAttribute("aria-expanded", "false");
});

test("business enquiry form validates and reaches the thank-you route", async ({
  page,
}) => {
  await page.route("**/api/contact-config", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ turnstileSiteKey: null }),
    }),
  );
  await page.route("**/api/contact", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ ok: true, orderId: "JOS-TEST-BUSINESS" }),
    }),
  );
  await page.goto("/");
  const form = page.locator("#project-form");
  await form.locator('[name="name"]').fill("Portfolio Test");
  await form.locator('[name="email"]').fill("portfolio-test@example.com");
  await form
    .locator('[name="service"]')
    .selectOption({ label: "Custom website" });
  await form
    .locator('[name="message"]')
    .fill("A Playwright smoke test for the business enquiry flow.");
  await form.locator('button[type="submit"]').click();
  await expect(page).toHaveURL(/thank-you\?ref=JOS-TEST-BUSINESS$/);
});

test("job opportunity form validates and reaches the thank-you route", async ({
  page,
}) => {
  await page.route("**/api/contact-config", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ turnstileSiteKey: null }),
    }),
  );
  await page.route("**/api/contact", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ ok: true, orderId: "JOS-TEST-JOB" }),
    }),
  );
  await page.goto("/contact");
  const form = page.locator("#job-form");
  await form.locator('[name="name"]').fill("Portfolio Recruiter");
  await form.locator('[name="email"]').fill("recruiter@example.com");
  await form.locator('[name="role"]').fill("Frontend Engineer");
  await form
    .locator('[name="message"]')
    .fill("A Playwright smoke test for the professional opportunity flow.");
  await form.locator('button[type="submit"]').click();
  await expect(page).toHaveURL(/thank-you\?ref=JOS-TEST-JOB$/);
});

test("WPMS case study presents its real product preview and architecture diagram", async ({
  page,
}) => {
  await page.goto("/wpms");
  await expect(
    page.getByRole("heading", { name: /Pharmacy operations/i }),
  ).toBeVisible();
  await expect(
    page.locator('img[alt^="PHARMAFLOW / WPMS high-level architecture"]'),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /View source repository/i }).first(),
  ).toHaveAttribute("href", "https://github.com/johncharlessarwi-dot/wpms");
});
