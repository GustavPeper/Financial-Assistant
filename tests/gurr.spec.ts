import { readFileSync } from "node:fs";
import { test, expect } from "@playwright/test";
import { profiles } from "../src/lib/demo";

const sections = readFileSync("docs/gurr-pilot.md", "utf8").split(/^## /m).slice(1);

test("Gurr receives each pilot conversation with only the selected profile's history", async ({ page }) => {
  test.setTimeout(120000);
  const sectionsByName = new Map(sections.map((section) => {
    const [name, ...lines] = section.split(/\r?\n/);
    return [name, lines.filter((line) => line.startsWith("> ")).map((line) => line.slice(2))];
  }));
  for (const profile of profiles) {
    const messages = sectionsByName.get(profile.name);
    expect(messages).toHaveLength(3);
    await page.goto("/?profil=" + profile.id);
    await expect(page).toHaveTitle("Gurr · Min översikt");
    await expect(page.locator("main > header strong")).toHaveText("Gurr");
    const chat = page.getByRole("region", { name: "Sparassistent Gurr" });
    await expect(chat.getByRole("heading", { name: "Prata med Gurr" })).toBeVisible();
    await expect(chat.getByLabel("Svar från")).toHaveValue("offline");
    const input = chat.getByRole("textbox");
    const previous: string[] = [];
    for (const text of messages!) {
      await input.fill(text);
      const response = page.waitForResponse((res) =>
        res.url().endsWith("/api/assistant") && res.request().postDataJSON().message === text
      );
      await input.press("Enter");
      const res = await response;
      expect(res.ok()).toBe(true);
      expect(res.request().postDataJSON()).toMatchObject({
        profile: profile.id, provider: "offline", recent: previous,
      });
      const answer = await res.json();
      expect(answer.text.trim()).not.toBe("");
      await expect(input).toHaveValue("");
      previous.push(text, answer.text.slice(0, 1200));
    }
  }
});
