// Somente para testes: a mesma API, com um PostgreSQL local acessado pelo psql.
import http from 'node:http';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { proteger } from '../lib/auth.js';
const lit = (v) => v === null || v === undefined ? 'null' : `'${String(v).replace(/'/g, "''")}'`;
const bind = (t, p = []) => t.replace(/\$(\d+)/g, (_, i) => lit(p[i - 1]));
const run = (sql) => execFileSync('psql', ['-d', process.env.TESTE_DB || 'bracol_teste', '-qtAX', '-v', 'ON_ERROR_STOP=1'], { input: sql, encoding: 'utf8', maxBuffer: 1e8 });
const db = {
  query: async (t, p) => {
    let s = bind(t, p);
    if (/^\s*select/i.test(s)) s = `select coalesce(json_agg(q),'[]') from (${s}) q;`;
    else if (/returning/i.test(s)) s = `with q as (${s}) select coalesce(json_agg(q),'[]') from q;`;
    else { run(s + ';'); return []; }
    return JSON.parse(run(s));
  },
  transaction: async (l) => { run('begin;\n' + l.map(([t, p]) => bind(t, p) + ';').join('\n') + '\ncommit;'); },
};
process.env.APP_PASSWORD = 'teste';
const api = proteger(() => db);
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png' };
http.createServer((req, res) => {
  if (req.url.startsWith('/api')) {
    let b = ''; req.on('data', (c) => (b += c)); req.on('end', () => { req.body = b; api(req, res); }); return;
  }
  const f = new URL('../public' + (req.url === '/' ? '/index.html' : req.url), import.meta.url);
  if (!fs.existsSync(f)) { res.statusCode = 404; return res.end(); }
  res.setHeader('Content-Type', types[f.pathname.split('.').pop()]); res.end(fs.readFileSync(f));
}).listen(3123);
