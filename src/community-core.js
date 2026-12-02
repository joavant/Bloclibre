/* Page communauté de bloclibre · Licence MIT · Aucune API ni collecte cachée. */
const BloclibreCommunity = (() => {
  "use strict";
  const DEFAULT_CREATOR = Object.freeze({
    creatorName: "Joavant",
    portfolioUrl: "https://joavant.github.io/portfolio/",
  });
  const escape = (value) =>
    String(value ?? "").replace(
      /[&<>"']/g,
      (char) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[char],
    );
  const text = (value, max = 1000) =>
    typeof value === "string" ? value.trim().slice(0, max) : "";
  const art = {
    arrow: '<path d="M5 12h14m-5-5 5 5-5 5"/>',
    idea: '<path d="M9 18h6m-5 3h4M8.5 15a6 6 0 1 1 7 0c-1 .8-1 1.5-1 3h-5c0-1.5 0-2.2-1-3Z"/>',
    github:
      '<path d="M9 20c-5 1.5-5-2.5-7-3m14 6v-4a3.5 3.5 0 0 0-1-3c3-.4 6-1.5 6-6a5 5 0 0 0-1.5-3.5A4.5 4.5 0 0 0 19 3s-1.5-.5-4 1.5a12 12 0 0 0-6 0C6.5 2.5 5 3 5 3a4.5 4.5 0 0 0-.5 3.5A5 5 0 0 0 3 10c0 4.5 3 5.6 6 6a3.5 3.5 0 0 0-1 3v4"/>',
    coffee:
      '<path d="M4 8h13v6a6.5 6.5 0 0 1-13 0V8Zm13 1h2a3 3 0 0 1 0 6h-2M3 21h16M7 2v3m4-3v3m4-3v3"/>',
    copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V3H3v13h5"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    heart:
      '<path d="M20 5a5 5 0 0 0-7 0l-1 1-1-1a5 5 0 0 0-7 7l8 9 8-9a5 5 0 0 0 0-7Z"/>',
  };
  const icon = (name) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${art[name] || art.arrow}</svg>`;
  function httpsUrl(raw) {
    try {
      const url = new URL(text(raw, 1500));
      if (url.protocol !== "https:" || url.username || url.password) return "";
      return url.href;
    } catch (error) {
      return "";
    }
  }
  function repositoryUrl(raw) {
    try {
      const url = new URL(text(raw, 1000));
      const parts = url.pathname.split("/").filter(Boolean);
      if (
        url.protocol !== "https:" ||
        url.hostname !== "github.com" ||
        url.username ||
        url.password ||
        parts.length < 2
      )
        return "";
      const owner = parts[0],
        repo = parts[1].replace(/\.git$/i, "");
      if (
        !/^[a-z0-9](?:[a-z0-9-]{0,38})$/i.test(owner) ||
        !/^[a-z0-9_.-]{1,100}$/i.test(repo) ||
        [".", ".."].includes(repo)
      )
        return "";
      if (
        parts.length > 2 &&
        !["issues", "discussions", "pulls"].includes(parts[2])
      )
        return "";
      return `https://github.com/${owner}/${repo}`;
    } catch (error) {
      return "";
    }
  }
  function inferRepository(href) {
    try {
      const url = new URL(href),
        match = url.hostname.match(/^([a-z0-9-]+)\.github\.io$/i);
      if (!match || url.protocol !== "https:") return "";
      const segments = url.pathname.split("/").filter(Boolean);
      const first = segments[0] || "";
      const rootFile =
        segments.length === 1 &&
        /\.html?$/i.test(first) &&
        !url.pathname.endsWith("/");
      const repo = !first || rootFile ? `${match[1]}.github.io` : first;
      return repositoryUrl(`https://github.com/${match[1]}/${repo}`);
    } catch (error) {
      return "";
    }
  }
  function publicBase(raw, href = "") {
    let candidate = text(raw, 1500);
    if (!candidate) {
      try {
        const here = new URL(href);
        if (
          here.protocol !== "https:" ||
          /^(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])$/i.test(
            here.hostname,
          ) ||
          /(?:\.local|\.e2b\.app)$/i.test(here.hostname)
        )
          return "";
        candidate = here.href;
      } catch (error) {
        return "";
      }
    }
    const safe = httpsUrl(candidate);
    if (!safe) return "";
    const url = new URL(safe);
    url.search = "";
    url.hash = "";
    if (/\.html$/i.test(url.pathname))
      url.pathname = url.pathname.slice(0, url.pathname.lastIndexOf("/") + 1);
    else if (!url.pathname.endsWith("/")) url.pathname += "/";
    return url.href;
  }
  function preferences(raw = DEFAULT_CREATOR) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw))
      raw = DEFAULT_CREATOR;
    return {
      creatorName: text(raw.creatorName, 80),
      portfolioUrl: text(raw.portfolioUrl, 1500),
      publicUrl: text(raw.publicUrl, 1500),
      githubRepository: text(raw.githubRepository, 1000),
      donationUrl: text(raw.donationUrl, 1500),
    };
  }
  function resolve(raw = DEFAULT_CREATOR, href = "") {
    const saved = preferences(raw),
      base = publicBase(saved.publicUrl, href);
    const repository = saved.githubRepository
      ? repositoryUrl(saved.githubRepository)
      : inferRepository(base || href);
    return {
      ...saved,
      creatorName: saved.creatorName || "le créateur de bloclibre",
      portfolioUrl: httpsUrl(saved.portfolioUrl),
      publicUrl: base,
      githubRepository: repository,
      donationUrl: httpsUrl(saved.donationUrl),
      communityUrl: base ? new URL("communaute.html", base).href : "",
      detectedRepository: !saved.githubRepository && !!repository,
    };
  }
  function creatorLink(config = DEFAULT_CREATOR) {
    const name = text(config?.creatorName, 80) || "le créateur de bloclibre";
    const url = httpsUrl(config?.portfolioUrl);
    return url
      ? `<a class="creator-profile-link" href="${escape(url)}" target="_blank" rel="noopener noreferrer" aria-label="Portfolio de ${escape(name)} (nouvel onglet)">${escape(name)}<span aria-hidden="true"> ↗</span></a>`
      : `<span class="creator-profile-name">${escape(name)}</span>`;
  }
  function draft(values = {}) {
    const kinds = {
      feature: "Nouvelle fonctionnalité",
      improvement: "Amélioration",
      bug: "Bug",
      accessibility: "Accessibilité",
    };
    const kind = kinds[values.kind] || kinds.feature;
    const title = text(values.title, 100);
    const body = `## ${kind}\n\n### Le besoin ou le problème\n${text(values.need, 1000) || "À compléter"}\n\n### Ce que j’aimerais pouvoir faire\n${text(values.solution, 1000) || "À discuter ensemble"}\n\n${text(values.context, 250) ? `### Contexte / exemple\n${text(values.context, 250)}\n\n` : ""}---\nBrouillon préparé depuis la page Idées & soutien de bloclibre. À relire avant publication. Ne pas partager de mot de passe, token ou donnée privée.`;
    return {
      title: `[${values.kind === "bug" ? "Bug" : "Idée"}] ${title || "Une idée pour bloclibre"}`,
      body,
    };
  }
  function issueUrl(repository, values) {
    const repo = repositoryUrl(repository);
    if (!repo) return "";
    const d = draft(values),
      url = new URL(`${repo}/issues/new`);
    url.searchParams.set("title", d.title);
    url.searchParams.set("body", d.body);
    return url.href;
  }
  async function copyText(value) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch (error) {
      const textarea = document.createElement("textarea");
      textarea.value = value;
      textarea.style.cssText = "position:fixed;left:-9999px;top:0";
      document.body.append(textarea);
      textarea.select();
      let ok = false;
      try {
        ok = document.execCommand("copy");
      } catch (error) {}
      textarea.remove();
      return ok;
    }
  }
  function mount(root, raw = DEFAULT_CREATOR, href = location.href) {
    const cfg = resolve(raw, href),
      repo = cfg.githubRepository,
      support = cfg.donationUrl;
    const repoLabel = repo
      ? repo.replace("https://github.com/", "")
      : "Dépôt GitHub à configurer";
    root.innerHTML = `
    <header class="page-header"><a class="community-brand" ${cfg.publicUrl ? `href="${escape(cfg.publicUrl)}" target="_blank" rel="noopener noreferrer"` : 'href="#community-main"'}><span class="brand-mark" aria-hidden="true"><i></i><i></i><i></i><i></i></span><strong>bloclibre<span>.</span></strong><small>LE STUDIO LIBRE</small></a><nav aria-label="Navigation communauté"><a href="#ideas">Proposer une idée</a><a href="#support">Soutenir</a>${cfg.publicUrl ? `<a class="header-studio" href="${escape(cfg.publicUrl)}" target="_blank" rel="noopener noreferrer">Ouvrir le studio ${icon("arrow")}</a>` : ""}</nav></header>
    <main id="community-main">
      <section class="community-hero"><div><p class="eyebrow"><span></span>FAISONS GRANDIR BLOCLIBRE, ENSEMBLE</p><h1>Une idée vaut<br>déjà un <em>café.</em></h1><p class="hero-description">Le meilleur soutien, c’est de raconter ce qu’il vous manque.<br>Une petite friction, une grande envie : la suite du studio commence aussi avec vous.</p><div class="hero-actions"><a class="c-button primary" href="#ideas">${icon("idea")}Proposer une fonctionnalité ${icon("arrow")}</a><a class="hero-secondary" href="#support">Ou offrir un café ${icon("coffee")}</a></div><p class="hero-note">Libre et gratuit. Donner n’est jamais obligatoire pour proposer une idée.</p></div><div class="idea-illustration" aria-hidden="true"><div class="idea-orbit"></div><div class="floating-note note-one"><span>UNE PETITE ENVIE</span><b>Et si on pouvait…</b><i></i><i></i></div><div class="coffee-card">${icon("coffee")}<span>Vos idées<br>font le reste.</span><i>✳</i></div><div class="floating-note note-two"><span>À CONSTRUIRE ENSEMBLE</span>${icon("check")}<b>Plus utile. Plus libre.</b></div><span class="hand-star">✳</span></div></section>
      <div class="community-values"><span>${icon("idea")}Les idées avant les dons</span><span>${icon("github")}Des échanges publics sur GitHub</span><span>${icon("heart")}Aucun service payant requis par le studio</span></div>
      <section id="ideas" class="ideas-section"><div class="section-heading"><div><p class="eyebrow">01 · LES BONNES IDÉES N’ARRIVENT PAS TOUTES SEULES</p><h2>Qu’est-ce qu’on<br>améliore ensuite ?</h2></div><p>Décrivez ce que vous cherchez à faire, plutôt qu’une solution parfaite. On pourra en discuter sur GitHub.</p></div><div class="ideas-layout"><form id="idea-form" class="idea-form"><div class="form-heading"><span>${icon("idea")}</span><div><h3>Votre idée, en quelques mots.</h3><p>Un brouillon clair, que vous relirez avant de le publier.</p></div></div><div class="form-row"><label for="idea-kind">De quoi s’agit-il ?<select id="idea-kind" name="kind"><option value="feature">Nouvelle fonctionnalité</option><option value="improvement">Amélioration</option><option value="bug">Un bug à corriger</option><option value="accessibility">Accessibilité</option></select></label><label class="title-field" for="idea-title">Un titre simple<input id="idea-title" name="title" maxlength="100" required placeholder="Ex. Ajouter un bloc avant / après"></label></div><label for="idea-need">Quel besoin ou problème rencontrez-vous ? <span>*</span><textarea id="idea-need" name="need" rows="4" maxlength="1000" required placeholder="Aujourd’hui, quand j’essaie de…"></textarea></label><label for="idea-solution">Qu’aimeriez-vous pouvoir faire ? <small>Facultatif</small><textarea id="idea-solution" name="solution" rows="3" maxlength="1000" placeholder="Ce serait utile de pouvoir…"></textarea></label><label for="idea-context">Un exemple ou un contexte <small>Facultatif · public</small><input id="idea-context" name="context" maxlength="250" placeholder="Un cas d’usage, un navigateur, une URL publique…"></label><div class="privacy-note">${icon("github")}La proposition sera <strong>publique</strong> sur GitHub. Ne mettez ni mot de passe, ni token, ni donnée personnelle sensible.</div><div class="form-actions"><button class="c-button primary" id="submit-idea" type="submit" ${repo ? "" : "disabled"}>${icon("github")}Préparer sur GitHub ${icon("arrow")}</button><button class="copy-draft" id="copy-idea" type="button">${icon("copy")}Copier le brouillon</button></div><p class="form-explanation">${repo ? "Un compte GitHub est nécessaire pour publier. Ce formulaire ouvre une issue préremplie ; vous devrez la relire et la valider sur GitHub. Rien n’est envoyé automatiquement." : "Aucun dépôt n’est encore configuré. Le créateur peut renseigner son URL dans bloclibre.config.js. En attendant, le brouillon peut être copié : il n’est pas transmis."}</p><p class="form-status" id="idea-status" role="status" aria-live="polite"></p><a id="idea-fallback-link" class="fallback-link" target="_blank" rel="noopener noreferrer" hidden>Ouvrir le brouillon sur GitHub ↗</a></form><aside class="ideas-aside"><div class="follow-card"><span class="card-icon">${icon("github")}</span><p class="eyebrow">AVANT DE PROPOSER</p><h3>L’idée existe<br>peut-être déjà.</h3><p>Parcourez les demandes. Une réaction 👍 sur une idée existante aide à montrer ce qui vous serait utile.</p>${repo ? `<a class="c-button outline" href="${escape(repo)}/issues" target="_blank" rel="noopener noreferrer">Voir les demandes ${icon("arrow")}</a><small class="repo-label">${escape(repoLabel)}</small>` : '<span class="unconfigured-label">Lien GitHub pas encore configuré</span>'}</div><div class="how-card"><h3>Et après ?</h3><ol><li><b>01</b><span>Vous publiez votre proposition sur GitHub.</span></li><li><b>02</b><span>La discussion permet de préciser le besoin.</span></li><li><b>03</b><span>Les améliorations se construisent selon le temps et les contributions disponibles.</span></li></ol><p>Pas de vote fictif, pas de délai promis. Le suivi se fait dans les vraies discussions GitHub.</p></div></aside></div></section>
      <section class="support-section" id="support"><div class="support-symbol">${icon("coffee")}<span>✳</span></div><div class="support-copy"><p class="eyebrow">02 · SI VOUS AVEZ ENVIE D’ALLER PLUS LOIN</p><h2>Un café pour la route ?</h2><p>Si bloclibre vous a fait gagner du temps, vous pouvez aussi soutenir ${creatorLink(cfg)}. C’est facultatif : vos idées restent les bienvenues, avec ou sans don.</p>${support ? `<a id="donation-link" class="c-button primary" href="${escape(support)}" target="_blank" rel="noopener noreferrer">${icon("coffee")}Offrir un café ${icon("arrow")}</a><small class="payment-note">Vous serez redirigé vers ${escape(new URL(support).hostname)}. Les montants, frais et conditions sont ceux de cette plateforme. Aucune carte ni transaction n’est traitée ici.</small>` : `<div class="donation-unavailable" role="note">${icon("coffee")}Le soutien financier n’est pas encore ouvert.<span>En attendant, une bonne idée est déjà un très beau merci.</span></div>`}</div></section>
      <section class="community-closing"><p>Un outil libre est meilleur<br><em>quand il vous ressemble.</em></p><a href="#ideas">Raconter mon idée ${icon("arrow")}</a></section>
    </main><footer class="page-footer"><span>bloclibre Studio · Libre, ouvert, sans abonnement.<br>Créé par ${creatorLink(cfg)}</span><span>Aucun paiement ni message envoyé à votre insu.</span><span>© ${new Date().getFullYear()} · MIT</span></footer>`;
    const form = root.querySelector("#idea-form"),
      status = root.querySelector("#idea-status"),
      fallback = root.querySelector("#idea-fallback-link");
    const values = () => Object.fromEntries(new FormData(form));
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!repo || !form.reportValidity()) return;
      const url = issueUrl(repo, values());
      if (url.length > 8000) {
        status.textContent =
          "Le brouillon est trop long pour être transmis dans une URL. Copiez-le puis collez-le dans une nouvelle issue GitHub.";
        fallback.href = `${repo}/issues/new`;
        fallback.textContent = "Ouvrir une nouvelle issue vide sur GitHub ↗";
        fallback.hidden = false;
        return;
      }
      fallback.href = url;
      fallback.textContent = "Ouvrir le brouillon sur GitHub ↗";
      fallback.hidden = false;
      const link = document.createElement("a");
      link.href = url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      document.body.append(link);
      link.click();
      link.remove();
      status.textContent =
        "GitHub doit s’ouvrir avec votre brouillon. Connectez-vous, relisez-le puis cliquez sur le bouton de publication sur GitHub. Rien n’a été envoyé automatiquement.";
    });
    root.querySelector("#copy-idea").addEventListener("click", async () => {
      const d = draft(values()),
        ok = await copyText(`${d.title}\n\n${d.body}`);
      status.textContent = ok
        ? "Brouillon copié. Il reste à le publier sur GitHub pour qu’il soit reçu."
        : "La copie n’est pas autorisée ici. Sélectionnez vos textes pour les conserver ; aucune proposition n’a été envoyée.";
    });
    if (window.parent !== window)
      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape")
          window.parent.postMessage({ type: "bloclibre:close-community" }, "*");
      });
    return cfg;
  }
  return {
    escape,
    creatorLink,
    preferences,
    resolve,
    httpsUrl,
    repositoryUrl,
    inferRepository,
    publicBase,
    draft,
    issueUrl,
    mount,
  };
})();
