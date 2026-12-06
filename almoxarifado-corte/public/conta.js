// Entrada, menu do usuário, perfil e configurações e cabeçalho de impressão.
import { $, $$, esc, NIVEIS, icone, avatar, selo, api, aviso, janela, campoSenha, ligarOlhos, reduzir } from './ui.js';
import { usuarios } from './usuarios.js';

let eu;
const SECOES = [['perfil', 'Meu perfil', 'Perfil', 'pessoa'], ['aparencia', 'Preferências e aparência', 'Aparência', 'paleta'],
  ['acessibilidade', 'Acessibilidade', 'Acessibilidade', 'acesso'], ['seguranca', 'Segurança', 'Segurança', 'cadeado']];
const FONTES = [[90, 'Pequeno'], [100, 'Padrão'], [115, 'Grande'], [130, 'Extra grande']];
const TELAS = [['resumo', 'Resumo'], ['lancamentos', 'Lançamentos'], ['relatorio', 'Relatório'], ['cadastro', 'Cadastro'], ['motivos', 'Motivos']];

$('#login').onsubmit = async (e) => {
  e.preventDefault();
  const f = e.target;
  const b = $('.btn', f);
  b.disabled = true;
  try { await api('login', 'POST', { login: f.usuario.value, senha: f.senha.value }); location.reload(); } catch (x) { $('.erro', f).textContent = x.message; b.disabled = false; }
};
async function sair() {
  await api('sair', 'POST').catch(() => {});
  location.reload();
}

function aplicar() {
  const h = document.documentElement;
  h.dataset.tema = eu.tema;
  h.style.zoom = eu.fonte / 100;
  h.style.setProperty('--z', eu.fonte / 100);
  h.toggleAttribute('data-sem-animacao', eu.sem_animacao);
  document.body.dataset.papel = eu.papel;
  $('meta[name=theme-color]').content = eu.tema === 'escuro' ? '#1f2023' : '#ffffff';
  const b = $('#eu');
  if (b) b.innerHTML = `${avatar(eu)}<span class="eu-nome">${esc(eu.nome)}</span>${icone('seta')}`;
  if (b) b.setAttribute('aria-label', `Menu de ${eu.nome}`);
}

/* ---------- menu do canto superior direito ---------- */
function fecharMenu() {
  $('#menu')?.remove();
  $('#eu')?.setAttribute('aria-expanded', 'false');
}
function menu() {
  if ($('#menu')) return fecharMenu();
  const m = document.createElement('div');
  m.id = 'menu';
  const item = (acao, ic, rotulo, extra = '') => `<button type="button" class="m-item ${extra}" data-m="${acao}">${icone(ic)}<span>${rotulo}</span></button>`;
  m.innerHTML = `<div class="m-quem">${avatar(eu, 'med')}<div><b>${esc(eu.nome)}</b><small>@${esc(eu.login)}</small>${selo(eu.papel)}</div></div>
    ${SECOES.map(([id, nome, , ic]) => item(id, ic, nome)).join('')}
    ${eu.papel === 'admin' ? `<hr>${item('usuarios', 'pessoas', 'Usuários e ajustes')}` : ''}
    <hr>${item('sair', 'sair', 'Sair', 'perigo')}`;
  m.onclick = (e) => {
    const a = e.target.closest('[data-m]')?.dataset.m;
    if (!a) return;
    fecharMenu();
    if (a === 'sair') return sair();
    if (a === 'usuarios') return usuarios(eu).catch((x) => aviso(x.message, true));
    configuracoes(a);
  };
  $('.topo').append(m);
  $('#eu').setAttribute('aria-expanded', 'true');
  $('.m-item', m).focus();
}
addEventListener('click', (e) => { if (!e.target.closest('#menu, #eu')) fecharMenu(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('#menu')) { fecharMenu(); $('#eu').focus(); } });

/* ---------- perfil e configurações ---------- */
const bloco = (titulo, corpo, dica = '') => `<section class="bloco"><h4>${titulo}</h4>${dica ? `<p class="dica">${dica}</p>` : ''}${corpo}</section>`;
const opcao = (nome, valor, atual, corpo) => `<label class="opcao"><input type="radio" name="${nome}" value="${valor}" ${valor === atual ? 'checked' : ''}><span>${corpo}<i class="marcado">${icone('certo')}</i></span></label>`;
const miniatura = (t) => `<span class="mini ${t}" aria-hidden="true"><i></i><i></i><i></i></span>`;

const telas = {
  perfil: () => `<div class="cartao-perfil">
      <div class="foto-area">${avatar(eu, 'grande')}
        <label class="trocar" title="Alterar foto">${icone('camera')}<input type="file" accept="image/*" name="foto" aria-label="Alterar foto"></label></div>
      <div class="identidade"><strong>${esc(eu.nome)}</strong><span>@${esc(eu.login)}</span>${selo(eu.papel)}
        <div class="acoes"><label class="btn leve peq arquivo">${eu.foto ? 'Alterar foto' : 'Adicionar foto'}<input type="file" accept="image/*" name="foto"></label>
        ${eu.foto ? `<button type="button" class="btn texto peq" data-tirar>${icone('lixo')}Remover foto</button>` : ''}</div></div>
    </div>
    ${bloco('Informações pessoais', `<form data-nome class="linha-form"><label>Nome de exibição<input name="nome" value="${esc(eu.nome)}" maxlength="80" required autocomplete="name"></label><button class="btn">Salvar nome</button></form>`)}
    ${bloco('Informações da conta', `<dl class="conta"><div><dt>Login</dt><dd>${esc(eu.login)}</dd></div>
      <div><dt>Nível de acesso</dt><dd>${selo(eu.papel)}<small>${NIVEIS[eu.papel][1]}</small></dd></div></dl>`, 'Somente o administrador altera estes dados.')}`,

  aparencia: () => bloco('Tema', `<div class="opcoes duas-col" role="radiogroup" aria-label="Tema">
      ${opcao('tema', 'claro', eu.tema, `${miniatura('claro')}<b>${icone('sol')}Claro</b>`)}
      ${opcao('tema', 'escuro', eu.tema, `${miniatura('escuro')}<b>${icone('lua')}Escuro</b>`)}</div>`)
    + bloco('Tela inicial', `<div class="fichas" role="radiogroup" aria-label="Tela inicial">${TELAS.map(([v, n]) => `<label class="ficha"><input type="radio" name="aba_inicial" value="${v}" ${v === eu.aba_inicial ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div>`, 'A tela que abre quando você entra no sistema.'),

  acessibilidade: () => {
    const atual = FONTES.reduce((a, [v]) => (Math.abs(v - eu.fonte) < Math.abs(a - eu.fonte) ? v : a), 100);
    return bloco('Tamanho da fonte', `<div class="opcoes quatro-col" role="radiogroup" aria-label="Tamanho da fonte">
      ${FONTES.map(([v, n]) => opcao('fonte', v, atual, `<em style="font-size:${v / 5}px" aria-hidden="true">Aa</em><b>${n}</b>`)).join('')}</div>
      <div class="amostra"><b>Pré-visualização</b><p>Lançamento de retrabalho: 0,25 unidade · R$ 12,40 · Departamento 3.</p></div>`, 'A mudança vale para o sistema inteiro e aparece na hora.')
    + bloco('Movimento', `<label class="chave"><span><b>Reduzir animações</b><small>Desliga transições e efeitos de abertura.</small></span><input type="checkbox" role="switch" name="sem_animacao" ${eu.sem_animacao ? 'checked' : ''}></label>`);
  },

  seguranca: () => bloco('Alterar senha', `<form data-senha class="form-senha" novalidate>
      ${campoSenha('Senha atual', 'atual', 'autocomplete="current-password"')}
      ${campoSenha('Nova senha', 'nova', 'autocomplete="new-password" maxlength="100"')}
      ${campoSenha('Repita a nova senha', 'repete', 'autocomplete="new-password" maxlength="100"')}
      <ul class="regras" aria-live="polite"><li data-regra="tam">Pelo menos 8 caracteres</li><li data-regra="outra">Diferente da senha atual</li><li data-regra="igual">As duas novas senhas são iguais</li></ul>
      <button class="btn" disabled>Alterar senha</button></form>`, 'Ao trocar a senha, os outros aparelhos conectados saem da sua conta.'),
};

function configuracoes(secao = 'perfil') {
  const d = janela('conf', 'Configurações da conta', `<div class="j-corpo">
    <nav class="lateral" aria-label="Seções">${SECOES.map(([id, nome, curto, ic]) => `<button type="button" data-s="${id}">${icone(ic)}<span class="longo">${nome}</span><span class="curto">${curto}</span></button>`).join('')}
      <button type="button" class="sair-lateral" data-fim>${icone('sair')}<span class="longo">Sair</span></button></nav>
    <div class="painel" tabindex="-1"></div></div>`);
  const painel = $('.painel', d);

  const salvar = (p, msg = 'Preferência salva') => d.tentar(async () => {
    eu = await api('eu', 'POST', p);
    aplicar();
    d.recado(msg);
  });
  const mostrar = (id) => {
    secao = id;
    for (const b of $$('[data-s]', d)) b.toggleAttribute('aria-current', b.dataset.s === id);
    painel.innerHTML = `<h3>${SECOES.find((s) => s[0] === id)[1]}</h3>${telas[id]()}`;
    painel.scrollTop = 0;
    ligarOlhos(painel);
  };
  $('.lateral', d).onclick = (e) => {
    const b = e.target.closest('button');
    if (b?.dataset.s) mostrar(b.dataset.s);
    else if (b) sair();
  };
  painel.addEventListener('change', async (e) => {
    const { name, value, files, checked } = e.target;
    if (name === 'foto' && files[0]) {
      await d.tentar(async () => {
        const foto = await reduzir(files[0], 192, true).catch(() => { throw new Error('Não foi possível ler essa imagem. Use JPG ou PNG.'); });
        eu = await api('eu', 'POST', { foto });
        aplicar(); mostrar('perfil'); d.recado('Foto atualizada');
      });
    }
    if (name === 'tema' || name === 'aba_inicial') salvar({ [name]: value });
    if (name === 'fonte') salvar({ fonte: Number(value) });
    if (name === 'sem_animacao') salvar({ sem_animacao: checked });
  });
  painel.addEventListener('click', async (e) => {
    if (!e.target.closest('[data-tirar]') || !confirm('Remover a sua foto de perfil?')) return;
    await salvar({ foto: null }, 'Foto removida');
    mostrar('perfil');
  });
  painel.addEventListener('input', (e) => {
    const f = e.target.closest('[data-senha]');
    if (f) validar(f);
  });
  painel.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    if (f.matches('[data-nome]')) {
      await salvar({ nome: f.nome.value }, 'Nome atualizado');
      mostrar('perfil');
    } else if (validar(f)) {
      d.tentar(async () => {
        await api('senha', 'POST', { atual: f.atual.value, nova: f.nova.value });
        mostrar('seguranca');
        d.recado('Senha alterada com sucesso');
      });
    }
  });
  mostrar(secao);
}
function validar(f) {
  const nova = f.nova.value;
  const regras = { tam: nova.length >= 8, outra: Boolean(nova) && nova !== f.atual.value, igual: Boolean(nova) && nova === f.repete.value };
  for (const li of $$('[data-regra]', f)) li.classList.toggle('ok', regras[li.dataset.regra]);
  const ok = Boolean(f.atual.value) && Object.values(regras).every(Boolean);
  $('.btn', f).disabled = !ok;
  return ok;
}

addEventListener('beforeprint', () => {
  $('#cab-pdf')?.remove();
  const c = document.createElement('div');
  c.id = 'cab-pdf';
  c.innerHTML = `<img src="/logo.png" alt="Bracol"><div><b>Bracol · Almoxarifado do Corte</b><br>Gerado em ${new Date().toLocaleString('pt-BR')}${eu ? ` por ${esc(eu.nome)}` : ''}</div>`;
  $('main').before(c);
});

(async () => {
  try { eu = await api('eu'); } catch {
    const { imagem } = await api('fundo').catch(() => ({}));
    if (imagem) $('#login').style.backgroundImage = `linear-gradient(rgba(0,0,0,.45),rgba(0,0,0,.45)),url("${imagem}")`;
    return;
  }
  $('#barra').innerHTML = `<button type="button" class="btn leve peq" id="b-pdf">${icone('impressora')}<span>PDF</span></button>
    <button type="button" id="eu" aria-haspopup="true" aria-expanded="false"></button>`;
  $('#b-pdf').onclick = () => print();
  $('#eu').onclick = menu;
  aplicar();
})();
