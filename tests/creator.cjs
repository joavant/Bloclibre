/* Crédits Joavant, portfolio et licence MIT — régressions 2.2.0.
 * Aucune visite externe réelle : le portfolio est intercepté lors du clic de test.
 */
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const vm = require("node:vm");
const ROOT = path.resolve(__dirname, "..");
const BASE = (process.env.BASE_URL || "http://127.0.0.1:8000").replace(
  /\/?$/,
  "/",
);
const PORTFOLIO = "https://joavant.github.io/portfolio/";
let passed = 0;
const pass = (message) => {
  passed++;
  console.log(`✓ ${message}`);
};
async function ready(page) {
  await page.goto(BASE, { waitUntil: "networkidle" });
  await page.waitForFunction(() => !document.querySelector("#studio-loader"));
  await page.waitForTimeout(160);
}
async function download(page, action) {
  const pending = page.waitForEvent("download");
  await action();
  const dl = await pending,
    chunks = [];
  for await (const chunk of await dl.createReadStream()) chunks.push(chunk);
  return Buffer.concat(chunks);
}
function unzip(bytes) {
  const result = new Map();
  let p = 0;
  while (bytes.readUInt32LE(p) === 0x04034b50) {
    assert.equal(bytes.readUInt16LE(p + 8), 0);
    const size = bytes.readUInt32LE(p + 18),
      n = bytes.readUInt16LE(p + 26),
      e = bytes.readUInt16LE(p + 28),
      a = p + 30 + n + e;
    result.set(
      bytes.subarray(p + 30, p + 30 + n).toString(),
      bytes.subarray(a, a + size).toString(),
    );
    p = a + size;
  }
  return result;
}
(async () => {
  const source = await fs.readFile(
    path.join(ROOT, "src/community-core.js"),
    "utf8",
  );
  const box = { URL };
  vm.createContext(box);
  vm.runInContext(source + "\nglobalThis.C=BloclibreCommunity;", box);
  const C = box.C;
  assert.equal(C.resolve().creatorName, "Joavant");
  assert.equal(C.resolve().portfolioUrl, PORTFOLIO);
  assert.equal(
    C.resolve({ creatorName: "Une autre personne" }).portfolioUrl,
    "",
  );
  assert.equal(
    C.resolve({ creatorName: "Autre", portfolioUrl: "javascript:alert(1)" })
      .portfolioUrl,
    "",
  );
  assert(
    !C.creatorLink({
      creatorName: "<img src=x onerror=alert(1)>",
      portfolioUrl: "data:text/html,piège",
    }).includes("<img"),
  );
  const destinations = C.resolve(
    { creatorName: "Joavant", portfolioUrl: PORTFOLIO },
    "https://joavant.github.io/constructeur/",
  );
  assert.equal(
    destinations.githubRepository,
    "https://github.com/joavant/constructeur",
  );
  assert.equal(
    destinations.communityUrl,
    "https://joavant.github.io/constructeur/communaute.html",
  );
  assert(!Object.hasOwn(destinations, "donationUrl"));
  pass(
    "Portfolio distinct du dépôt d’idées et du constructeur ; URL sûres et anciens réglages sans faux lien",
  );
  const browser = await chromium.launch({ headless: true });
  const errors = [],
    external = [];
  const context = await browser.newContext({
    viewport: { width: 1512, height: 982 },
    acceptDownloads: true,
  });
  context.on("page", (p) => p.on("pageerror", (e) => errors.push(e.message)));
  context.on("request", (r) => {
    if (r.url().startsWith("https:")) external.push(r.url());
  });
  await context.route(PORTFOLIO, (r) =>
    r.fulfill({
      contentType: "text/html; charset=utf-8",
      body: "<!doctype html><title>Portfolio intercepté</title><p>Aucune visite réelle.</p>",
    }),
  );
  const page = await context.newPage();
  try {
    await ready(page);
    assert(
      (await page.locator(".open-source-note").innerText()).includes(
        "Créé par Joavant",
      ),
    );
    const credit = page.locator(".open-source-note .creator-profile-link");
    assert.equal(await credit.getAttribute("href"), PORTFOLIO);
    assert.equal(await credit.getAttribute("target"), "_blank");
    assert((await credit.getAttribute("rel")).includes("noopener"));
    await page.locator("#project-menu-toggle").click();
    await page.locator('[data-menu-action="about"]').click();
    assert.equal(
      await page
        .locator(".about-creator-credit .creator-profile-link")
        .getAttribute("href"),
      PORTFOLIO,
    );
    assert(
      (await page.locator(".about-license").innerText()).includes(
        "Licence MIT",
      ),
    );
    await page.keyboard.press("Escape");
    await page.locator(".studio-rail [data-open-community]").click();
    const frame = page.frameLocator("#community-frame");
    await frame.locator("#idea-form").waitFor();
    assert.equal(
      await frame
        .locator(".page-footer .creator-profile-link")
        .getAttribute("href"),
      PORTFOLIO,
    );
    assert(
      (await frame.locator(".page-footer").innerText()).includes(
        "Créé par Joavant",
      ),
    );
    assert.equal(await frame.locator("#donation-link").count(), 0);
    assert(await frame.locator("#submit-idea").isDisabled());
    assert.deepEqual(external, []);
    const pending = context.waitForEvent("page");
    await frame.locator(".page-footer .creator-profile-link").click();
    const popup = await pending;
    await popup.waitForURL(PORTFOLIO);
    await popup.waitForLoadState();
    assert.equal(await popup.title(), "Portfolio intercepté");
    await popup.close();
    await page.keyboard.press("Escape");
    pass(
      "Créé par Joavant dans le studio, À propos et Idées & retours ; vrai lien sûr, sans chargement externe avant clic",
    );

    await page.locator("#project-menu-toggle").click();
    await page.locator("[data-open-creator-settings]").click();
    assert.equal(
      await page.locator("#creator-portfolioUrl").inputValue(),
      PORTFOLIO,
    );
    await page.locator("#creator-portfolioUrl").fill("javascript:alert(1)");
    await page.locator("[data-save-creator]").click();
    assert(
      !(await page
        .locator("#creator-portfolioUrl")
        .evaluate((el) => el.checkValidity())),
    );
    await page.locator("#creator-portfolioUrl").fill("");
    await page.locator("[data-save-creator]").click();
    assert.equal(
      await page.locator(".open-source-note .creator-profile-link").count(),
      0,
    );
    assert(
      (await page.locator(".open-source-note").innerText()).includes("Joavant"),
    );
    await page.locator("[data-reset-creator]").click();
    assert.equal(
      await page.locator("#creator-portfolioUrl").inputValue(),
      PORTFOLIO,
    );
    const cfg = await download(page, () =>
      page.locator("[data-download-creator-config]").click(),
    );
    const globals = { window: {} };
    vm.createContext(globals);
    vm.runInContext(cfg.toString(), globals);
    assert.equal(globals.window.BLOCLIBRE_CREATOR.portfolioUrl, PORTFOLIO);
    assert(!Object.hasOwn(globals.window.BLOCLIBRE_CREATOR, "donationUrl"));
    assert.equal(globals.window.BLOCLIBRE_CREATOR.githubRepository, "");
    assert.equal(globals.window.BLOCLIBRE_CREATOR.publicUrl, "");
    await page.keyboard.press("Escape");
    await ready(page);
    assert.equal(
      await page
        .locator(".open-source-note .creator-profile-link")
        .getAttribute("href"),
      PORTFOLIO,
    );
    pass(
      "Portfolio configurable, retirable et réinitialisable ; validation HTTPS et configuration téléchargée sans altérer les autres destinations",
    );

    const license = await fs.readFile(path.join(ROOT, "LICENSE"), "utf8");
    assert(license.includes("Copyright (c) 2026 Joavant (" + PORTFOLIO + ")"));
    assert(license.includes("Copyright (c) 2026 bloclibre contributors"));
    assert(license.includes("Permission is hereby granted, free of charge"));
    for (const file of ["index.html", "communaute.html"])
      assert(
        (await fs.readFile(path.join(ROOT, file), "utf8")).includes(license),
      );
    await page.locator('[data-inspector-tab="theme"]').click();
    await page.locator('[data-setting="showSiteName"]').uncheck();
    await page.locator('[data-setting="showAttribution"]').uncheck();
    const project = JSON.parse(
      (await download(page, () => page.keyboard.press("Control+s"))).toString(),
    );
    assert(!JSON.stringify(project).includes(PORTFOLIO));
    assert.equal(project.settings.showAttribution, false);
    await page.locator("#export-button").click();
    for (const mode of ["full", "fragment"]) {
      await page.locator(`[data-export-mode="${mode}"]`).click();
      const html = await page.locator("#export-code").innerText();
      assert(html.includes(license));
      assert(!html.includes('<div class="bl-site-signature"'));
    }
    const zip = unzip(
      await download(page, () => page.locator("[data-export-zip]").click()),
    );
    assert.equal(zip.get("LICENSE.txt"), license);
    for (const [name, html] of zip)
      if (name.endsWith(".html")) {
        assert(html.includes(license));
        assert(!html.includes('<div class="bl-site-signature"'));
      }
    await page.keyboard.press("Escape");
    pass(
      "MIT inchangée, anciens crédits conservés et Joavant ajouté aux notices ; signatures des sites toujours facultatives et JSON séparé",
    );

    await page.goto(new URL("communaute.html", BASE).href, {
      waitUntil: "networkidle",
    });
    assert.equal(
      await page
        .locator(".page-footer .creator-profile-link")
        .getAttribute("href"),
      PORTFOLIO,
    );
    for (const width of [320, 390, 768, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      assert(
        (await page.evaluate(() => document.documentElement.scrollWidth)) <=
          width,
      );
    }
    const without = await browser.newContext();
    without.on("page", (p) => p.on("pageerror", (e) => errors.push(e.message)));
    await without.route("**/bloclibre.config.js", (r) => r.abort());
    const nc = await without.newPage();
    await ready(nc);
    assert.equal(
      await nc
        .locator(".open-source-note .creator-profile-link")
        .getAttribute("href"),
      PORTFOLIO,
    );
    await nc.goto(new URL("communaute.html", BASE).href, {
      waitUntil: "networkidle",
    });
    assert.equal(
      await nc
        .locator(".page-footer .creator-profile-link")
        .getAttribute("href"),
      PORTFOLIO,
    );
    await without.close();
    const nojs = await browser.newContext({ javaScriptEnabled: false });
    const nj = await nojs.newPage();
    await nj.goto(new URL("communaute.html", BASE).href);
    assert.equal(
      await nj.locator(".fallback-creator a").getAttribute("href"),
      PORTFOLIO,
    );
    await nojs.close();
    assert.deepEqual(errors, []);
    pass(
      "Page publique responsive, valeurs de secours sans configuration, crédit consultable sans JS et aucune erreur JavaScript",
    );
    console.log(
      `\n${passed} groupes crédits créateur réussis — aucun envoi réel.`,
    );
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
