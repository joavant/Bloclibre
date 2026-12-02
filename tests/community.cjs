/* Régressions Studio 2.2 : signatures, configuration publique, idées & retours.
 * npm install && npx playwright install chromium ; serveur local :8000.
 * Toutes les destinations GitHub sont INTERCEPTÉES : aucun envoi réel.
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
let passed = 0;
const pass = (text) => {
  passed++;
  console.log(`✓ ${text}`);
};
const decode = (bytes) => Buffer.from(bytes).toString("utf8");
async function download(page, action) {
  const pending = page.waitForEvent("download");
  await action();
  const file = await pending,
    chunks = [];
  for await (const chunk of await file.createReadStream()) chunks.push(chunk);
  return { name: file.suggestedFilename(), bytes: Buffer.concat(chunks) };
}
function unzipStored(bytes) {
  const files = new Map();
  let pos = 0;
  while (bytes.readUInt32LE(pos) === 0x04034b50) {
    assert.equal(
      bytes.readUInt16LE(pos + 8),
      0,
      "ZIP natif non compressé attendu",
    );
    const size = bytes.readUInt32LE(pos + 18),
      nl = bytes.readUInt16LE(pos + 26),
      el = bytes.readUInt16LE(pos + 28);
    const name = bytes.subarray(pos + 30, pos + 30 + nl).toString(),
      start = pos + 30 + nl + el;
    files.set(name, bytes.subarray(start, start + size));
    pos = start + size;
  }
  assert(files.size > 0);
  return files;
}
async function ready(page, url = BASE) {
  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForFunction(() => !document.querySelector("#studio-loader"));
  await page.waitForTimeout(180);
}
async function projectJson(page) {
  const file = await download(page, () => page.keyboard.press("Control+s"));
  return JSON.parse(decode(file.bytes));
}
async function importJson(page, data) {
  await page.locator("#project-file-input").setInputFiles({
    name: "regression.bloclibre.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(data)),
  });
  await page.locator("[data-confirm]").click();
  await page.waitForTimeout(280);
}
(async () => {
  // Noyau sans navigateur : résolveurs purs et garde-fous d’URL.
  const core = await fs.readFile(
    path.join(ROOT, "src/community-core.js"),
    "utf8",
  );
  const sandbox = { URL };
  vm.createContext(sandbox);
  vm.runInContext(core + "\nglobalThis.C = BloclibreCommunity;", sandbox);
  const C = sandbox.C;
  const detected = [
    [
      "https://alice.github.io/constructeur/",
      "https://github.com/alice/constructeur",
    ],
    [
      "https://alice.github.io/constructeur/index.html?x=1#top",
      "https://github.com/alice/constructeur",
    ],
    [
      "https://alice.github.io/constructeur/communaute.html",
      "https://github.com/alice/constructeur",
    ],
    ["https://alice.github.io/", "https://github.com/alice/alice.github.io"],
    [
      "https://alice.github.io/communaute.html",
      "https://github.com/alice/alice.github.io",
    ],
    [
      "https://alice.github.io/depot.html/communaute.html",
      "https://github.com/alice/depot.html",
    ],
    ["https://mon-domaine.example/constructeur/", ""],
    ["http://alice.github.io/constructeur/", ""],
  ];
  for (const [input, expected] of detected)
    assert.equal(C.inferRepository(input), expected);
  for (const input of [
    "javascript:alert(1)",
    "data:text/html,hello",
    "http://github.com/a/b",
    "https://github.com.evil.invalid/a/b",
    "https://github.com@evil.invalid/a/b",
    "https://u:pass@github.com/a/b",
  ])
    assert.equal(C.repositoryUrl(input), "");
  assert.equal(
    C.repositoryUrl("https://github.com/alice/repo.git/issues/new?title=bad"),
    "https://github.com/alice/repo",
  );
  assert.equal(C.httpsUrl("javascript:alert(1)"), "");
  assert.equal(C.httpsUrl("https://u:pass@profiles.example/auteur"), "");
  assert.equal(C.publicBase("", "file:///home/test/index.html"), "");
  assert.equal(C.publicBase("", "https://8000-preview.e2b.app/"), "");
  assert.equal(
    C.publicBase("https://a.example/b/index.html?x=1#t"),
    "https://a.example/b/",
  );
  assert(!Object.hasOwn(C.resolve(null), "donationUrl"));
  const manual = C.resolve(
    {
      publicUrl: "https://builder.example/",
      githubRepository: "https://github.com/team/outil",
    },
    "https://client.github.io/son-site/",
  );
  assert.equal(manual.githubRepository, "https://github.com/team/outil");
  assert.equal(manual.communityUrl, "https://builder.example/communaute.html");
  const issue = new URL(
    C.issueUrl("https://github.com/team/outil", {
      title: "Été & idées ? #1",
      need: "Un besoin\n&labels=pirate",
      solution: "Une solution",
      kind: "feature",
    }),
  );
  assert.equal(issue.pathname, "/team/outil/issues/new");
  assert.equal(issue.searchParams.get("title"), "[Idée] Été & idées ? #1");
  assert(issue.searchParams.get("body").includes("Un besoin\n&labels=pirate"));
  assert(!issue.searchParams.has("labels"));
  pass(
    "Détection GitHub.io, priorité manuelle, URL HTTPS sûres et paramètres d’issue encodés",
  );

  const browser = await chromium.launch({ headless: true });
  const errors = [],
    requests = [];
  const context = await browser.newContext({
    viewport: { width: 1512, height: 982 },
    acceptDownloads: true,
  });
  context.on("page", (p) => p.on("pageerror", (e) => errors.push(e.message)));
  context.on("request", (r) =>
    requests.push({ url: r.url(), method: r.method() }),
  );
  await context.route("https://github.com/**", (r) =>
    r.fulfill({
      contentType: "text/html",
      body: "<!doctype html><title>GitHub intercepté — aucun envoi</title><p>Destination de test, aucun service contacté.</p>",
    }),
  );
  const page = await context.newPage(),
    editor = () => page.frameLocator("#editor-frame");
  const pause = () => page.waitForTimeout(180);
  try {
    await ready(page);
    let title = await page.locator("#project-title").inputValue();
    assert.equal(await editor().locator(".bl-site-name").innerText(), title);
    assert(
      (await editor().locator(".bl-site-attribution").innerText()).includes(
        "Créé avec bloclibre",
      ),
    );
    title = "Luciole · Mon vrai site <&>";
    await page.locator("#project-title").fill(title);
    assert.equal(await editor().locator(".bl-site-name").innerText(), title);
    await page.locator('[data-inspector-tab="theme"]').click();
    assert(await page.locator('[data-setting="showSiteName"]').isChecked());
    assert(await page.locator('[data-setting="showAttribution"]').isChecked());
    await page
      .locator('[data-root-prop="title"]')
      .fill("Atelier Luciole · Site réel");
    title = "Atelier Luciole · Site réel";
    assert.equal(await editor().locator(".bl-site-name").innerText(), title);
    pass(
      "Vrai nom du projet, mis à jour depuis l’en-tête et Thème ; deux mentions activées par défaut",
    );

    await page.locator('[data-setting="showSiteName"]').uncheck();
    await pause();
    assert.equal(await editor().locator(".bl-site-name").count(), 0);
    assert.equal(await editor().locator(".bl-site-attribution").count(), 1);
    await page.locator('[data-setting="showAttribution"]').uncheck();
    await pause();
    assert.equal(await editor().locator(".bl-site-signature").count(), 0);
    const hidden = await projectJson(page);
    assert.equal(hidden.settings.showSiteName, false);
    assert.equal(hidden.settings.showAttribution, false);
    await page.locator("#export-button").click();
    for (const mode of ["full", "fragment"]) {
      await page.locator(`[data-export-mode="${mode}"]`).click();
      const source = await page.locator("#export-code").innerText();
      assert(!source.includes('<div class="bl-site-signature"'));
    }
    const hiddenZip = unzipStored(
      (await download(page, () => page.locator("[data-export-zip]").click()))
        .bytes,
    );
    for (const [name, bytes] of hiddenZip)
      if (name.endsWith(".html"))
        assert(!decode(bytes).includes('<div class="bl-site-signature"'));
    await page.keyboard.press("Escape");
    await ready(page);
    assert.equal(await editor().locator(".bl-site-signature").count(), 0);
    await page.locator('[data-inspector-tab="theme"]').click();
    assert(!(await page.locator('[data-setting="showSiteName"]').isChecked()));
    assert(
      !(await page.locator('[data-setting="showAttribution"]').isChecked()),
    );
    pass(
      "Suppressions indépendantes ; aucune ligne résiduelle en aperçu, HTML, fragment, ZIP et après reload",
    );

    await page.locator('[data-setting="showSiteName"]').check();
    await pause();
    assert.equal(await editor().locator(".bl-site-name").innerText(), title);
    assert.equal(await editor().locator(".bl-site-attribution").count(), 0);
    await page.locator("#undo-button").click();
    await pause();
    assert.equal(await editor().locator(".bl-site-signature").count(), 0);
    await page.locator("#redo-button").click();
    await pause();
    assert.equal(await editor().locator(".bl-site-name").innerText(), title);
    const one = await projectJson(page);
    await importJson(page, one);
    assert.equal(await editor().locator(".bl-site-name").innerText(), title);
    assert.equal(await editor().locator(".bl-site-attribution").count(), 0);
    const old = { ...one, settings: { ...one.settings } };
    delete old.settings.showSiteName;
    delete old.settings.showAttribution;
    await importJson(page, old);
    assert.equal(await editor().locator(".bl-site-attribution").count(), 1);
    pass(
      "Annulation/rétablissement, aller-retour JSON et migration des anciens projets Studio 2",
    );

    await page.locator('[data-studio-panel="pages"]').click();
    const ids = await page
      .locator("[data-switch-page]")
      .evaluateAll((xs) => xs.map((x) => x.dataset.switchPage));
    for (const id of ids) {
      await page.locator(`[data-switch-page="${id}"]`).click();
      await pause();
      assert.equal(await editor().locator(".bl-site-name").innerText(), title);
    }
    await page
      .locator('[data-page-prop="seoTitle"]')
      .fill("Un titre SEO totalement distinct");
    await page.locator("#preview-button").click();
    await pause();
    assert.equal(
      await page
        .frameLocator("#preview-frame")
        .locator(".bl-site-name")
        .innerText(),
      title,
    );
    await page.keyboard.press("Escape");
    await page.locator("#export-button").click();
    const publicZip = unzipStored(
      (await download(page, () => page.locator("[data-export-zip]").click()))
        .bytes,
    );
    for (const [name, bytes] of publicZip)
      if (name.endsWith(".html")) {
        assert(
          decode(bytes).includes(`<span class="bl-site-name">${title}</span>`),
          name,
        );
        assert(
          decode(bytes).includes("Créé avec <strong>bloclibre</strong>"),
          name,
        );
      }
    assert(
      ![...publicZip.keys()].some((name) =>
        /bloclibre.config|communaute|\.json$/.test(name),
      ),
    );
    await page.locator('[data-export-mode="fragment"]').click();
    assert(
      (await page.locator("#export-code").innerText()).includes(
        `<span class="bl-site-name">${title}</span>`,
      ),
    );
    await page.keyboard.press("Escape");
    pass(
      "Vrai nom commun à toutes les pages, aperçu, fragment et ZIP (404 incluse), distinct du titre SEO",
    );

    await page.locator(".studio-rail [data-open-community]").click();
    let community = page.frameLocator("#community-frame");
    await community.locator("#idea-form").waitFor();
    assert(await community.locator("#submit-idea").isDisabled());
    assert.equal(await community.locator("#donation-link").count(), 0);
    assert.equal(await community.locator("#support").count(), 0);
    assert((await community.locator("h1").innerText()).includes("Vos idées."));
    await community.locator("#idea-title").fill("Mon idée locale");
    await community
      .locator("#idea-need")
      .fill("Un besoin sans destination configurée.");
    await community.locator("#copy-idea").click();
    assert(
      (await community.locator("#idea-status").innerText()).match(
        /copié|pas autorisée/,
      ),
    );
    await page.keyboard.press("Escape");
    await page.waitForFunction(
      () => !document.querySelector("#community-frame"),
    );
    pass(
      "Page des idées accessible depuis le studio ; brouillon copiable sans dépôt ni faux envoi ; Échap depuis l’iframe",
    );

    await page.locator("#project-menu-toggle").click();
    await page.locator("[data-open-creator-settings]").click();
    await page
      .locator("#creator-githubRepository")
      .fill("https://github.com.evil.invalid/vol/depot");
    await page.locator("[data-save-creator]").click();
    assert(
      !(await page
        .locator("#creator-githubRepository")
        .evaluate((x) => x.checkValidity())),
    );
    await page
      .locator("#creator-githubRepository")
      .fill("https://github.com/creator-test/bloclibre-ideas");
    await page.locator("#creator-portfolioUrl").fill("javascript:alert(1)");
    await page.locator("[data-save-creator]").click();
    assert(
      !(await page
        .locator("#creator-portfolioUrl")
        .evaluate((x) => x.checkValidity())),
    );
    await page.locator("#creator-portfolioUrl").fill("");
    await page
      .locator("#creator-publicUrl")
      .fill("https://creator-test.github.io/constructeur/");
    await page
      .locator("#creator-creatorName")
      .fill("Camille <script>interdit</script>");
    await page.locator("[data-save-creator]").click();
    assert(
      (await page.locator(".creator-detection").innerText()).includes(
        "https://github.com/creator-test/bloclibre-ideas",
      ),
    );
    assert(
      (await page.locator("#creator-config-status").innerText()).includes(
        "ce navigateur",
      ),
    );
    const config = await download(page, () =>
      page.locator("[data-download-creator-config]").click(),
    );
    assert.equal(config.name, "bloclibre.config.js");
    assert(!decode(config.bytes).includes("<script>"));
    assert(decode(config.bytes).includes("\\u003cscript\\u003e"));
    const configVM = { window: {} };
    vm.createContext(configVM);
    vm.runInContext(decode(config.bytes), configVM);
    assert(!Object.hasOwn(configVM.window.BLOCLIBRE_CREATOR, "donationUrl"));
    assert.equal(Object.keys(configVM.window.BLOCLIBRE_CREATOR).length, 4);
    const pack = unzipStored(
      (
        await download(page, () =>
          page.locator("[data-download-community-pack]").click(),
        )
      ).bytes,
    );
    assert.deepEqual([...pack.keys()].sort(), [
      "LICENSE",
      "LIRE-CONFIGURATION.md",
      "bloclibre.config.js",
      "communaute.html",
    ]);
    assert(!decode(pack.get("communaute.html")).includes(title));
    await page.keyboard.press("Escape");
    const privateJson = await projectJson(page);
    assert(!JSON.stringify(privateJson).includes("creator-test"));
    assert.equal(
      await editor().locator(".bl-site-attribution").getAttribute("href"),
      "https://creator-test.github.io/constructeur/communaute.html",
    );
    pass(
      "Configuration HTTPS validée, JS sûr téléchargeable, pack sans projet privé et crédit dirigé vers le créateur",
    );

    // La page des idées n’utilise jamais l’URL publique du site client.
    await page.locator('[data-inspector-tab="theme"]').click();
    await page
      .locator('[data-setting="baseUrl"]')
      .fill("https://customer.example/son-site/");
    await pause();
    assert.equal(
      await editor().locator(".bl-site-attribution").getAttribute("href"),
      "https://creator-test.github.io/constructeur/communaute.html",
    );
    await ready(page);
    await page.locator(".studio-rail [data-open-community]").click();
    community = page.frameLocator("#community-frame");
    await community.locator("#idea-form").waitFor();
    assert(!(await community.locator("#submit-idea").isDisabled()));
    assert.equal(await community.locator("#donation-link").count(), 0);
    assert(
      (await community.locator(".page-footer").innerText()).includes(
        "Camille <script>interdit</script>",
      ),
    );
    assert.equal(await community.locator(".page-footer script").count(), 0);
    await community.locator("#idea-title").fill("Blocs réutilisables & idées");
    await community
      .locator("#idea-need")
      .fill("Je souhaite une amélioration après le hackathon.");
    const popupEvent = context.waitForEvent("page");
    await community.locator("#submit-idea").click();
    const popup = await popupEvent;
    await popup.waitForLoadState();
    const issueLink = new URL(
      await community.locator("#idea-fallback-link").getAttribute("href"),
    );
    assert.equal(
      issueLink.origin + issueLink.pathname,
      "https://github.com/creator-test/bloclibre-ideas/issues/new",
    );
    assert.equal(
      issueLink.searchParams.get("title"),
      "[Idée] Blocs réutilisables & idées",
    );
    assert(issueLink.searchParams.get("body").includes("après le hackathon"));
    assert(
      (await community.locator("#idea-status").innerText()).includes(
        "Rien n’a été envoyé automatiquement",
      ),
    );
    await popup.close();
    pass(
      "Persistance séparée ; aucune confusion avec le site client ; vraie issue préremplie à relire et valider (navigation interceptée)",
    );

    await community.locator("#idea-need").fill("😀".repeat(500));
    await community.locator("#idea-solution").fill("😀".repeat(500));
    await community.locator("#submit-idea").click();
    assert(
      (await community.locator("#idea-status").innerText()).includes(
        "trop long",
      ),
    );
    assert.equal(
      await community.locator("#idea-fallback-link").getAttribute("href"),
      "https://github.com/creator-test/bloclibre-ideas/issues/new",
    );
    assert(
      (await community.locator("#idea-fallback-link").innerText()).includes(
        "vide",
      ),
    );
    assert.equal(await community.locator("#support").count(), 0);
    await page.keyboard.press("Escape");
    pass(
      "Brouillons trop longs : copie et ouverture d’une issue vide, sans faux préremplissage",
    );

    await page.locator("[data-open-commands]").click();
    await page.locator("#studio-command-input").fill("idée");
    assert(
      (await page.locator("#studio-command-results").innerText()).includes(
        "Proposer une idée pour bloclibre",
      ),
    );
    await page
      .locator(".studio-command-item")
      .filter({ hasText: "Proposer une idée pour bloclibre" })
      .click();
    await page.frameLocator("#community-frame").locator("#idea-form").waitFor();
    await page.keyboard.press("Escape");
    await page.locator('[data-inspector-tab="theme"]').click();
    await page.locator("[data-open-community]").last().click();
    await page.frameLocator("#community-frame").locator("#idea-form").waitFor();
    await page.keyboard.press("Escape");
    pass(
      "Accès cohérent depuis la barre d’outils, le menu, Thème et la palette de commandes",
    );

    const app = await fs.readFile(path.join(ROOT, "index.html"), "utf8");
    const communityHTML = await fs.readFile(
      path.join(ROOT, "communaute.html"),
      "utf8",
    );
    const githubURL = "https://autodetect-test.github.io/constructeur/";
    const routed = await browser.newContext({
      viewport: { width: 1280, height: 900 },
    });
    routed.on("page", (p) => p.on("pageerror", (e) => errors.push(e.message)));
    await routed.route("https://autodetect-test.github.io/**", (r) => {
      const u = new URL(r.request().url());
      return r.fulfill({
        contentType: u.pathname.endsWith(".js")
          ? "text/javascript"
          : "text/html",
        body: u.pathname.endsWith("bloclibre.config.js")
          ? "window.BLOCLIBRE_CREATOR = {};"
          : u.pathname.endsWith("communaute.html")
            ? communityHTML
            : app,
      });
    });
    const gp = await routed.newPage();
    await ready(gp, githubURL);
    assert.equal(
      await gp
        .frameLocator("#editor-frame")
        .locator(".bl-site-attribution")
        .getAttribute("href"),
      githubURL + "communaute.html",
    );
    await gp.goto(githubURL + "communaute.html", { waitUntil: "networkidle" });
    assert(!(await gp.locator("#submit-idea").isDisabled()));
    assert.equal(
      await gp.locator(".repo-label").innerText(),
      "autodetect-test/constructeur",
    );
    assert.equal(await gp.locator("#donation-link").count(), 0);
    for (const width of [320, 390, 768, 1280]) {
      await gp.setViewportSize({ width, height: 844 });
      assert(
        (await gp.evaluate(() => document.documentElement.scrollWidth)) <=
          width,
        `Communauté déborde à ${width}px`,
      );
    }
    await routed.close();
    pass(
      "Page des idées sur un sous-chemin github.io : dépôt et liens détectés, mobile 320–1280 px",
    );

    // La config publiée prévaut sur un ancien aperçu local après modification du fichier.
    const published = {
      creatorName: "Le propriétaire",
      publicUrl: "https://proprietaire.example/studio/",
      githubRepository: "https://github.com/proprietaire/idees",
    };
    await context.route("**/bloclibre.config.js", (r) =>
      r.fulfill({
        contentType: "text/javascript",
        body: "window.BLOCLIBRE_CREATOR = " + JSON.stringify(published) + ";",
      }),
    );
    await ready(page);
    assert.equal(
      await editor().locator(".bl-site-attribution").getAttribute("href"),
      "https://proprietaire.example/studio/communaute.html",
    );
    await page.locator(".studio-rail [data-open-community]").click();
    assert.equal(
      await page
        .frameLocator("#community-frame")
        .locator(".repo-label")
        .innerText(),
      "proprietaire/idees",
    );
    await page.keyboard.press("Escape");
    await page.goto(new URL("communaute.html", BASE).href, {
      waitUntil: "networkidle",
    });
    assert.equal(
      await page.locator(".repo-label").innerText(),
      "proprietaire/idees",
    );
    assert.equal(
      await page.locator(".header-studio").getAttribute("href"),
      published.publicUrl,
    );
    assert.equal(await page.locator("#donation-link").count(), 0);
    pass(
      "Fichier public appliqué sans recompilation au studio et à la page publique ; ancien aperçu local invalidé",
    );

    // Suppression de l’accueil : le successeur change réellement de fichier.
    const edge = await browser.newContext({
      viewport: { width: 1512, height: 982 },
      acceptDownloads: true,
    });
    edge.on("page", (p) => p.on("pageerror", (e) => errors.push(e.message)));
    const ep = await edge.newPage();
    await ready(ep);
    const before = await projectJson(ep),
      nextHome = before.pages[1],
      removedHome = before.homePageId;
    nextHome.published = false;
    before.pages[2].blocks.push({
      id: "b-home-edge-link",
      type: "button",
      props: {
        text: "Lien vers la future page d’accueil",
        href: nextHome.slug + ".html#repere",
      },
    });
    await importJson(ep, before);
    await ep.locator('[data-studio-panel="pages"]').click();
    await ep.locator(`[data-page-delete="${removedHome}"]`).click();
    await ep.locator("[data-confirm]").click();
    await ep.waitForTimeout(200);
    const after = await projectJson(ep);
    assert.equal(after.homePageId, nextHome.id);
    assert(after.pages.find((p) => p.id === nextHome.id).published);
    assert.equal(
      after.pages
        .flatMap((p) => p.blocks)
        .find((b) => b.id === "b-home-edge-link").props.href,
      "index.html#repere",
    );
    await ep.locator("#undo-button").click();
    await ep.waitForTimeout(150);
    assert.equal((await projectJson(ep)).homePageId, removedHome);
    pass(
      "Suppression de l’accueil : successeur publié, index.html et liens avec ancres réécrits ; opération annulable",
    );
    await importJson(ep, {
      version: 1,
      title: "Mon ancien site réel",
      description: "Migration de test",
      blocks: [
        {
          id: "b-legacy-title",
          type: "heading",
          props: { text: "Bonjour depuis la version 1" },
        },
      ],
    });
    assert.equal(
      await ep
        .frameLocator("#editor-frame")
        .locator(".bl-site-name")
        .innerText(),
      "Mon ancien site réel",
    );
    assert.equal(
      await ep
        .frameLocator("#editor-frame")
        .locator(".bl-site-attribution")
        .count(),
      1,
    );
    await ep.frameLocator("#editor-frame").locator(".bl-site-name").click();
    await ep.locator('[data-setting="showSiteName"]').uncheck();
    await ep.locator('[data-setting="showAttribution"]').uncheck();
    await ep.locator("#templates-button").click();
    await ep.locator('[data-template="blank"]').click();
    await ep.waitForTimeout(200);
    const blankTitle = await ep.locator("#project-title").inputValue();
    assert.equal(
      await ep
        .frameLocator("#editor-frame")
        .locator(".bl-site-name")
        .innerText(),
      blankTitle,
    );
    assert.equal(
      await ep
        .frameLocator("#editor-frame")
        .locator(".bl-site-attribution")
        .count(),
      1,
    );
    await edge.close();
    pass(
      "Migration v1 avec vrai nom ; clic sur la signature vers Thème ; choix indépendants entre projets et page blanche",
    );

    const offline = await browser.newContext({
      offline: true,
      viewport: { width: 1280, height: 900 },
    });
    offline.on("page", (p) => p.on("pageerror", (e) => errors.push(e.message)));
    const op = await offline.newPage();
    await ready(op, "file://" + path.join(ROOT, "index.html"));
    assert.equal(
      await op
        .frameLocator("#editor-frame")
        .locator(".bl-site-attribution")
        .evaluate((x) => x.tagName),
      "SPAN",
    );
    await op.locator(".studio-rail [data-open-community]").click();
    await op.frameLocator("#community-frame").locator("#idea-form").waitFor();
    assert(
      await op
        .frameLocator("#community-frame")
        .locator("#submit-idea")
        .isDisabled(),
    );
    await offline.close();
    const noConfig = await browser.newContext();
    noConfig.on("page", (p) =>
      p.on("pageerror", (e) => errors.push(e.message)),
    );
    await noConfig.route("**/bloclibre.config.js", (r) => r.abort());
    const nc = await noConfig.newPage();
    await ready(nc);
    assert.equal(await nc.locator(".block-card").count(), 31);
    await noConfig.close();
    pass(
      "Fichiers locaux hors ligne et configuration optionnelle absente : studio fonctionnel, aucun faux lien public",
    );

    const noStorage = await browser.newContext();
    noStorage.on("page", (p) =>
      p.on("pageerror", (e) => errors.push(e.message)),
    );
    await noStorage.addInitScript(() => {
      Storage.prototype.setItem = function () {
        throw new DOMException("Bloqué", "SecurityError");
      };
    });
    const ns = await noStorage.newPage();
    await ready(ns);
    await ns.locator("#project-menu-toggle").click();
    await ns.locator("[data-open-creator-settings]").click();
    await ns.locator("#creator-creatorName").fill("Session sans stockage");
    await ns.locator("[data-save-creator]").click();
    assert(
      (await ns.locator("#creator-config-status").innerText()).includes(
        "session seulement",
      ),
    );
    await noStorage.close();
    const mobile = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    mobile.on("page", (p) => p.on("pageerror", (e) => errors.push(e.message)));
    const mp = await mobile.newPage();
    await ready(mp);
    await mp.locator(".studio-rail [data-open-community]").click();
    await mp.frameLocator("#community-frame").locator("#idea-form").waitFor();
    await mp.locator("[data-open-creator-settings]").click();
    assert(
      (await mp.evaluate(() => document.documentElement.scrollWidth)) <= 390,
    );
    assert(await mp.locator("[data-save-creator]").isVisible());
    await mobile.close();
    pass(
      "Stockage bloqué honnêtement signalé ; communauté et réglages accessibles sur petit écran tactile",
    );

    const nojs = await browser.newContext({ javaScriptEnabled: false });
    const nj = await nojs.newPage();
    await nj.goto(new URL("communaute.html", BASE).href);
    assert(
      (await nj.locator("body").innerText()).includes("Activez JavaScript"),
    );
    assert.equal(await nj.locator("form").count(), 0);
    await nojs.close();
    assert(!requests.some((r) => r.method !== "GET"));
    assert.deepEqual(errors, []);
    pass(
      "Sans JS : explication visible, pas de faux formulaire ; aucun POST, aucune erreur JavaScript",
    );
    console.log(`\n${passed} groupes communauté réussis — aucun envoi réel.`);
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
