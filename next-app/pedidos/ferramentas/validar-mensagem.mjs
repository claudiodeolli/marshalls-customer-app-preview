// commit-msg hook: a commit that touches next-app/ must cite the requests it
// serves ("Pedidos: P-...") and every cited ID must exist in the registry.
// "Pedidos: nenhum" is accepted only with a "Fora de pedido:" section saying
// what changed and who authorised it.
//
// Installed with: git config core.hooksPath next-app/pedidos/ferramentas/hooks
import { readFileSync } from 'node:fs';
import { git, loadRequests, readCitedRequests, readOutOfRequestSection } from './registro.mjs';

const TEMPLATE_HINT = 'Veja o modelo em next-app/pedidos/MODELO-COMMIT.md.';

function stagedAppFiles() {
  return git(['diff', '--cached', '--name-only', '--', 'next-app']).split('\n').filter(Boolean);
}

function findProblems(message) {
  const cited = readCitedRequests(message);
  if (!cited.hasLine) return ['Falta a linha "Pedidos:" no fim da mensagem.'];

  const outOfRequest = readOutOfRequestSection(message);
  if (cited.declaresNone) {
    const isExplained = outOfRequest && !/^-?\s*nenhum\b/i.test(outOfRequest);
    return isExplained ? [] : ['"Pedidos: nenhum" exige a seção "Fora de pedido:" dizendo o que mudou e quem autorizou.'];
  }

  if (cited.ids.length === 0) return ['A linha "Pedidos:" não tem nenhum ID no formato P-AAMMDD-NN.'];
  const registered = loadRequests();
  const unknown = cited.ids.filter((id) => !registered.has(id));
  const problems = unknown.map((id) => `${id} não existe em next-app/pedidos/registro/. Registre o pedido antes.`);
  if (!outOfRequest) problems.push('Falta a seção "Fora de pedido:" (escreva "- nenhum" se não houver).');
  return problems;
}

function main() {
  if (stagedAppFiles().length === 0) return;
  const message = readFileSync(process.argv[2], 'utf-8').replace(/^#.*$/gm, '');
  const problems = findProblems(message);
  if (problems.length === 0) return;

  console.error('\nCommit recusado: ele altera next-app/ e não está ligado ao registro de pedidos.\n');
  for (const problem of problems) console.error(`  - ${problem}`);
  console.error(`\n${TEMPLATE_HINT}\n`);
  process.exit(1);
}

main();
