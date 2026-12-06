# Almoxarifado do Corte

Sistema web de controle de retrabalho e perdas de materiais. Node.js 22 + PostgreSQL (Neon) + Vercel.

## Começar

```bash
npm install
cp .env.example .env    # preencha DATABASE_URL e APP_PASSWORD
npm run dev             # http://localhost:3000
npm run check
```

Use um banco de testes, nunca o de produção.

**Atenção:** `lib/seed.js` contém dados reais e é carregado em banco vazio. Veja `docs/06-implantacao-manutencao.md` antes de instalar para outra empresa.

## Documentação

Comece por [docs/00-apresentacao.md](docs/00-apresentacao.md). Versão para leitura: `docs/Documentacao-Almoxarifado.pdf`.

## O que este pacote não contém

Senhas, credenciais e o conteúdo atual do banco (lançamentos novos, usuários, fotos e imagem do login ficam no Neon). Para backup dos dados, exporte o banco separadamente.
