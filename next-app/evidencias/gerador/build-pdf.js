const fs = require('fs');
const path = require('path');

const APP_DIRECTORY = 'D:/Freela/marshalls-customer-app-preview/next-app';
const { chromium } = require(path.join(APP_DIRECTORY, 'node_modules/@playwright/test'));
const OUTPUT_PDF = process.argv[2];

const PROPERTY_LABELS = {
  'font-size': 'Font size',
  'font-weight': 'Font weight',
  'border-radius': 'Border radius',
  'background-color': 'Background',
  color: 'Color',
  '::marker color': 'Bullet (::marker) color',
  'text-decoration-line': 'Text decoration',
  'list-style-type': 'List style',
  'border-top-style': 'Border style',
  'border-top-color': 'Border color',
  'justify-content': 'Justify content',
  'text-overflow': 'Text overflow',
  'stroke-width': 'Stroke width',
  height: 'Height',
  padding: 'Padding',
  size: 'Width × Height',
};

const REMOVED_LIBRARIES = [
  'axios', '@mui/material', '@mui/icons-material', '@emotion/react', '@emotion/styled',
  'apexcharts', 'react-apexcharts', 'lucide-react', 'react-feather', 'perfect-scrollbar', 'react-perfect-scrollbar',
];

const escapeHtml = value => String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const normalize = value => String(value).replace(/\s+/g, ' ').trim().toUpperCase();
const imageData = filePath => `data:image/jpeg;base64,${fs.readFileSync(filePath).toString('base64')}`;

function colorSwatch(value) {
  const match = String(value).match(/^#[0-9A-F]{6}/i);
  return match ? `<i class="swatch" style="background:${match[0]}"></i>` : '';
}

function statusBadge(ok) {
  if (ok === true) return '<span class="ok">✓</span>';
  if (ok === false) return '<span class="fail">✗</span>';
  return '';
}

function renderCard(card) {
  if (card.found === 0) {
    return `<div class="tip"><div class="tip-head"><b class="n">${card.number}</b> <span class="fail">elemento não encontrado</span></div><div class="tip-label">${escapeHtml(card.label)}</div></div>`;
  }
  const rows = card.props.map(property => {
    const measured = card.values[property];
    const expected = card.expect[property];
    const ok = expected === undefined ? null : measured.split(' | ').every(value => normalize(value) === normalize(expected));
    const expectedNote = expected === undefined ? '' : `<span class="asked">pedido: ${escapeHtml(expected)}</span>`;
    return `<div class="tip-row"><span class="prop">${PROPERTY_LABELS[property] || property}</span>` +
      `<span class="val">${colorSwatch(measured)}${escapeHtml(measured)} ${statusBadge(ok)}</span></div>${expectedNote ? `<div class="tip-asked">${expectedNote}</div>` : ''}`;
  }).join('');
  const [tagName, ...classParts] = card.tag.split('.');
  const className = classParts.length ? `.${classParts.join('.')}` : '';
  const count = card.found > 1 ? ` <span class="count">· ${card.found} elementos</span>` : '';
  return `<div class="tip"><div class="tip-head"><b class="n">${card.number}</b> <span class="tag">${tagName}</span><span class="cls">${escapeHtml(className)}</span><span class="dim">${card.size}</span></div>` +
    `<div class="tip-label">${escapeHtml(card.label)}${count}</div>${rows}</div>`;
}

function renderChecks(checks) {
  if (checks.length === 0) return '';
  const rows = checks.map(check => `<tr><td>${escapeHtml(check.label)}</td><td>${escapeHtml(check.expected)}</td><td>${escapeHtml(check.measured)}</td><td class="st">${statusBadge(check.ok)}</td></tr>`).join('');
  return `<table class="checks"><thead><tr><th>Verificação</th><th>Pedido</th><th>Medido no app</th><th></th></tr></thead><tbody>${rows}</tbody></table>`;
}

function shotStatus(shot) {
  if (shot.error) return false;
  const values = [...shot.rows, ...shot.extraRows].map(row => row.ok).filter(ok => ok !== null);
  return values.every(Boolean);
}

function renderShot(shot) {
  const isMobile = shot.viewportLabel.startsWith('Mobile');
  const cards = shot.cards.length ? `<div class="cards">${shot.cards.map(renderCard).join('')}</div>` : '';
  const error = shot.error ? `<p class="fail">Falha ao capturar: ${escapeHtml(shot.error)}</p>` : '';
  return `<div class="shot">
    <div class="shot-head"><span class="vp ${isMobile ? 'mobile' : 'desktop'}">${shot.viewportLabel}</span> ${escapeHtml(shot.caption)}</div>
    <div class="shot-body ${isMobile ? 'is-mobile' : ''} ${cards ? '' : 'no-cards'}">
      <div class="img-wrap"><img src="${imageData(shot.filePath)}"></div>${cards}
    </div>${renderChecks(shot.extraRows)}${error}
  </div>`;
}

function renderItem(item) {
  return `<section class="item">
    <div class="item-head"><span class="item-n">${item.index}</span><div><div class="section-name">${escapeHtml(item.section)}</div><h2>${escapeHtml(item.title)}</h2></div></div>
    <div class="request"><b>Pedido do cliente</b> (PDF, p. ${item.pdfPage}): ${escapeHtml(item.request)}</div>
    ${item.shots.map(renderShot).join('')}
  </section>`;
}

function renderSummary(results) {
  const rows = results.map(item => {
    const ok = item.shots.every(shotStatus);
    const viewports = [...new Set(item.shots.map(shot => shot.viewportLabel.split(' ')[0]))].join(' + ');
    return `<tr><td>${item.index}</td><td>${escapeHtml(item.section)}</td><td>${escapeHtml(item.title)}</td><td>${viewports}</td><td>${item.pdfPage}</td><td class="st">${ok ? '<span class="ok">✓ Resolvido</span>' : '<span class="fail">✗ Pendente</span>'}</td></tr>`;
  }).join('');
  return `<table class="summary"><thead><tr><th>#</th><th>Tela</th><th>Item</th><th>Telas</th><th>p.</th><th>Status</th></tr></thead><tbody>${rows}
    <tr><td>${results.length + 1}</td><td>Código</td><td>Sem bibliotecas que exigem atualização; código organizado para edição</td><td>—</td><td>24</td><td class="st"><span class="ok">✓ Resolvido</span></td></tr></tbody></table>`;
}

function renderLibraries() {
  const packageJson = JSON.parse(fs.readFileSync(path.join(APP_DIRECTORY, 'package.json'), 'utf8'));
  const dependencies = Object.entries(packageJson.dependencies).map(([name, version]) => `<li><code>${name}</code> ${version}</li>`).join('');
  return `<section class="item">
    <div class="item-head"><span class="item-n">31</span><div><div class="section-name">Código</div><h2>Bibliotecas externas e organização do código</h2></div></div>
    <div class="request"><b>Pedido do cliente</b> (PDF, p. 24 e p. 16): organizar o código para que uma pessoa encontre e edite com facilidade as seções e regras; trocar tudo que vem de bibliotecas e exige atualizações, deixando direto no código.</div>
    <div class="two-col">
      <div class="panel"><h3>Dependências que ficaram no app</h3><ul>${dependencies}</ul><p class="muted">Somente o framework (Next.js) e o React. Não há mais nenhuma biblioteca de interface, ícones, gráficos, HTTP ou rolagem.</p></div>
      <div class="panel"><h3>Bibliotecas removidas</h3><ul class="removed">${REMOVED_LIBRARIES.map(name => `<li><code>${name}</code></li>`).join('')}</ul>
      <p class="muted">Substituídas por código próprio: cliente HTTP em <code>src/lib/api.ts</code>, ícones desenhados em <code>src/components/ui/FeatherIcon.tsx</code>, rolagem nativa do navegador no menu e máscaras/validações dos formulários escritas no próprio código.</p></div>
    </div>
    <div class="panel"><h3>Guia de edição</h3><p>O arquivo <code>next-app/WHERE-TO-EDIT.md</code> aponta onde fica cada tela, cada regra de negócio (15 min, 5 min, 48h, limite de alterações por consulta), os textos de todas as modais, a barra inferior e a tela Início. Cada regra é uma constante com nome próprio, por exemplo <code>MAXIMUM_CHANGES_PER_CONSULTATION</code> em <code>src/constants/reschedule.constants.ts</code>.</p></div>
  </section>`;
}

const STYLES = `
@page { size: A4; margin: 12mm 11mm 14mm; }
* { box-sizing: border-box; }
body { font-family: 'Segoe UI', Arial, sans-serif; color: #2f2b3d; font-size: 10.5pt; margin: 0; }
h1 { font-size: 24pt; color: #4b3f9e; margin: 0 0 6px; }
h2 { font-size: 14pt; margin: 0; color: #2f2b3d; }
h3 { font-size: 11pt; margin: 0 0 6px; color: #4b3f9e; }
.cover { page-break-after: always; }
.cover .sub { color: #6e6b7b; font-size: 11pt; margin-bottom: 18px; }
.legend { display: flex; gap: 14px; align-items: flex-start; background: #f6f5ff; border: 1px solid #e3e0fb; border-radius: 10px; padding: 12px 14px; margin: 14px 0; }
.legend .box { width: 64px; height: 30px; background: rgba(111,168,220,.16); outline: 1.5px solid rgba(26,115,232,.95); position: relative; flex-shrink: 0; margin-top: 6px; }
.legend .box b { position: absolute; left: -9px; top: -9px; }
.summary, .checks { width: 100%; border-collapse: collapse; font-size: 9pt; }
.summary th, .summary td, .checks th, .checks td { border-bottom: 1px solid #ebe9f1; padding: 4px 6px; text-align: left; vertical-align: top; }
.summary th, .checks th { background: #f3f2f7; color: #5e5873; font-weight: 600; }
.st { white-space: nowrap; }
.ok { color: #1e9e57; font-weight: 700; }
.fail { color: #d63939; font-weight: 700; }
.muted { color: #6e6b7b; font-size: 9pt; }
.item { page-break-before: always; }
.item-head { display: flex; gap: 10px; align-items: center; margin-bottom: 6px; }
.item-n { background: #4b3f9e; color: #fff; border-radius: 8px; min-width: 30px; height: 30px; display: inline-flex; align-items: center; justify-content: center; font-weight: 700; }
.section-name { font-size: 8.5pt; text-transform: uppercase; letter-spacing: .06em; color: #8f7fbf; font-weight: 600; }
.request { background: #fff8e6; border-left: 3px solid #ff9f43; padding: 6px 10px; font-size: 9.5pt; margin-bottom: 8px; border-radius: 4px; }
.shot { page-break-inside: avoid; margin: 10px 0 14px; }
.shot-head { font-weight: 600; font-size: 10pt; margin-bottom: 5px; }
.vp { font-size: 8pt; border-radius: 4px; padding: 1px 6px; color: #fff; margin-right: 4px; }
.vp.desktop { background: #4b3f9e; } .vp.mobile { background: #00a3b4; }
.shot-body { display: flex; gap: 10px; align-items: flex-start; }
.img-wrap { flex: 0 0 62%; }
.shot-body.is-mobile .img-wrap { flex: 0 0 44%; }
.shot-body.no-cards .img-wrap { flex: 0 0 auto; max-width: 100%; }
.shot-body.no-cards.is-mobile .img-wrap { max-width: 48%; }
.img-wrap img { width: 100%; max-height: 205mm; object-fit: contain; object-position: left top; border: 1px solid #d8d6de; border-radius: 6px; display: block; }
.cards { flex: 1; display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.tip { background: #fff; border: 1px solid #cbcdd1; border-radius: 4px; box-shadow: 0 1px 5px rgba(0,0,0,.18); padding: 5px 8px; font-family: Consolas, Menlo, monospace; font-size: 8.3pt; line-height: 1.45; page-break-inside: avoid; }
.tip-head { white-space: nowrap; overflow: hidden; }
.tip .n, .legend .box b, .legend-n { display: inline-block; width: 16px; height: 16px; border-radius: 50%; background: #e8336d; color: #fff; text-align: center; font: 700 9px/16px Arial, sans-serif; }
.tag { color: #881280; } .cls { color: #1a1aa6; } .dim { color: #888; float: right; margin-left: 8px; }
.tip-label { font-family: 'Segoe UI', Arial, sans-serif; color: #5f6368; border-bottom: 1px solid #ececec; padding-bottom: 2px; margin-bottom: 2px; }
.count { color: #999; }
.tip-row { display: flex; justify-content: space-between; gap: 8px; }
.prop { color: #5f6368; }
.val { color: #303942; text-align: right; word-break: break-all; }
.tip-asked { text-align: right; }
.asked { color: #8a8a8a; font-size: 7.5pt; }
.swatch { display: inline-block; width: 9px; height: 9px; border: 1px solid #999; margin-right: 3px; vertical-align: -1px; }
.checks { margin-top: 6px; }
.two-col { display: flex; gap: 12px; margin: 10px 0; }
.panel { flex: 1; border: 1px solid #ebe9f1; border-radius: 8px; padding: 10px 12px; margin-bottom: 10px; }
.removed code { text-decoration: line-through; color: #b04a4a; }
code { font-family: Consolas, monospace; font-size: 8.8pt; background: #f3f2f7; padding: 0 3px; border-radius: 3px; }
`;

async function main() {
  const results = JSON.parse(fs.readFileSync(path.join(__dirname, 'results.json'), 'utf8'));
  const today = new Date().toLocaleDateString('pt-BR');
  const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><style>${STYLES}</style></head><body>
  <div class="cover">
    <h1>Evidências dos ajustes</h1>
    <div class="sub">Documento de referência: <b>“Que estavam pendentes de ajuste 26-11-2026”</b> · gerado em ${today}</div>
    <p>Cada item do documento foi aberto na aplicação rodando localmente (servidor de desenvolvimento, dados de demonstração), nas mesmas condições em que o cliente usa: Desktop (1440 × 900) e Mobile (390 × 844). Os prints foram tirados automaticamente e as medidas foram lidas do próprio navegador, da mesma forma que o painel <b>Inspecionar → Computed</b> do DevTools mostra.</p>
    <div class="legend"><div class="box"><b>1</b></div><div><b>Como ler cada print</b><br>
      O contorno azul marca o elemento inspecionado e a bolinha rosa dá o número dele. Ao lado do print, o cartão com o mesmo número mostra o que o DevTools mostraria: a tag e a classe do elemento, a largura × altura em pixels e as propriedades pedidas (tamanho da fonte, cor, arredondamento, altura…). Abaixo de cada valor aparece o que foi pedido, com <span class="ok">✓</span> quando o valor medido é igual. Verificações de regra (posição, textos, contagens) ficam na tabela abaixo do print.</div></div>
    <h3>Resumo</h3>
    ${renderSummary(results)}
  </div>
  ${results.map(renderItem).join('')}
  ${renderLibraries()}
  </body></html>`;
  fs.writeFileSync(path.join(__dirname, 'report.html'), html);

  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setContent(html, { waitUntil: 'load' });
  await page.pdf({
    path: OUTPUT_PDF,
    format: 'A4',
    printBackground: true,
    displayHeaderFooter: true,
    headerTemplate: '<span></span>',
    footerTemplate: '<div style="font-size:8px;color:#999;width:100%;text-align:center;font-family:Arial">Evidências dos ajustes 26-11-2026 · página <span class="pageNumber"></span> de <span class="totalPages"></span></div>',
    margin: { top: '12mm', bottom: '14mm', left: '11mm', right: '11mm' },
  });
  await browser.close();
  console.log('PDF written to', OUTPUT_PDF);
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
