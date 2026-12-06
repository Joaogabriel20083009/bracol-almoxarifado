# Diagramas técnicos

Representam o código e o banco desta versão. Os arquivos .mmd (Mermaid) podem ser editados em qualquer editor compatível, como mermaid.live.

## 1. Arquitetura geral

![1. Arquitetura geral](diagramas/t1-arquitetura.svg)

Fonte editável: [t1-arquitetura.mmd](diagramas/t1-arquitetura.mmd)

## 2. Fluxo de dados (DFD)

![2. Fluxo de dados (DFD)](diagramas/t2-dfd.svg)

Fonte editável: [t2-dfd.mmd](diagramas/t2-dfd.mmd)

## 3. Entidade-relacionamento

![3. Entidade-relacionamento](diagramas/t3-er.svg)

Fonte editável: [t3-er.mmd](diagramas/t3-er.mmd)

Linhas tracejadas são relações lógicas, sem chave estrangeira no banco.

## 4. Casos de uso

![4. Casos de uso](diagramas/t4-casos-de-uso.svg)

Fonte editável: [t4-casos-de-uso.mmd](diagramas/t4-casos-de-uso.mmd)

## 5a. Sequência: login

![5a. Sequência: login](diagramas/t5a-seq-login.svg)

Fonte editável: [t5a-seq-login.mmd](diagramas/t5a-seq-login.mmd)

## 5b. Sequência: lançamento

![5b. Sequência: lançamento](diagramas/t5b-seq-lancamento.svg)

Fonte editável: [t5b-seq-lancamento.mmd](diagramas/t5b-seq-lancamento.mmd)

## 5c. Sequência: consulta e PDF

![5c. Sequência: consulta e PDF](diagramas/t5c-seq-relatorio.svg)

Fonte editável: [t5c-seq-relatorio.mmd](diagramas/t5c-seq-relatorio.mmd)

## 5d. Sequência: gestão de usuário

![5d. Sequência: gestão de usuário](diagramas/t5d-seq-usuario.svg)

Fonte editável: [t5d-seq-usuario.mmd](diagramas/t5d-seq-usuario.mmd)

## 6. Componentes

![6. Componentes](diagramas/t6-componentes.svg)

Fonte editável: [t6-componentes.mmd](diagramas/t6-componentes.mmd)

A autenticação é própria (lib/auth.js), sem provedor externo. Os únicos serviços externos são a hospedagem (Vercel) e o banco (Neon).
