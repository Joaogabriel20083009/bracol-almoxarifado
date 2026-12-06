# Documentação técnica

## Tecnologias

| Camada | Tecnologia |
|---|---|
| Frontend | HTML, CSS e JavaScript (módulos ES), sem framework e sem build |
| Backend | Node.js 22, uma função serverless (ESM) |
| Banco | PostgreSQL (Neon) |
| Dependência | `@neondatabase/serverless` ^1.0.0 (única) |
| Hospedagem | Vercel |
| Gráficos | CSS e SVG próprios |
| PDF | Impressão do navegador |

## Estrutura de arquivos

```
├─ api/index.js        entrada da API; cria o adaptador do banco
├─ lib/
│  ├─ auth.js          sessões, permissões, usuários, preferências
│  ├─ app.js           criação de tabelas, validações, dados
│  └─ seed.js          carga inicial (dados reais da empresa de origem)
├─ public/             frontend servido como arquivos estáticos
│  ├─ index.html  logo.png
│  ├─ app.js           telas, filtros, cálculos
│  ├─ graficos.js/.css gráficos do Resumo
│  ├─ conta.js/.css    login, menu, configurações, impressão, tema escuro
│  ├─ usuarios.js      gestão de usuários
│  ├─ ui.js            ícones, avatar, janelas, imagens
│  └─ style.css        estilo base
├─ scripts/            dev.mjs (servidor local), verificar.mjs (sintaxe)
├─ testes/             testes de ponta a ponta (PostgreSQL local)
├─ docs/               esta documentação
├─ vercel.json  package.json  .env.example  .gitignore
```

## Organização

- **Frontend:** página única; as abas trocam o conteúdo de `<main>`. `app.js` carrega tudo de `GET dados` e calcula no navegador.
- **Backend:** `api/index.js` > `proteger()` em `auth.js` (sessão e permissão) > `executar()` em `app.js` (validação e SQL com parâmetros).
- **Inicialização:** na primeira requisição, o backend cria tabelas e colunas que faltam (sem apagar dados) e faz a carga inicial uma única vez (marcador `carga` em `meta`). Não há ferramenta de migração separada.

## API

Todas as chamadas usam `/api?r=<rota>`, JSON, limite de corpo de 4 MB e cookie `sessao`. Erros: `{ "erro": "mensagem" }`.

| Método e rota | Acesso | Corpo / retorno |
|---|---|---|
| GET `fundo` | Público | `{imagem}` da tela de login |
| POST `login` | Público | `{login, senha}`; devolve o perfil e o cookie |
| POST `sair` | Logado | Encerra a sessão |
| GET `eu` | Logado | Perfil e preferências |
| POST `eu` | Logado | `{nome, foto, tema, fonte, aba_inicial, sem_animacao}` (parcial) |
| POST `senha` | Logado | `{atual, nova}` |
| GET `usuarios` | Admin | Lista de contas, sem senha |
| POST `usuarios` | Admin | `{id?, nome, login, senha, papel, ativo}` |
| DELETE `usuarios` | Admin | `{id}` |
| POST `config` | Admin | `{tipo:"fundo", dados}` imagem em data URL |
| GET `dados` | Logado | `{materiais, motivos, lancamentos, autores}` |
| POST `lancamento` | Admin; Operador só sem `id` | `{id?, data, codigo, qtd, motivo, depto, sessao}` |
| DELETE `lancamento` | Admin | `{id}` |
| POST `material` | Admin; Operador só código novo | `{codigo, grupo, subgrupo, descricao, custo, editando}` |
| DELETE `material` | Admin | `{codigo}` |
| POST `motivo` | Admin | `{nome, antigo?}` |
| DELETE `motivo` | Admin | `{nome}` |

Status: 400 validação, 401 sem sessão ou credencial errada, 403 sem permissão, 404, 413 grande demais, 429 bloqueio, 500, 503 banco não configurado.

## Banco de dados

Estrutura completa em [banco-de-dados/schema.sql](banco-de-dados/schema.sql). Diagrama em [03](03-diagramas-tecnicos.md).

| Tabela | Finalidade | Chave |
|---|---|---|
| `materiais` | Cadastro de materiais e custo | `codigo` |
| `motivos` | Motivos de retrabalho | `nome` |
| `lancamentos` | Registros de retrabalho e autoria | `id` |
| `usuarios` | Contas, nível, preferências, bloqueio | `id` (login único) |
| `sessoes` | Sessões ativas (hash do token) | `token` |
| `arquivos` | Imagem do login | `chave` |
| `meta` | Marcador da carga inicial | `chave` |

**Relacionamentos com chave estrangeira:** `lancamentos.codigo` > `materiais.codigo`; `sessoes.usuario_id` > `usuarios.id` (apaga em cascata). **Lógicos:** `lancamentos.motivo` (texto) e `lancamentos.criado_por` (o nome é copiado para preservar o histórico). Um banco antigo pode ter a linha `modelo` em `arquivos`, sobra da exportação Excel removida; não é usada.

## Variáveis de ambiente

| Nome | Obrigatória | Uso |
|---|---|---|
| `DATABASE_URL` (ou `POSTGRES_URL` em produção) | Sim | Conexão com o Neon. O servidor local exige `DATABASE_URL` no `.env` |
| `APP_PASSWORD` | No primeiro acesso | Senha para criar o administrador inicial |
| `PORT` | Não | Porta local (3000) |

Os valores nunca vão para o código.

## Autenticação e autorização

Autenticação própria com login e senha. Detalhes em [05 Segurança](05-seguranca.md).

## Integrações externas

Somente Vercel (hospedagem) e Neon (banco). Não há e-mail, SMS, ERP, pagamentos, analytics ou login social.

## Sobra de código conhecida

`public/graficos.js` ainda envia o cabeçalho `x-app-password`, de uma versão anterior. O servidor o ignora; pode ser removido numa próxima manutenção.
