// Servidor local de desenvolvimento: arquivos de public/ + a mesma função de api/index.js.
// Uso: npm run dev   (lê o .env)
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import api from '../api/index.js';

const raiz = fileURLToPath(new URL('../public/', import.meta.url));
const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png' };
const porta = Number(process.env.PORT) || 3000;

if (!process.env.DATABASE_URL) console.warn('Aviso: DATABASE_URL vazia. Preencha o arquivo .env.');

http.createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost');
  if (pathname === '/api') return api(req, res);
  const arquivo = normalize(join(raiz, pathname === '/' ? 'index.html' : pathname));
  if (!arquivo.startsWith(raiz.endsWith(sep) ? raiz : raiz + sep)) { res.statusCode = 403; return res.end(); }
  try {
    const dados = await readFile(arquivo);
    res.setHeader('content-type', tipos[extname(arquivo)] || 'application/octet-stream');
    res.end(dados);
  } catch {
    res.statusCode = 404;
    res.end('Não encontrado');
  }
}).listen(porta, () => console.log(`Abra http://localhost:${porta}`));
