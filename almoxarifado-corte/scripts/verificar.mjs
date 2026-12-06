// Confere a sintaxe de todos os arquivos JavaScript do projeto.
import { readdirSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';

let erros = 0;
for (const pasta of ['api', 'lib', 'public', 'scripts']) {
  for (const nome of readdirSync(pasta).filter((n) => /\.m?js$/.test(n))) {
    const r = spawnSync(process.execPath, ['--input-type=module', '--check'], { input: readFileSync(join(pasta, nome)), encoding: 'utf8' });
    if (r.status) { erros++; console.error(`ERRO em ${pasta}/${nome}\n${r.stderr}`); } else console.log(`ok ${pasta}/${nome}`);
  }
}
process.exit(erros ? 1 : 0);
