/* Espace Idées & retours uniquement — régressions Studio 2.2.
 * Les anciennes destinations sont des fixtures inertes ; aucun service n’est contacté.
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
const RETIRED = "https://retired-payments.example/old-profile";
const KEYS = ["creatorName", "githubRepository", "portfolioUrl", "publicUrl"];
const OLD_UI =
  /donationUrl|donation-link|donation-unavailable|support-section|support-copy|payment-note|offrir un café|soutien financier|buymeacoffee/i;
let passed = 0;
const pass = (text) => console.log(`✓ ${++passed}. ${text}`);
async function ready(page) {
  await page.goto(BASE, { waitUntil: "networkidle" });
  await page.waitForFunction(() => !document.querySelector("#studio-loader"));
  await page.waitForTimeout(200);
}
async function ideasOnly(root) {
  await root.locator("#idea-form").waitFor();
  assert.equal(
    await root
      .locator("#support, #donation-link, .donation-unavailable, .payment-note")
      .count(),
    0,
  );
  assert(
    !/soutien|soutenir|donation|financier|paiement|offrir un café/i.test(
      await root.locator("body").innerText(),
    ),
  );
  assert((await root.locator("h1").innerText()).includes("Vos idées."));
  assert.equal(await root.locator("#idea-kind option").count(), 4);
  const urls = await root
    .locator("a[href]")
    .evaluateAll((xs) => xs.map((x) => x.getAttribute("href")));
  assert(!urls.some((url) => url.includes("retired-payments.example")));
}
async function download(page, action) {
  const pending = page.waitForEvent("download");
  await action();
  const file = await pending;
  const chunks = [];
  for await (const chunk of await file.createReadStream()) chunks.push(chunk);
  return { name: file.suggestedFilename(), bytes: Buffer.concat(chunks) };
}
function unzip(bytes) {
  const files = new Map();
  let p = 0;
  while (bytes.readUInt32LE(p) === 0x04034b50) {
    assert.equal(bytes.readUInt16LE(p + 8), 0);
    const size = bytes.readUInt32LE(p + 18),
      n = bytes.readUInt16LE(p + 26),
      e = bytes.readUInt16LE(p + 28),
      a = p + 30 + n + e;
    files.set(
      bytes.subarray(p + 30, p + 30 + n).toString(),
      bytes.subarray(a, a + size).toString(),
    );
    p = a + size;
  }
  return files;
}
function configFrom(source) {
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(source, sandbox);
  const config = sandbox.window.BLOCLIBRE_CREATOR;
  assert.deepEqual(Object.keys(config).sort(), KEYS);
  assert(!source.includes(RETIRED));
  assert(!OLD_UI.test(source));
  return config;
}
(async () => {
  const core = await fs.readFile(
    path.join(ROOT, "src/community-core.js"),
    "utf8",
  );
  const sandbox = { URL };
  vm.createContext(sandbox);
  vm.runInContext(core + "\nglobalThis.C = BloclibreCommunity;", sandbox);
  const C = sandbox.C;
  const publicConfig = configFrom(
    await fs.readFile(path.join(ROOT, "bloclibre.config.js"), "utf8"),
  );
  for (const url of [RETIRED, "javascript:alert(1)", "data:text/html,old"]) {
    const raw = { ...publicConfig, donationUrl: url, unknownField: url };
    assert.deepEqual(Object.keys(C.preferences(raw)).sort(), KEYS);
    const resolved = C.resolve(raw, BASE);
    assert(!Object.hasOwn(resolved, "donationUrl"));
    assert(!JSON.stringify(resolved).includes(url));
  }
  for (const name of [
    "index.html",
    "communaute.html",
    "bloclibre.config.js",
    "README.md",
    "COMMUNAUTE.md",
    "DEMARRAGE.md",
  ]) {
    const source = await fs.readFile(path.join(ROOT, name), "utf8");
    assert(
      !OLD_UI.test(source),
      `${name} contient encore l’ancienne interface`,
    );
  }
  pass(
    "Sources publiques, configuration et guides consacrés aux idées ; anciens champs ignorés par le noyau",
  );

  const browser = await chromium.launch({ headless: true });
  const errors = [],
    retiredRequests = [],
    requests = [];
  const watch = (context) => {
    context.on("page", (p) => p.on("pageerror", (e) => errors.push(e.message)));
    context.on("request", (r) => {
      requests.push({ url: r.url(), method: r.method() });
      if (r.url().includes("retired-payments.example"))
        retiredRequests.push(r.url());
    });
  };
  try {
    // A previously published configuration cannot recreate a removed interface.
    const legacy = await browser.newContext({
      viewport: { width: 1280, height: 900 },
    });
    watch(legacy);
    await legacy.route("https://retired-payments.example/**", (r) => r.abort());
    await legacy.route("**/bloclibre.config.js", (r) =>
      r.fulfill({
        contentType: "text/javascript; charset=utf-8",
        body:
          "window.BLOCLIBRE_CREATOR = " +
          JSON.stringify({ ...publicConfig, donationUrl: RETIRED }) +
          ";",
      }),
    );
    const lp = await legacy.newPage();
    await lp.goto(new URL("communaute.html", BASE).href, {
      waitUntil: "networkidle",
    });
    await ideasOnly(lp);
    assert.equal(await lp.title(), "Idées & retours — bloclibre");
    await ready(lp);
    await lp.locator(".studio-rail [data-open-community]").click();
    await ideasOnly(lp.frameLocator("#community-frame"));
    await lp.locator("[data-open-creator-settings]").click();
    assert.deepEqual(
      await lp
        .locator("[data-creator-field]")
        .evaluateAll((xs) => xs.map((x) => x.dataset.creatorField).sort()),
      KEYS,
    );
    assert(
      !/soutien|donation|financier|paiement/i.test(
        await lp.locator(".studio-creator-modal").innerText(),
      ),
    );
    await legacy.close();
    pass(
      "Ancienne configuration publiée : page et studio restent uniquement orientés idées, avec quatre réglages",
    );

    // Old browser overrides keep their valid destinations but cannot reintroduce unknown fields.
    const context = await browser.newContext({
      viewport: { width: 1512, height: 982 },
      acceptDownloads: true,
    });
    watch(context);
    await context.route("https://retired-payments.example/**", (r) =>
      r.abort(),
    );
    await context.route("https://github.com/**", (r) =>
      r.fulfill({
        contentType: "text/html; charset=utf-8",
        body: "<!doctype html><title>GitHub intercepté</title><p>Aucune publication réelle.</p>",
      }),
    );
    const oldBase = { ...publicConfig, donationUrl: RETIRED };
    const oldValues = {
      ...oldBase,
      publicUrl: "https://ideas-owner.github.io/studio/",
      githubRepository: "https://github.com/ideas-owner/ideas-only",
    };
    await context.addInitScript(
      ({ base, values, origin }) => {
        if (window !== window.top || location.origin !== origin) return;
        const scope =
          location.pathname.replace(/index\.html$/i, "").replace(/\/$/, "") ||
          "/";
        const key = `bloclibre.creator.v1:${scope}`;
        if (!localStorage.getItem(key))
          localStorage.setItem(
            key,
            JSON.stringify({ base: JSON.stringify(base), values }),
          );
      },
      { base: oldBase, values: oldValues, origin: new URL(BASE).origin },
    );
    const page = await context.newPage();
    await ready(page);
    await page
      .locator("#project-title")
      .fill("Projet conservé · idées seulement");
    await page.locator(".studio-rail [data-open-community]").click();
    await ideasOnly(page.frameLocator("#community-frame"));
    assert.equal(
      await page
        .frameLocator("#community-frame")
        .locator(".repo-label")
        .innerText(),
      "ideas-owner/ideas-only",
    );
    await page.locator("[data-open-creator-settings]").click();
    assert.equal(
      await page.locator("#creator-githubRepository").inputValue(),
      oldValues.githubRepository,
    );
    assert.equal(await page.locator("#creator-donationUrl").count(), 0);
    await page.locator("[data-save-creator]").click();
    const state = await page.evaluate(() => {
      const key = Object.keys(localStorage).find((x) =>
        x.startsWith("bloclibre.creator.v1:"),
      );
      return JSON.parse(localStorage.getItem(key));
    });
    assert.deepEqual(Object.keys(state.values).sort(), KEYS);
    assert(!JSON.stringify(state).includes(RETIRED));
    pass(
      "Ancien aperçu local migré : dépôt et URL conservés, champs obsolètes exclus puis retirés au prochain enregistrement",
    );

    const config = await download(page, () =>
      page.locator("[data-download-creator-config]").click(),
    );
    assert.equal(config.name, "bloclibre.config.js");
    assert.equal(
      configFrom(config.bytes.toString()).githubRepository,
      oldValues.githubRepository,
    );
    const pack = await download(page, () =>
      page.locator("[data-download-community-pack]").click(),
    );
    const files = unzip(pack.bytes);
    assert.deepEqual([...files.keys()].sort(), [
      "LICENSE",
      "LIRE-CONFIGURATION.md",
      "bloclibre.config.js",
      "communaute.html",
    ]);
    configFrom(files.get("bloclibre.config.js"));
    assert.equal(
      files.get("LICENSE"),
      await fs.readFile(path.join(ROOT, "LICENSE"), "utf8"),
    );
    for (const [name, text] of files) {
      assert(!OLD_UI.test(text), name);
      assert(!text.includes(RETIRED), name);
      assert(!text.includes("Projet conservé · idées seulement"), name);
    }
    await page.keyboard.press("Escape");
    await ready(page);
    assert.equal(
      await page.locator("#project-title").inputValue(),
      "Projet conservé · idées seulement",
    );
    pass(
      "Configuration et pack exportés sans ancien champ ni projet privé ; projet utilisateur intact après rechargement",
    );

    await page.locator(".studio-rail [data-open-community]").click();
    const frame = page.frameLocator("#community-frame");
    await ideasOnly(frame);
    await frame.locator("#idea-title").fill("Une idée pour la suite");
    await frame
      .locator("#idea-need")
      .fill("Je souhaite proposer une amélioration du studio.");
    const pending = context.waitForEvent("page");
    await frame.locator("#submit-idea").click();
    const popup = await pending;
    await popup.waitForLoadState();
    const issue = new URL(popup.url());
    assert.equal(
      issue.origin + issue.pathname,
      oldValues.githubRepository + "/issues/new",
    );
    assert.equal(
      issue.searchParams.get("title"),
      "[Idée] Une idée pour la suite",
    );
    assert(issue.searchParams.get("body").includes("Idées & retours"));
    assert(
      (await frame.locator("#idea-status").innerText()).includes(
        "Rien n’a été envoyé automatiquement",
      ),
    );
    await popup.close();
    await context.close();
    pass(
      "Une vraie issue préremplie reste préparée avec relecture et publication manuelles, sans envoi simulé",
    );

    const responsive = await browser.newContext();
    watch(responsive);
    const rp = await responsive.newPage();
    await rp.goto(new URL("communaute.html", BASE).href, {
      waitUntil: "networkidle",
    });
    for (const width of [320, 390, 768, 1280]) {
      await rp.setViewportSize({ width, height: 844 });
      await ideasOnly(rp);
      assert(
        (await rp.evaluate(() => document.documentElement.scrollWidth)) <=
          width,
        `Débordement à ${width}px`,
      );
    }
    await responsive.close();
    const nojs = await browser.newContext({ javaScriptEnabled: false });
    watch(nojs);
    const np = await nojs.newPage();
    await np.goto(new URL("communaute.html", BASE).href);
    assert((await np.locator("h1").innerText()).includes("Vos idées."));
    assert(
      (await np.locator("body").innerText()).includes("Activez JavaScript"),
    );
    assert(
      !/soutien|donation|financier|paiement/i.test(
        await np.locator("body").innerText(),
      ),
    );
    assert.equal(await np.locator("form").count(), 0);
    await nojs.close();
    assert.deepEqual(retiredRequests, []);
    assert(!requests.some((r) => r.method !== "GET"));
    assert.deepEqual(errors, []);
    pass(
      "Page responsive et secours sans JavaScript cohérents ; aucune ancienne destination contactée, aucun POST ni erreur JS",
    );
    console.log(
      `\n${passed} groupes Idées uniquement réussis — aucune publication réelle.`,
    );
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
