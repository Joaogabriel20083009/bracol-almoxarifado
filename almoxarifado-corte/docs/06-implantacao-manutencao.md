# Instalação, publicação e manutenção

## Rodar localmente

Requisitos: Node.js 22, internet e um banco Neon (de preferência um branch de testes).

```bash
npm install
cp .env.example .env     # preencha DATABASE_URL e APP_PASSWORD
npm run dev              # http://localhost:3000
npm run check            # confere a sintaxe
```

Abra com Chrome, Edge ou Firefox: o cookie `Secure` pode não funcionar em `http://localhost` no Safari. Testes de ponta a ponta: veja `testes/LEIAME.md`.

O projeto não tem `package-lock.json`. Após o primeiro `npm install`, guarde o arquivo gerado para fixar as versões.

## Implantar em uma nova empresa

1. Copie o projeto sem os dados da empresa anterior.
2. **Substitua todo o conteúdo de `lib/seed.js`** (faça isto antes da primeira execução):
   ```js
   export default { materiais: [], motivos: [], lancamentos: [] };
   ```
   Para carga inicial própria, mantenha o mesmo formato: materiais `{codigo, grupo, subgrupo, descricao, custo}`; motivos como lista de textos; lançamentos `{data, codigo, qtd, motivo, depto, sessao}`.
3. Personalize a marca (veja [07](07-comercializacao.md)).
4. Crie um projeto Neon **novo e exclusivo** e copie a string de conexão.
5. Crie um projeto na Vercel (framework "Other", sem build) e cadastre `DATABASE_URL` e `APP_PASSWORD` em Production.
6. Publique: `npx vercel --prod` ou conectando um repositório Git.
7. Entre como `admin` com a `APP_PASSWORD`. As tabelas são criadas na primeira requisição.
8. Troque a senha, ajuste o nome, crie os usuários, envie a imagem do login e cadastre motivos e materiais.
9. Teste um acesso de cada nível e um PDF no celular.

## Publicar uma atualização

1. Crie um branch de backup no Neon.
2. Rode `npm run check` e os testes.
3. Publique uma prévia e depois a produção. Prévias só acessam o banco se tiverem sua própria `DATABASE_URL` (use um branch).
4. Confira o login e as telas. Para voltar, promova a implantação anterior na Vercel.

Alterações de estrutura: só acrescente colunas (`add column if not exists`), como o código já faz. Não renomeie nem apague colunas sem backup e plano de migração.

## Rotinas de manutenção

- **Backup:** crie branches no Neon ou faça `pg_dump` periodicamente e guarde fora do Neon. Confirme o período de retenção do seu plano; pode ser de poucas horas. Não há backup automático no sistema.
- **Logs:** painel da Vercel > Logs.
- **Contas:** desative quem saiu.
- **Dependências:** atualize com teste prévio.
- **Capacidade:** todos os lançamentos são carregados de uma vez; acompanhe o tempo de abertura.

## Solução de problemas

| Sintoma | Causa provável e ação |
|---|---|
| "Banco de dados não configurado" | Falta `DATABASE_URL` no ambiente. Cadastre e publique de novo |
| "Erro no servidor" | Veja os logs; confira a conexão e se o Neon está ativo |
| Não cria o primeiro admin | `APP_PASSWORD` ausente, login diferente de `admin` ou já há usuários |
| "Muitas tentativas" | Aguarde 15 minutos ou desbloqueie (abaixo) |
| Volta sempre para o login no local | Cookie `Secure`: use Chrome ou Firefox |
| Gráficos não carregam | Atualize a página; confira a sessão |
| PDF sem cores ou cortado | Ative "gráficos de segundo plano" e tente paisagem |
| Não exclui material | Ele tem lançamentos |

### Desbloquear uma conta (SQL no Neon)

```sql
update usuarios set falhas = 0, bloqueado_ate = null where login = 'LOGIN';
```

### Administrador esqueceu a senha

Outro administrador pode redefini-la na tela. Se não houver outro:

1. No computador, gere o hash (digite a senha nova quando pedir):
   ```bash
   read -s NOVA_SENHA; export NOVA_SENHA
   node -e "const c=require('node:crypto');const s=c.randomBytes(16).toString('hex');console.log(s+':'+c.scryptSync(process.env.NOVA_SENHA,s,32).toString('hex'))"
   unset NOVA_SENHA
   ```
2. No SQL do Neon:
   ```sql
   update usuarios set senha = 'HASH_GERADO', falhas = 0, bloqueado_ate = null where login = 'LOGIN';
   delete from sessoes where usuario_id = (select id from usuarios where login = 'LOGIN');
   ```
