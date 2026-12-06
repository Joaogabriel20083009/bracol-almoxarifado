// Peças usadas pelas telas de conta e de usuários.
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const NIVEIS = {
  admin: ['Administrador', 'Acesso completo: cadastros, lançamentos, usuários e ajustes.', 'escudo'],
  operador: ['Operador', 'Consulta, registra novos lançamentos e materiais e gera PDF.', 'prancheta'],
  leitor: ['Usuário Comum', 'Somente consulta e PDF.', 'olho'],
};
const DESENHOS = {
  pessoa: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/>',
  pessoas: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.5 3-5.5 6.5-5.5s6.500 2 6.500 5.5M16 4.8a3.500 3.500 0 010 6.400M18 14.800c2.200.700 3.500 2.500 3.500 5.2"/>',
  paleta: '<path d="M12 3a9 9 0 100 18c1.500 0 2-1 2-2s-.8-1.200-.8-2.200c0-1 .8-1.800 2-1.8H17a4 4 0 004-4c0-4.500-4-8-9-8z"/><circle cx="7.500" cy="11" r="1"/><circle cx="10.500" cy="7.500" r="1"/><circle cx="15" cy="7.500" r="1"/>',
  acesso: '<circle cx="12" cy="4.500" r="1.800"/><path d="M4 8.500l8 1.500 8-1.500M12 10v5m0 0l-3.500 6M12 15l3.500 6"/>',
  cadeado: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
  sair: '<path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.500"/>',
  lixo: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
  sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.500 1.500M17.500 17.500L19 19M19 5l-1.500 1.500M6.500 17.500L5 19"/>',
  lua: '<path d="M20 14.500A8.500 8.500 0 019.500 4 8.500 8.500 0 1020 14.500z"/>',
  olho: '<path d="M2 12s3.500-6.500 10-6.500S22 12 22 12s-3.500 6.500-10 6.500S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  olhoNao: '<path d="M3 3l18 18M6.500 7C3.500 9 2 12 2 12s3.500 6.500 10 6.500c1.700 0 3.200-.4 4.500-1M10 5.700c.6-.1 1.300-.2 2-.2 6.500 0 10 6.500 10 6.500s-.8 1.500-2.300 3.100"/>',
  escudo: '<path d="M12 3l8 3v6c0 4.500-3.200 7.700-8 9-4.800-1.300-8-4.500-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  prancheta: '<rect x="5" y="5" width="14" height="16" rx="2"/><path d="M9 5V3h6v2M9 11h6M9 15h4"/>',
  fechar: '<path d="M6 6l12 12M18 6L6 18"/>',
  certo: '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
  impressora: '<path d="M7 8V3h10v5M7 17H4v-7h16v7h-3M7 14h10v7H7z"/>',
  mais: '<path d="M12 5v14M5 12h14"/>',
  seta: '<path d="M6 9l6 6 6-6"/>',
  busca: '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>',
  imagem: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.800"/><path d="M5 18l5-5 4 4 2-2 4 4"/>',
};
export const icone = (n) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${DESENHOS[n]}</svg>`;
export function avatar(u, classe = '') {
  if (u.foto) return `<img class="avatar ${classe}" src="${esc(u.foto)}" alt="">`;
  const p = String(u.nome || '?').trim().split(/\s+/);
  const iniciais = (p[0][0] + (p.length > 1 ? p.at(-1)[0] : '')).toUpperCase();
  return `<span class="avatar ${classe}" aria-hidden="true">${esc(iniciais)}</span>`;
}
export const selo = (papel) => `<span class="selo ${papel}">${icone(NIVEIS[papel][2])}${NIVEIS[papel][0]}</span>`;

export async function api(rota, method = 'GET', body) {
  const r = await fetch(`/api?r=${rota}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) });
  const j = await r.json().catch(() => ({ erro: 'Servidor indisponível.' }));
  if (!r.ok) throw new Error(j.erro);
  return j;
}
export function aviso(msg, ruim) {
  const t = $('#toast');
  t.textContent = msg;
  t.className = ruim ? 'on ruim' : 'on';
  clearTimeout(t.tempo);
  t.tempo = setTimeout(() => t.classList.remove('on'), 4000);
}
// janela modal; o recado fica dentro dela porque o aviso da página fica por baixo
export function janela(classe, titulo, html) {
  const d = document.createElement('dialog');
  d.className = `janela ${classe}`;
  d.setAttribute('aria-label', titulo);
  d.innerHTML = `<div class="j-topo"><h2>${titulo}</h2><button type="button" class="ib fechar" aria-label="Fechar">${icone('fechar')}</button></div>${html}<p class="recado" role="status" aria-live="polite"></p>`;
  document.body.append(d);
  $('.fechar', d).onclick = () => d.close();
  d.onclick = (e) => { if (e.target === d) d.close(); };
  d.onclose = () => d.remove();
  let tempo;
  d.recado = (msg, ruim) => {
    const r = $('.recado', d);
    r.innerHTML = `${icone(ruim ? 'fechar' : 'certo')}<span>${esc(msg)}</span>`;
    r.className = `recado on${ruim ? ' ruim' : ''}`;
    clearTimeout(tempo);
    tempo = setTimeout(() => r.classList.remove('on'), ruim ? 6000 : 2500);
  };
  d.tentar = async (fn) => { try { await fn(); } catch (e) { d.recado(e.message, true); } };
  d.showModal();
  return d;
}
export const campoSenha = (rotulo, nome, attr = '') => `<label>${rotulo}<span class="com-olho"><input type="password" name="${nome}" ${attr}>
  <button type="button" class="ib olho" aria-label="Mostrar senha" aria-pressed="false">${icone('olho')}</button></span></label>`;
export function ligarOlhos(raiz) {
  for (const b of $$('.olho', raiz)) {
    b.onclick = () => {
      const i = b.previousElementSibling;
      const ver = i.type === 'password';
      i.type = ver ? 'text' : 'password';
      b.innerHTML = icone(ver ? 'olhoNao' : 'olho');
      b.setAttribute('aria-label', ver ? 'Ocultar senha' : 'Mostrar senha');
      b.setAttribute('aria-pressed', String(ver));
    };
  }
}
export function reduzir(arquivo, lado, quadrado) {
  return createImageBitmap(arquivo).then((img) => {
    const corte = quadrado ? Math.min(img.width, img.height) : 0;
    const [w, h] = corte ? [corte, corte] : [img.width, img.height];
    const k = Math.min(1, lado / Math.max(w, h));
    const c = Object.assign(document.createElement('canvas'), { width: Math.round(w * k), height: Math.round(h * k) });
    c.getContext('2d').drawImage(img, (img.width - w) / 2, (img.height - h) / 2, w, h, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.82);
  });
}
