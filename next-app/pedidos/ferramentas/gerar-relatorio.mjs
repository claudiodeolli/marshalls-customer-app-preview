// Delivery report: a PDF with every request delivered since the last
// delivery, the client's words and their source, and the before/after of each
// approved screen or modal that changed (photos and measured styles from the
// lock references). Screens that changed with no request behind them are
// listed at the end; that list must be empty.
//
//   node next-app/pedidos/ferramentas/gerar-relatorio.mjs --desde <commit> [--saida <arquivo.pdf>]
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { git, gitBuffer, loadRequests, readCitedRequests, repositoryRoot } from './registro.mjs';

const SNAPSHOT_PATH = /^next-app\/tests\/e2e\/[^/]+-snapshots\/.+\.(png|json)$/;
const VIDEOS_DIR = 'D:/Freela/videos';
const NO_REQUEST = 'sem-pedido';

function readArguments() {
  const values = {};
  const args = process.argv.slice(2);
  for (let index = 0; index < args.length; index += 2) values[args[index].replace(/^--/, '')] = args[index + 1];
  if (!values.desde) throw new Error('Informe o commit da última entrega: --desde <commit>');
  const today = new Date().toISOString().slice(0, 10);
  return { base: values.desde, output: values.saida ?? `next-app/evidencias/relatorio-entrega-${today}.pdf` };
}

// Commits made before the registry existed have no "Pedidos:" line; the
// registry links them back, because each request says which commit did it.
function requestsRegisteredFor(shortHash, requests) {
  return [...requests.values()]
    .filter((request) => Object.values(request.fields).some((value) => value.includes(`\`${shortHash}\``)))
    .map((request) => request.id);
}

function commitsSince(base, requests) {
  return git(['log', '--reverse', '--format=%h%x1f%s%x1f%B%x1e', `${base}..HEAD`, '--', 'next-app'])
    .split('\x1e')
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      const [shortHash, subject, body] = entry.split('\x1f');
      const cited = readCitedRequests(body).ids;
      return { shortHash, subject, ids: cited.length > 0 ? cited : requestsRegisteredFor(shortHash, requests) };
    });
}

function changedLockFiles(base) {
  return git(['diff', '--name-status', base, 'HEAD', '--', 'next-app/tests/e2e'])
    .split('\n')
    .filter(Boolean)
    .map((line) => line.split('\t'))
    .filter(([, path]) => SNAPSHOT_PATH.test(path))
    .map(([status, path]) => ({ status, path }));
}

function commitsTouching(base, path, commitsByHash) {
  return git(['log', '--format=%h', `${base}..HEAD`, '--', path])
    .split('\n')
    .filter(Boolean)
    .map((hash) => commitsByHash.get(hash))
    .filter(Boolean);
}

function fileAt(ref, path) {
  try {
    return gitBuffer(['show', `${ref}:${path}`]);
  } catch {
    return null;
  }
}

// Style records list elements in page order; the same element is matched by
// its description and its position among elements with that description.
function keyedStyles(buffer) {
  const seen = new Map();
  const entries = new Map();
  for (const entry of JSON.parse(buffer.toString('utf-8'))) {
    const count = (seen.get(entry.element) ?? 0) + 1;
    seen.set(entry.element, count);
    entries.set(count > 1 ? `${entry.element} (${count}º)` : entry.element, entry);
  }
  return entries;
}

function styleChanges(beforeBuffer, afterBuffer) {
  const before = beforeBuffer ? keyedStyles(beforeBuffer) : new Map();
  const after = afterBuffer ? keyedStyles(afterBuffer) : new Map();
  const changes = [];
  for (const [element, afterEntry] of after) {
    const beforeEntry = before.get(element);
    if (!beforeEntry) {
      changes.push({ element, property: '(elemento novo)', before: '', after: '' });
      continue;
    }
    for (const property of Object.keys(afterEntry)) {
      if (property !== 'element' && beforeEntry[property] !== afterEntry[property]) {
        changes.push({ element, property, before: beforeEntry[property], after: afterEntry[property] });
      }
    }
  }
  for (const element of before.keys()) {
    if (!after.has(element)) changes.push({ element, property: '(elemento removido)', before: '', after: '' });
  }
  return changes;
}

function screenName(path) {
  return path.replace(/^.*-snapshots\//, '').replace(/(-estilos)?-app-win32\.(png|json)$/, '');
}

function groupByRequests(base, commits) {
  const commitsByHash = new Map(commits.map((commit) => [commit.shortHash, commit]));
  const groups = new Map();
  for (const file of changedLockFiles(base)) {
    const touching = commitsTouching(base, file.path, commitsByHash);
    const ids = [...new Set(touching.flatMap((commit) => commit.ids))].sort();
    const hasUncitedCommit = touching.some((commit) => commit.ids.length === 0);
    const keys = ids.length > 0 ? [ids.join(' + ')] : [];
    if (hasUncitedCommit || keys.length === 0) keys.push(NO_REQUEST);
    for (const key of keys) {
      if (!groups.has(key)) groups.set(key, new Map());
      const screens = groups.get(key);
      const name = screenName(file.path);
      if (!screens.has(name)) screens.set(name, { name });
      const screen = screens.get(name);
      if (file.path.endsWith('.png')) {
        screen.before = fileAt(base, file.path);
        screen.after = fileAt('HEAD', file.path);
      } else {
        screen.styles = styleChanges(fileAt(base, file.path), fileAt('HEAD', file.path));
      }
    }
  }
  return groups;
}

// "chamada `2026-12-17 16-53-26`, 1:54–2:49" → the frame closest to 1:54.
function videoFrame(source) {
  const match = source?.match(/`(\d{4}-\d{2}-\d{2} \d{2}-\d{2}-\d{2})`[^\d]*(\d+):(\d{2})/);
  if (!match) return null;
  const folder = join(VIDEOS_DIR, `${match[1]}-quadros`);
  if (!existsSync(folder)) return null;
  const seconds = Number(match[2]) * 60 + Number(match[3]);
  const frames = readdirSync(folder).filter((name) => /^q_\d{4}\.jpg$/.test(name));
  const toSeconds = (name) => Number(name.slice(2, 4)) * 60 + Number(name.slice(4, 6));
  const closest = frames.sort((a, b) => Math.abs(toSeconds(a) - seconds) - Math.abs(toSeconds(b) - seconds))[0];
  return closest ? join(folder, closest) : null;
}

const escapeHtml = (value) =>
  String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const pngData = (buffer) => (buffer ? `data:image/png;base64,${buffer.toString('base64')}` : '');
const inlineMarkdown = (value) =>
  escapeHtml(value).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');

function renderStyleTable(changes) {
  if (!changes?.length) return '';
  const rows = changes
    .slice(0, 40)
    .map(
      (change) =>
        `<tr><td>${escapeHtml(change.element)}</td><td>${escapeHtml(change.property)}</td>` +
        `<td class="before">${escapeHtml(change.before)}</td><td class="after">${escapeHtml(change.after)}</td></tr>`,
    )
    .join('');
  const more = changes.length > 40 ? `<p class="note">… e mais ${changes.length - 40} valores.</p>` : '';
  return `<table class="styles"><tr><th>Elemento</th><th>Propriedade</th><th>Antes</th><th>Depois</th></tr>${rows}</table>${more}`;
}

function renderScreen(screen) {
  const images = screen.before || screen.after
    ? `<div class="pair" data-pair>
         <figure><figcaption>Antes</figcaption>${screen.before ? `<img src="${pngData(screen.before)}">` : '<p class="note">Não existia</p>'}</figure>
         <figure><figcaption>Depois</figcaption>${screen.after ? `<img src="${pngData(screen.after)}">` : '<p class="note">Removida</p>'}</figure>
         <figure class="zoom"><figcaption>Trecho que mudou</figcaption><canvas></canvas></figure>
       </div>`
    : '';
  const styles = screen.styles?.length ? renderStyleTable(screen.styles) : screen.styles ? '<p class="note">Nenhum valor medido mudou.</p>' : '';
  return `<div class="screen"><h4>${escapeHtml(screen.name)}</h4>${images}${styles}</div>`;
}

function renderRequest(request) {
  const fields = ['Fonte', 'Origem', 'Frase', 'Interpretação', 'Alcance', 'Status']
    .filter((field) => request.fields[field])
    .map((field) => `<tr><th>${field}</th><td>${inlineMarkdown(request.fields[field])}</td></tr>`)
    .join('');
  const frame = videoFrame(request.fields.Fonte);
  const frameHtml = frame ? `<figure class="frame"><figcaption>Quadro do vídeo</figcaption><img src="${pathToFileURL(frame)}"></figure>` : '';
  return `<div class="request"><h3>${request.id} — ${escapeHtml(request.title)}</h3><table class="fields">${fields}</table>${frameHtml}</div>`;
}

function renderGroup(key, screens, requests, commits) {
  const ids = key.split(' + ');
  const commitList = commits
    .filter((commit) => commit.ids.some((id) => ids.includes(id)))
    .map((commit) => `<li><code>${commit.shortHash}</code> ${escapeHtml(commit.subject)}</li>`)
    .join('');
  const requestHtml = ids.map((id) => (requests.has(id) ? renderRequest(requests.get(id)) : `<h3>${id} (não registrado)</h3>`)).join('');
  const screenHtml = screens.size ? [...screens.values()].map(renderScreen).join('') : '<p class="note">Nenhuma tela travada mudou.</p>';
  return `<section>${requestHtml}<p><b>Commits:</b></p><ul>${commitList}</ul>${screenHtml}</section>`;
}

function renderReport({ base, commits, groups, requests }) {
  const citedIds = [...new Set(commits.flatMap((commit) => commit.ids))];
  const uncited = groups.get(NO_REQUEST);
  const summary = citedIds
    .map((id) => `<tr><td>${id}</td><td>${escapeHtml(requests.get(id)?.title ?? '(não registrado)')}</td><td>${escapeHtml(requests.get(id)?.fields.Origem ?? '')}</td></tr>`)
    .join('');
  const grouped = [...groups.entries()].filter(([key]) => key !== NO_REQUEST);
  const groupedIds = new Set(grouped.flatMap(([key]) => key.split(' + ')));
  const withoutScreens = citedIds.filter((id) => !groupedIds.has(id)).map((id) => [id, new Map()]);
  const sections = [...grouped, ...withoutScreens].map(([key, screens]) => renderGroup(key, screens, requests, commits)).join('');
  const uncitedHtml = uncited?.size
    ? [...uncited.values()].map(renderScreen).join('')
    : '<p class="ok">Nenhuma. Toda tela travada que mudou está ligada a um pedido.</p>';

  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><style>
    body { font-family: Montserrat, Segoe UI, sans-serif; color: #2b2b3a; font-size: 12px; margin: 0; }
    h1 { font-size: 22px; margin: 0 0 4px; } h2 { font-size: 16px; border-bottom: 2px solid #0052ff; padding-bottom: 4px; margin-top: 28px; }
    h3 { font-size: 14px; color: #0052ff; margin: 18px 0 6px; } h4 { font-size: 12px; margin: 14px 0 6px; }
    section { page-break-before: always; } code { background: #f1f3f8; padding: 0 3px; border-radius: 3px; }
    table { border-collapse: collapse; width: 100%; margin: 6px 0; } td, th { border: 1px solid #dde1ea; padding: 4px 6px; text-align: left; vertical-align: top; }
    table.fields th { width: 110px; background: #f6f7fb; } table.styles { font-size: 10px; } .before { color: #b42318; } .after { color: #067647; }
    .pair { display: flex; gap: 10px; align-items: flex-start; } .pair figure { flex: 1; margin: 0; } .pair img, .pair canvas { width: 100%; border: 1px solid #dde1ea; }
    figcaption { font-weight: 600; margin-bottom: 4px; } .frame img { max-width: 420px; border: 1px solid #dde1ea; }
    td:first-child { white-space: nowrap; } .note { color: #6e6b7b; } .ok { color: #067647; font-weight: 600; } .screen { page-break-inside: avoid; }
  </style></head><body>
    <h1>Relatório de entrega</h1>
    <p>Mudanças de <code>${escapeHtml(base)}</code> até <code>${escapeHtml(git(['rev-parse', '--short', 'HEAD']).trim())}</code>, geradas em ${new Date().toLocaleString('pt-BR')}.</p>
    <p>Cada pedido mostra a frase do cliente com a fonte e, para cada tela ou modal travada que mudou, o antes e o depois e os valores medidos (arredondamento, cores, fonte, bordas e alturas).</p>
    <h2>Pedidos atendidos</h2><table><tr><th>ID</th><th>Pedido</th><th>Origem</th></tr>${summary}</table>
    <h2>Commits</h2><ul>${commits.map((commit) => `<li><code>${commit.shortHash}</code> ${escapeHtml(commit.subject)}${commit.ids.length ? '' : ' <b class="before">(sem pedido)</b>'}</li>`).join('')}</ul>
    ${sections}
    <section><h2>Telas que mudaram sem pedido</h2>${uncitedHtml}</section>
    <script>
      // Marks the area where the before and after photos differ, enlarged.
      async function markChange(pair) {
        const [beforeImage, afterImage] = pair.querySelectorAll('img');
        const canvas = pair.querySelector('canvas');
        if (!beforeImage || !afterImage) { pair.querySelector('.zoom').remove(); return; }
        await Promise.all([beforeImage, afterImage].map((image) => image.decode()));
        const width = Math.min(beforeImage.naturalWidth, afterImage.naturalWidth);
        const height = Math.min(beforeImage.naturalHeight, afterImage.naturalHeight);
        const read = (image) => { const c = document.createElement('canvas'); c.width = width; c.height = height; const x = c.getContext('2d'); x.drawImage(image, 0, 0); return x.getImageData(0, 0, width, height).data; };
        const a = read(beforeImage), b = read(afterImage);
        let left = width, top = height, right = -1, bottom = -1;
        for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) {
          const i = (y * width + x) * 4;
          if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 30) {
            if (x < left) left = x; if (x > right) right = x; if (y < top) top = y; if (y > bottom) bottom = y;
          }
        }
        if (right < 0) { pair.querySelector('.zoom figcaption').textContent = 'Sem diferença visível'; canvas.remove(); return; }
        const margin = 30;
        left = Math.max(0, left - margin); top = Math.max(0, top - margin);
        right = Math.min(width, right + margin); bottom = Math.min(height, bottom + margin);
        canvas.width = right - left; canvas.height = bottom - top;
        canvas.getContext('2d').drawImage(afterImage, left, top, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);
      }
      window.reportReady = Promise.all([...document.querySelectorAll('[data-pair]')].map(markChange));
    </script>
  </body></html>`;
}

async function writePdf(html, output) {
  const require = createRequire(import.meta.url);
  const { chromium } = require('@playwright/test');
  const htmlPath = join(tmpdir(), `relatorio-entrega-${process.pid}.html`);
  writeFileSync(htmlPath, html, 'utf-8');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.goto(pathToFileURL(htmlPath).href);
    await page.evaluate(() => window.reportReady);
    await page.pdf({ path: output, format: 'A4', margin: { top: '14mm', bottom: '14mm', left: '12mm', right: '12mm' }, printBackground: true });
  } finally {
    await browser.close();
  }
}

async function main() {
  process.chdir(repositoryRoot());
  const { base, output } = readArguments();
  const requests = loadRequests();
  const commits = commitsSince(base, requests);
  const groups = groupByRequests(base, commits);
  mkdirSync(dirname(output), { recursive: true });
  await writePdf(renderReport({ base, commits, groups, requests }), output);
  const uncited = groups.get(NO_REQUEST)?.size ?? 0;
  console.log(`Relatório gerado: ${output}`);
  console.log(uncited === 0 ? 'Nenhuma tela mudou sem pedido.' : `ATENÇÃO: ${uncited} tela(s) mudaram sem pedido.`);
}

main().catch((error) => {
  console.error('Falha ao gerar o relatório:', error.message);
  process.exit(1);
});
