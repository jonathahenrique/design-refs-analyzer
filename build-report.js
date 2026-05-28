#!/usr/bin/env node
/**
 * build-report.js — Passo 3 da skill design-refs-analyzer
 *
 * Lê <pasta>/_inventory.json + <pasta>/_analyses/*.json (opcional)
 * e gera <pasta>/_report.html — galeria dark filtrável.
 *
 * Uso: node build-report.js <caminho-da-pasta>
 *
 * Cross-platform: roda em macOS, Linux, Windows.
 */

const fs = require('fs');
const path = require('path');

function escapeHtml(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function loadAnalyses(folder) {
  const dir = path.join(folder, '_analyses');
  if (!fs.existsSync(dir)) return {};

  const out = {};
  for (const file of fs.readdirSync(dir)) {
    if (!file.endsWith('.json')) continue;
    try {
      const data = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
      if (data && data.file) out[data.file] = data;
    } catch (e) {
      console.warn(`  ! Análise inválida em ${file}: ${e.message}`);
    }
  }
  return out;
}

function buildCard(item, analysis) {
  const a = analysis || {};
  const palette = Array.isArray(a.palette) ? a.palette : [];
  const fitFor = Array.isArray(a.fitFor) ? a.fitFor : [];

  const paletteHtml = palette
    .slice(0, 6)
    .map(
      (hex) =>
        `<span class="swatch" style="background:${escapeHtml(hex)}" title="${escapeHtml(hex)}"></span>`,
    )
    .join('');

  const fitForHtml = fitFor
    .map((f) => `<span class="chip">${escapeHtml(f)}</span>`)
    .join('');

  const dataAttrs = [
    `data-ratio="${escapeHtml(item.aspectRatio || '')}"`,
    `data-hero="${escapeHtml(a.hero || 'unknown')}"`,
    `data-layout="${escapeHtml(a.layout || 'unknown')}"`,
    `data-mood="${escapeHtml(a.mood || 'unknown')}"`,
    `data-language="${escapeHtml(a.language || 'unknown')}"`,
    `data-typography="${escapeHtml(a.typography || 'unknown')}"`,
  ].join(' ');

  return `
    <article class="card" ${dataAttrs}>
      <div class="thumb">
        <img loading="lazy" src="${escapeHtml(item.file)}" alt="${escapeHtml(item.file)}" onclick="openModal(this.src)">
      </div>
      <div class="meta">
        <div class="row top">
          <span class="badge">${escapeHtml(item.aspectRatio || '?')}</span>
          <span class="size">${item.width || '?'}×${item.height || '?'} · ${item.sizeKB || '?'}KB</span>
        </div>
        ${a.hero ? `<div class="field"><label>Hero</label><span>${escapeHtml(a.hero)}</span></div>` : ''}
        ${a.layout ? `<div class="field"><label>Layout</label><span>${escapeHtml(a.layout)}</span></div>` : ''}
        ${a.mood ? `<div class="field"><label>Mood</label><span>${escapeHtml(a.mood)}</span></div>` : ''}
        ${a.typography ? `<div class="field"><label>Tipografia</label><span>${escapeHtml(a.typography)}</span></div>` : ''}
        ${paletteHtml ? `<div class="field"><label>Paleta</label><span class="palette">${paletteHtml}</span></div>` : ''}
        ${a.copy ? `<div class="field copy"><label>Copy</label><span>"${escapeHtml(a.copy)}"</span></div>` : ''}
        ${a.catalogMatch && a.catalogMatch !== 'nenhum' ? `<div class="field"><label>Catalog</label><span class="catalog">${escapeHtml(a.catalogMatch)}</span></div>` : ''}
        ${fitForHtml ? `<div class="field chips"><label>Fit pra</label><div>${fitForHtml}</div></div>` : ''}
        ${a.notes ? `<div class="field notes"><label>Notes</label><span>${escapeHtml(a.notes)}</span></div>` : ''}
        <div class="filename">${escapeHtml(item.file)}</div>
      </div>
    </article>`;
}

function uniq(arr) {
  return Array.from(new Set(arr.filter(Boolean))).sort();
}

function buildFilterOptions(items, analyses) {
  const ratios = uniq(items.map((i) => i.aspectRatio));
  const heroes = uniq(items.map((i) => (analyses[i.file] || {}).hero));
  const layouts = uniq(items.map((i) => (analyses[i.file] || {}).layout));
  const moods = uniq(items.map((i) => (analyses[i.file] || {}).mood));
  const languages = uniq(items.map((i) => (analyses[i.file] || {}).language));
  return { ratios, heroes, layouts, moods, languages };
}

function buildHtml(folder, items, analyses) {
  const { ratios, heroes, layouts, moods, languages } = buildFilterOptions(items, analyses);
  const analysedCount = items.filter((i) => analyses[i.file]).length;

  const folderName = path.basename(folder) || folder;

  const cards = items.map((item) => buildCard(item, analyses[item.file])).join('\n');

  const mkOptions = (list) =>
    ['<option value="">— todos —</option>']
      .concat(list.map((v) => `<option value="${escapeHtml(v)}">${escapeHtml(v)}</option>`))
      .join('');

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Refs · ${escapeHtml(folderName)}</title>
<style>
  :root {
    --bg: #0a0a0a;
    --surface: #141416;
    --surface-2: #1c1c20;
    --border: rgba(255,255,255,0.08);
    --border-strong: rgba(255,255,255,0.16);
    --text: #f5f5f5;
    --text-muted: #94a3b8;
    --text-dim: #64748b;
    --accent: #3b82f6;
    --accent-hover: #2563eb;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { background: var(--bg); color: var(--text); font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
  body { padding: 32px 24px 80px; }
  header {
    max-width: 1400px;
    margin: 0 auto 28px;
  }
  h1 {
    font-size: 28px;
    font-weight: 800;
    letter-spacing: -0.02em;
    margin-bottom: 4px;
  }
  h1 span { color: var(--text-muted); font-weight: 500; }
  .subtitle {
    color: var(--text-muted);
    font-size: 14px;
    margin-bottom: 24px;
  }
  .filters {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
    gap: 10px;
    margin-bottom: 20px;
    padding: 16px;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 12px;
  }
  .filter {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .filter label {
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--text-dim);
    font-weight: 600;
  }
  .filter select, .filter input {
    background: var(--surface-2);
    border: 1px solid var(--border);
    color: var(--text);
    padding: 8px 10px;
    border-radius: 6px;
    font-size: 13px;
    font-family: inherit;
  }
  .filter select:focus, .filter input:focus {
    outline: none;
    border-color: var(--accent);
  }
  .results {
    color: var(--text-muted);
    font-size: 13px;
    margin-bottom: 16px;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
    gap: 16px;
    max-width: 1400px;
    margin: 0 auto;
  }
  .card {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 12px;
    overflow: hidden;
    transition: border-color 200ms ease, transform 200ms ease;
    display: flex;
    flex-direction: column;
  }
  .card:hover {
    border-color: var(--border-strong);
    transform: translateY(-2px);
  }
  .thumb {
    background: #000;
    aspect-ratio: 4 / 5;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
  }
  .thumb img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    cursor: pointer;
  }
  .meta {
    padding: 12px 14px 14px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .row.top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 2px;
  }
  .badge {
    background: var(--accent);
    color: #fff;
    font-size: 11px;
    font-weight: 700;
    padding: 2px 8px;
    border-radius: 999px;
    letter-spacing: 0.03em;
  }
  .size {
    color: var(--text-dim);
    font-size: 11px;
    font-family: ui-monospace, "SF Mono", Monaco, monospace;
  }
  .field {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .field label {
    font-size: 10px;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--text-dim);
    font-weight: 600;
  }
  .field span {
    font-size: 13px;
    color: var(--text);
    line-height: 1.4;
  }
  .field.copy span {
    font-style: italic;
    color: var(--text-muted);
    font-size: 12px;
  }
  .field.notes span {
    font-size: 12px;
    color: var(--text-muted);
  }
  .palette {
    display: flex !important;
    flex-direction: row;
    gap: 4px;
  }
  .swatch {
    width: 18px;
    height: 18px;
    border-radius: 4px;
    border: 1px solid var(--border-strong);
  }
  .chips {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .chips > div {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }
  .chip {
    background: var(--surface-2);
    border: 1px solid var(--border);
    color: var(--text-muted);
    font-size: 10px;
    padding: 2px 6px;
    border-radius: 4px;
    font-family: ui-monospace, "SF Mono", Monaco, monospace;
  }
  .catalog {
    color: var(--accent) !important;
    font-family: ui-monospace, "SF Mono", Monaco, monospace;
    font-size: 12px !important;
  }
  .filename {
    color: var(--text-dim);
    font-size: 10px;
    font-family: ui-monospace, "SF Mono", Monaco, monospace;
    word-break: break-all;
    padding-top: 4px;
    border-top: 1px solid var(--border);
    margin-top: 4px;
  }
  .modal {
    position: fixed;
    inset: 0;
    background: rgba(0,0,0,0.92);
    display: none;
    align-items: center;
    justify-content: center;
    z-index: 100;
    padding: 40px;
    cursor: zoom-out;
  }
  .modal.open { display: flex; }
  .modal img {
    max-width: 100%;
    max-height: 100%;
    object-fit: contain;
    border-radius: 8px;
  }
  .card.hidden { display: none; }
</style>
</head>
<body>

<header>
  <h1>${escapeHtml(folderName)} <span>· ${items.length} imagens</span></h1>
  <div class="subtitle">${analysedCount} analisadas pelo Claude · ${items.length - analysedCount} sem análise</div>

  <div class="filters">
    <div class="filter">
      <label>Aspect ratio</label>
      <select id="f-ratio">${mkOptions(ratios)}</select>
    </div>
    <div class="filter">
      <label>Hero</label>
      <select id="f-hero">${mkOptions(heroes)}</select>
    </div>
    <div class="filter">
      <label>Layout</label>
      <select id="f-layout">${mkOptions(layouts)}</select>
    </div>
    <div class="filter">
      <label>Mood</label>
      <select id="f-mood">${mkOptions(moods)}</select>
    </div>
    <div class="filter">
      <label>Idioma</label>
      <select id="f-language">${mkOptions(languages)}</select>
    </div>
    <div class="filter">
      <label>Buscar copy/notes</label>
      <input id="f-search" type="search" placeholder="texto livre...">
    </div>
  </div>
  <div class="results" id="results">${items.length} resultados</div>
</header>

<main class="grid" id="grid">
  ${cards}
</main>

<div class="modal" id="modal" onclick="this.classList.remove('open')">
  <img id="modal-img" src="" alt="">
</div>

<script>
  const grid = document.getElementById('grid');
  const cards = Array.from(grid.children);
  const results = document.getElementById('results');
  const inputs = {
    ratio: document.getElementById('f-ratio'),
    hero: document.getElementById('f-hero'),
    layout: document.getElementById('f-layout'),
    mood: document.getElementById('f-mood'),
    language: document.getElementById('f-language'),
    search: document.getElementById('f-search'),
  };

  function applyFilters() {
    const v = {
      ratio: inputs.ratio.value.toLowerCase(),
      hero: inputs.hero.value.toLowerCase(),
      layout: inputs.layout.value.toLowerCase(),
      mood: inputs.mood.value.toLowerCase(),
      language: inputs.language.value.toLowerCase(),
      search: inputs.search.value.trim().toLowerCase(),
    };
    let count = 0;
    for (const card of cards) {
      const ratio = (card.dataset.ratio || '').toLowerCase();
      const hero = (card.dataset.hero || '').toLowerCase();
      const layout = (card.dataset.layout || '').toLowerCase();
      const mood = (card.dataset.mood || '').toLowerCase();
      const language = (card.dataset.language || '').toLowerCase();
      const text = (card.textContent || '').toLowerCase();

      const ok =
        (!v.ratio || ratio === v.ratio) &&
        (!v.hero || hero === v.hero) &&
        (!v.layout || layout === v.layout) &&
        (!v.mood || mood === v.mood) &&
        (!v.language || language === v.language) &&
        (!v.search || text.includes(v.search));

      card.classList.toggle('hidden', !ok);
      if (ok) count++;
    }
    results.textContent = count + ' resultados';
  }

  for (const el of Object.values(inputs)) {
    el.addEventListener('input', applyFilters);
    el.addEventListener('change', applyFilters);
  }

  function openModal(src) {
    document.getElementById('modal-img').src = src;
    document.getElementById('modal').classList.add('open');
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') document.getElementById('modal').classList.remove('open');
  });
</script>

</body>
</html>`;
}

function main() {
  const folderArg = process.argv[2];
  if (!folderArg) {
    console.error('Uso: node build-report.js <caminho-da-pasta>');
    process.exit(1);
  }

  const folder = path.resolve(folderArg);
  if (!fs.existsSync(folder)) {
    console.error(`Pasta não encontrada: ${folder}`);
    process.exit(1);
  }

  const inventoryPath = path.join(folder, '_inventory.json');
  if (!fs.existsSync(inventoryPath)) {
    console.error(`_inventory.json não existe em ${folder}`);
    console.error('Rode primeiro: node inventory.js ' + JSON.stringify(folder));
    process.exit(1);
  }

  const items = JSON.parse(fs.readFileSync(inventoryPath, 'utf8'));
  const analyses = loadAnalyses(folder);

  const html = buildHtml(folder, items, analyses);

  const outPath = path.join(folder, '_report.html');
  fs.writeFileSync(outPath, html, 'utf8');

  console.log('');
  console.log(`Total imagens: ${items.length}`);
  console.log(`Analisadas pelo Claude: ${Object.keys(analyses).length}`);
  console.log(`Sem análise visual: ${items.length - Object.keys(analyses).length}`);
  console.log('');
  console.log(`Report HTML salvo em: ${outPath}`);
}

main();
