// Gestão de usuários e ajustes (somente administrador; o servidor confere de novo).
import { $, $$, esc, NIVEIS, icone, avatar, selo, api, janela, campoSenha, ligarOlhos, reduzir } from './ui.js';

export async function usuarios(eu) {
  let lista = await api('usuarios');
  const d = janela('gestao', 'Usuários e ajustes', `<div class="g-corpo">
    <aside><div class="g-busca">${icone('busca')}<input type="search" placeholder="Buscar por nome ou login" aria-label="Buscar usuário"></div>
      <button type="button" class="btn" data-novo>${icone('mais')}Novo usuário</button>
      <ul class="g-lista"></ul>
      <label class="g-fundo">${icone('imagem')}<span>Trocar imagem da tela de login</span><input type="file" accept="image/*"></label></aside>
    <div class="g-form"></div></div>`);
  const form = $('.g-form', d);
  let atual = null;

  const listar = () => {
    const q = $('.g-busca input', d).value.toLowerCase();
    $('.g-lista', d).innerHTML = lista.filter((u) => `${u.nome} ${u.login}`.toLowerCase().includes(q)).map((u) =>
      `<li><button type="button" data-id="${u.id}" ${atual?.id === u.id ? 'aria-current="true"' : ''}>${avatar(u, 'med')}
        <span><b>${esc(u.nome)}</b><small>@${esc(u.login)}${u.ativo ? '' : ' · desativado'}</small>${selo(u.papel)}</span></button></li>`).join('')
      || '<li class="vazio">Nenhum usuário encontrado.</li>';
  };
  const editar = (u) => {
    atual = u;
    const proprio = u?.id === eu.id;
    const papel = u?.papel || 'leitor';
    form.innerHTML = `<form><button type="button" class="btn texto peq voltar">← Voltar à lista</button>
      <div class="g-cab">${avatar(u || { nome: '+' }, 'med')}<div><h3>${u ? esc(u.nome) : 'Novo usuário'}</h3><small>${u ? `@${esc(u.login)}` : 'Preencha os dados de acesso'}</small></div></div>
      <div class="par"><label>Nome<input name="nome" value="${esc(u?.nome)}" required maxlength="80" autocomplete="off"></label>
        <label>Login<input name="login" value="${esc(u?.login)}" required maxlength="80" autocomplete="off" autocapitalize="none"></label></div>
      ${proprio ? '<p class="dica">Para trocar a sua senha, use Segurança no menu do seu perfil.</p>'
        : campoSenha(u ? 'Nova senha (deixe em branco para manter)' : 'Senha (mínimo 8 caracteres)', 'senha', `minlength="8" maxlength="100" autocomplete="new-password" ${u ? '' : 'required'}`)}
      <fieldset ${proprio ? 'disabled' : ''}><legend>Nível de acesso</legend><div class="niveis">${Object.entries(NIVEIS).map(([v, [nome, texto, ic]]) =>
        `<label class="opcao"><input type="radio" name="papel" value="${v}" ${v === papel ? 'checked' : ''}><span>${icone(ic)}<b>${nome}</b><small>${texto}</small><i class="marcado">${icone('certo')}</i></span></label>`).join('')}</div></fieldset>
      <label class="chave"><span><b>Conta ativa</b><small>Desativada, a pessoa não consegue entrar.</small></span><input type="checkbox" role="switch" name="ativo" ${u && !u.ativo ? '' : 'checked'} ${proprio ? 'disabled' : ''}></label>
      <div class="g-acoes">${u && u.papel !== 'admin' ? `<button type="button" class="btn texto" data-excluir>${icone('lixo')}Excluir conta</button>` : ''}
        <button class="btn">${u ? 'Salvar alterações' : 'Criar usuário'}</button></div></form>`;
    ligarOlhos(form);
    listar();
  };
  const recarregar = async (msg, seguir) => {
    lista = await api('usuarios');
    editar(seguir ? lista.find(seguir) || null : null);
    d.classList.remove('editando');
    d.recado(msg);
  };

  $('.g-busca input', d).oninput = listar;
  $('aside', d).addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    editar(b.dataset.id ? lista.find((u) => u.id === Number(b.dataset.id)) : null);
    d.classList.add('editando');
    form.scrollTop = 0;
  });
  form.addEventListener('click', (e) => {
    if (e.target.closest('.voltar')) d.classList.remove('editando');
    if (e.target.closest('[data-excluir]') && confirm(`Excluir a conta de ${atual.nome}?`)) {
      d.tentar(async () => { await api('usuarios', 'DELETE', { id: atual.id }); await recarregar('Conta excluída'); });
    }
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target;
    const proprio = atual?.id === eu.id;
    const b = {
      id: atual?.id, nome: f.nome.value, login: f.login.value, senha: f.senha?.value || '',
      papel: proprio ? 'admin' : $$('[name=papel]', f).find((r) => r.checked).value,
      ativo: f.ativo.checked,
    };
    d.tentar(async () => {
      await api('usuarios', 'POST', b);
      if (proprio) return location.reload();
      await recarregar(b.id ? 'Alterações salvas' : 'Usuário criado', (u) => u.login === b.login.trim().toLowerCase());
    });
  });
  $('.g-fundo input', d).onchange = (e) => d.tentar(async () => {
    await api('config', 'POST', { tipo: 'fundo', dados: await reduzir(e.target.files[0], 1400) });
    d.recado('Imagem da tela de login salva');
  });
  editar(null);
}
