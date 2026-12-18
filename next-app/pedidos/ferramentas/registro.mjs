// Reads the request registry (pedidos/registro/*.md) and the request IDs a
// commit message cites. Shared by the commit check, the pre-push check and
// the delivery report.
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const REGISTRY_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'registro');
export const REQUEST_ID_PATTERN = /P-\d{6}-[A-Z]?\d{2}/g;
const HEADING_PATTERN = /^### (P-\d{6}-[A-Z]?\d{2}) — (.+)$/;
const FIELD_PATTERN = /^- \*\*([^:*]+):\*\*\s*(.*)$/;

function parseRegistryFile(fileName) {
  const requests = [];
  let current = null;
  for (const line of readFileSync(join(REGISTRY_DIR, fileName), 'utf-8').split(/\r?\n/)) {
    const heading = line.match(HEADING_PATTERN);
    if (heading) {
      current = { id: heading[1], title: heading[2].trim(), file: fileName, fields: {} };
      requests.push(current);
      continue;
    }
    if (!current) continue;
    const field = line.match(FIELD_PATTERN);
    if (field) {
      current.lastField = field[1].trim();
      current.fields[current.lastField] = field[2].trim();
    } else if (current.lastField && /^\s+\S/.test(line)) {
      current.fields[current.lastField] += `\n${line.trim()}`;
    }
  }
  return requests;
}

export function loadRequests() {
  const requests = new Map();
  for (const fileName of readdirSync(REGISTRY_DIR).filter((name) => name.endsWith('.md')).sort()) {
    for (const request of parseRegistryFile(fileName)) {
      delete request.lastField;
      requests.set(request.id, request);
    }
  }
  return requests;
}

// The commit template ends with "Pedidos: P-..., P-..." or "Pedidos: nenhum".
export function readCitedRequests(message) {
  const line = message.match(/^Pedidos:\s*(.+)$/m);
  if (!line) return { hasLine: false, ids: [], declaresNone: false };
  return {
    hasLine: true,
    ids: [...new Set(line[1].match(REQUEST_ID_PATTERN) ?? [])],
    declaresNone: /^\s*nenhum\b/i.test(line[1]),
  };
}

// The "Fora de pedido:" section must explain any change without a request.
export function readOutOfRequestSection(message) {
  const section = message.match(/^Fora de pedido:\s*\n((?:[ \t]*-.*\n?|[ \t]+.*\n?)*)/m);
  if (!section) return null;
  return section[1].trim();
}

export function git(args, options = {}) {
  return execFileSync('git', args, { encoding: 'utf-8', maxBuffer: 64 * 1024 * 1024, ...options });
}

export function gitBuffer(args) {
  return execFileSync('git', args, { maxBuffer: 256 * 1024 * 1024 });
}

export function repositoryRoot() {
  return git(['rev-parse', '--show-toplevel']).trim();
}
