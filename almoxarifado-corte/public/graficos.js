// Gráficos do Resumo (valor sempre pelo custo atual) e botão de impressão.
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const brl = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const num = (v) => v.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
const main = document.querySelector('main');
const dBR = (s) => s.split('-').reverse().join('/');

function somar(lista, chave) {
  const m = new Map();
  for (const l of lista) {
    const k = chave(l);
    const g = m.get(k) || { k, qtd: 0, valor: 0 };
    g.qtd += l.qtd;
    g.valor += l.valor;
    m.set(k, g);
  }
  return [...m.values()].sort((a, b) => b.valor - a.valor);
}
const cartao = (titulo, corpo, largo) => `<section class="card g-card${largo ? ' g-largo' : ''}"><h2>${titulo}</h2>${corpo}</section>`;
const vazio = '<p class="vazio">Nada para mostrar neste período.</p>';

function colunas(itens, campo, formato) {
  if (!itens.length) return vazio;
  const ord = [...itens].sort((a, b) => b[campo] - a[campo]);
  const max = ord[0][campo] || 1;
  return `<div class="g-rolagem"><div class="g-colunas">${ord.map((i, n) => `<div class="g-col${n ? '' : ' g-maior'}">
    <b>${formato(i[campo])}</b><div class="g-area"><i style="height:${(i[campo] / max) * 100}%"></i></div><span>${esc(i.k)}</span></div>`).join('')}</div></div>`;
}

function ranking(itens, oQue) {
  if (!itens.length) return vazio;
  const max = itens[0].valor || 1;
  const total = itens.reduce((s, i) => s + i.valor, 0) || 1;
  const lider = itens.find((i) => !i.k.startsWith('Sem '));
  return (lider ? `<p class="g-destaque">${oQue} com maior valor: <strong>${esc(lider.k)}</strong> (${brl(lider.valor)})</p>` : '')
    + itens.map((i) => `<div class="g-linha${i === lider ? ' g-maior' : ''}"><span>${esc(i.k)}</span>
    <span><b>${brl(i.valor)}</b> · ${num((i.valor / total) * 100)}%</span><i style="width:${(i.valor / max) * 100}%"></i></div>`).join('');
}

function evolucao(lista) {
  const hoje = new Date();
  const meses = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(hoje.getFullYear(), hoje.getMonth() - 11 + i, 1);
    const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    return { rotulo: `${k.slice(5)}/${k.slice(2, 4)}`, qtd: lista.filter((l) => l.data.startsWith(k)).reduce((s, l) => s + l.qtd, 0) };
  });
  const max = Math.max(...meses.map((m) => m.qtd)) || 1;
  const x = (i) => 30 + i * 49;
  const y = (v) => 170 - (v / max) * 140;
  return `<div class="g-rolagem"><svg class="g-svg" viewBox="0 0 600 200" role="img" aria-label="Quantidade de retrabalho nos últimos 12 meses">
    <line x1="10" x2="590" y1="170" y2="170" stroke="#d4d5d9"/>
    <polyline fill="none" stroke="#ea0029" stroke-width="2.5" points="${meses.map((m, i) => `${x(i)},${y(m.qtd)}`).join(' ')}"/>
    ${meses.map((m, i) => `<circle cx="${x(i)}" cy="${y(m.qtd)}" r="4" fill="#ea0029"/>
      <text x="${x(i)}" y="${y(m.qtd) - 10}" class="g-valor">${m.qtd ? num(m.qtd) : ''}</text>
      <text x="${x(i)}" y="190">${m.rotulo}</text>`).join('')}</svg></div>`;
}

async function desenhar() {
  const kpis = main.querySelector('.kpis');
  if (!kpis || main.querySelector('#graficos')) return;
  const alvo = document.createElement('div');
  alvo.id = 'graficos';
  alvo.innerHTML = '<p class="vazio">Carregando gráficos…</p>';
  kpis.after(alvo);
  const de = main.querySelector('[data-f=de]').value;
  const ate = main.querySelector('[data-f=ate]').value;

  const topo = document.createElement('div');
  topo.className = 'g-topo';
  topo.innerHTML = `<p>Período: ${de ? dBR(de) : 'início'} até ${ate ? dBR(ate) : 'hoje'}</p>
    <button type="button" class="btn nao-imprime">Imprimir / PDF</button>`;
  topo.querySelector('button').onclick = () => print();
  kpis.before(topo);

  try {
    const r = await fetch('/api?r=dados', { headers: { 'x-app-password': encodeURIComponent(sessionStorage.getItem('senha') || '') } });
    if (!r.ok) throw new Error();
    const D = await r.json();
    const mat = new Map(D.materiais.map((m) => [m.codigo, m]));
    const todos = D.lancamentos.map((l) => ({ ...l, m: mat.get(l.codigo), valor: l.qtd * mat.get(l.codigo).custo }));
    const L = todos.filter((l) => (!de || l.data >= de) && (!ate || l.data <= ate));
    const sub = somar(L, (l) => `G${l.m.grupo}/S${l.m.subgrupo}`);
    const depto = (l) => (l.depto === null ? 'Sem departamento' : `Depto ${l.depto}`);
    const sessao = (l) => (l.depto === null && l.sessao === null ? 'Sem departamento/sessão' : `Depto ${l.depto ?? '?'} · Sessão ${l.sessao ?? '?'}`);
    alvo.innerHTML = cartao('Valor do retrabalho por departamento', ranking(somar(L, depto), 'Departamento'))
      + cartao('Valor do retrabalho por departamento e sessão', ranking(somar(L, sessao), 'Sessão'))
      + cartao('Valor do retrabalho por subgrupo (R$)', colunas(sub, 'valor', brl), true)
      + cartao('Quantidade de retrabalho por subgrupo', colunas(sub, 'qtd', num), true)
      + cartao('Evolução mensal do retrabalho (qtd) · não segue o período', evolucao(todos), true);
    // os gráficos acima substituem estas duas listas
    for (const h of main.querySelectorAll('.duas h2')) {
      if (/^(Por subgrupo|Últimos 12 meses)/.test(h.textContent)) h.parentElement.remove();
    }
    // no celular, mostra primeiro os meses mais recentes
    const mensal = alvo.querySelector('.g-svg').parentElement;
    mensal.scrollLeft = mensal.scrollWidth;
  } catch {
    alvo.innerHTML = '<p class="erro">Não foi possível carregar os gráficos. Atualize a página.</p>';
  }
}

new MutationObserver(desenhar).observe(main, { childList: true });
desenhar();
