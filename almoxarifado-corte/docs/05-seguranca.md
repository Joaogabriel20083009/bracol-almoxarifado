# Segurança e permissões

## Matriz de permissões (aplicada no servidor)

| Ação | Admin | Operador | Comum |
|---|---|---|---|
| Consultar dados e gerar PDF | Sim | Sim | Sim |
| Perfil, preferências, própria senha | Sim | Sim | Sim |
| Criar lançamento | Sim | Sim | Não |
| Editar/excluir lançamento | Sim | Não | Não |
| Criar material | Sim | Sim | Não |
| Editar/excluir material | Sim | Não | Não |
| Incluir, renomear, excluir motivo | Sim | Não | Não |
| Usuários e imagem do login | Sim | Não | Não |

## Controles implementados

- Senhas guardadas com **scrypt** e sal aleatório; comparação em tempo constante.
- Sessão com token aleatório de 32 bytes; o banco guarda só o SHA-256; validade de 12 horas.
- Cookie `HttpOnly`, `Secure`, `SameSite=Strict`.
- Gravações vindas de outro site são recusadas (`Sec-Fetch-Site`).
- Bloqueio de 15 minutos após 8 senhas erradas na conta.
- Usuário desativado perde o acesso; troca de senha encerra outras sessões.
- Consultas SQL com parâmetros; textos escapados antes de ir para a tela.
- Cabeçalhos `noindex`, `nosniff` e `X-Frame-Options: DENY`.
- Erros internos não são detalhados ao usuário.

## Validações

**No servidor (valem sempre):** permissão por nível; datas a partir de 2000; números e limites; material existente; descrição até 200 e motivo até 60 caracteres; nome e login até 80; senha de 8 a 100; imagens só JPEG, PNG ou WebP com limite de tamanho; corpo até 4 MB.

**No navegador (conforto, não são segurança):** campos obrigatórios, regras da nova senha, confirmação antes de excluir, botões escondidos por nível, redução de imagens antes do envio.

## Pontos de atenção

- Não há autenticação em dois fatores nem recuperação de senha por e-mail.
- O bloqueio é por conta; não há limite por endereço de rede. A mensagem de bloqueio pode indicar que o login existe.
- A senha do primeiro administrador (`APP_PASSWORD`) não passa pela regra de 8 caracteres: use uma forte e troque-a após entrar.
- Não há Content-Security-Policy configurada.
- Não há trilha de auditoria completa: exclusões não ficam registradas e só se guarda o último editor.
- O campo motivo do lançamento não é conferido contra o cadastro nem tem limite próprio no servidor.

## Cuidados com dados e credenciais

- Nunca envie `.env`, string de conexão ou senhas por mensagem ou repositório. Se vazar, troque a senha do banco no Neon e atualize a variável na Vercel.
- Desenvolva em um branch do Neon, nunca no banco de produção.
- Mantenha ao menos duas contas de administrador.
- `lib/seed.js` contém materiais, custos e lançamentos reais: remova antes de entregar o código a terceiros.
- Há dados pessoais (nome e foto). A empresa deve avaliar suas obrigações de LGPD; não há ferramenta própria para isso no sistema.
