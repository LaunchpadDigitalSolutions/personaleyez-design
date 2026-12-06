/* ================================================================
   admin-pages-editor.js  v1.1.0 — Editor, picker and section editor
   Companion to admin-pages.js  Error codes: PSP-31x
   ================================================================ */
'use strict';

/* State for split-panel editor */
var pgSelectedIdx = null;
var pgDragSrc = null;

function pgEditorHtml() {
  if (pgBusy) return '<div class="pg-editor"><div class="pg-loading">Loading sections…</div></div>';
  var isLive = pgPage.status === 'live';
  var slug = pgPage.slug || '';

  /* Section rows — drag handles replace ↑↓ buttons */
  var secHtml = pgSecs.length
    ? pgSecs.map(function(s, i) {
        return (
          '<div class="pg-sec-row' + (pgSelectedIdx === i ? ' active' : '') + '" draggable="true" data-idx="' + i + '" onclick="pgSelectRow(event,' + i + ')">' +
            '<span class="pg-drag-handle" title="Drag to reorder">⠇</span>' +
            '<div class="pg-sec-info">' +
              '<span class="pg-sec-type">' + hx((PG_TYPES[s.type] || {}).label || s.type) + '</span>' +
            '</div>' +
            '<div class="pg-sec-actions" onclick="event.stopPropagation()">' +
              '<button class="pg-icon-btn" onclick="pgEditSec(' + i + ')">Edit</button>' +
              '<button class="pg-icon-btn pg-del-btn" onclick="pgDelSec(' + i + ')" aria-label="Delete">✕</button>' +
            '</div>' +
          '</div>'
        );
      }).join('')
    : '<div class="pg-no-secs">No sections yet — add one below</div>';

  /* Bottom bar — only shown when a section is selected */
  var bottomBar = '';
  if (pgSelectedIdx !== null && pgSecs[pgSelectedIdx]) {
    var c = pgSecs[pgSelectedIdx].content || {};
    var curSize = c.size || 'normal';
    var curBand = c.band !== undefined ? c.band : '';
    bottomBar =
      '<div class="pg-bottom-bar">' +
        '<div class="pg-bb-group">' +
          '<span class="pg-bb-label">Padding</span>' +
          '<div class="pg-size-opts">' +
            ['compact','normal','spacious'].map(function(sz) {
              return '<button class="pg-size-opt' + (curSize === sz ? ' active' : '') + '" onclick="pgSetSize(\'' + sz + '\')">';
            }).join('') +
          '</div>' +
        '</div>' +
        '<div class="pg-bb-group">' +
          '<span class="pg-bb-label">Band</span>' +
          '<div class="pg-band-opts">' +
            [
              { cls: '',           color: '#ffffff', label: 'White' },
              { cls: 'band-cream', color: '#FBF5EE', label: 'Cream' },
              { cls: 'band-warm',  color: '#F5EBE0', label: 'Warm' },
              { cls: 'band-sage',  color: '#2F4A3E', label: 'Sage' },
              { cls: 'band-terra', color: '#9B3B1E', label: 'Terra' },
            ].map(function(b) {
              return '<button class="pg-band-swatch' + (curBand === b.cls ? ' active' : '') + '" style="background:' + b.color + '" title="' + b.label + '" onclick="pgSetBand(\'' + b.cls + '\')">' +
                (curBand === b.cls ? '✓' : '') + '</button>';
            }).join('') +
          '</div>' +
        '</div>' +
      '</div>';
  }

  return (
    '<div class="pg-split">' +
      '<div class="pg-editor">' +
        '<div class="pg-editor-head">' +
          '<button class="pg-back" onclick="pgGoList()">&larr; Pages</button>' +
          '<span class="pg-status-pill">● ' + (isLive ? 'Live' : 'Draft') + '</span>' +
        '</div>' +
        '<h2 class="pg-editor-title">' + hx(pgPage.title) + '</h2>' +
        '<div class="pg-secs" id="pg-secs-list">' + secHtml + '</div>' +
        '<button class="btn-solid pg-add-btn" onclick="pgGoPickSec()">+ Add section</button>' +
        '<div class="pg-editor-bar">' +
          '<button class="ghost" onclick="pgSaveDraft()">Save draft</button>' +
          (isLive
            ? '<button class="btn-solid" style="background:#9B3B1E" onclick="pgUnpublish()">Unpublish</button>'
            : '<button class="btn-solid" onclick="pgPublish()">Publish</button>'
          ) +
        '</div>' +
        bottomBar +
      '</div>' +
      '<div class="pg-preview-pane">' +
        '<div class="pg-preview-bar">' +
          '<span class="pg-preview-url">' + hx('peachstate.co.uk/p/' + slug) + '</span>' +
          '<div class="pg-view-toggle">' +
            '<button id="pg-vt-desk" class="pg-vt-btn active" onclick="pgSetViewport(\'desktop\')" aria-label="Desktop">Desktop</button>' +
            '<button id="pg-vt-mob" class="pg-vt-btn" onclick="pgSetViewport(\'mobile\')" aria-label="Mobile">Mobile</button>' +
          '</div>' +
        '</div>' +
        '<div class="pg-preview-wrap" id="pg-preview-wrap">' +
          '<iframe id="pg-preview" src="/p/' + hx(slug) + '?preview=1" title="Page preview" onload="pgSendPinToPreview()"></iframe>' +
        '</div>' +
      '</div>' +
    '</div>'
  );
}

function pgPickerHtml() {
  return (
    '<div class="pg-wrap">' +
      '<button class="pg-back" onclick="pgView=\'editor\';pgRender()">&larr; Back</button>' +
      '<h3 style="margin:0 0 16px;font-family:var(--display)">Add a section</h3>' +
      '<div class="pg-type-grid">' +
        Object.keys(PG_TYPES).map(function(k) {
          var v = PG_TYPES[k];
          return (
            '<button class="pg-type-card" onclick="pgPickType(\'' + k + '\')">' +
              '<span class="pg-type-emoji">' + v.emoji + '</span>' +
              '<strong>' + hx(v.label) + '</strong>' +
              '<span class="pg-type-desc">' + hx(v.desc) + '</span>' +
            '</button>'
          );
        }).join('') +
      '</div>' +
    '</div>'
  );
}

function pgSectionHtml() {
  var s = pgSec, c = s.content || {}, f = '';
  if (s.type === 'hero') {
    f = field('Heading', 'sf-h', 'text', c.heading) +
        field('Subheading', 'sf-sh', 'text', c.subheading) +
        field('Button text', 'sf-bt', 'text', c.btn_text) +
        field('Button link', 'sf-bl', 'url', c.btn_link, 'https://…') +
        '<div class="fld"><label>Background colour</label><input id="sf-bg" type="color" value="' + hx(c.bg || '#FBF5EE') + '" style="height:44px;width:80px"></div>';
  } else if (s.type === 'text') {
    f = field('Heading', 'sf-h', 'text', c.heading) + ta('Body text', 'sf-b', c.body, 5);
  } else if (s.type === 'image_text') {
    f = field('Heading', 'sf-h', 'text', c.heading) +
        ta('Body text', 'sf-b', c.body, 4) +
        field('Image URL', 'sf-img', 'url', c.img_url, 'https://…') +
        field('Image alt text', 'sf-ia', 'text', c.img_alt) +
        '<div class="fld"><label>Image side</label><select id="sf-is" style="font-size:16px;min-height:44px"><option value="left"' + (c.img_side !== 'right' ? ' selected' : '') + '>Left</option><option value="right"' + (c.img_side === 'right' ? ' selected' : '') + '>Right</option></select></div>';
  } else if (s.type === 'product_grid') {
    f = field('Heading', 'sf-h', 'text', c.heading) +
        field('Subtitle', 'sf-sh', 'text', c.subheading) +
        '<p class="pg-hint">Products are pulled from your Square catalog automatically.</p>';
  } else if (s.type === 'contact') {
    f = field('Heading', 'sf-h', 'text', c.heading || 'Get in touch') +
        field('Subheading', 'sf-sh', 'text', c.subheading) +
        '<p class="pg-hint">The contact form sends enquiries to your email automatically.</p>';
  } else if (s.type === 'testimonials') {
    var items = Array.isArray(c.items) ? c.items.map(function(i) { return i.name + ' — ' + i.quote; }).join('\n') : '';
    f = field('Heading', 'sf-h', 'text', c.heading || 'What our customers say') +
        ta('Reviews (one per line: Name — Quote)', 'sf-it', items, 6);
  }
  return (
    '<div class="pg-wrap">' +
      '<button class="pg-back" onclick="pgView=\'editor\';pgRender()">&larr; Back</button>' +
      '<div class="newcard">' +
        '<h3 style="margin:0 0 20px;font-family:var(--display)">' + hx((PG_TYPES[s.type] || {}).label || s.type) + '</h3>' +
        f +
        '<div class="notice" id="pg-se"></div>' +
        '<div style="display:flex;gap:8px;margin-top:16px">' +
          '<button class="btn-solid" style="flex:1" onclick="pgSaveSec()">Save section</button>' +
          '<button class="ghost" onclick="pgView=\'editor\';pgRender()">Cancel</button>' +
        '</div>' +
      '</div>' +
    '</div>'
  );
}

function field(label, id, type, val, ph) {
  return '<div class="fld"><label for="' + id + '">' + hx(label) + '</label>' +
    '<input id="' + id + '" type="' + (type || 'text') + '" value="' + hx(val || '') + '"' + (ph ? ' placeholder="' + hx(ph) + '"' : '') + ' style="font-size:16px"></div>';
}
function ta(label, id, val, rows) {
  return '<div class="fld"><label for="' + id + '">' + hx(label) + '</label>' +
    '<textarea id="' + id + '" rows="' + (rows || 4) + '" style="font-size:16px">' + hx(val || '') + '</textarea></div>';
}

function pgReadFields() {
  var g = function(id) { var e = document.getElementById(id); return e ? e.value : ''; };
  var s = pgSec;
  if      (s.type === 'hero')        { s.content = { heading: g('sf-h'), subheading: g('sf-sh'), btn_text: g('sf-bt'), btn_link: g('sf-bl'), bg: g('sf-bg') || '#FBF5EE', size: s.content && s.content.size, band: s.content && s.content.band }; }
  else if (s.type === 'text')        { s.content = { heading: g('sf-h'), body: g('sf-b'), size: s.content && s.content.size, band: s.content && s.content.band }; }
  else if (s.type === 'image_text')  { s.content = { heading: g('sf-h'), body: g('sf-b'), img_url: g('sf-img'), img_alt: g('sf-ia'), img_side: g('sf-is') || 'left', size: s.content && s.content.size, band: s.content && s.content.band }; }
  else if (s.type === 'product_grid'){ s.content = { heading: g('sf-h'), subheading: g('sf-sh'), size: s.content && s.content.size, band: s.content && s.content.band }; }
  else if (s.type === 'contact')     { s.content = { heading: g('sf-h'), subheading: g('sf-sh'), size: s.content && s.content.size, band: s.content && s.content.band }; }
  else if (s.type === 'testimonials'){
    var lines = g('sf-it').split('\n').filter(function(l) { return l.trim(); });
    s.content = { heading: g('sf-h'), items: lines.map(function(l) { var p = l.split(' — '); return { name: (p[0] || '').trim(), quote: p.slice(1).join(' — ').trim() }; }), size: s.content && s.content.size, band: s.content && s.content.band };
  }
}

function pgGoPickSec() { pgView = 'picker'; pgRender(); }
function pgPickType(type) { pgSec = { type: type, position: pgSecs.length, content: {} }; pgView = 'section'; pgRender(); }
function pgEditSec(idx) { pgSec = Object.assign({}, pgSecs[idx]); pgView = 'section'; pgRender(); }

async function pgDelSec(idx) {
  var s = pgSecs[idx];
  if (!confirm('Remove this ' + ((PG_TYPES[s.type] || {}).label || 'section') + '?')) return;
  try {
    if (s.id) await pgApi.delSec(s.id);
    pgSecs.splice(idx, 1);
    if (pgSelectedIdx === idx) pgSelectedIdx = null;
    else if (pgSelectedIdx > idx) pgSelectedIdx--;
    await pgReindex();
    pgRender(); pgRefreshPreview(); toast('Section removed');
  } catch (e) { toast('PSP-310 ' + e.message); }
}

async function pgSaveSec() {
  pgReadFields();
  var notice = document.getElementById('pg-se');
  if (notice) { notice.className = 'notice show busy'; notice.textContent = 'Saving…'; }
  try {
    var rows = await pgApi.saveSec(pgSec);
    if (!pgSec.id) {
      var saved = Array.isArray(rows) ? rows[0] : rows;
      pgSec.id = saved.id;
      pgSecs.push(Object.assign({}, pgSec));
    } else {
      var idx = pgSecs.findIndex(function(s) { return s.id === pgSec.id; });
      if (idx >= 0) pgSecs[idx] = Object.assign({}, pgSec);
    }
    pgView = 'editor'; pgRender(); pgRefreshPreview(); toast('Section saved ✓');
  } catch (e) {
    if (notice) { notice.className = 'notice show err'; notice.textContent = 'PSP-311 ' + e.message; }
  }
}

async function pgReindex() {
  pgSecs.forEach(function(s, i) { s.position = i; });
  await Promise.all(pgSecs.filter(function(s) { return s.id; }).map(function(s) { return pgApi.saveSec(s).catch(function() {}); }));
}

async function pgSaveDraft() {
  try {
    await pgApi.upPage(pgPage.id, { status: 'draft', published: false });
    pgPage.status = 'draft';
    var p = pgAll.find(function(x) { return x.id === pgPage.id; }); if (p) p.status = 'draft';
    toast('Saved as draft'); pgRender();
  } catch (e) { toast('PSP-312 ' + e.message); }
}
async function pgPublish() {
  try {
    await pgApi.upPage(pgPage.id, { status: 'live', published: true });
    pgPage.status = 'live';
    var p = pgAll.find(function(x) { return x.id === pgPage.id; }); if (p) p.status = 'live';
    toast('Page published ✓'); pgRender();
  } catch (e) { toast('PSP-313 ' + e.message); }
}
async function pgUnpublish() {
  try {
    await pgApi.upPage(pgPage.id, { status: 'draft', published: false });
    pgPage.status = 'draft';
    var p = pgAll.find(function(x) { return x.id === pgPage.id; }); if (p) p.status = 'draft';
    toast('Page unpublished'); pgRender();
  } catch (e) { toast('PSP-314 ' + e.message); }
}

/* ---- preview panel ---- */

function pgRefreshPreview() {
  var iframe = document.getElementById('pg-preview');
  if (!iframe) return;
  try { iframe.contentWindow.location.reload(); } catch(e) {}
}

/* Send the admin PIN into the preview iframe via postMessage.
   sessionStorage is per browsing context — iframes get their own,
   so the PIN stored when Jo unlocked the admin is not visible inside
   the iframe. This bridges the gap so psInitInlineEditor() can run. */
function pgSendPinToPreview() {
  var iframe = document.getElementById('pg-preview');
  if (!iframe) return;
  var pin = '';
  try { pin = sessionStorage.getItem('ps_admin_pin') || ''; } catch(e) {}
  if (!pin) return;
  try { iframe.contentWindow.postMessage({ type: 'ps-admin-pin', pin: pin }, location.origin); } catch(e) {}
}

function pgSetViewport(mode) {
  var wrap = document.getElementById('pg-preview-wrap');
  var dBtn = document.getElementById('pg-vt-desk');
  var mBtn = document.getElementById('pg-vt-mob');
  if (!wrap) return;
  wrap.classList.toggle('mobile', mode === 'mobile');
  if (dBtn) dBtn.classList.toggle('active', mode === 'desktop');
  if (mBtn) mBtn.classList.toggle('active', mode === 'mobile');
}

/* ---- section selection & bottom bar ---- */

function pgSelectRow(e, idx) {
  /* Ignore clicks on action buttons (they stopPropagation) */
  pgSelectedIdx = pgSelectedIdx === idx ? null : idx;
  /* Update active row highlight without full re-render */
  document.querySelectorAll('.pg-sec-row').forEach(function(r, i) {
    r.classList.toggle('active', i === pgSelectedIdx);
  });
  /* Re-render bottom bar only */
  var old = document.querySelector('.pg-bottom-bar');
  if (old) old.remove();
  if (pgSelectedIdx === null || !pgSecs[pgSelectedIdx]) return;
  var c = pgSecs[pgSelectedIdx].content || {};
  var curSize = c.size || 'normal';
  var curBand = c.band !== undefined ? c.band : '';
  var bar = document.createElement('div');
  bar.className = 'pg-bottom-bar';
  bar.innerHTML =
    '<div class="pg-bb-group">' +
      '<span class="pg-bb-label">Padding</span>' +
      '<div class="pg-size-opts">' +
        ['compact','normal','spacious'].map(function(sz) {
          return '<button class="pg-size-opt' + (curSize === sz ? ' active' : '') + '" onclick="pgSetSize(\'' + sz + '\')">';
        }).join('') +
      '</div>' +
    '</div>' +
    '<div class="pg-bb-group">' +
      '<span class="pg-bb-label">Band</span>' +
      '<div class="pg-band-opts">' +
        [
          { cls: '',           color: '#ffffff', label: 'White' },
          { cls: 'band-cream', color: '#FBF5EE', label: 'Cream' },
          { cls: 'band-warm',  color: '#F5EBE0', label: 'Warm' },
          { cls: 'band-sage',  color: '#2F4A3E', label: 'Sage' },
          { cls: 'band-terra', color: '#9B3B1E', label: 'Terra' },
        ].map(function(b) {
          return '<button class="pg-band-swatch' + (curBand === b.cls ? ' active' : '') + '" style="background:' + b.color + '" title="' + b.label + '" onclick="pgSetBand(\'' + b.cls + '\')">' +
            (curBand === b.cls ? '✓' : '') + '</button>';
        }).join('') +
      '</div>' +
    '</div>';
  var editorEl = document.querySelector('.pg-editor');
  if (editorEl) editorEl.appendChild(bar);
}

async function pgSetSize(size) {
  if (pgSelectedIdx === null || !pgSecs[pgSelectedIdx]) return;
  pgSecs[pgSelectedIdx].content = pgSecs[pgSelectedIdx].content || {};
  pgSecs[pgSelectedIdx].content.size = size;
  try {
    await pgApi.saveSec(pgSecs[pgSelectedIdx]);
    pgSelectRow({ stopPropagation: function(){} }, pgSelectedIdx); /* refresh bottom bar */
    pgRefreshPreview();
  } catch (e) { toast('PSP-315 ' + e.message); }
}

async function pgSetBand(band) {
  if (pgSelectedIdx === null || !pgSecs[pgSelectedIdx]) return;
  pgSecs[pgSelectedIdx].content = pgSecs[pgSelectedIdx].content || {};
  pgSecs[pgSelectedIdx].content.band = band;
  try {
    await pgApi.saveSec(pgSecs[pgSelectedIdx]);
    pgSelectRow({ stopPropagation: function(){} }, pgSelectedIdx); /* refresh bottom bar */
    pgRefreshPreview();
  } catch (e) { toast('PSP-316 ' + e.message); }
}

/* ---- drag-and-drop reorder ---- */

function pgBindEditor() {
  var rows = document.querySelectorAll('.pg-sec-row[draggable]');
  rows.forEach(function(row) {
    row.addEventListener('dragstart', function(e) {
      pgDragSrc = parseInt(row.dataset.idx, 10);
      e.dataTransfer.effectAllowed = 'move';
      row.classList.add('dragging');
    });
    row.addEventListener('dragend', function() {
      row.classList.remove('dragging');
      document.querySelectorAll('.pg-sec-row').forEach(function(r) { r.classList.remove('drag-over'); });
    });
    row.addEventListener('dragover', function(e) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      document.querySelectorAll('.pg-sec-row').forEach(function(r) { r.classList.remove('drag-over'); });
      row.classList.add('drag-over');
    });
    row.addEventListener('drop', function(e) {
      e.preventDefault();
      var dropIdx = parseInt(row.dataset.idx, 10);
      if (pgDragSrc === null || pgDragSrc === dropIdx) return;
      var dragged = pgSecs.splice(pgDragSrc, 1)[0];
      pgSecs.splice(dropIdx, 0, dragged);
      pgSelectedIdx = null;
      pgReindex().then(function() { pgRender(); pgRefreshPreview(); });
    });
  });
}

/* ---- styles injected once ---- */

(function pgInjectStyles() {
  if (document.getElementById('pg-editor-preview-styles')) return;
  var el = document.createElement('style');
  el.id = 'pg-editor-preview-styles';
  el.textContent = [
    '.pg-split{display:grid;grid-template-columns:280px 1fr;min-height:70vh}',
    '.pg-editor{overflow-y:auto;border-right:1px solid var(--line,#e8e0d8);display:flex;flex-direction:column}',
    '.pg-preview-pane{display:flex;flex-direction:column}',
    '.pg-preview-bar{display:flex;align-items:center;gap:10px;padding:8px 12px;border-bottom:1px solid var(--line,#e8e0d8);font-size:12px;background:var(--surface,#faf8f5)}',
    '.pg-preview-url{flex:1;color:#999;font-family:monospace;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.pg-view-toggle{display:flex;gap:4px}',
    '.pg-vt-btn{padding:4px 10px;border:1px solid var(--line,#e8e0d8);border-radius:4px;background:none;cursor:pointer;font-size:11px}',
    '.pg-vt-btn.active{background:var(--cream-deep,#f0e8de);border-color:#9B3B1E}',
    '.pg-preview-wrap{flex:1;position:relative;overflow:hidden;background:#f7f7f5;min-height:400px}',
    '#pg-preview{position:absolute;inset:0;width:100%;height:100%;border:none;background:#fff}',
    '.pg-preview-wrap.mobile #pg-preview{width:390px;left:50%;transform:translateX(-50%)}',
    '.pg-drag-handle{cursor:grab;color:#bbb;font-size:16px;padding:0 6px;line-height:1;user-select:none}',
    '.pg-sec-row{display:flex;align-items:center;gap:6px;padding:9px 10px;border-radius:6px;border:1px solid transparent;cursor:default;transition:background .1s}',
    '.pg-sec-row:hover{background:var(--cream-deep,#f0e8de)}',
    '.pg-sec-row.active{background:var(--cream-deep,#f0e8de);border-color:rgba(155,59,30,.3)}',
    '.pg-sec-row.dragging{opacity:.4}',
    '.pg-sec-row.drag-over{border:1px dashed #9B3B1E!important;background:#fdf0ec}',
    '.pg-sec-info{flex:1}',
    '.pg-sec-actions{display:flex;gap:2px}',
    '.pg-bottom-bar{display:flex;gap:16px;align-items:center;padding:10px 14px;border-top:1px solid var(--line,#e8e0d8);flex-wrap:wrap;background:var(--surface,#faf8f5)}',
    '.pg-bb-group{display:flex;align-items:center;gap:8px}',
    '.pg-bb-label{font-size:11px;color:#999;min-width:42px}',
    '.pg-size-opts{display:flex;gap:4px}',
    '.pg-size-opt{padding:4px 10px;border:1px solid var(--line,#e8e0d8);border-radius:4px;background:none;font-size:11px;cursor:pointer;text-transform:capitalize}',
    '.pg-size-opt.active{background:var(--cream-deep,#f0e8de);border-color:#9B3B1E;font-weight:500}',
    '.pg-band-opts{display:flex;gap:4px}',
    '.pg-band-swatch{width:22px;height:22px;border-radius:4px;border:1px solid #ccc;cursor:pointer;font-size:9px;line-height:22px;text-align:center;color:#9B3B1E}',
    '.pg-band-swatch.active{outline:2px solid #9B3B1E;outline-offset:2px}',
  ].join('');
  document.head.appendChild(el);
})();

/* ---- patch pgRender to rebind drag after every editor re-render ---- */
(function() {
  function tryPatch() {
    if (typeof window.pgRender === 'function' && !window.pgRender._patched) {
      var orig = window.pgRender;
      window.pgRender = function() {
        orig.apply(this, arguments);
        if (typeof pgView !== 'undefined' && pgView === 'editor') setTimeout(pgBindEditor, 0);
      };
      window.pgRender._patched = true;
    }
  }
  tryPatch();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tryPatch);
})();
