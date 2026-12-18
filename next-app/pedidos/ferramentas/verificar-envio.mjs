// Pre-push check: lists everything in next-app/ that is about to be sent
// (commits after the base, origin/main by default), with the requests each
// commit cites and every changed code section, so each change can be matched
// to a request before the push. Exits with 1 when something is not tied to a
// registered request.
//
//   node next-app/pedidos/ferramentas/verificar-envio.mjs [base]
import { git, loadRequests, readCitedRequests, readOutOfRequestSection, repositoryRoot } from './registro.mjs';

const SNAPSHOT_FOLDER = /-snapshots\//;
const CODE_FILE = /\.(tsx?|jsx?|mjs|s?css)$/;

function commitsToSend(base) {
  const log = git(['log', '--reverse', '--format=%H%x1f%h%x1f%s%x1f%B%x1e', `${base}..HEAD`, '--', 'next-app']);
  return log
    .split('\x1e')
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      const [hash, shortHash, subject, body] = entry.split('\x1f');
      return { hash, shortHash, subject, body };
    });
}

function changedFiles(hash) {
  return git(['show', '--numstat', '--format=', hash, '--', 'next-app'])
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      const [added, removed, path] = line.split('\t');
      return { path, added, removed };
    });
}

// Each change is shown by its line, the block it is in (the nearest line
// above it that opens a block, such as a CSS selector or a function) and its
// first changed line: what is needed to match it to a request.
function enclosingBlock(fileLines, lineNumber) {
  for (let index = Math.min(lineNumber, fileLines.length) - 1; index >= 0; index -= 1) {
    if (/\{\s*$/.test(fileLines[index])) return fileLines[index].trim().slice(0, 90);
  }
  return '(início do arquivo)';
}

function readFileAt(hash, path) {
  try {
    return git(['show', `${hash}:${path}`]).split('\n');
  } catch {
    return [];
  }
}

function changedSections(hash, path) {
  const fileLines = readFileAt(hash, path);
  const sections = [];
  let current = null;
  for (const line of git(['show', '--format=', '-U0', hash, '--', path]).split('\n')) {
    const header = line.match(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/);
    if (header) {
      current = { line: Number(header[1]), block: enclosingBlock(fileLines, Number(header[1])), change: null };
      sections.push(current);
    } else if (current && !current.change && /^[+-](?![+-]{2} )/.test(line) && line.slice(1).trim()) {
      current.change = line.slice(0, 1) + ' ' + line.slice(1).trim().slice(0, 90);
    }
  }
  return sections.map((section) => `linha ${section.line} | ${section.block} | ${section.change ?? ''}`);
}

function uncommittedAppFiles() {
  return git(['status', '--porcelain', '--', 'next-app']).split('\n').filter(Boolean);
}

function checkCommit(commit, requests) {
  const problems = [];
  const cited = readCitedRequests(commit.body);
  if (!cited.hasLine) problems.push('sem a linha "Pedidos:"');
  for (const id of cited.ids) if (!requests.has(id)) problems.push(`${id} não está no registro`);
  const outOfRequest = readOutOfRequestSection(commit.body);
  if (outOfRequest && !/^-?\s*nenhum\b/i.test(outOfRequest)) problems.push(`mudança fora de pedido: ${outOfRequest.replace(/\s+/g, ' ')}`);
  return { cited, problems };
}

function printCommit(commit, requests) {
  const { cited, problems } = checkCommit(commit, requests);
  console.log(`\n## ${commit.shortHash} ${commit.subject}`);
  if (cited.ids.length === 0) console.log('Pedidos: nenhum');
  for (const id of cited.ids) console.log(`Pedido ${id}: ${requests.get(id)?.title ?? '(não registrado)'}`);

  for (const file of changedFiles(commit.hash)) {
    if (SNAPSHOT_FOLDER.test(file.path)) continue;
    console.log(`  ${file.path} (+${file.added} -${file.removed})`);
    if (!CODE_FILE.test(file.path)) continue;
    for (const section of changedSections(commit.hash, file.path)) console.log(`      em: ${section}`);
  }

  const lockFiles = changedFiles(commit.hash).filter((file) => SNAPSHOT_FOLDER.test(file.path));
  if (lockFiles.length > 0) {
    console.log(`  Referências da trava alteradas (${lockFiles.length}):`);
    for (const file of lockFiles) console.log(`      ${file.path.replace(/^.*-snapshots\//, '')}`);
  }
  for (const problem of problems) console.log(`  ATENÇÃO: ${problem}`);
  return problems.length;
}

function main() {
  process.chdir(repositoryRoot());
  const base = process.argv[2] ?? 'origin/main';
  const requests = loadRequests();
  const commits = commitsToSend(base);

  console.log(`# Conferência do envio: ${base}..HEAD (${commits.length} commit(s) no next-app)`);
  let problemCount = 0;
  for (const commit of commits) problemCount += printCommit(commit, requests);

  const uncommitted = uncommittedAppFiles();
  if (uncommitted.length > 0) {
    console.log(`\nATENÇÃO: ${uncommitted.length} arquivo(s) do next-app fora de commit (não vão no envio):`);
    for (const line of uncommitted) console.log(`  ${line}`);
  }

  console.log(problemCount === 0 ? '\nTudo ligado a pedidos registrados.' : `\n${problemCount} ponto(s) para revisar antes do envio.`);
  if (problemCount > 0) process.exit(1);
}

main();
