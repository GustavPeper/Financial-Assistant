import { test, expect } from "@playwright/test";
import { journey } from "../evals/assistant";

test("job, home and ETF journey stays with this profile", async ({ page }) => {
  test.setTimeout(120000);
  await page.goto("/?profil=amir");
  const chat = page.getByRole("region", { name: "Sparassistent" });
  const input = chat.getByRole("textbox");
  await expect(input).toBeEnabled({ timeout: 20000 });
  if (process.env.ASSISTANT_TEST_DATABASE && (await chat.getByText("Ta bort plan").isVisible())) {
    await chat.getByText("Ta bort plan").click();
    await chat.getByText("Bekräfta borttagning").click();
    await expect(chat).not.toContainText("Sparad plan");
  }
  async function send(text: string) {
    await input.fill(text);
    await input.press("Enter");
    await expect(input).toHaveValue("");
  }
  for (const message of journey) await send(message);
  await expect(chat.getByText("A · Bostad först")).toBeVisible();
  await send("What if I want to buy the house three years earlier?");
  await expect(chat.getByText(/84 månader · buffert först/)).toBeVisible();
  if (process.env.ASSISTANT_TEST_DATABASE) {
    await chat.getByText("Välj plan A").click();
    await chat.getByText("Bekräfta sparande").click();
    await expect(chat.getByText(/Sparad plan A/)).toBeVisible();
    const url = new URL(page.url());
    const post = (data: object) =>
      page.request.post("/api/assistant", {
        headers: { origin: url.origin },
        data: { profile: "amir", ...data },
      });
    const current = await (await post({ action: "read" })).json();
    expect(current.data.choice).toBe("A");
    expect((await post({ action: "save", data: current.data })).status()).toBe(409);
    expect(
      (
        await post({ action: "delete", confirmedAt: current.confirmedAt, version: current.version + 1 })
      ).status(),
    ).toBe(409);
    expect(
      (
        await post({
          action: "replace",
          confirmedAt: current.confirmedAt,
          version: current.version,
          data: { ...current.data, monthly: -1 },
        })
      ).status(),
    ).toBe(400);
    await page.reload();
    await chat.getByText("Utgå från sparad plan").click();
    await send("Test ETF 700");
    await expect(chat.getByText(/Sparad plan A/)).toBeVisible();
    await chat.getByText("Välj plan B").click();
    await chat.getByText("Bekräfta ersättning").click();
    await expect(chat.getByText(/Sparad plan B.*version 2/)).toBeVisible();
  }
  await page.getByRole("link", { name: "Elin" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Elin");
  await expect(chat).not.toContainText(/Sparad plan|84 månader|Tidigare meddelanden/);
  if (process.env.ASSISTANT_TEST_DATABASE) {
    await page.getByRole("link", { name: "Amir" }).click();
    await chat.getByText("Ta bort plan").click();
    await chat.getByText("Bekräfta borttagning").click();
    await expect(chat).not.toContainText("Sparad plan");
  }
});

test("failed AI turns preserve the message and wait for an explicit mode choice", async ({ page }) => {
  await page.goto("/?profil=elin");
  const chat = page.getByRole("region", { name: "Sparassistent" });
  const input = chat.getByRole("textbox");
  await input.fill("Jag vill spara till ett hus inom tio år");
  await input.press("Enter");
  await expect(input).toHaveValue("");
  await chat.getByRole("combobox").selectOption("ollama");
  const drafts: unknown[] = [];
  await page.route("**/api/assistant", async (route) => {
    const body = route.request().postDataJSON();
    if (body.provider !== "ollama") return route.continue();
    drafts.push(body.draft);
    return route.fulfill({ json: { fallback: true, failure: "timeout" } });
  });
  const text = "Tre år tidigare";
  await input.fill(text);
  await input.press("Enter");
  await expect(chat.getByRole("alert")).toBeVisible();
  await expect(input).toHaveValue(text);
  await chat.getByText("Försök igen med AI").click();
  await chat.getByText("Fortsätt med lokala regler").click();
  await expect(chat.getByText(/84 månader/)).toBeVisible();
  expect(drafts).toHaveLength(2);
  expect(drafts[0]).toEqual(drafts[1]);
});
