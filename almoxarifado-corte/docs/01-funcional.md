# Documentação funcional

## Objetivo e conceito de controle

O controle parte de três cadastros e um movimento:

- **Material:** código, grupo, subgrupo, descrição e custo médio (R$).
- **Motivo:** causa do retrabalho.
- **Usuário:** quem acessa e com qual nível.
- **Lançamento:** data, material, quantidade de retrabalho, motivo, departamento e sessão.

**Valor do lançamento = quantidade x custo médio atual do material.** Se o custo mudar, os valores de lançamentos antigos mudam junto (mesmo critério da planilha de origem).

## Acesso

Tela de login com logotipo e imagem de fundo configurável. A sessão dura 12 horas. Cada usuário abre o sistema na tela inicial que escolheu.

No primeiro acesso de uma instalação sem usuários, entrar como `admin` com a senha inicial definida na instalação cria o administrador.

## Telas

### Resumo
Filtro por data inicial e final. Mostra valor total, quantidade e número de lançamentos; rankings por motivo, grupo, departamento, e departamento + sessão; colunas por subgrupo (valor e quantidade); evolução mensal em 12 meses (não segue o filtro); 10 maiores materiais por valor e por quantidade.

### Lançamentos
- **Novo:** informe data, código (com sugestão), quantidade (aceita vírgula), motivo, departamento e sessão. A prévia mostra o material e o valor. Após salvar, data, departamento, sessão e motivo ficam preenchidos para o próximo.
- **Lista:** todos os registros, com busca por código, descrição, motivo, data ou autor, filtro de período e totais.
- **Registrado por:** autor e, se houver, "editado por". Registros anteriores a esse recurso aparecem como "Não registrado".
- **Editar/excluir:** somente administrador. A exclusão é definitiva.

### Relatório
Por material: última data, código, descrição, quantidade, custo médio e valor; subtotais por grupo/subgrupo e total geral. Opções: período, **limite de alerta** (linhas acima ficam em vermelho; padrão 1) e mostrar somente materiais com retrabalho ou todo o cadastro.

### Cadastro de materiais
Inclusão, busca, edição (o código não muda) e exclusão. Material com lançamentos não pode ser excluído.

### Motivos
Incluir, renomear (atualiza os lançamentos que usam o motivo) e excluir (não altera lançamentos antigos). Somente administrador grava.

## PDF e Excel

**PDF:** botão **PDF** no topo ou **Imprimir / PDF** nas telas. O sistema abre a impressão do navegador; escolha "Salvar como PDF". O documento sai com logotipo, data, hora e usuário, sem menus nem botões, em cores claras, com o que está na tela (respeita filtros).

**Excel: não existe nesta versão.** A exportação para Excel foi removida a pedido do cliente. Não há importação de planilhas.

## Usuários (somente administrador)

Menu do usuário > **Usuários e ajustes**: buscar, criar, editar, redefinir senha, ativar/desativar, excluir e trocar a imagem da tela de login.

| Nível | Pode |
|---|---|
| Administrador | Tudo: cadastros, lançamentos, usuários e ajustes |
| Operador | Consultar, criar lançamentos e materiais novos, gerar PDF |
| Usuário Comum | Somente consultar e gerar PDF |

Regras: login único; ninguém rebaixa ou desativa a própria conta; conta de administrador precisa mudar de nível antes de ser excluída; redefinir senha ou desativar encerra as sessões da pessoa.

## Perfil, preferências e acessibilidade

Pelo avatar no canto superior direito:

- **Meu perfil:** adicionar, trocar ou remover foto (sem foto, aparecem as iniciais), alterar nome. Login e nível são somente leitura.
- **Preferências e aparência:** tema claro ou escuro e tela inicial.
- **Acessibilidade:** tamanho 90%, 100%, 115% ou 130% e reduzir animações.
- **Segurança:** trocar a senha (8 a 100 caracteres); os outros aparelhos são desconectados.

As preferências são salvas por usuário no banco e valem em qualquer aparelho.
