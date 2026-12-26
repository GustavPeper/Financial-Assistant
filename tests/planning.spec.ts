import { test, expect } from "@playwright/test";

test("a slow model can be skipped without losing the question", async ({page}) => {
  await page.goto("/?profil=amir");
  await page.getByText("Planera mitt sparande").click();
  await page.getByLabel("Tolka svar med").selectOption("ollama");
  await page.route("**/api/planner", () => {});
  const field = page.getByLabel("Ditt svar");
  await field.fill("Hur mycket kan jag spara på 24 månader?");
  await field.press("Enter");
  await page.getByRole("button", {name:"Fortsätt i guidat läge"}).click();
  await expect(page.getByLabel("Tolka svar med")).toHaveValue("guided");
  await expect(page.getByText(/Räkneexempel för 24 månader/)).toBeVisible();
  await field.fill("60000");
  await field.press("Enter");
  await expect(page.getByRole("button",{name:"Börjar från noll"})).toBeVisible();
});

test("Noel adjusts a plan with local interpretation and can recover offline", async ({ page }) => {
  await page.setViewportSize({width: 375, height: 812});
  await page.goto("/?profil=noel");
  await page.getByText("Få ekonomin i balans").click();
  const field = page.getByRole("textbox", { name: "Ditt svar" });
  await field.fill("Shopping 4000");
  await field.press("Enter");
  await expect(page.getByText(/saknas fortfarande 2\s322,7 kr/)).toBeVisible();
  await page.getByLabel("Tolka svar med").selectOption("ollama");
  await page.route("**/api/planner", route => route.fulfill({ json: { intent: "Shopping" } }));
  await field.fill("Restauranger 2500");
  await field.press("Enter");
  await page.getByRole("button", { name: "Ja, visa planen" }).click();
  await expect(page.getByText(/Testa de här månadsgränserna/)).toBeVisible();
  await page.route("**/api/planner", route => route.fulfill({ status: 503 }));
  await field.fill("Minska Shopping med 1000");
  await field.press("Enter");
  await expect(page.getByText(/Kunde inte nå/)).toBeVisible();
  await expect(page.getByText(/saknas fortfarande 2\s822,7 kr/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

test("clear answers work even when Ollama cannot classify free text", async ({ page }) => {
  await page.goto("/?profil=amir");
  await page.getByText("Planera mitt sparande").click();
  await page.getByLabel("Tolka svar med").selectOption("ollama");
  const field = page.getByLabel("Ditt svar");
  let requests = 0;
  await page.route("**/api/planner", route => {
    requests++;
    return route.fulfill({ json: { intent: "uncertain" } });
  });
  await field.fill("60 000 kr om 2 år");
  await field.press("Enter");
  await expect(page.getByText(/Hur mycket har du redan avsatt/)).toBeVisible();
  await field.fill("5 000 eller 6 000 kr");
  await field.press("Enter");
  await expect(page.getByText(/Inget har ändrats.*5 000 kr/)).toBeVisible();
  await expect(field).toHaveValue("5 000 eller 6 000 kr");
  await field.fill("5 000 kr");
  await field.press("Enter");
  await expect(page.getByText(/Målet är 60\s000 kr om 24 månader.*5\s000 kr/)).toBeVisible();
  expect(requests).toBe(1);
});

test("Amir tries a goal, changes it, then switches profiles", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/?profil=amir");
  await page.getByText("Planera mitt sparande").click();
  const field = page.getByRole("textbox", { name: "Ditt svar" });
  await field.fill("60 000 kr om två år");
  await field.press("Enter");
  await page.getByRole("button", { name: "Börjar från noll" }).click();
  await page.getByRole("button", { name: "Ja, räkna ut" }).click();
  await expect(page.getByText(/10 av 12 redovisade månader/)).toBeVisible();
  await page.getByLabel("Tolka svar med").selectOption("ollama");
  const requests: {context:{hasBuffer:boolean,horizon:number}}[] = [];
  await page.route("**/api/planner", route => {
    requests.push(route.request().postDataJSON());
    return route.fulfill({ json: requests.length === 1 ? {intent:"uncertain"} :
      {intent:"discuss",topics:["compare"],next:"horizon"} });
  });
  await field.fill("Jag behöver en plan de närmsta 24 månaderna. Hur mycket kan jag spendera, spara och lägga i buffert eller ETF?");
  await field.press("Enter");
  await expect(page.getByText(/Räkneexempel för 24 månader/)).toBeVisible();
  await field.fill("Buffert 12 000 kr");
  await field.press("Enter");
  await expect(page.getByText(/Totalt sparande: 3\s000 kr/)).toBeVisible();
  expect(requests).toHaveLength(1);
  await field.fill("Och om jag bara har ett år?");
  await field.press("Enter");
  await expect(page.getByText(/Totalt sparande: 6\s000 kr/)).toBeVisible();
  expect(requests[1].context).toMatchObject({hasBuffer:true,horizon:24});
  expect(JSON.stringify(requests[1])).not.toContain("12 000");
  await field.fill("Sex månader till");
  await field.press("Enter");
  await expect(page.getByText(/Räkneexempel för 18 månader/)).toBeVisible();
  await field.fill("Skulle det funka med 1 800 kr i månaden?");
  await field.press("Enter");
  await expect(page.getByText(/saknas 27\s600 kr vid måldatumet/)).toBeVisible();
  await field.fill("Ändra till 3 år");
  await field.press("Enter");
  await page.getByRole("button", { name: "Ja, räkna ut" }).click();
  await expect(page.getByText(/1\s666,67 kr/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  await page.getByRole("link", { name: "Elin" }).click();
  await expect(page.getByText(/60\s000 kr om/)).toHaveCount(0);
});
