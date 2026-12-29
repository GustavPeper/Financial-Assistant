import { test, expect } from "@playwright/test";

test("switches fictional profiles and exposes the chart as a table", async ({ page }) => {
  await page.goto("/?profil=sara");
  await expect(page.getByRole("heading", { name: "Sara i Uppsala" })).toBeVisible();
  await page.getByRole("link", { name: "Amir" }).click();
  await expect(page.getByRole("heading", { name: "Amir i Malmö" })).toBeVisible();
  await page.getByText("Visa alla belopp").click();
  await expect(page.locator("tbody tr")).toHaveCount(12);
  await expect(page.locator("tbody tr").last()).toContainText("2025-12");
});

test("analysis, evidence, regeneration and switching", async ({ page }) => {
  await page.goto("/?profil=noel");
  await page.getByRole("button", { name: "Analysera min ekonomi" }).click();
  await expect(page.getByText("Simulerad analys")).toBeVisible();
  await expect(page.getByText("Pengarna minskade")).toBeVisible();
  await page.getByText("Så har vi räknat").first().click();
  await expect(page.getByText(/Alla externa betalningar/)).toBeVisible();
  await page.getByRole("button", { name: "Analysera igen" }).click();
  await expect(page.getByRole("button", { name: "Analysera igen" })).toBeEnabled();
  await page.getByRole("link", { name: "Elin" }).click();
  await expect(page.getByText("Pengarna minskade")).toHaveCount(0);
});

test("all six reports expose traceable numbers at mobile width", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  for (const id of ["sara", "amir", "elin", "familj", "noel", "eva"]) {
    await page.goto("/?profil=" + id);
    await page.getByRole("button", { name: "Analysera min ekonomi" }).click();
    await expect(page.getByText("Simulerad analys")).toBeVisible();
    await expect(page.locator("article")).toHaveCount(3);
    await page.getByText("Så har vi räknat").first().click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  }
});

test("retry on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.route("**/api/analysis", route => route.fulfill({ status: 503 }));
  await page.goto("/?profil=sara");
  const analyse = page.getByRole("button", { name: "Analysera min ekonomi" });
  await expect(analyse).toBeEnabled();
  await analyse.press("Enter");
  await expect(page.getByRole("region", { name: "Din analys" }).getByRole("alert")).toBeVisible();
  await expect(page.getByRole("button", { name: "Försök igen" })).toBeEnabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});
