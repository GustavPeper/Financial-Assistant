import { test, expect } from "@playwright/test";

test("retry preserves the prompt, a hypothetical keeps the approved plan", async ({page}) => {
  let count = 0;
  const plan = {monthly:500000,bufferMonthly:100000,months:12,upcoming:0,reserve:0,bufferGoal:2000000};
  await page.route("**/api/journey/chat", async route => {
    const body = route.request().postDataJSON();
    expect(body.consent).toBe(true);
    if (++count === 1) return route.fulfill({status:503});
    if (count === 2) expect(body.message).toBe("En resa");
    else {
      expect(body.recent[0].text).toBe("En resa");
      expect(body.draft.monthly).toBe(500000);
    }
    const draft = count === 2 ? plan : {...plan, monthly:300000};
    return route.fulfill({json:{text:"Här är ett förslag.", rows:[{date:"2025-01",remaining:800000}],
      draft,plan:draft,preview:count>2,offline:false}});
  });
  await page.goto("/");
  await page.getByText("Kom igång").click();
  await page.getByRole("textbox").fill("En resa");
  await page.getByText("Fortsätt").click();
  expect(count).toBe(0);
  await page.getByText("Ja, analysera min ekonomi").click();
  await page.getByRole("button",{name:"Försök igen"}).click();
  await page.getByText("Visa min sparplan").click();
  await page.getByText("Godkänn planen").click();
  await page.getByText("Fråga Gurr om planen").click();
  await page.getByRole("textbox").fill("Tänk om jag bara sparar 3000?");
  await page.getByRole("textbox").press("Enter");
  await expect(page.getByText("Granska alternativet")).toBeVisible();
  await page.getByText("Till godkänd plan").click();
  await expect(page.getByRole("heading",{level:1})).toHaveText("5 000 kr");
  await page.getByText("Fråga Gurr om planen").click();
  await page.getByRole("textbox").fill("Hur ser min godkända plan ut?");
  await page.getByRole("textbox").press("Enter");
  await expect(page.getByRole("textbox")).toHaveValue("");
  await expect.poll(() => count).toBe(4);
});

test("consented guided chat, monthly split, review, return and reset", async ({page}) => {
  await page.setViewportSize({width:320,height:720});
  await page.goto("/");
  await page.getByText("Kom igång").click();
  await page.getByRole("textbox").fill("Jag vill spara 40 000 kr till en resa");
  await page.getByText("Fortsätt").click();
  await page.getByText("Ja, analysera min ekonomi").click();
  const log = page.getByRole("log");
  for (const [question, answer] of [["större utgifter","Nej"],["redan i buffert","10000"],
    ["stor buffert","20000"],["bufferten varje månad","1000"]]) {
    await expect(log).toContainText(question);
    await page.getByRole("textbox").fill(answer);
    await page.getByText("Skicka",{exact:true}).click();
  }
  await page.getByText("Visa min sparplan").click();
  await page.getByLabel("Totalt per månad").fill("5000");
  await page.getByLabel("Till bufferten per månad").fill("5500");
  await expect(page.getByText("Godkänn planen")).toBeDisabled();
  await page.getByLabel("Till bufferten per månad").fill("1000");
  await page.getByText("Godkänn planen").click();
  await expect(page.getByText("Månad 1 av 10")).toBeVisible();
  await expect(page.getByText("11 000 kr av 20 000 kr", { exact:true })).toBeVisible();
  await page.getByRole("slider").press("End");
  await expect(page.getByText("Månad 10 av 10")).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.getByText("Fråga Gurr om planen").click();
  await expect(log).toContainText("större utgifter");
  await page.getByText("Börja om").click();
  await expect(page.getByRole("textbox")).toHaveValue("");
  await page.getByRole("textbox").fill("Nytt mål");
  await page.getByText("Fortsätt").click();
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("chat endpoint refuses analysis without consent", async ({request,baseURL}) => {
  const response = await request.post("/api/journey/chat", {
    headers: {Origin:baseURL!}, data:{message:"Hej",draft:{},recent:[],consent:false}
  });
  expect(response.status()).toBe(400);
});

test("one prompt, editable plan and approval before any monthly steps", async ({page}) => {
  await page.goto("/");
  const calls: string[] = [];
  page.on("request", r => { if (r.url().includes("/api/")) calls.push(r.url()); });
  await expect(page.getByRole("heading")).toHaveText("Välkommen till Gurr, din ekonomiska assistent!");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", {name:/Kom igång/})).toBeFocused();
  await page.keyboard.press("Enter");
  await page.getByRole("textbox").fill("Spara 12 000 kr på 6 månader");
  await page.getByRole("button",{name:"Fortsätt"}).click();
  await expect(page.getByRole("dialog",{name:"Får Gurr analysera din ekonomi?"})).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("textbox")).toHaveValue("Spara 12 000 kr på 6 månader");
  await page.getByRole("button",{name:"Fortsätt"}).click();
  await page.getByRole("button",{name:"Nej tack"}).click();
  expect(calls).toEqual([]);
  await expect(page.getByLabel("Kronor per månad")).toHaveValue("2000");
  await expect(page.getByText("Nästa månad")).toHaveCount(0);
  await page.getByLabel("Antal månader").fill("4");
  await expect(page.getByLabel("Kronor per månad")).toHaveValue("3000");
  await page.getByRole("button",{name:/Godkänn/}).click();
  await expect(page.getByText("Månad 1 av 4")).toBeVisible();
  await page.getByRole("button",{name:"Nästa månad"}).click();
  await expect(page.getByRole("heading")).toContainText("6 000 kr");
  await page.getByRole("slider").press("End");
  await expect(page.getByRole("heading")).toContainText("12 000 kr");
  await page.getByRole("button",{name:"Ändra planen"}).click();
  await expect(page.getByLabel("Antal månader")).toHaveValue("4");
});

test("narrow, reduced motion and a beginner with no amount", async ({page}) => {
  await page.setViewportSize({width:320,height:680});
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("/");
  await page.getByRole("button",{name:/Kom igång/}).click();
  await page.getByRole("textbox").fill("Jag vet inte hur jag ska börja");
  await page.getByRole("button",{name:"Fortsätt"}).click();
  await page.getByRole("button",{name:"Nej tack"}).click();
  await expect(page.getByLabel("Kronor per månad")).toHaveValue("");
  await expect(page.getByRole("button",{name:/Godkänn/})).toBeDisabled();
  await page.getByLabel("Kronor per månad").fill("500");
  await page.getByLabel("Antal månader").fill("1");
  await page.getByRole("button",{name:/Godkänn/}).click();
  await expect(page.getByText("Månad 1 av 1")).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
