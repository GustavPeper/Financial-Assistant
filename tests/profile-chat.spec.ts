import { test, expect } from "@playwright/test";

test("local profile opening makes no inference requests and discards another profile's draft", async ({
  page,
}) => {
  const sent: string[] = [];
  await page.route("**/api/assistant", (route) => {
    const body = route.request().postDataJSON();
    if (body.action === "read") return route.continue();
    sent.push(body.profile);
    return route.fulfill({
      json: {
        text: "Tänk på månader med lägre inkomster.",
        language: "sv",
        draft: { strategy: "flexible", monthly: 240000 },
      },
    });
  });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/?profil=elin");
  const chat = page.getByRole("region", { name: "Sparassistent" });
  await expect(chat.getByText(/varierade inkomsten/)).toBeVisible();
  expect(sent).toHaveLength(0);
  await chat.getByLabel("Svar från").selectOption("ollama");
  await chat.getByRole("textbox").fill("What if business slows?");
  await chat.getByRole("textbox").press("Enter");
  await expect(chat.getByText(/Spara högst/)).toBeVisible();
  await page.getByRole("link", { name: "Noel" }).click();
  await expect(chat.getByText(/saknades i snitt/)).toBeVisible();
  await expect(chat.getByText(/Spara högst/)).toHaveCount(0);
  expect(sent).toEqual(["elin"]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

test("review and replace independent plans without a home or ETF", async ({ page }) => {
  test.skip(!process.env.ASSISTANT_TEST_DATABASE, "Requires a disposable PostgreSQL database");
  await page.goto("/?profil=eva");
  const chat = page.getByRole("region", { name: "Sparassistent" });
  await expect(chat.getByRole("textbox")).toBeEnabled();
  if (await chat.getByText("Ta bort plan").isVisible()) {
    await chat.getByText("Ta bort plan").click();
    await chat.getByText("Bekräfta borttagning").click();
    await expect(chat.getByText(/Sparad plan/)).toHaveCount(0);
  }
  for (const [kind, values, title] of [
    ["flexible", ["1200"], "Flexibelt sparande"],
    ["reserve", ["5000", "30000", "2500"], "Buffert"],
    ["recovery", ["22000", "23500", "500", "0", "2100"], "Budget i balans"],
  ] as const) {
    await chat.getByText("Planera buffert, flexibelt sparande eller budget").click();
    await chat.getByLabel("Typ av plan").selectOption(kind);
    for (const [i, n] of values.entries()) await chat.getByRole("spinbutton").nth(i).fill(n);
    await chat.getByText("Granska planen").click();
    await expect(chat.getByText("Sparad plan " + title, { exact: false })).toHaveCount(0);
    await chat.getByText(kind === "flexible" ? "Bekräfta sparande" : "Bekräfta ersättning").click();
    await expect(chat.getByText("Sparad plan " + title, { exact: false })).toBeVisible();
    await page.reload();
    await expect(chat.getByText("Sparad plan " + title, { exact: false })).toBeVisible();
  }
  await chat.getByText("Ta bort plan").click();
  await chat.getByText("Bekräfta borttagning").click();
  await expect(chat.getByText(/Sparad plan/)).toHaveCount(0);
});
