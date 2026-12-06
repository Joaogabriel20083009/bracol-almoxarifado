// Dados do almoxarifado. Só é chamado por auth.js, depois de conferir sessão e permissão.
import seed from './seed.js';

const SCHEMA = [
  ['select pg_advisory_xact_lock(4242)'],
  ['create table if not exists meta (chave text primary key)'],
  [`create table if not exists materiais (codigo bigint primary key, grupo int not null, subgrupo int not null,
     descricao text not null, custo numeric(14,4) not null check (custo >= 0))`],
  ['create table if not exists motivos (nome text primary key)'],
  [`create table if not exists lancamentos (id serial primary key, data date not null,
     codigo bigint not null references materiais(codigo), qtd numeric(14,5) not null check (qtd > 0),
     motivo text, depto int, sessao int, criado_em timestamptz not null default now())`],
];
const COLUNAS = ['criado_por int', 'criado_por_nome text', 'alterado_por_nome text', 'alterado_em timestamptz']
  .map((c) => [`alter table lancamentos add column if not exists ${c}`]);
const SEMEAR = "where not exists (select 1 from meta where chave = 'carga')";
const seedSteps = () => [
  [`insert into materiais select * from json_to_recordset($1::json)
     as x(codigo bigint, grupo int, subgrupo int, descricao text, custo numeric) ${SEMEAR} on conflict do nothing`,
    [JSON.stringify(seed.materiais)]],
  [`insert into motivos select value from json_array_elements_text($1::json) ${SEMEAR} on conflict do nothing`,
    [JSON.stringify(seed.motivos)]],
  [`insert into lancamentos (data, codigo, qtd, motivo, depto, sessao)
     select * from json_to_recordset($1::json) as x(data date, codigo bigint, qtd numeric, motivo text, depto int, sessao int) ${SEMEAR}`,
    [JSON.stringify(seed.lancamentos)]],
  ["insert into meta values ('carga') on conflict do nothing"],
];

export class Erro extends Error { constructor(msg, status = 400) { super(msg); this.status = status; } }
function inteiro(v, nome, { opcional = false } = {}) {
  if (v === '' || v === null || v === undefined) {
    if (opcional) return null;
    throw new Erro(`Informe ${nome}.`);
  }
  const n = Number(v);
  if (!Number.isInteger(n) || n < 0 || n > 2147483647) throw new Erro(`${nome}: valor inválido.`);
  return n;
}
function decimal(v, nome, min) {
  const n = Number(String(v ?? '').replace(',', '.'));
  if (String(v ?? '').trim() === '' || !Number.isFinite(n) || n < min || n > 1e8) throw new Erro(`${nome}: valor inválido.`);
  return n;
}
function dia(v) {
  const s = String(v ?? '');
  const d = new Date(s + 'T00:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || Number.isNaN(+d) || d.toISOString().slice(0, 10) !== s || s < '2000-01-01')
    throw new Erro('Data inválida.');
  return s;
}

async function lancamento(db, b) {
  const p = [dia(b.data), inteiro(b.codigo, 'o código'), decimal(b.qtd, 'Retrabalho', 0.00001),
    String(b.motivo || '').trim() || null, inteiro(b.depto, 'Departamento', { opcional: true }),
    inteiro(b.sessao, 'Sessão', { opcional: true })];
  const [m] = await db.query('select 1 from materiais where codigo = $1', [p[1]]);
  if (!m) throw new Erro('Código não encontrado no cadastro.');
  return p;
}

const rotas = {
  'GET dados': async (db) => {
    const [materiais, motivos, lancamentos, autores] = await Promise.all([
      db.query('select codigo::int, grupo, subgrupo, descricao, custo::float8 from materiais order by grupo, subgrupo, codigo'),
      db.query('select nome from motivos order by nome'),
      db.query(`select id, to_char(data,'YYYY-MM-DD') as data, codigo::int, qtd::float8, motivo, depto, sessao,
                criado_por as autor_id, coalesce(criado_por_nome, 'Não registrado') as autor, alterado_por_nome as editor from lancamentos order by lancamentos.data desc, id desc`),
      db.query('select id, foto from usuarios where foto is not null and id in (select criado_por from lancamentos)'),
    ]);
    return { materiais, motivos: motivos.map((m) => m.nome), lancamentos, autores };
  },
  'POST lancamento': async (db, b, eu) => {
    const p = await lancamento(db, b);
    if (b.id) {
      const r = await db.query(`update lancamentos set data=$1, codigo=$2, qtd=$3, motivo=$4, depto=$5, sessao=$6,
        alterado_por_nome=$7, alterado_em=now() where id=$8 returning id`, [...p, eu.nome, inteiro(b.id, 'id')]);
      if (!r.length) throw new Erro('Lançamento não existe mais.', 404);
    } else {
      await db.query(`insert into lancamentos (data,codigo,qtd,motivo,depto,sessao,criado_por,criado_por_nome)
        values ($1,$2,$3,$4,$5,$6,$7,$8)`, [...p, eu.id, eu.nome]);
    }
  },
  'DELETE lancamento': async (db, b) => { await db.query('delete from lancamentos where id=$1', [inteiro(b.id, 'id')]); },
  'POST material': async (db, b) => {
    const descricao = String(b.descricao || '').trim().slice(0, 200);
    if (!descricao) throw new Erro('Informe a descrição.');
    const p = [inteiro(b.codigo, 'o código'), inteiro(b.grupo, 'o grupo'), inteiro(b.subgrupo, 'o subgrupo'),
      descricao, decimal(b.custo, 'Custo médio', 0)];
    const conflito = b.editando
      ? 'do update set grupo=excluded.grupo, subgrupo=excluded.subgrupo, descricao=excluded.descricao, custo=excluded.custo'
      : 'do nothing';
    const r = await db.query(`insert into materiais values ($1,$2,$3,$4,$5) on conflict (codigo) ${conflito} returning codigo`, p);
    if (!r.length) throw new Erro('Já existe um material com esse código.');
  },
  'DELETE material': async (db, b) => {
    const codigo = inteiro(b.codigo, 'o código');
    const [usado] = await db.query('select 1 from lancamentos where codigo=$1 limit 1', [codigo]);
    if (usado) throw new Erro('Este material tem lançamentos e não pode ser excluído.');
    await db.query('delete from materiais where codigo=$1', [codigo]);
  },
  'POST motivo': async (db, b) => {
    const nome = String(b.nome || '').trim().slice(0, 60);
    if (!nome) throw new Erro('Informe o motivo.');
    const antigo = String(b.antigo || '');
    if (!antigo) { await db.query('insert into motivos values ($1) on conflict do nothing', [nome]); return; }
    if (antigo === nome) return;
    const nomes = (await db.query('select nome from motivos')).map((m) => m.nome);
    if (!nomes.includes(antigo)) throw new Erro('Motivo não existe mais.', 404);
    if (nomes.includes(nome)) throw new Erro('Já existe um motivo com esse nome.');
    // renomeia também nos lançamentos, para os totais não ficarem divididos
    await db.transaction([['update motivos set nome=$1 where nome=$2', [nome, antigo]],
      ['update lancamentos set motivo=$1 where motivo=$2', [nome, antigo]]]);
  },
  'DELETE motivo': async (db, b) => { await db.query('delete from motivos where nome=$1', [String(b.nome || '')]); },
};

let pronto;
export function iniciar(db) {
  pronto ??= db.transaction([...SCHEMA, ...COLUNAS, ...seedSteps()]).catch((e) => { pronto = undefined; throw e; });
  return pronto;
}
export async function executar(db, chave, corpo, eu) {
  if (!Object.hasOwn(rotas, chave)) throw new Erro('Rota não encontrada.', 404);
  return (await rotas[chave](db, corpo, eu)) ?? { ok: true };
}
