/* ============================================================
   page-sections.js — fetches and renders page_sections rows
   for pages made in the admin page builder (/p/<slug>).
   Runs after page-shell.js; reads slug from body[data-page].
   SB_URL and SB_KEY are defined in config.js (loaded first).
   Error codes: PSP-33x
   ============================================================ */

document.addEventListener("DOMContentLoaded", async () => {
  const slug = document.body.getAttribute("data-page");
  if (!slug) return;

  /* Sections are injected after the title <section class="sec"> */
  const titleSection = document.querySelector("section.sec");
  if (!titleSection) return;

  let sections = [];
  try {
    /* Resolve slug → page id using the public anon key (read-only). */
    const pageRes = await fetch(
      SB_URL + "/rest/v1/pages?slug=eq." + encodeURIComponent(slug) + "&select=id&limit=1",
      { headers: { apikey: SB_KEY, Authorization: "Bearer " + SB_KEY } }
    );
    if (!pageRes.ok) { console.error("PSP-330", pageRes.status); return; }
    const pages = await pageRes.json();
    if (!pages.length) return;
    const pageId = pages[0].id;

    /* Fetch sections ordered by position. */
    const sectRes = await fetch(
      SB_URL + "/rest/v1/page_sections?page_id=eq." + encodeURIComponent(pageId) +
        "&order=position.asc&select=type,content",
      { headers: { apikey: SB_KEY, Authorization: "Bearer " + SB_KEY } }
    );
    if (!sectRes.ok) { console.error("PSP-331", sectRes.status); return; }
    sections = await sectRes.json();
  } catch (e) {
    console.error("PSP-332", e.message);
    return;
  }

  if (!sections.length) return;

  /* Insert each section after the title block, in order. */
  let ref = titleSection;
  sections.forEach(s => {
    const el = renderSection(s.type, s.content || {});
    if (!el) return;
    ref.insertAdjacentElement("afterend", el);
    ref = el;
  });
});

/* ---- helpers ---- */

function esc(s) {
  return String(s || "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/* Returns the CSS class suffix for content.size (compact / normal / spacious). */
function sizeClass(c) {
  if ((c.size || "") === "compact")  return " sec-sm";
  if ((c.size || "") === "spacious") return " sec-lg";
  return "";
}

/* Returns the band CSS class from content.band, with an optional per-type default. */
function bandClass(c, def) {
  var b = (c.band !== undefined && c.band !== null) ? c.band : (def || "");
  return b ? " " + b : "";
}

function renderSection(type, c) {
  switch (type) {
    case "hero":         return heroSection(c);
    case "text":         return textSection(c);
    case "image_text":   return imageTextSection(c);
    case "product_grid": return productGridSection(c);
    case "contact":      return contactSection(c);
    case "testimonials": return testimonialsSection(c);
    default:             return null;
  }
}

/* ---- section renderers ---- */

/* hero — optional background colour (inline) or band class, display-lg heading,
   body-lg subheading, and an editorial .link CTA. */
function heroSection(c) {
  const el = document.createElement("section");
  el.className = "sec" + sizeClass(c) + bandClass(c);
  /* Only apply inline bg when no band class is selected */
  if (!c.band) {
    const bg = /^#[0-9a-fA-F]{3,6}$/.test(c.bg || "") ? c.bg : "var(--cream-deep)";
    el.style.background = bg;
  }
  el.innerHTML =
    '<div class="wrap">' +
      (c.label    ? '<span class="label">' + esc(c.label) + '</span>' : '') +
      (c.heading  ? '<h2 class="display-lg" style="margin-top:20px;max-width:18ch">' + esc(c.heading) + '</h2>' : '') +
      (c.subheading ? '<p class="body-lg" style="margin-top:24px;max-width:52ch">' + esc(c.subheading) + '</p>' : '') +
      (c.btn_text && c.btn_link
        ? '<a href="' + esc(c.btn_link) + '" class="link" style="margin-top:32px">' +
            esc(c.btn_text) + ' <span class="arrow">&rarr;</span></a>'
        : '') +
    '</div>';
  return el;
}

/* text — centred or left-aligned text block with optional label and
   editorial CTA. Uses display-md so it reads clearly without competing
   with the page title above. */
function textSection(c) {
  const el = document.createElement("section");
  el.className = "sec" + sizeClass(c) + bandClass(c);
  el.innerHTML =
    '<div class="wrap">' +
      (c.label   ? '<span class="label">' + esc(c.label) + '</span>' : '') +
      (c.heading ? '<h2 class="display-md" style="margin-top:' + (c.label ? '18px' : '0') + ';max-width:22ch">' + esc(c.heading) + '</h2>' : '') +
      (c.body    ? '<p class="body-lg" style="margin-top:20px;max-width:60ch">' + esc(c.body) + '</p>' : '') +
      (c.btn_text && c.btn_link
        ? '<a href="' + esc(c.btn_link) + '" class="link" style="margin-top:28px">' +
            esc(c.btn_text) + ' <span class="arrow">&rarr;</span></a>'
        : '') +
    '</div>';
  return el;
}

/* image_text — uses the site's .pair / .pair.rev + .col-type grid so
   it gets the same asymmetric split, mobile stacking, and aspect-ratio
   treatment as every other image+text section across the site. */
function imageTextSection(c) {
  const imgLeft = c.img_side === "left";
  const el = document.createElement("section");
  el.className = "sec" + sizeClass(c) + bandClass(c);
  el.innerHTML =
    '<div class="wrap">' +
      '<div class="pair' + (imgLeft ? '' : ' rev') + '">' +
        (c.img_url
          ? '<img src="' + esc(c.img_url) + '" alt="' + esc(c.img_alt || '') + '" loading="lazy">'
          : '<div style="background:var(--cream-deep);aspect-ratio:4/5;display:flex;align-items:center;justify-content:center"><span class="label">No image set</span></div>') +
        '<div class="col-type">' +
          (c.label   ? '<span class="label">' + esc(c.label) + '</span>' : '') +
          (c.heading ? '<h2 class="display-md" style="margin-top:' + (c.label ? '20px' : '0') + '">' + esc(c.heading) + '</h2>' : '') +
          (c.body    ? '<p class="body-lg" style="margin-top:24px">' + esc(c.body) + '</p>' : '') +
          (c.btn_text && c.btn_link
            ? '<a href="' + esc(c.btn_link) + '" class="link" style="margin-top:32px">' +
                esc(c.btn_text) + ' <span class="arrow">&rarr;</span></a>'
            : '') +
        '</div>' +
      '</div>' +
    '</div>';
  return el;
}

/* product_grid — heading and optional intro; full grid is a future
   iteration (requires Square/product data join). CTA links to shop. */
function productGridSection(c) {
  const el = document.createElement("section");
  el.className = "sec" + sizeClass(c) + bandClass(c);
  el.innerHTML =
    '<div class="wrap">' +
      (c.label      ? '<span class="label">' + esc(c.label) + '</span>' : '') +
      (c.heading    ? '<h2 class="display-md" style="margin-top:' + (c.label ? '18px' : '0') + ';max-width:22ch">' + esc(c.heading) + '</h2>' : '') +
      (c.subheading ? '<p class="body-lg" style="margin-top:16px;max-width:52ch">' + esc(c.subheading) + '</p>' : '') +
      (c.btn_text && c.btn_link
        ? '<div style="margin-top:32px"><a href="' + esc(c.btn_link) + '" class="link">' +
            esc(c.btn_text) + ' <span class="arrow">&rarr;</span></a></div>'
        : '') +
    '</div>';
  return el;
}

/* contact — sage band by default (overridable via content.band), narrow
   centred layout, light .link CTA. */
function contactSection(c) {
  const el = document.createElement("section");
  el.className = "sec" + sizeClass(c) + bandClass(c, "band-sage");
  el.innerHTML =
    '<div class="wrap-narrow" style="text-align:center">' +
      (c.label   ? '<span class="label">' + esc(c.label) + '</span>' : '') +
      (c.heading ? '<h2 class="display-md" style="margin-top:' + (c.label ? '18px' : '0') + '">' + esc(c.heading) + '</h2>' : '') +
      (c.subheading ? '<p class="body-lg" style="margin-top:20px;margin-inline:auto">' + esc(c.subheading) + '</p>' : '') +
      (c.btn_text && c.btn_link
        ? '<div style="display:flex;justify-content:center;margin-top:32px">' +
            '<a href="' + esc(c.btn_link) + '" class="link light">' +
              esc(c.btn_text) + ' <span class="arrow">&rarr;</span></a>' +
          '</div>'
        : '') +
    '</div>';
  return el;
}

/* testimonials — cream band by default (overridable via content.band),
   flat bordered cards matching the site card pattern. */
function testimonialsSection(c) {
  const items = Array.isArray(c.items) ? c.items : [];
  let cards = "";
  items.forEach(it => {
    cards +=
      '<div style="background:#fff;border:1px solid var(--line);border-radius:2px;padding:24px">' +
        (it.quote ? '<p class="body-lg" style="margin:0 0 16px">&ldquo;' + esc(it.quote) + '&rdquo;</p>' : '') +
        (it.name  ? '<cite style="font-style:normal;font-size:11px;font-weight:500;letter-spacing:.18em;text-transform:uppercase;color:var(--muted)">— ' + esc(it.name) + '</cite>' : '') +
      '</div>';
  });
  const el = document.createElement("section");
  el.className = "sec" + sizeClass(c) + bandClass(c, "band-cream");
  el.innerHTML =
    '<div class="wrap">' +
      (c.label   ? '<span class="label">' + esc(c.label) + '</span>' : '') +
      (c.heading ? '<h2 class="display-md" style="margin-top:' + (c.label ? '18px' : '0') + ';max-width:22ch">' + esc(c.heading) + '</h2>' : '') +
      (cards
        ? '<div style="margin-top:36px;display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:20px">' +
            cards + '</div>'
        : '') +
    '</div>';
  return el;
}
