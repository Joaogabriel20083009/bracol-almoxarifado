import { avatar } from './ui.js';
const $ = (s, el = document) => el.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const brl = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const num = (v) => v.toLocaleString('pt-BR', { maximumFractionDigits: 5 });
const dBR = (s) => s.split('-').reverse().join('/');
const hoje = () => new Date().toLocaleDateString('sv-SE');
let D;
let aba = 'resumo';
const filtro = { de: '', ate: '', limite: '1', todos: false, busca: '' };
let editLanc = null;
let editMat = null;
let editMot = null;

async function api(rota, method = 'GET', body) {
  const r = await fetch(`/api?r=${rota}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) });
  const j = await r.json().catch(() => ({ erro: 'Servidor indisponível.' }));
  if (!r.ok) throw Object.assign(new Error(j.erro), { status: r.status });
  return j;
}

let tempo;
function aviso(msg, ruim) {
  const t = $('#toast');
  t.textContent = msg;
  t.className = ruim ? 'on ruim' : 'on';
  clearTimeout(tempo);
  tempo = setTimeout(() => t.classList.remove('on'), 3500);
}

async function carregar() {
  D = await api('dados');
  D.mat = new Map(D.materiais.map((m) => [m.codigo, m]));
  D.fotos = new Map((D.autores || []).map((u) => [u.id, u.foto]));
}
async function abrir() {
  try {
    const eu = await api('eu');
    aba = telas[eu.aba_inicial] ? eu.aba_inicial : 'resumo';
    await carregar();
    $('#app').hidden = false;
    render();
  } catch (e) {
    $('#app').hidden = true;
    $('#login').hidden = false;
    $('#login .erro').textContent = e.status === 401 ? '' : e.message;
  }
}
$('nav').onclick = (e) => {
  if (!e.target.dataset.aba) return;
  aba = e.target.dataset.aba;
  editLanc = editMat = editMot = null;
  filtro.busca = '';
  render();
  scrollTo(0, 0);
};

async function gravar(rota, method, body, ok) {
  try {
    await api(rota, method, body);
    await carregar();
    aviso(ok);
    return true;
  } catch (e) {
    aviso(e.message, true);
    return false;
  }
}

/* cálculos: o valor usa sempre o custo atual, como na planilha */
const noPeriodo = () => D.lancamentos.filter((l) => (!filtro.de || l.data >= filtro.de) && (!filtro.ate || l.data <= filtro.ate));
const valor = (l) => l.qtd * D.mat.get(l.codigo).custo;
function agrupar(lista, chave) {
  const m = new Map();
  for (const l of lista) {
    const k = chave(l);
    const g = m.get(k) || { k, qtd: 0, valor: 0 };
    g.qtd += l.qtd;
    g.valor += valor(l);
    m.set(k, g);
  }
  return [...m.values()];
}

const tabela = (cab, linhas, vazio = 'Nada para mostrar neste período.') => (linhas.length
  ? `<div class="rolagem"><table><thead><tr>${cab.map((c) => `<th class="${c[1] || ''}">${c[0]}</th>`).join('')}</tr></thead><tbody>${linhas.join('')}</tbody></table></div>`
  : `<p class="vazio">${vazio}</p>`);
function barras(itens) {
  if (!itens.length) return '<p class="vazio">Nada para mostrar neste período.</p>';
  const max = Math.max(...itens.map((i) => i.valor), 0.000001);
  return itens.map((i) => `<div class="barra"><span>${esc(i.k)}</span><span><b>${brl(i.valor)}</b> · ${num(i.qtd)}</span><i style="width:${(i.valor / max) * 100}%"></i></div>`).join('');
}
const periodo = (extra = '') => `<div class="card grade nao-imprime">
  <label>Data inicial<input type="date" data-f="de" value="${filtro.de}"></label>
  <label>Data final<input type="date" data-f="ate" value="${filtro.ate}"></label>${extra}</div>`;
const campo = (rotulo, nome, v, attr = '') => `<label>${rotulo}<input name="${nome}" value="${esc(v)}" ${attr}></label>`;

const avatarMini = (l) => avatar({ nome: l.autor, foto: D.fotos.get(l.autor_id) }, 'mini-av');

const telas = {
  resumo() {
    const L = noPeriodo();
    const porValor = (a, b) => b.valor - a.valor;
    const mats = agrupar(L, (l) => l.codigo);
    const top = (campoOrdem) => tabela([['#'], ['Material'], ['Qtd', 'n'], ['Valor', 'n']],
      [...mats].sort((a, b) => b[campoOrdem] - a[campoOrdem]).slice(0, 10).map((g, i) =>
        `<tr><td>${i + 1}</td><td class="desc">${g.k} · ${esc(D.mat.get(g.k).descricao)}</td><td class="n">${num(g.qtd)}</td><td class="n">${brl(g.valor)}</td></tr>`));
    const agora = new Date();
    const porMes = new Map(agrupar(D.lancamentos, (l) => l.data.slice(0, 7)).map((g) => [g.k, g]));
    const meses = Array.from({ length: 12 }, (_, i) => {
      const d = new Date(agora.getFullYear(), agora.getMonth() - 11 + i, 1);
      const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      return { qtd: 0, valor: 0, ...porMes.get(k), k: dBR(k) };
    });
    return `<h1>Resumo de perdas e processo</h1>${periodo()}
    <div class="grade kpis">
      <div class="card kpi destaque"><span>Valor do retrabalho</span><b>${brl(L.reduce((s, l) => s + valor(l), 0))}</b></div>
      <div class="card kpi"><span>Quantidade</span><b>${num(L.reduce((s, l) => s + l.qtd, 0))}</b></div>
      <div class="card kpi"><span>Lançamentos</span><b>${L.length}</b></div>
    </div>
    <div class="duas">
      <section class="card"><h2>Por motivo</h2>${barras(agrupar(L, (l) => l.motivo || 'Sem motivo').sort(porValor))}</section>
      <section class="card"><h2>Por subgrupo</h2>${barras(agrupar(L, (l) => { const m = D.mat.get(l.codigo); return `Grupo ${m.grupo} / Sub ${m.subgrupo}`; }).sort(porValor))}</section>
      <section class="card"><h2>Por grupo</h2>${barras(agrupar(L, (l) => `Grupo ${D.mat.get(l.codigo).grupo}`).sort(porValor))}</section>
      <section class="card"><h2>Últimos 12 meses (não segue o período)</h2>${barras(meses)}</section>
      <section class="card"><h2>Top 10 por valor</h2>${top('valor')}</section>
      <section class="card"><h2>Top 10 por quantidade</h2>${top('qtd')}</section>
    </div>`;
  },

  lancamentos() {
    const e = editLanc || { data: hoje(), codigo: '', qtd: '', motivo: '', depto: '', sessao: '' };
    const motivos = [...new Set([...D.motivos, ...(e.motivo ? [e.motivo] : [])])];
    return `<h1>${editLanc ? 'Editar lançamento' : 'Novo lançamento'}</h1>
    <form class="card" id="f-lanc">
      <div class="grade">
        ${campo('Data', 'data', e.data, 'type="date" required')}
        ${campo('Código', 'codigo', e.codigo, 'list="codigos" inputmode="numeric" required autocomplete="off"')}
        ${campo('Retrabalho (qtd)', 'qtd', String(e.qtd).replace('.', ','), 'inputmode="decimal" required autocomplete="off"')}
        <label>Motivo<select name="motivo"><option value="">Sem motivo</option>${motivos.map((m) => `<option ${m === e.motivo ? 'selected' : ''}>${esc(m)}</option>`).join('')}</select></label>
        ${campo('Departamento', 'depto', e.depto ?? '', 'inputmode="numeric"')}
        ${campo('Sessão', 'sessao', e.sessao ?? '', 'inputmode="numeric"')}
        <div class="acoes"><button class="btn">Salvar</button>${editLanc ? '<button type="button" class="btn leve" data-a="cancelar">Cancelar</button>' : ''}</div>
      </div>
      <p class="dica" id="previa" aria-live="polite"></p>
      <datalist id="codigos">${D.materiais.map((m) => `<option value="${m.codigo}">${esc(m.descricao)}</option>`).join('')}</datalist>
    </form>
    <section class="card">
      <h2>Lançamentos registrados</h2>
      <div class="grade nao-imprime">
        <label>Buscar<input data-f="busca" value="${esc(filtro.busca)}" placeholder="Código, descrição, motivo, data ou autor"></label>
        <label>Data inicial<input type="date" data-f="de" value="${filtro.de}"></label>
        <label>Data final<input type="date" data-f="ate" value="${filtro.ate}"></label>
        <button type="button" class="btn leve" data-a="imprimir">Imprimir / PDF</button>
      </div>
      <div id="lista">${telas.listaLanc()}</div>
    </section>`;
  },
  listaLanc() {
    const q = filtro.busca.toLowerCase();
    const L = noPeriodo().filter((l) => `${l.codigo} ${D.mat.get(l.codigo).descricao} ${l.motivo || 'sem motivo'} ${dBR(l.data)} ${l.autor || ''}`.toLowerCase().includes(q));
    const resumo = `${L.length} lançamento(s) · quantidade ${num(L.reduce((s, l) => s + l.qtd, 0))} · ${brl(L.reduce((s, l) => s + valor(l), 0))}`;
    const recorte = `Período: ${filtro.de ? dBR(filtro.de) : 'início'} até ${filtro.ate ? dBR(filtro.ate) : 'hoje'}${q ? ` · Busca: “${esc(filtro.busca)}”` : ''}`;
    const autor = (l) => (l.autor
      ? `<span class="autor">${avatarMini(l)}<span>${esc(l.autor)}${l.editor ? `<small>editado por ${esc(l.editor)}</small>` : ''}</span></span>`
      : `<span class="quando">Carga inicial${l.editor ? ` · editado por ${esc(l.editor)}` : ''}</span>`);
    return `<p class="dica so-imprime">${recorte}</p><p class="dica">${resumo}</p>`
      + tabela([['Data'], ['Material'], ['Qtd', 'n'], ['Valor', 'n'], ['Motivo'], ['Depto/Sessão'], ['Registrado por'], ['', 'col-acoes']], L.map((l) =>
        `<tr><td>${dBR(l.data)}</td><td class="desc">${l.codigo} · ${esc(D.mat.get(l.codigo).descricao)}</td><td class="n">${num(l.qtd)}</td><td class="n">${brl(valor(l))}</td>
      <td>${esc(l.motivo || '—')}</td><td>${l.depto ?? '—'} / ${l.sessao ?? '—'}</td><td>${autor(l)}</td>
      <td class="col-acoes"><div class="acoes" style="flex-wrap:nowrap"><button class="btn leve peq" data-a="editar" data-id="${l.id}">Editar</button><button class="btn leve peq" data-a="excluir" data-id="${l.id}">Excluir</button></div></td></tr>`), 'Nenhum lançamento encontrado.');
  },

  relatorio() {
    const L = noPeriodo();
    const tot = new Map(agrupar(L, (l) => l.codigo).map((g) => [g.k, g]));
    const ultima = new Map();
    for (const l of L) if (!ultima.has(l.codigo) || l.data > ultima.get(l.codigo)) ultima.set(l.codigo, l.data);
    const limite = filtro.limite === '' ? Infinity : Number(filtro.limite);
    const grupos = new Map();
    for (const m of D.materiais) {
      if (!filtro.todos && !tot.has(m.codigo)) continue;
      const k = `Grupo ${m.grupo} / Subgrupo ${m.subgrupo}`;
      grupos.set(k, [...(grupos.get(k) || []), m]);
    }
    const linhas = [];
    let tq = 0;
    let tv = 0;
    for (const [nome, mats] of grupos) {
      let q = 0;
      let v = 0;
      for (const m of mats) {
        const g = tot.get(m.codigo) || { qtd: 0, valor: 0 };
        q += g.qtd;
        v += g.valor;
        linhas.push(`<tr class="${g.qtd > limite ? 'alerta' : ''}"><td>${ultima.has(m.codigo) ? dBR(ultima.get(m.codigo)) : '—'}</td><td>${m.codigo}</td><td class="desc">${esc(m.descricao)}</td><td class="n">${num(g.qtd)}</td><td class="n">${brl(m.custo)}</td><td class="n">${brl(g.valor)}</td></tr>`);
      }
      tq += q;
      tv += v;
      linhas.push(`<tr class="sub-total"><td colspan="3">Subtotal · ${nome}</td><td class="n">${num(q)}</td><td></td><td class="n">${brl(v)}</td></tr>`);
    }
    if (linhas.length) linhas.push(`<tr class="total"><td colspan="3">TOTAL GERAL</td><td class="n">${num(tq)}</td><td></td><td class="n">${brl(tv)}</td></tr>`);
    return `<h1>Relatório do almoxarifado</h1>
    ${periodo(`<label>Alerta acima de (qtd)<input type="number" step="any" min="0" data-f="limite" value="${filtro.limite}"></label>
      <label>Materiais<select data-f="todos"><option value="">Só com retrabalho</option><option value="1" ${filtro.todos ? 'selected' : ''}>Todos do cadastro</option></select></label>
      <button class="btn" data-a="imprimir">Imprimir / PDF</button>`)}
    <section class="card"><p class="dica">Período: ${filtro.de ? dBR(filtro.de) : 'início'} até ${filtro.ate ? dBR(filtro.ate) : 'hoje'}. Linhas em vermelho passaram do limite.</p>
    ${tabela([['Última data'], ['Código'], ['Descrição'], ['Retrabalho', 'n'], ['Custo médio', 'n'], ['Valor', 'n']], linhas)}</section>`;
  },

  cadastro() {
    const e = editMat || {};
    return `<h1>${editMat ? `Editar material ${e.codigo}` : 'Novo material'}</h1>
    <form class="card grade" id="f-mat">
      ${campo('Código', 'codigo', e.codigo ?? '', `inputmode="numeric" required ${editMat ? 'readonly' : ''}`)}
      ${campo('Grupo', 'grupo', e.grupo ?? '', 'inputmode="numeric" required')}
      ${campo('Subgrupo', 'subgrupo', e.subgrupo ?? '', 'inputmode="numeric" required')}
      ${campo('Descrição', 'descricao', e.descricao ?? '', 'required maxlength="200"')}
      ${campo('Custo médio (R$)', 'custo', String(e.custo ?? '').replace('.', ','), 'inputmode="decimal" required')}
      <div class="acoes"><button class="btn">Salvar</button>${editMat ? '<button type="button" class="btn leve" data-a="cancelar">Cancelar</button>' : ''}</div>
    </form>
    <section class="card"><label>Buscar<input data-f="busca" value="${esc(filtro.busca)}" placeholder="Código ou descrição"></label>
    <div id="lista">${telas.listaMat()}</div></section>`;
  },
  listaMat() {
    const q = filtro.busca.toLowerCase();
    return tabela([['Código'], ['Descrição'], ['Grupo'], ['Subgrupo'], ['Custo médio', 'n'], ['']],
      D.materiais.filter((m) => `${m.codigo} ${m.descricao}`.toLowerCase().includes(q)).map((m) =>
        `<tr><td>${m.codigo}</td><td class="desc">${esc(m.descricao)}</td><td>${m.grupo}</td><td>${m.subgrupo}</td><td class="n">${brl(m.custo)}</td><td class="col-acoes"><div class="acoes" style="flex-wrap:nowrap"><button class="btn leve peq" data-a="editar-mat" data-id="${m.codigo}">Editar</button><button class="btn leve peq" data-a="excluir-mat" data-id="${m.codigo}">Excluir</button></div></td></tr>`),
      'Nenhum material encontrado.');
  },

  motivos() {
    return `<h1>Motivos de retrabalho</h1>
    <form class="card grade" id="f-mot">${campo(editMot ? `Novo nome para “${esc(editMot)}”` : 'Novo motivo', 'nome', editMot || '', 'required maxlength="60"')}<div class="acoes"><button class="btn">${editMot ? 'Salvar' : 'Adicionar'}</button>${editMot ? '<button type="button" class="btn leve" data-a="cancelar">Cancelar</button>' : ''}</div></form>
    <section class="card">${tabela([['Motivo'], ['']], D.motivos.map((m) =>
      `<tr><td>${esc(m)}</td><td class="n col-acoes"><button class="btn leve peq" data-a="editar-mot" data-id="${esc(m)}">Editar</button> <button class="btn leve peq" data-a="excluir-mot" data-id="${esc(m)}">Excluir</button></td></tr>`), 'Nenhum motivo cadastrado.')}
    <p class="dica">Renomear um motivo atualiza os lançamentos que o usam. Excluir não altera os lançamentos já feitos.</p></section>`;
  },
};

function render() {
  for (const b of $('nav').children) b.toggleAttribute('aria-current', b.dataset.aba === aba);
  $('main').innerHTML = telas[aba]();
  previa();
}
function previa() {
  const f = $('#f-lanc');
  if (!f) return;
  const m = D.mat.get(Number(f.codigo.value));
  const q = Number(f.qtd.value.replace(',', '.'));
  $('#previa').textContent = !f.codigo.value ? 'Digite o código para ver o material.'
    : !m ? 'Código não encontrado no cadastro.'
      : `${m.descricao} · Grupo ${m.grupo} / Sub ${m.subgrupo} · ${brl(m.custo)}${q > 0 ? ` · Valor: ${brl(q * m.custo)}` : ''}`;
}

const main = $('main');
main.addEventListener('input', (e) => {
  if (e.target.dataset.f === 'busca') {
    filtro.busca = e.target.value;
    $('#lista').innerHTML = aba === 'cadastro' ? telas.listaMat() : telas.listaLanc();
  } else previa();
});
main.addEventListener('change', (e) => {
  const f = e.target.dataset.f;
  if (!f || f === 'busca') return;
  filtro[f] = f === 'todos' ? Boolean(e.target.value) : e.target.value;
  // em Lançamentos só a lista muda, para não apagar o que está sendo digitado no formulário
  if (aba === 'lancamentos') $('#lista').innerHTML = telas.listaLanc();
  else render();
});
main.addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.target;
  const b = Object.fromEntries(new FormData(f));
  const botao = $('button:not([type])', f);
  botao.disabled = true;
  let ok = false;
  if (f.id === 'f-lanc') {
    ok = await gravar('lancamento', 'POST', { ...b, id: editLanc?.id }, 'Lançamento salvo');
    if (ok) {
      const novo = !editLanc;
      editLanc = null;
      render();
      /* mantém data, departamento e sessão para lançar em sequência */
      if (novo) {
        const n = $('#f-lanc');
        for (const k of ['data', 'depto', 'sessao', 'motivo']) n[k].value = b[k];
        n.codigo.focus();
      }
    }
  } else if (f.id === 'f-mat') {
    ok = await gravar('material', 'POST', { ...b, editando: Boolean(editMat) }, 'Material salvo');
    if (ok) { editMat = null; render(); }
  } else if (f.id === 'f-mot') {
    ok = await gravar('motivo', 'POST', { ...b, antigo: editMot }, editMot ? 'Motivo renomeado' : 'Motivo adicionado');
    if (ok) { editMot = null; render(); }
  }
  botao.disabled = false;
});
main.addEventListener('click', async (e) => {
  const { a, id } = e.target.closest('[data-a]')?.dataset || {};
  if (!a) return;
  if (a === 'imprimir') return print();
  if (a === 'cancelar') { editLanc = editMat = editMot = null; return render(); }
  if (a === 'editar-mot') editMot = id;
  if (a === 'excluir-mat') {
    if (!confirm(`Excluir o material ${id}?`) || !(await gravar('material', 'DELETE', { codigo: id }, 'Material excluído'))) return;
    editMat = null;
  }
  if (a === 'editar') editLanc = D.lancamentos.find((l) => l.id === Number(id));
  if (a === 'editar-mat') editMat = D.mat.get(Number(id));
  if (a === 'excluir') {
    if (!confirm('Excluir este lançamento?') || !(await gravar('lancamento', 'DELETE', { id }, 'Lançamento excluído'))) return;
  }
  if (a === 'excluir-mot') {
    if (!confirm(`Excluir o motivo "${id}"?`) || !(await gravar('motivo', 'DELETE', { nome: id }, 'Motivo excluído'))) return;
  }
  render();
  if (a.startsWith('editar')) scrollTo(0, 0);
});

abrir();
