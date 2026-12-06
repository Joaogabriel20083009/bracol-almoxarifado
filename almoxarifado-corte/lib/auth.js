// Contas, sessões e permissões. Toda chamada à API passa por aqui.
import { randomBytes, scryptSync, createHash, timingSafeEqual } from 'node:crypto';
import { Erro, iniciar, executar } from './app.js';

const TABELAS = [
  `create table if not exists usuarios (id serial primary key, nome text not null, login text not null unique, senha text not null,
   papel text not null check (papel in ('admin','operador','leitor')), ativo boolean not null default true, foto text,
   tema text not null default 'claro', fonte int not null default 100, falhas int not null default 0, bloqueado_ate timestamptz)`,
  'create table if not exists sessoes (token text primary key, usuario_id int not null references usuarios(id) on delete cascade, expira timestamptz not null)',
  'create table if not exists arquivos (chave text primary key, dados text not null)',
  "alter table usuarios add column if not exists aba_inicial text not null default 'resumo'",
  'alter table usuarios add column if not exists sem_animacao boolean not null default false',
];
const PAPEIS = ['admin', 'operador', 'leitor'];
const ABAS = ['resumo', 'lancamentos', 'relatorio', 'cadastro', 'motivos'];
const erro = (status, msg) => new Erro(msg, status);
const sha = (s) => createHash('sha256').update(s).digest();
const cifrar = (s, sal = randomBytes(16).toString('hex')) => `${sal}:${scryptSync(s, sal, 32).toString('hex')}`;
const confere = (s, h) => timingSafeEqual(sha(cifrar(s, h.split(':')[0])), sha(h));
const senhaOk = (s) => { if (typeof s !== 'string' || s.length < 8 || s.length > 100) throw erro(400, 'A senha precisa ter de 8 a 100 caracteres.'); return s; };
const texto = (s, nome) => { const t = String(s ?? '').trim(); if (!t || t.length > 80) throw erro(400, `Informe ${nome}.`); return t; };
const imagem = (s, max) => { if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s || '') || s.length > max) throw erro(400, 'Imagem inválida ou grande demais.'); return s; };
const publico = (u) => ({ id: u.id, nome: u.nome, login: u.login, papel: u.papel, ativo: u.ativo, foto: u.foto,
  tema: u.tema, fonte: u.fonte, aba_inicial: u.aba_inicial, sem_animacao: u.sem_animacao });

async function lerCorpo(req) {
  if (req.method === 'GET') return {};
  let b = req.body;
  if (b === undefined) {
    const partes = [];
    let n = 0;
    for await (const p of req) { if ((n += p.length) > 4e6) throw erro(413, 'Arquivo grande demais.'); partes.push(p); }
    b = Buffer.concat(partes).toString();
  }
  if (Buffer.isBuffer(b)) b = b.toString();
  if (typeof b !== 'string') return b || {};
  try { return JSON.parse(b || '{}') || {}; } catch { throw erro(400, 'Dados inválidos.'); }
}
function responder(res, status, obj, extra = {}) {
  res.statusCode = status;
  for (const [k, v] of Object.entries({ 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra })) res.setHeader(k, v);
  res.end(Buffer.isBuffer(obj) ? obj : JSON.stringify(obj));
}
const cookie = (v, idade) => `sessao=${v}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${idade}`;

// operador só cria registros novos; usuário comum não grava nada
async function podeGravar(db, eu, chave, b) {
  if (eu.papel === 'admin') return true;
  if (eu.papel !== 'operador') return false;
  if (chave === 'POST lancamento') return !b.id;
  if (chave === 'POST material') {
    if (b.editando) return false;
    return !(await db.query('select 1 from materiais where codigo::text=$1', [String(Number(b.codigo))])).length;
  }
  return false;
}

async function usuarios(db, eu, metodo, b) {
  if (eu.papel !== 'admin') throw erro(403, 'Somente o administrador pode fazer isso.');
  if (metodo === 'GET') return (await db.query('select * from usuarios order by nome')).map(publico);
  const id = Number(b.id) || 0;
  const [alvo] = id ? await db.query('select * from usuarios where id=$1', [id]) : [];
  if (id && !alvo) throw erro(404, 'Usuário não encontrado.');
  const proprio = alvo?.id === eu.id;
  if (metodo === 'DELETE') {
    if (!alvo) throw erro(400, 'Informe o usuário.');
    if (alvo.papel === 'admin') throw erro(400, 'Conta de administrador não pode ser excluída. Troque o nível antes.');
    await db.query('delete from usuarios where id=$1', [id]);
    return {};
  }
  if (metodo !== 'POST') throw erro(404, 'Rota não encontrada.');
  const nome = texto(b.nome, 'o nome');
  const login = texto(b.login, 'o login').toLowerCase();
  if (!PAPEIS.includes(b.papel)) throw erro(400, 'Escolha o nível de acesso.');
  const ativo = b.ativo !== false;
  // ninguém rebaixa ou desativa a própria conta, então sempre sobra um administrador
  if (proprio && (b.papel !== 'admin' || !ativo)) throw erro(400, 'Você não pode rebaixar nem desativar a sua própria conta.');
  if ((await db.query('select 1 from usuarios where login=$1 and id<>$2', [login, id])).length) throw erro(400, 'Esse login já existe.');
  if (!alvo) {
    await db.query('insert into usuarios (nome,login,senha,papel,ativo) values ($1,$2,$3,$4,$5)', [nome, login, cifrar(senhaOk(b.senha)), b.papel, ativo]);
    return {};
  }
  if (proprio && b.senha) throw erro(400, 'Para trocar a sua senha, use Segurança no menu do perfil.');
  await db.query('update usuarios set nome=$1, login=$2, papel=$3, ativo=$4, senha=$5 where id=$6',
    [nome, login, b.papel, ativo, b.senha ? cifrar(senhaOk(b.senha)) : alvo.senha, id]);
  if (!proprio && (b.senha || !ativo)) await db.query('delete from sessoes where usuario_id=$1', [id]);
  return {};
}

async function preferencias(db, eu, b) {
  const n = {
    nome: b.nome === undefined ? eu.nome : texto(b.nome, 'o nome'),
    foto: b.foto === undefined ? eu.foto : b.foto === null ? null : imagem(b.foto, 100000),
    tema: b.tema === undefined ? eu.tema : b.tema === 'escuro' ? 'escuro' : 'claro',
    fonte: b.fonte === undefined ? eu.fonte : Math.min(150, Math.max(90, Math.round(Number(b.fonte)) || 100)),
    aba_inicial: ABAS.includes(b.aba_inicial) ? b.aba_inicial : eu.aba_inicial,
    sem_animacao: b.sem_animacao === undefined ? eu.sem_animacao : b.sem_animacao === true,
  };
  await db.query('update usuarios set nome=$1, foto=$2, tema=$3, fonte=$4, aba_inicial=$5, sem_animacao=$6 where id=$7',
    [n.nome, n.foto, n.tema, n.fonte, n.aba_inicial, n.sem_animacao, eu.id]);
  return publico({ ...eu, ...n });
}

export function proteger(getDb) {
  let pronto;
  return async (req, res) => {
    try {
      const url = new URL(req.url, 'http://x');
      const rota = url.searchParams.get('r');
      const metodo = req.method;
      const db = getDb();
      if (!db) throw erro(503, 'Banco de dados não configurado.');
      const q = (t, p) => db.query(t, p);
      pronto ||= iniciar(db).then(() => db.transaction([['select pg_advisory_xact_lock(4243)'], ...TABELAS.map((t) => [t])]))
        .catch((e) => { pronto = null; throw e; });
      await pronto;
      if (metodo !== 'GET' && req.headers['sec-fetch-site'] === 'cross-site') throw erro(403, 'Origem não permitida.');
      if (rota === 'fundo' && metodo === 'GET') {
        const [f] = await q("select dados from arquivos where chave='fundo'");
        return responder(res, 200, { imagem: f?.dados || null });
      }

      if (rota === 'login' && metodo === 'POST') {
        const b = await lerCorpo(req);
        const login = String(b.login ?? '').trim().toLowerCase();
        const senha = String(b.senha ?? '').slice(0, 100);
        const mestra = process.env.APP_PASSWORD;
        // primeiro acesso: sem usuários, "admin" + senha inicial cria o administrador
        if (login === 'admin' && mestra && timingSafeEqual(sha(senha), sha(mestra))) {
          await q(`insert into usuarios (nome,login,senha,papel) select 'Almoxarifado do Corte','admin',$1,'admin' where not exists (select 1 from usuarios) on conflict do nothing`, [cifrar(senha)]);
        }
        const [u] = await q('select *, coalesce(bloqueado_ate > now(), false) as preso from usuarios where login=$1', [login]);
        if (u?.preso) throw erro(429, 'Muitas tentativas. Aguarde 15 minutos.');
        if (!u || !u.ativo || !confere(senha, u.senha)) {
          if (u) await q("update usuarios set falhas = case when falhas >= 7 then 0 else falhas+1 end, bloqueado_ate = case when falhas >= 7 then now() + interval '15 minutes' end where id=$1", [u.id]);
          throw erro(401, 'Login ou senha incorretos.');
        }
        const token = randomBytes(32).toString('hex');
        await q('update usuarios set falhas=0, bloqueado_ate=null where id=$1', [u.id]);
        await q('delete from sessoes where expira < now()');
        await q("insert into sessoes values ($1,$2, now() + interval '12 hours')", [sha(token).toString('hex'), u.id]);
        return responder(res, 200, publico(u), { 'set-cookie': cookie(token, 43200) });
      }

      const token = /(?:^|;\s*)sessao=([a-f0-9]{64})/.exec(req.headers.cookie || '')?.[1];
      const hash = token && sha(token).toString('hex');
      const [eu] = hash ? await q('select u.* from sessoes s join usuarios u on u.id=s.usuario_id where s.token=$1 and s.expira > now() and u.ativo', [hash]) : [];
      if (!eu) throw erro(401, 'Entre com seu login e senha.');
      const b = await lerCorpo(req);

      if (rota === 'sair' && metodo === 'POST') {
        await q('delete from sessoes where token=$1', [hash]);
        return responder(res, 200, {}, { 'set-cookie': cookie('', 0) });
      }
      if (rota === 'eu') return responder(res, 200, metodo === 'POST' ? await preferencias(db, eu, b) : publico(eu));
      if (rota === 'senha' && metodo === 'POST') {
        if (!confere(String(b.atual ?? ''), eu.senha)) throw erro(400, 'Senha atual incorreta.');
        await q('update usuarios set senha=$1 where id=$2', [cifrar(senhaOk(b.nova)), eu.id]);
        await q('delete from sessoes where usuario_id=$1 and token<>$2', [eu.id, hash]);
        return responder(res, 200, {});
      }
      if (rota === 'usuarios') return responder(res, 200, await usuarios(db, eu, metodo, b));
      if (rota === 'config' && metodo === 'POST') {
        if (eu.papel !== 'admin') throw erro(403, 'Somente o administrador pode fazer isso.');
        if (b.tipo !== 'fundo') throw erro(400, 'Tipo inválido.');
        await q("insert into arquivos values ('fundo',$1) on conflict (chave) do update set dados=excluded.dados", [imagem(b.dados, 1500000)]);
        return responder(res, 200, {});
      }
      const chave = `${metodo} ${rota}`;
      if (chave !== 'GET dados' && !(await podeGravar(db, eu, chave, b))) throw erro(403, 'Seu nível de acesso não permite essa ação.');
      if (eu.papel === 'operador' && chave === 'POST material') b.editando = false;
      return responder(res, 200, await executar(db, chave, b, eu));
    } catch (e) {
      if (!e.status) console.error(e);
      responder(res, e.status || 500, { erro: e.status ? e.message : 'Erro no servidor.' });
    }
  };
}
