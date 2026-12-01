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

function heroSection(c) {
  const bg = /^#[0-9a-fA-F]{3,6}$/.test(c.bg || "") ? c.bg : "#FBF5EE";
  const el = document.createElement("section");
  el.className = "sec ps-sec-hero";
  el.style.background = bg;
  el.innerHTML =
    '<div class="wrap">' +
      (c.heading ? '<h2 class="display-lg" style="max-width:18ch">' + esc(c.heading) + "</h2>" : "") +
      (c.subheading ? '<p class="body-lg" style="margin-top:16px;max-width:54ch">' + esc(c.subheading) + "</p>" : "") +
      (c.btn_text && c.btn_link
        ? '<a href="' + esc(c.btn_link) + '" class="btn" style="margin-top:28px;display:inline-block">' + esc(c.btn_text) + "</a>"
        : "") +
    "</div>";
  return el;
}

function textSection(c) {
  const el = document.createElement("section");
  el.className = "sec";
  el.innerHTML =
    '<div class="wrap">' +
      (c.heading ? '<h2 class="display-md">' + esc(c.heading) + "</h2>" : "") +
      (c.body ? '<p class="body-lg" style="margin-top:16px;max-width:65ch">' + esc(c.body) + "</p>" : "") +
    "</div>";
  return el;
}

function imageTextSection(c) {
  const imgRight = c.img_side !== "left";
  const el = document.createElement("section");
  el.className = "sec";
  el.innerHTML =
    '<div class="wrap ps-img-text" style="display:flex;flex-wrap:wrap;gap:40px;align-items:center;flex-direction:' +
      (imgRight ? "row" : "row-reverse") + '">' +
      '<div style="flex:1;min-width:240px">' +
        (c.heading ? '<h2 class="display-md">' + esc(c.heading) + "</h2>" : "") +
        (c.body ? '<p class="body-lg" style="margin-top:16px">' + esc(c.body) + "</p>" : "") +
      "</div>" +
      (c.img_url
        ? '<img src="' + esc(c.img_url) + '" alt="" style="flex:1;min-width:240px;max-width:480px;border-radius:8px;object-fit:cover;height:300px">'
        : "") +
    "</div>";
  return el;
}

function productGridSection(c) {
  const el = document.createElement("section");
  el.className = "sec";
  el.innerHTML =
    '<div class="wrap">' +
      (c.heading ? '<h2 class="display-md">' + esc(c.heading) + "</h2>" : "") +
      (c.subheading ? '<p class="body-lg" style="margin-top:16px">' + esc(c.subheading) + "</p>" : "") +
    "</div>";
  return el;
}

function contactSection(c) {
  const el = document.createElement("section");
  el.className = "sec";
  el.innerHTML =
    '<div class="wrap">' +
      (c.heading ? '<h2 class="display-md">' + esc(c.heading) + "</h2>" : "") +
      (c.subheading ? '<p class="body-lg" style="margin-top:16px">' + esc(c.subheading) + "</p>" : "") +
    "</div>";
  return el;
}

function testimonialsSection(c) {
  const items = Array.isArray(c.items) ? c.items : [];
  let cards = "";
  items.forEach(it => {
    cards +=
      '<div style="background:#fff;border-radius:10px;padding:24px;box-shadow:0 1px 4px rgba(0,0,0,.08)">' +
        (it.quote ? '<p class="body-lg" style="margin:0 0 12px">&ldquo;' + esc(it.quote) + "&rdquo;</p>" : "") +
        (it.name ? '<cite style="font-style:normal;opacity:.65">— ' + esc(it.name) + "</cite>" : "") +
      "</div>";
  });
  const el = document.createElement("section");
  el.className = "sec";
  el.innerHTML =
    '<div class="wrap">' +
      (c.heading ? '<h2 class="display-md">' + esc(c.heading) + "</h2>" : "") +
      (cards
        ? '<div style="margin-top:32px;display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:24px">' +
            cards + "</div>"
        : "") +
    "</div>";
  return el;
}
