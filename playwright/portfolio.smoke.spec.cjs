const { test, expect } = require("@playwright/test");

const publicPages = [
  "/",
  "/about",
  "/projects",
  "/updates",
  "/services",
  "/pricing",
  "/resume",
  "/contact",
  "/bizflow-ai",
  "/pharmaflow-wpms",
  "/terms",
  "/privacy",
];

for (const route of publicPages) {
  test(`public page ${route} loads with a main heading`, async ({ page }) => {
    const response = await page.goto(route);
    expect(response?.status()).toBe(200);
    await expect(page.locator("main h1").first()).toBeVisible();
  });
}

test("mobile navigation opens, focuses its first link and restores focus after Escape", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/about");
  const toggle = page.locator("#menu");
  const firstLink = page.locator("#nav a").first();

  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(firstLink).toBeFocused();

  await page.keyboard.press("Escape");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(toggle).toBeFocused();
});

test("mobile navigation closes when the user taps outside it", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/about");
  const toggle = page.locator("#menu");

  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  const brand = page.locator(".brand");
  await brand.evaluate((link) => {
    link.addEventListener("click", (event) => event.preventDefault(), { once: true });
  });
  await brand.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
});

test("contact form validates required fields and Tanzanian mobile numbers without submitting", async ({
  page,
}) => {
  await page.goto("/");
  const form = page.locator("#project-form");
  const phone = form.locator('[name="phone"]');

  await expect(form).toBeVisible();
  await expect(form).toHaveAttribute("id", "project-form");
  await expect(form.locator('[name="name"]')).toHaveAttribute("required", "");
  await expect(form.locator('[name="email"]')).toHaveAttribute("required", "");

  await form.locator('[name="name"]').fill("Test Visitor");
  await form.locator('[name="email"]').fill("visitor@example.com");
  await phone.fill("12345678");
  await expect.poll(() => phone.evaluate((input) => input.validity.valid)).toBe(false);

  await phone.fill("0712345678");
  await form.locator('[name="service"]').selectOption({ label: "Custom website" });
  await form.locator('[name="message"]').fill("I need a business website with an enquiry form.");
  await expect.poll(() => form.evaluate((element) => element.checkValidity())).toBe(true);
});

test("resume exposes a valid downloadable PDF", async ({ page, request }) => {
  await page.goto("/resume");
  const link = page.getByRole("link", { name: /Download PDF CV/i });
  await expect(link).toHaveAttribute("href", "/assets/John-Charles-Sarwi-CV.pdf");
  const response = await request.get("/assets/John-Charles-Sarwi-CV.pdf");
  expect(response.status()).toBe(200);
  expect((await response.body()).subarray(0, 5).toString("ascii")).toBe("%PDF-");
});
