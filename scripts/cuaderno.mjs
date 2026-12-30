import { readdir, readFile, mkdir, rm, writeFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { marked, Renderer } from "marked";
import {
  renderSiteFooter,
  renderSiteHeader,
  scriptMenuCabecera,
} from "../src/site-chrome.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CONTENT_DIR = path.join(ROOT, "content", "cuaderno");
const PUBLIC_DIR = path.join(ROOT, "public");
const DIST_DIR = path.join(ROOT, "dist");
const DEFAULT_SITE_URL = "https://sigdeletras.com/qurtuba-geohub/";
const REQUIRED = ["title", "slug", "date", "description", "author", "status", "tags"];
const OPTIONAL = ["updated", "cover", "cover_alt", "related_features", "source_issues", "source_prs"];
const ALLOWED = new Set([...REQUIRED, ...OPTIONAL]);

export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[c]);
}

function scalar(value) {
  const text = value.trim();
  if (text === "null" || text === "~") return null;
  if (text.startsWith('"')) {
    try { return JSON.parse(text); }
    catch { throw new Error("Cadena YAML entre comillas dobles no válida."); }
  }
  if (text.startsWith("'") && text.endsWith("'")) return text.slice(1, -1).replace(/''/g, "'");
  if (text.startsWith("[") && text.endsWith("]")) {
    const inner = text.slice(1, -1).trim();
    return inner ? inner.split(",").map(scalar) : [];
  }
  return text;
}

export function parseFrontmatter(source) {
  const normalized = source.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
  if (!normalized.startsWith("---\n")) throw new Error("El artículo debe comenzar con frontmatter YAML.");
  const end = normalized.indexOf("\n---\n", 4);
  if (end < 0) throw new Error("No se encuentra el cierre del frontmatter.");
  const lines = normalized.slice(4, end).split("\n");
  const metadata = {};
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (!line.trim() || line.trim().startsWith("#")) continue;
    const match = line.match(/^([a-z_]+):(?:\s*(.*))?$/);
    if (!match) throw new Error("Línea YAML no admitida: " + line);
    const key = match[1];
    const raw = match[2] ?? "";
    if (!ALLOWED.has(key)) throw new Error("Campo frontmatter no reconocido: " + key);
    if (Object.hasOwn(metadata, key)) throw new Error("Campo frontmatter duplicado: " + key);
    if (!raw.trim()) {
      const values = [];
      while (i + 1 < lines.length && /^\s+-\s+/.test(lines[i + 1])) {
        i += 1;
        values.push(scalar(lines[i].replace(/^\s+-\s+/, "")));
      }
      metadata[key] = values;
    } else metadata[key] = scalar(raw);
  }
  return { metadata, body: normalized.slice(end + 5).trim() };
}

function validDate(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
    && !Number.isNaN(Date.parse(value + "T00:00:00Z"))
    && new Date(value + "T00:00:00Z").toISOString().slice(0, 10) === value;
}

function safeUrl(value) {
  if (typeof value !== "string" || !value.trim() || value.startsWith("//")) return false;
  try {
    const parsed = new URL(value, "https://qurtuba.invalid");
    return parsed.origin === "https://qurtuba.invalid"
      || ["https:", "http:", "mailto:"].includes(parsed.protocol);
  } catch { return false; }
}

function imageTokens(tokens, result = []) {
  for (const token of tokens ?? []) {
    if (token.type === "image" && token.href) result.push(token);
    if (Array.isArray(token.tokens)) imageTokens(token.tokens, result);
    if (Array.isArray(token.items)) {
      for (const item of token.items) imageTokens(item.tokens, result);
    }
  }
  return result;
}

async function assertAsset(href, label) {
  if (!href.startsWith("/") || href.startsWith("//")) return;
  const pathname = decodeURIComponent(href.split(/[?#]/, 1)[0]);
  const target = path.resolve(PUBLIC_DIR, pathname.replace(/^\/+/, ""));
  if (!target.startsWith(PUBLIC_DIR + path.sep)) throw new Error(label + " contiene una ruta no permitida: " + href);
  try {
    if (!(await stat(target)).isFile()) throw new Error();
  } catch { throw new Error(label + " no existe en public/: " + href); }
}

export async function validateArticle(metadata, body, filename) {
  for (const field of REQUIRED) {
    if (!Object.hasOwn(metadata, field) || metadata[field] === null || metadata[field] === "") {
      throw new Error("Falta el campo obligatorio " + field + " en " + filename);
    }
  }
  if (typeof metadata.title !== "string" || typeof metadata.description !== "string"
    || typeof metadata.author !== "string") throw new Error("title, description y author deben ser cadenas.");
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(metadata.slug)) throw new Error("Slug no válido en " + filename);
  if (path.basename(filename, ".md") !== metadata.slug) throw new Error("El nombre del fichero debe coincidir con el slug.");
  if (!validDate(metadata.date)) throw new Error("Fecha ISO no válida en " + filename);
  if (metadata.updated != null && !validDate(metadata.updated)) throw new Error("Fecha updated no válida en " + filename);
  if (!["draft", "published"].includes(metadata.status)) throw new Error("status debe ser draft o published en " + filename);
  if (!Array.isArray(metadata.tags) || metadata.tags.some((tag) => typeof tag !== "string"
    || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(tag))) throw new Error("tags debe ser una lista normalizada en " + filename);
  if (new Set(metadata.tags).size !== metadata.tags.length) throw new Error("Hay etiquetas duplicadas en " + filename);
  for (const field of ["related_features", "source_issues", "source_prs"]) {
    if (metadata[field] !== undefined && (!Array.isArray(metadata[field])
      || metadata[field].some((item) => typeof item !== "string" && typeof item !== "number"))) {
      throw new Error(field + " debe ser una lista en " + filename);
    }
  }
  if (metadata.cover != null) {
    if (typeof metadata.cover !== "string" || !metadata.cover.startsWith("/")) throw new Error("cover debe ser una ruta local absoluta.");
    if (typeof metadata.cover_alt !== "string" || !metadata.cover_alt.trim()) throw new Error("cover_alt es obligatorio cuando se declara cover.");
    await assertAsset(metadata.cover, "La portada de " + filename);
  }
  for (const image of imageTokens(marked.lexer(body))) {
    if (typeof image.text !== "string" || !image.text.trim()) {
      throw new Error("Cada imagen debe incluir texto alternativo en " + filename);
    }
    if (!image.href.startsWith("/") && !image.href.startsWith("http://") && !image.href.startsWith("https://")) {
      throw new Error("Las imágenes deben usar una ruta absoluta local o una URL HTTP(S) en " + filename);
    }
    if (!safeUrl(image.href)) throw new Error("URL de imagen no segura en " + filename + ": " + image.href);
    await assertAsset(image.href, "Una imagen de " + filename);
  }
  return { ...metadata, body, source: filename };
}

function configFromEnv() {
  const site = new URL(process.env.SITE_URL || DEFAULT_SITE_URL);
  if (!["https:", "http:"].includes(site.protocol)) throw new Error("SITE_URL debe usar HTTP o HTTPS.");
  const basePath = site.pathname.endsWith("/") ? site.pathname : site.pathname + "/";
  return { origin: site.origin, basePath, baseUrl: site.origin + basePath };
}

function absolute(pathname, config) {
  return config.origin + config.basePath + pathname.replace(/^\/+/, "");
}

function dateLabel(value) {
  return new Intl.DateTimeFormat("es-ES", {
    day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
  }).format(new Date(value + "T00:00:00Z"));
}

function renderMarkdown(body, config) {
  const renderer = new Renderer();
  renderer.html = ({ text }) => text.replace(/<\/?small>/gi, (tag) => tag.toLowerCase()).replace(/<(?!\/?small>)[^>]*>/g, (tag) => escapeHtml(tag)).replace(/&(?!amp;|lt;|gt;|quot;|#39;)/g, "&amp;");
  renderer.link = function ({ href, title, tokens }) {
    if (!safeUrl(href)) return this.parser.parseInline(tokens);
    const target = href.startsWith("/") ? config.basePath + href.replace(/^\/+/, "") : href;
    const external = /^https?:\/\//i.test(target);
    const titleAttr = title ? ' title="' + escapeHtml(title) + '"' : "";
    const externalAttr = external ? ' target="_blank" rel="noopener noreferrer"' : "";
    return '<a href="' + escapeHtml(target) + '"' + titleAttr + externalAttr + '>'
      + this.parser.parseInline(tokens) + "</a>";
  };
  renderer.image = ({ href, title, text }) => {
    if (!safeUrl(href)) return escapeHtml(text || "");
    const src = href.startsWith("/") ? config.basePath + href.replace(/^\/+/, "") : href;
    const titleAttr = title ? ' title="' + escapeHtml(title) + '"' : "";
    return '<img src="' + escapeHtml(src) + '" alt="' + escapeHtml(text || "") + '"'
      + titleAttr + ' loading="lazy" decoding="async" />';
  };
  return marked.parse(body, { gfm: true, breaks: false, renderer });
}

function stylesheetHref(indexHtml, config) {
  const match = indexHtml.match(/href="([^"]+\.css)"/);
  return match ? config.basePath + match[1].replace(/^\.\//, "") : "";
}

function headHtml(title, description, canonical, config, stylesheet, jsonLd, image, ogType = "article", published, updated) {
  const imageMeta = image
    ? '<meta property="og:image" content="' + escapeHtml(image) + '" /><meta name="twitter:card" content="summary_large_image" /><meta name="twitter:image" content="' + escapeHtml(image) + '" />'
    : '<meta name="twitter:card" content="summary" />';
  return '<meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" />'
    + '<meta name="description" content="' + escapeHtml(description) + '" />'
    + '<link rel="canonical" href="' + escapeHtml(canonical) + '" />'
    + '<meta property="og:site_name" content="Qurtuba GeoHub" /><meta property="og:type" content="' + ogType + '" />'
    + '<meta property="og:title" content="' + escapeHtml(title) + '" /><meta property="og:description" content="' + escapeHtml(description) + '" />'
    + '<meta name="twitter:title" content="' + escapeHtml(title) + '" /><meta name="twitter:description" content="' + escapeHtml(description) + '" />'
    + '<meta property="og:url" content="' + escapeHtml(canonical) + '" />' + imageMeta
    + (published ? '<meta property="article:published_time" content="' + escapeHtml(published) + '" />' : "")
    + (updated ? '<meta property="article:modified_time" content="' + escapeHtml(updated) + '" />' : "")
    + '<title>' + escapeHtml(title) + ' · Qurtuba GeoHub</title>'
    + (stylesheet ? '<link rel="stylesheet" href="' + escapeHtml(stylesheet) + '" />' : "")
    + '<link rel="icon" href="' + escapeHtml(config.basePath) + 'favicon.svg" type="image/svg+xml" />'
    + '<meta name="theme-color" content="#075e39" />'
    + '<link rel="alternate" type="application/rss+xml" title="Cuaderno · Qurtuba GeoHub" href="' + escapeHtml(config.basePath) + 'feed.xml" />'
    + '<link rel="stylesheet" href="' + escapeHtml(config.basePath) + 'cuaderno.css" />'
    + '<script type="application/ld+json">' + JSON.stringify(jsonLd).replace(/</g, "\\u003c") + "</script>";
}

function shell(content, head, config) {
  return '<!doctype html><html lang="es"><head>' + head + '</head><body class="cuaderno-page">'
    + scriptMenuCabecera()
    + renderSiteHeader({
      homeHref: config.basePath,
      projectHref: config.basePath + "#proyecto",
      base: config.basePath,
      current: "cuaderno",
    })
    + content
    + renderSiteFooter(config.basePath, config.basePath)
    + "</body></html>";
}

function tagsHtml(tags, config) {
  if (!tags?.length) return "";
  return '<ul class="cuaderno-tags" aria-label="Etiquetas">' + tags.map((tag) =>
    '<li><a href="' + escapeHtml(config.basePath) + 'cuaderno/etiquetas/' + encodeURIComponent(tag) + '/">'
    + escapeHtml(tag) + "</a></li>").join("") + "</ul>";
}

function cardHtml(article, config) {
  return '<article class="cuaderno-card"><p class="cuaderno-date"><time datetime="' + escapeHtml(article.date)
    + '">' + dateLabel(article.date) + "</time></p><div class=\"cuaderno-card-body\"><h2><a href=\""
    + escapeHtml(config.basePath) + "cuaderno/" + escapeHtml(article.slug) + '/">' + escapeHtml(article.title)
    + "</a></h2><p>" + escapeHtml(article.description) + "</p>" + tagsHtml(article.tags, config)
    + "</div></article>";
}

function tagCloudHtml(articles, config) {
  const counts = new Map();
  for (const article of articles) {
    for (const tag of article.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  }
  return '<ul class="cuaderno-tag-cloud" aria-label="Etiquetas del Cuaderno">'
    + [...counts.entries()].sort(([a], [b]) => a.localeCompare(b, "es")).map(([tag, count]) =>
      '<li><a href="' + escapeHtml(config.basePath) + 'cuaderno/etiquetas/' + encodeURIComponent(tag) + '/">'
      + escapeHtml(tag) + "<span>" + count + "</span></a></li>").join("") + "</ul>";
}

function chapterIndexHtml(hasTags) {
  return '<nav class="chapter-index chapter-index--notebook" aria-label="Apartados del Cuaderno"><ol>'
    + '<li><a href="#articulos"><span class="chapter-index__number">01</span>Artículos</a></li>'
    + (hasTags ? '<li><a href="#etiquetas"><span class="chapter-index__number">02</span>Etiquetas</a></li>' : "")
    + '<li><a href="#criterio"><span class="chapter-index__number">' + (hasTags ? "03" : "02") + '</span>Criterio</a></li>'
    + "</ol></nav>";
}

function criteriaHtml(chapterNumber) {
  return '<section class="chapter chapter--dark cuaderno-criteria" data-chapter="' + chapterNumber + '" id="criterio" aria-labelledby="criterio-title">'
    + '<header class="chapter-head"><p class="eyebrow">Criterio editorial</p></header>'
    + '<div class="chapter-grid chapter-grid--principles">'
    + '<h2 id="criterio-title">Contexto, fuentes y estado explícito.</h2>'
    + '<p class="chapter-deck">El Cuaderno no publica actividad automática ni reproduce artículos de terceros sin derechos y revisión. Cada texto debe aportar conocimiento reutilizable.</p>'
    + "</div>"
    + '<div class="principle-grid">'
    + '<article class="principle-card"><h3>Autoría identificable</h3><p>Cada texto declara quién lo firma y desde qué experiencia se escribe.</p></article>'
    + '<article class="principle-card"><h3>Fuentes y trazabilidad</h3><p>Las referencias internas y externas acompañan al contenido cuando aportan contexto verificable.</p></article>'
    + '<article class="principle-card"><h3>Sin automatismos</h3><p>No se sincronizan perfiles sociales ni se publica actividad de commits sin elaboración editorial.</p></article>'
    + '<article class="principle-card"><h3>Lectura primero</h3><p>La estructura, el contraste y el HTML semántico se anteponen a cualquier efecto visual.</p></article>'
    + "</div></section>";
}

function listingHtml(title, description, articles, config, pathname, stylesheet) {
  const canonical = absolute(pathname, config);
  const jsonLd = {
    "@context": "https://schema.org", "@type": "CollectionPage", name: title,
    description, url: canonical,
    mainEntity: { "@type": "ItemList", itemListElement: articles.map((article, i) => ({
      "@type": "ListItem", position: i + 1, url: absolute("cuaderno/" + article.slug + "/", config), name: article.title,
    })) },
  };
  const isTagPage = pathname.startsWith("cuaderno/etiquetas/");
  const hasTags = articles.some((article) => article.tags.length > 0);
  const heading = isTagPage ? escapeHtml(title) : "Método y aprendizaje sobre el territorio.";
  const eyebrow = isTagPage ? "Cuaderno · Etiqueta" : "Cuaderno · Qurtuba GeoHub";
  const heroCopy = isTagPage
    ? "Artículos del Cuaderno relacionados con esta etiqueta."
    : escapeHtml(description);
  const articleCount = articles.length === 1 ? "1 artículo publicado" : articles.length + " artículos publicados";
  const actions = isTagPage
    ? '<a class="primary-link" href="' + escapeHtml(config.basePath) + 'cuaderno/">Volver al Cuaderno</a>'
    : '<a class="primary-link" href="#articulos">Ver artículos</a>'
      + (hasTags ? '<a class="secondary-link" href="#etiquetas">Explorar etiquetas</a>' : "");
  const cards = articles.length
    ? '<div class="cuaderno-list">' + articles.map((article) => cardHtml(article, config)).join("") + "</div>"
    : '<p class="cuaderno-empty">Todavía no hay artículos publicados. El Cuaderno recogerá aquí los procesos, decisiones y experiencias del laboratorio.</p>';
  const tagsSection = !isTagPage && hasTags
    ? '<section class="chapter chapter--paper cuaderno-topics" data-chapter="02" id="etiquetas" aria-labelledby="etiquetas-title">'
      + '<header class="chapter-head"><p class="eyebrow">Etiquetas</p></header>'
      + '<div class="chapter-grid chapter-grid--intro"><h2 id="etiquetas-title">Explorar por tema.</h2>'
      + '<p class="section-intro">Las etiquetas cruzan los artículos por metodología, territorio, cartografía y experimentación.</p></div>'
      + tagCloudHtml(articles, config) + "</section>"
    : "";
  const content = '<main>'
    + '<section class="chapter chapter--paper cuaderno-hero" aria-labelledby="cuaderno-title">'
    + '<p class="eyebrow">' + eyebrow + '</p><h1 id="cuaderno-title">' + heading + "</h1>"
    + '<p class="hero-copy">' + heroCopy + "</p>"
    + '<div class="hero-actions">' + actions + "</div>"
    + '<p class="hero-status"><span class="status-indicator" aria-hidden="true"></span>' + articleCount + '</p></section>'
    + (isTagPage ? "" : chapterIndexHtml(hasTags))
    + '<section class="chapter chapter--mist cuaderno-articles" data-chapter="01" id="articulos" aria-labelledby="articulos-title">'
    + '<header class="chapter-head"><p class="eyebrow">' + (isTagPage ? "Artículos con esta etiqueta" : "Artículos publicados") + "</p></header>"
    + '<div class="chapter-grid chapter-grid--intro"><h2 id="articulos-title">'
    + (isTagPage ? "Lecturas relacionadas." : "Leer el proyecto por dentro.") + "</h2>"
    + '<p class="section-intro">' + (isTagPage
      ? "Contenidos publicados que comparten esta etiqueta y su contexto editorial."
      : "Metodologías, decisiones técnicas, formación y experimentación contadas con fuentes y estado explícito.") + "</p></div>"
    + cards + "</section>"
    + tagsSection
    + (isTagPage ? "" : criteriaHtml(hasTags ? "03" : "02"))
    + "</main>"
    + (isTagPage ? "" : chapterIndexScript());
  return shell(content, headHtml(title, description, canonical, config, stylesheet, jsonLd, undefined, "website"), config);
}

function chapterIndexScript() {
  // Equivalente estático de initChapterIndex (src/chapter-index.ts): señala el
  // apartado en lectura y adapta el tono de la franja al capítulo inferior.
  return "<script>(function () {"
    + "var nav = document.querySelector('.chapter-index');"
    + "if (!nav) { return; }"
    + "var items = Array.prototype.map.call(nav.querySelectorAll('a'), function (link) {"
    + "var target = document.querySelector(link.getAttribute('href'));"
    + "return target ? { link: link, target: target } : null;"
    + "}).filter(Boolean);"
    + "if (!items.length) { return; }"
    + "var frame = 0;"
    + "var update = function () {"
    + "frame = 0;"
    + "var threshold = nav.offsetHeight + 24;"
    + "var current = null;"
    + "items.forEach(function (item) {"
    + "if (item.target.getBoundingClientRect().top <= threshold) { current = item; }"
    + "});"
    + "items.forEach(function (item) {"
    + "if (item === current) { item.link.setAttribute('aria-current', 'location'); }"
    + "else { item.link.removeAttribute('aria-current'); }"
    + "});"
    + "var tone = current && current.target.classList.contains('chapter--lab') ? 'lab'"
    + " : current && current.target.classList.contains('chapter--dark') ? 'dark' : 'paper';"
    + "nav.dataset.tone = tone;"
    + "};"
    + "var schedule = function () {"
    + "if (frame) { return; }"
    + "frame = window.requestAnimationFrame(update);"
    + "};"
    + "window.addEventListener('scroll', schedule, { passive: true });"
    + "window.addEventListener('resize', schedule);"
    + "update();"
    + "})();</script>";
}

function articleHtml(article, index, articles, config, stylesheet) {
  const canonical = absolute("cuaderno/" + article.slug + "/", config);
  const image = article.cover ? absolute(article.cover, config) : undefined;
  const jsonLd = {
    "@context": "https://schema.org", "@type": "BlogPosting", headline: article.title,
    description: article.description, datePublished: article.date,
    ...(article.updated ? { dateModified: article.updated } : {}),
    author: { "@type": "Person", name: article.author },
    publisher: { "@type": "Organization", name: "Qurtuba GeoHub" },
    mainEntityOfPage: canonical, url: canonical, ...(image ? { image } : {}),
    keywords: article.tags.join(", "),
  };
  const cover = article.cover
    ? '<figure class="cuaderno-cover"><img src="' + escapeHtml(config.basePath + article.cover.replace(/^\/+/, ""))
      + '" alt="' + escapeHtml(article.cover_alt) + '" /></figure>' : "";
  const previous = articles[index + 1];
  const next = articles[index - 1];
  const previousLink = previous ? '<a rel="prev" href="' + escapeHtml(config.basePath) + 'cuaderno/'
    + escapeHtml(previous.slug) + '/">← ' + escapeHtml(previous.title) + "</a>" : "<span></span>";
  const nextLink = next ? '<a rel="next" href="' + escapeHtml(config.basePath) + 'cuaderno/'
    + escapeHtml(next.slug) + '/">' + escapeHtml(next.title) + " →</a>" : "";
  const content = '<main><article class="cuaderno-article">'
    + '<header class="chapter chapter--paper cuaderno-article-hero" aria-labelledby="article-title">'
    + '<a class="cuaderno-back" href="' + escapeHtml(config.basePath) + 'cuaderno/">← Volver al Cuaderno</a>'
    + '<p class="eyebrow">Cuaderno · <time datetime="' + escapeHtml(article.date) + '">'
    + dateLabel(article.date) + '</time></p><h1 id="article-title">' + escapeHtml(article.title) + '</h1>'
    + '<p class="hero-copy">' + escapeHtml(article.description) + '</p>'
    + '<p class="cuaderno-byline">Por ' + escapeHtml(article.author) + "</p>"
    + tagsHtml(article.tags, config) + "</header>"
    + '<section class="chapter chapter--mist cuaderno-article-body">'
    + '<div class="cuaderno-article-layout">'
    + '<div class="cuaderno-article-main">' + cover
    + '<article class="cuaderno-prose">' + renderMarkdown(article.body, config) + "</article></div>"
    + '<aside class="cuaderno-aside" aria-labelledby="article-meta-title">'
    + '<p class="eyebrow" id="article-meta-title">Ficha del artículo</p>'
    + '<dl class="cuaderno-meta">'
    + '<div><dt>Publicado</dt><dd><time datetime="' + escapeHtml(article.date) + '">' + dateLabel(article.date) + "</time></dd></div>"
    + '<div><dt>Autoría</dt><dd>' + escapeHtml(article.author) + "</dd></div>"
    + "</dl>"
    + '<div class="cuaderno-share" aria-label="Compartir artículo"><span>Compartir</span>'
    + '<a href="https://www.linkedin.com/sharing/share-offsite/?url=' + encodeURIComponent(canonical)
    + '" target="_blank" rel="noopener noreferrer">LinkedIn</a>'
    + '<a href="https://twitter.com/intent/tweet?url=' + encodeURIComponent(canonical) + '&text='
    + encodeURIComponent(article.title) + '" target="_blank" rel="noopener noreferrer">X</a>'
    + '<button type="button" class="cuaderno-copy" data-copy-url="' + escapeHtml(canonical)
    + '">Copiar enlace</button><span class="cuaderno-copy-status" aria-live="polite"></span></div>'
    + "</aside></div>"
    + '<nav class="cuaderno-article-nav" aria-label="Navegación entre artículos">' + previousLink + nextLink
    + "</nav></section></article></main><script>document.querySelectorAll('[data-copy-url]').forEach((button) => {"
    + "button.addEventListener('click', async () => { const status = button.parentElement.querySelector('.cuaderno-copy-status');"
    + "try { await navigator.clipboard.writeText(button.dataset.copyUrl); status.textContent = 'Enlace copiado'; }"
    + "catch { status.textContent = 'No se pudo copiar. Copia la dirección desde el navegador.'; } }); });</script>";
  return shell(content, headHtml(article.title, article.description, canonical, config, stylesheet, jsonLd, image, "article", article.date, article.updated), config);
}

function xmlEscape(value) { return escapeHtml(value); }

function sitemapXml(articles, tags, config) {
  const paths = ["", "cuaderno/", ...articles.map((a) => "cuaderno/" + a.slug + "/"),
    ...tags.map((tag) => "cuaderno/etiquetas/" + tag + "/")];
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + paths.map((p) => "  <url><loc>" + xmlEscape(absolute(p, config)) + "</loc></url>").join("\n")
    + "\n</urlset>\n";
}

function rssXml(articles, config) {
  const items = articles.map((a) => '<item><title>' + xmlEscape(a.title) + "</title><link>"
    + xmlEscape(absolute("cuaderno/" + a.slug + "/", config)) + "</link><guid isPermaLink=\"true\">"
    + xmlEscape(absolute("cuaderno/" + a.slug + "/", config)) + "</guid><pubDate>"
    + new Date(a.date + "T00:00:00Z").toUTCString() + "</pubDate><description>"
    + xmlEscape(a.description) + "</description></item>").join("\n");
  return '<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel>'
    + "<title>Cuaderno · Qurtuba GeoHub</title><link>" + xmlEscape(absolute("cuaderno/", config))
    + "</link><description>Artículos sobre datos geoespaciales, territorio y desarrollo de Qurtuba GeoHub.</description>"
    + "<language>es</language>" + items + "</channel></rss>\n";
}

export async function loadArticles(contentDir = CONTENT_DIR) {
  let files = [];
  try { files = (await readdir(contentDir)).filter((name) => name.endsWith(".md")).sort(); }
  catch (error) { if (error.code !== "ENOENT") throw error; }
  const articles = [];
  const slugs = new Set();
  for (const file of files) {
    const { metadata, body } = parseFrontmatter(await readFile(path.join(contentDir, file), "utf8"));
    const article = await validateArticle(metadata, body, file);
    if (slugs.has(article.slug)) throw new Error("Slug duplicado: " + article.slug);
    slugs.add(article.slug);
    if (article.status === "published") articles.push(article);
  }
  return articles.sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
}

export async function buildCuaderno(options = {}) {
  const config = options.config ?? configFromEnv();
  const dist = options.distDir ?? DIST_DIR;
  const articles = await loadArticles(options.contentDir ?? CONTENT_DIR);
  const tags = [...new Set(articles.flatMap((article) => article.tags))].sort();
  const indexHtml = await readFile(path.join(dist, "index.html"), "utf8");
  const stylesheet = stylesheetHref(indexHtml, config);
  const output = path.join(dist, "cuaderno");
  await rm(output, { recursive: true, force: true });
  await mkdir(output, { recursive: true });
  await writeFile(path.join(output, "index.html"), listingHtml(
    "Cuaderno", "Procesos, decisiones y experiencias del laboratorio geoespacial de Córdoba.",
    articles, config, "cuaderno/", stylesheet,
  ));
  for (const [index, article] of articles.entries()) {
    const dir = path.join(output, article.slug);
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, "index.html"), articleHtml(article, index, articles, config, stylesheet));
  }
  for (const tag of tags) {
    const dir = path.join(output, "etiquetas", tag);
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, "index.html"), listingHtml(
      "Etiqueta: " + tag, "Artículos del Cuaderno relacionados con " + tag + ".",
      articles.filter((article) => article.tags.includes(tag)), config,
      "cuaderno/etiquetas/" + tag + "/", stylesheet,
    ));
  }
  await writeFile(path.join(dist, "sitemap.xml"), sitemapXml(articles, tags, config));
  await writeFile(path.join(dist, "feed.xml"), rssXml(articles, config));
  await writeFile(path.join(dist, "robots.txt"), "User-agent: *\nAllow: /\nSitemap: " + absolute("sitemap.xml", config) + "\n");
  return { articles: articles.length, tags: tags.length };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  buildCuaderno().then((result) => {
    process.stdout.write("Cuaderno generado: " + result.articles + " artículos y " + result.tags + " etiquetas.\n");
  }).catch((error) => {
    process.stderr.write((error?.stack || String(error)) + "\n");
    process.exitCode = 1;
  });
}
