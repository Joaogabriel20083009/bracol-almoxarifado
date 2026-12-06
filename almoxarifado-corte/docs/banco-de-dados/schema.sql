-- Estrutura do banco (PostgreSQL/Neon) - Almoxarifado do Corte
-- A aplicação cria tudo isto sozinha na primeira requisição (lib/app.js e lib/auth.js).
-- Este arquivo é referência e apoio para auditoria ou criação manual.
-- Contém somente a estrutura, nenhum dado.

create table if not exists meta (
  chave text primary key                      -- 'carga' = carga inicial já feita
);

create table if not exists materiais (
  codigo     bigint primary key,
  grupo      int not null,
  subgrupo   int not null,
  descricao  text not null,
  custo      numeric(14,4) not null check (custo >= 0)
);

create table if not exists motivos (
  nome text primary key
);

create table if not exists lancamentos (
  id                serial primary key,
  data              date not null,
  codigo            bigint not null references materiais(codigo),
  qtd               numeric(14,5) not null check (qtd > 0),
  motivo            text,                      -- texto; sem chave estrangeira
  depto             int,
  sessao            int,
  criado_em         timestamptz not null default now(),
  criado_por        int,                       -- id do usuário; sem chave estrangeira
  criado_por_nome   text,                      -- nome no momento do registro
  alterado_por_nome text,
  alterado_em       timestamptz
);

create table if not exists usuarios (
  id            serial primary key,
  nome          text not null,
  login         text not null unique,
  senha         text not null,                 -- "sal:hash" (scrypt)
  papel         text not null check (papel in ('admin','operador','leitor')),
  ativo         boolean not null default true,
  foto          text,                          -- data URL
  tema          text not null default 'claro',
  fonte         int not null default 100,
  falhas        int not null default 0,
  bloqueado_ate timestamptz,
  aba_inicial   text not null default 'resumo',
  sem_animacao  boolean not null default false
);

create table if not exists sessoes (
  token      text primary key,                 -- SHA-256 do token do cookie
  usuario_id int not null references usuarios(id) on delete cascade,
  expira     timestamptz not null
);

create table if not exists arquivos (
  chave text primary key,                      -- 'fundo' = imagem da tela de login
  dados text not null
);
