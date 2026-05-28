#!/usr/bin/env node
/**
 * inventory.js — Passo 1 da skill design-refs-analyzer
 *
 * Lista imagens de uma pasta, extrai metadata (dimensões, aspect ratio, tamanho)
 * e salva em <pasta>/_inventory.json
 *
 * Uso: node inventory.js <caminho-da-pasta>
 *
 * Cross-platform: roda em macOS, Linux, Windows.
 */

const fs = require('fs');
const path = require('path');

let sizeOf;
try {
  // image-size v2+ exposes named export; v1.x is default. Suportar ambos.
  const mod = require('image-size');
  sizeOf = mod.imageSize || mod.default || mod;
} catch (e) {
  console.error('Dependência "image-size" não instalada.');
  console.error('Rode: cd ~/.claude/skills/design-refs-analyzer && npm install');
  process.exit(1);
}

const IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif']);

const ASPECT_RATIOS = [
  { label: '4:5', ratio: 4 / 5, tolerance: 0.05 },
  { label: '9:16', ratio: 9 / 16, tolerance: 0.05 },
  { label: '1:1', ratio: 1, tolerance: 0.05 },
  { label: '16:9', ratio: 16 / 9, tolerance: 0.05 },
  { label: '3:4', ratio: 3 / 4, tolerance: 0.05 },
  { label: '2:3', ratio: 2 / 3, tolerance: 0.05 },
];

function categorizeAspectRatio(width, height) {
  if (!width || !height) return 'unknown';
  const r = width / height;
  for (const { label, ratio, tolerance } of ASPECT_RATIOS) {
    if (Math.abs(r - ratio) / ratio <= tolerance) return label;
  }
  if (r < 0.55) return 'tall';
  if (r > 1.8) return 'wide';
  if (Math.abs(r - 1) < 0.15) return 'near-square';
  return r < 1 ? 'tall' : 'wide';
}

function main() {
  const folderArg = process.argv[2];
  if (!folderArg) {
    console.error('Uso: node inventory.js <caminho-da-pasta>');
    process.exit(1);
  }

  const folder = path.resolve(folderArg);
  if (!fs.existsSync(folder)) {
    console.error(`Pasta não encontrada: ${folder}`);
    process.exit(1);
  }

  const stat = fs.statSync(folder);
  if (!stat.isDirectory()) {
    console.error(`Caminho não é uma pasta: ${folder}`);
    process.exit(1);
  }

  console.log(`Inventariando: ${folder}`);

  const entries = fs.readdirSync(folder, { withFileTypes: true });
  const items = [];
  let skipped = 0;
  let failed = 0;

  for (const entry of entries) {
    if (!entry.isFile()) continue;

    const ext = path.extname(entry.name).toLowerCase();
    if (!IMAGE_EXTS.has(ext)) {
      skipped++;
      continue;
    }

    const filePath = path.join(folder, entry.name);

    try {
      const fileStat = fs.statSync(filePath);
      const buffer = fs.readFileSync(filePath);
      const dims = sizeOf(buffer);

      const width = dims && dims.width;
      const height = dims && dims.height;

      items.push({
        file: entry.name,
        ext,
        width,
        height,
        aspectRatio: categorizeAspectRatio(width, height),
        sizeKB: Math.round(fileStat.size / 1024),
        sizeBytes: fileStat.size,
      });
    } catch (err) {
      console.warn(`  ! Falhou em ${entry.name}: ${err.message}`);
      failed++;
    }
  }

  // Sort por tamanho descendente (refs maiores tendem a ser mais relevantes)
  items.sort((a, b) => b.sizeBytes - a.sizeBytes);

  const outPath = path.join(folder, '_inventory.json');
  fs.writeFileSync(outPath, JSON.stringify(items, null, 2), 'utf8');

  console.log('');
  console.log(`Total imagens: ${items.length}`);
  console.log(`Não-imagens ignoradas: ${skipped}`);
  if (failed > 0) console.log(`Falhas de leitura: ${failed}`);
  console.log('');

  // Resumo por aspect ratio
  const byRatio = {};
  for (const item of items) {
    byRatio[item.aspectRatio] = (byRatio[item.aspectRatio] || 0) + 1;
  }
  console.log('Por aspect ratio:');
  for (const [ratio, count] of Object.entries(byRatio).sort((a, b) => b[1] - a[1])) {
    console.log(`  ${ratio.padEnd(14)} ${count}`);
  }

  console.log('');
  console.log(`Inventário salvo em: ${outPath}`);
  console.log('');
  console.log('Próximo passo: Claude lê cada imagem e gera análise visual em _analyses/.');
  console.log('Depois rode: node build-report.js ' + JSON.stringify(folder));
}

main();
