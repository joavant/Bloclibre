/* Signatures des sites et page Idées & retours. Licence MIT. */
const COMMUNITY_TEMPLATE = "__BLOCLIBRE_COMMUNITY_TEMPLATE__";
const CREATOR_PREFERENCE_KEY = `bloclibre.creator.v1:${PROJECT_SCOPE}`;
const compiledCreatorPreferences = BloclibreCommunity.preferences(
  window.BLOCLIBRE_CREATOR,
);
const creatorConfigFingerprint = JSON.stringify(compiledCreatorPreferences);
let creatorPreferences = { ...compiledCreatorPreferences };
try {
  const saved = JSON.parse(
    localStorage.getItem(CREATOR_PREFERENCE_KEY) || "null",
  );
  // Les champs inconnus d’une ancienne configuration ne réapparaissent pas.
  // Un changement réel des destinations publiées invalide toujours l’aperçu.
  const savedBase =
    typeof saved?.base === "string"
      ? JSON.stringify(BloclibreCommunity.preferences(JSON.parse(saved.base)))
      : "";
  if (savedBase === creatorConfigFingerprint)
    creatorPreferences = BloclibreCommunity.preferences(saved.values);
} catch (error) {
  /* La configuration publique et la détection restent utilisables. */
}
function creatorContext() {
  return BloclibreCommunity.resolve(creatorPreferences, location.href);
}
function updateStudioCreatorCredit() {
  const credit = $(".open-source-note");
  if (!credit) return;
  const markup = `${icon("unlock")}<span>Studio 2.2.1 · MIT<br>Créé par ${BloclibreCommunity.creatorLink(creatorContext())}</span>`;
  if (credit.innerHTML !== markup) credit.innerHTML = markup;
}
function publicCreatorScript(config = creatorPreferences) {
  const json = JSON.stringify(BloclibreCommunity.preferences(config), null, 2)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e");
  return `/* Configuration PUBLIQUE de bloclibre. Aucun secret ni projet privé dans ce fichier. Licence MIT. */\nwindow.BLOCLIBRE_CREATOR = ${json};\n`;
}
function communityDocument(config = creatorPreferences) {
  const resolved = BloclibreCommunity.resolve(config, location.href);
  const inline = publicCreatorScript(resolved).replace(
    /<\/script/gi,
    "<\\/script",
  );
  // Sans base explicite, srcdoc hérite de l’URL du studio : un simple
  // #fragment rechargerait alors l’éditeur dans cette iframe isolée.
  // Les destinations externes de cette page sont déjà des URL absolues.
  return COMMUNITY_TEMPLATE.replace(
    /<head>/i,
    '<head><base href="about:srcdoc">',
  ).replace(
    /<script\b[^>]*id="bloclibre-public-config"[^>]*>\s*<\/script>/i,
    () => `<script>${inline}</script>`,
  );
}
function siteSignature(d, editor = false) {
  const settings = d.settings || {},
    showName = settings.showSiteName !== false,
    showCredit = settings.showAttribution !== false;
  if (!showName && !showCredit) return "";
  const context = creatorContext();
  const name = `<span class="bl-site-name">${esc(d.title || "Sans titre")}</span>`;
  const credit = context.communityUrl
    ? `<a class="bl-site-attribution" href="${esc(context.communityUrl)}" target="_blank" rel="noopener noreferrer">Créé avec <strong>bloclibre</strong><span aria-hidden="true"> ↗</span></a>`
    : '<span class="bl-site-attribution">Créé avec <strong>bloclibre</strong></span>';
  return `<div class="bl-site-signature" role="note" aria-label="Nom du site et outil de création"${editor ? ' data-site-signature title="Modifier ou retirer dans Thème → Nom & signature"' : ""}><div class="bl-site-signature-inner">${showName ? name : ""}${showName && showCredit ? '<span class="bl-signature-dot" aria-hidden="true">·</span>' : ""}${showCredit ? credit : ""}</div></div>`;
}
const signatureSiteBody = siteBody;
siteBody = function (d, editor = false) {
  const body = signatureSiteBody(d, editor),
    site = renderContext?.site || d;
  const mark = siteSignature(site, editor);
  return mark ? body.replace(/<\/main>\s*$/, () => `${mark}\n</main>`) : body;
};
const signatureThemeInspector = renderThemeInspector;
renderThemeInspector = function (el) {
  signatureThemeInspector(el);
  const wrapper = document.createElement("div");
  wrapper.innerHTML = section(
    "Nom & signature",
    `<p class="inspector-help" style="margin-top:0">Le nom réel du projet est repris automatiquement sur toutes les pages. Ces deux mentions sont facultatives.</p><label class="checkbox-field"><input type="checkbox" data-setting="showSiteName"${doc.settings.showSiteName !== false ? " checked" : ""}>Afficher le nom de ce site</label><label class="checkbox-field"><input type="checkbox" data-setting="showAttribution"${doc.settings.showAttribution !== false ? " checked" : ""}>Afficher « Créé avec bloclibre »</label><div class="signature-inspector-preview"><strong${doc.settings.showSiteName === false ? " hidden" : ""}>${esc(doc.title || "Sans titre")}</strong><span data-signature-preview-credit${doc.settings.showAttribution === false ? " hidden" : ""}>Créé avec bloclibre</span><small data-signature-preview-empty${doc.settings.showSiteName === false && doc.settings.showAttribution === false ? "" : " hidden"}>Aucune mention affichée</small></div><p class="inspector-help">Décochez les deux options pour supprimer entièrement cette ligne. La signature n’est pas un filigrane imposé.</p><button class="button button-ghost button-small button-full" data-open-community>${icon("idea")}Idées & retours</button>`,
  );
  const first = $(".inspector-section", el);
  if (first) first.after(...wrapper.childNodes);
  else el.append(...wrapper.childNodes);
};
const signatureUpdateMeta = updateMeta;
updateMeta = function () {
  signatureUpdateMeta();
  updateStudioCreatorCredit();
  try {
    const fd = frame.contentDocument;
    if (fd)
      $$(".bl-site-name", fd).forEach(
        (el) => (el.textContent = doc.title || "Sans titre"),
      );
  } catch (error) {}
  $$(".signature-inspector-preview>strong").forEach((el) => {
    el.textContent = doc.title || "Sans titre";
    el.hidden = doc.settings.showSiteName === false;
  });
  $$("[data-signature-preview-credit]").forEach(
    (el) => (el.hidden = doc.settings.showAttribution === false),
  );
  $$("[data-signature-preview-empty]").forEach(
    (el) =>
      (el.hidden = !(
        doc.settings.showSiteName === false &&
        doc.settings.showAttribution === false
      )),
  );
};
const signatureFrameReady = studioFrameReady;
studioFrameReady = function (fd) {
  signatureFrameReady(fd);
  fd.addEventListener("click", (event) => {
    if (!event.target.closest("[data-site-signature]")) return;
    event.preventDefault();
    inspectorTab = "theme";
    renderInspector();
    if (matchMedia("(max-width:1050px)").matches) openPanel("right");
  });
};
function renderCommunityModal() {
  const context = creatorContext();
  $("#modal-root").innerHTML = modalShell(
    "Vos idées font grandir bloclibre.",
    "Une fonctionnalité, une amélioration, un bug : construisons la suite ensemble.",
    "idea",
    `<div class="community-modal-body"><iframe id="community-frame" title="Idées et retours de bloclibre" sandbox="allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox" referrerpolicy="no-referrer"></iframe></div>`,
    `<span class="modal-footer-note">${icon("shield")}${context.githubRepository ? "Vous relisez puis publiez votre proposition sur GitHub." : "Dépôt à configurer, ou détection automatique après hébergement sur github.io."}</span><button class="button button-light button-small" data-open-creator-settings>${icon("sliders")}Configurer mon installation</button>`,
    "studio-community-modal",
  );
  $("#community-frame").srcdoc = communityDocument();
}
function creatorField(key, label, placeholder, help = "") {
  return field(
    label,
    `<input class="control" data-creator-field="${key}" id="creator-${key}" value="${esc(creatorPreferences[key])}" placeholder="${esc(placeholder)}" maxlength="1500" ${key === "creatorName" ? "" : 'type="url"'} aria-label="${esc(label)}">`,
    help,
  );
}
function renderCreatorSettingsModal() {
  const context = creatorContext();
  $("#modal-root").innerHTML = modalShell(
    "L’espace du créateur.",
    "Configurez les vraies destinations publiques de votre installation, sans clé API.",
    "sliders",
    `<div class="modal-body"><div class="creator-config-notice">${icon("info")}Ces réglages concernent <strong>le constructeur bloclibre</strong>, pas le site personnel en cours. Ils sont publics : aucun mot de passe, token ou projet privé ici.</div><form id="creator-settings-form">${creatorField("creatorName", "Votre nom ou signature", "Joavant", "Il apparaît dans les crédits du studio et sur la page des idées.")}${creatorField("portfolioUrl", "Lien vers votre portfolio", "https://joavant.github.io/portfolio/", "Facultatif. Rend votre nom cliquable dans les crédits. Ce n’est ni l’URL du constructeur, ni le dépôt pour les idées.")}${creatorField("publicUrl", "URL publique du constructeur", "https://pseudo.github.io/constructeur/", "Pas l’URL du site créé. Laissez vide pour détecter l’adresse HTTPS courante ; les fichiers locaux ne deviennent jamais un faux lien public.")}${creatorField("githubRepository", "Dépôt GitHub pour les idées", "https://github.com/pseudo/bloclibre", "Laissez vide sur github.io pour détecter le dépôt correspondant. Activez Issues dans les réglages de ce dépôt. Les visiteurs doivent valider leur proposition sur GitHub.")}<div class="creator-detection"><strong>Destinations actuellement résolues</strong><dl><dt>Portfolio du créateur</dt><dd>${context.portfolioUrl ? esc(context.portfolioUrl) : "Aucun lien — nom affiché sans lien."}</dd><dt>Page communauté</dt><dd>${context.communityUrl ? esc(context.communityUrl) : "Non définie hors hébergement HTTPS / configuration manuelle."}</dd><dt>Demandes GitHub</dt><dd>${context.githubRepository ? esc(context.githubRepository) : "Non défini — aucun message n’est transmis."}</dd></dl></div><p id="creator-config-status" class="inspector-help" role="status">Appliquer ne modifie que l’aperçu et ce navigateur. Pour tous vos visiteurs, téléchargez le fichier public et remplacez bloclibre.config.js à la racine de votre dépôt. Pas de compilation nécessaire.</p></form><div class="creator-publish-help"><strong>Pour publier ces réglages</strong><ol><li>Appliquez les valeurs et vérifiez l’aperçu.</li><li>Téléchargez <code>bloclibre.config.js</code>, ou le petit pack public.</li><li>Remplacez le fichier sur votre hébergement, puis rechargez la page publique.</li></ol><p>Le pack contient uniquement la configuration publique, la page communauté et un mode d’emploi. Aucun projet JSON, média personnel ou historique n’est inclus.</p><button type="button" class="button button-light button-small" data-download-community-pack>${icon("download")}Télécharger le pack communauté .zip</button></div></div>`,
    `<button class="button button-light button-small" data-reset-creator>Réinitialiser l’aperçu</button><button class="button button-light button-small" data-download-creator-config>${icon("download")}Configuration .js</button><button class="button button-primary button-small" data-save-creator>${icon("check")}Appliquer</button>`,
    "studio-creator-modal",
  );
}
function captureCreatorSettings() {
  const form = $("#creator-settings-form");
  if (!form) return true;
  const next = {};
  for (const input of $$("[data-creator-field]", form)) {
    const key = input.dataset.creatorField,
      value = input.value.trim();
    input.setCustomValidity("");
    if (
      value &&
      key === "githubRepository" &&
      !BloclibreCommunity.repositoryUrl(value)
    )
      input.setCustomValidity(
        "Indiquez un vrai dépôt https://github.com/proprietaire/depot.",
      );
    else if (
      value &&
      key !== "creatorName" &&
      key !== "githubRepository" &&
      !BloclibreCommunity.httpsUrl(value)
    )
      input.setCustomValidity(
        "Utilisez une URL HTTPS complète, sans identifiant ni mot de passe.",
      );
    if (!input.reportValidity()) return false;
    next[key] = value;
  }
  creatorPreferences = BloclibreCommunity.preferences(next);
  updateStudioCreatorCredit();
  let persisted = true;
  try {
    localStorage.setItem(
      CREATOR_PREFERENCE_KEY,
      JSON.stringify({
        base: creatorConfigFingerprint,
        values: creatorPreferences,
      }),
    );
  } catch (error) {
    persisted = false;
  }
  scheduleCanvas(0);
  const status = $("#creator-config-status");
  if (status)
    status.textContent = persisted
      ? "Appliqué dans ce navigateur. Téléchargez puis publiez le fichier de configuration pour l’activer pour tous vos visiteurs."
      : "Appliqué pour cette session seulement : stockage local indisponible. Téléchargez la configuration pour la conserver.";
  return true;
}
function downloadCreatorConfig() {
  if (!captureCreatorSettings()) return;
  download(
    publicCreatorScript(),
    "bloclibre.config.js",
    "text/javascript;charset=utf-8",
  );
  toast(
    "Configuration publique téléchargée. Remplacez ce fichier à la racine de votre hébergement.",
  );
}
function downloadCommunityPack() {
  if (!captureCreatorSettings()) return;
  const guide = `# Idées & retours de bloclibre\n\nRemplacez bloclibre.config.js et communaute.html à la racine de votre installation du constructeur. Utilisez le constructeur Studio 2.2 ou ultérieur. Pour une installation antérieure, remplacez également index.html par celui de cette version. Aucun projet privé n’est inclus.\n\nActivez GitHub Issues dans le dépôt indiqué. Sans URL explicite, la détection fonctionne sur les adresses pseudo.github.io/depot/ (pas automatiquement sur un domaine personnalisé). Le visiteur ouvre un brouillon prérempli et doit le publier lui-même sur GitHub.\n\nCet espace est consacré aux fonctionnalités, améliorations, bugs et retours d’accessibilité. Le suivi reste sur les vraies issues GitHub, sans envoi automatique.\n\nLes paramètres sont publics, sans clé API ni token.\n`;
  download(
    zipArchive([
      ["bloclibre.config.js", publicCreatorScript()],
      ["communaute.html", COMMUNITY_TEMPLATE],
      ["LIRE-CONFIGURATION.md", guide],
      ["LICENSE", STUDIO_LICENSE],
    ]),
    "bloclibre-communaute.zip",
    "application/zip",
  );
}
const communityOpenModal = openModal;
openModal = function (type) {
  communityOpenModal(type);
  if (type === "community") renderCommunityModal();
  if (type === "creator-settings") renderCreatorSettingsModal();
};
const communityToggleMenu = toggleMenu;
toggleMenu = function () {
  communityToggleMenu();
  const menu = $("#project-menu");
  if (!menu.hidden && !$("[data-open-community]", menu))
    menu.insertAdjacentHTML(
      "beforeend",
      `<hr><button data-open-community>${icon("idea")}Idées & retours</button><button data-open-creator-settings>${icon("sliders")}Configurer mon installation</button>`,
    );
};
const communityInitStudio = initStudio;
initStudio = function () {
  communityInitStudio();
  updateStudioCreatorCredit();
  const guide = $(".studio-rail [data-open-guide]");
  guide?.insertAdjacentHTML(
    "beforebegin",
    `<button data-open-community class="rail-community" title="Idées & retours" aria-label="Proposer une idée pour améliorer bloclibre">${icon("idea")}<span>Idées & retours</span></button>`,
  );
  document.addEventListener("click", (event) => {
    if (event.target.closest("[data-open-community]")) openModal("community");
    if (event.target.closest("[data-open-creator-settings]"))
      openModal("creator-settings");
    if (event.target.closest("[data-save-creator]")) {
      if (captureCreatorSettings()) {
        toast(
          "Réglages appliqués à l’aperçu. Publiez la configuration pour les partager.",
        );
        const status = $("#creator-config-status")?.textContent;
        renderCreatorSettingsModal();
        if (status) $("#creator-config-status").textContent = status;
      }
    }
    if (event.target.closest("[data-download-creator-config]"))
      downloadCreatorConfig();
    if (event.target.closest("[data-download-community-pack]"))
      downloadCommunityPack();
    if (event.target.closest("[data-reset-creator]")) {
      creatorPreferences = { ...compiledCreatorPreferences };
      updateStudioCreatorCredit();
      try {
        localStorage.removeItem(CREATOR_PREFERENCE_KEY);
      } catch (error) {}
      scheduleCanvas(0);
      renderCreatorSettingsModal();
      toast("Aperçu remis à la configuration publiée.");
    }
  });
  window.addEventListener("message", (event) => {
    if (
      modalState === "community" &&
      event.source === $("#community-frame")?.contentWindow &&
      event.data?.type === "bloclibre:close-community"
    )
      closeModal();
  });
  document.addEventListener("submit", (event) => {
    if (event.target.id === "creator-settings-form") {
      event.preventDefault();
      captureCreatorSettings();
    }
  });
};
const communityCommands = buildCommands;
buildCommands = function () {
  const commands = communityCommands();
  const query = commandQuery
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  const extras = [
    {
      id: "community",
      ico: "idea",
      label: "Proposer une idée pour bloclibre",
      desc: "Fonctionnalités, améliorations et bugs sur GitHub",
      group: "Communauté",
      run: () => openModal("community"),
    },
    {
      id: "creator-settings",
      ico: "sliders",
      label: "Configurer les liens du créateur",
      desc: "Dépôt GitHub, page publique et portfolio",
      group: "Communauté",
      run: () => openModal("creator-settings"),
    },
  ];
  return [
    ...commands,
    ...extras.filter(
      (item) =>
        !query ||
        `${item.label} ${item.desc}`
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .includes(query),
    ),
  ].slice(0, 25);
};

const creatorAboutModal = renderAboutModal;
renderAboutModal = function () {
  creatorAboutModal();
  $(".about-description")?.insertAdjacentHTML(
    "afterend",
    `<p class="about-creator-credit">Créé par ${BloclibreCommunity.creatorLink(creatorContext())}</p>`,
  );
};
