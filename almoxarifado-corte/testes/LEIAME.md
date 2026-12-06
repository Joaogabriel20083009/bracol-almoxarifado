# Testes de ponta a ponta

Cobrem login, os três níveis, perfil e preferências, troca de senha, autoria dos
lançamentos, permissões no servidor, motivos, materiais, listagem longa e PDF.

Requisitos: Node 22, PostgreSQL local (com `psql` no PATH), Python 3 com
`playwright` e `pillow` (`pip install playwright pillow && playwright install chromium`).

Use sempre um banco **vazio e descartável** (os testes criam usuários e lançamentos falsos).

```bash
dropdb --if-exists bracol_teste && createdb bracol_teste
cd testes
node servidor.mjs &      # porta 3123; usa PGHOST, PGPORT, PGUSER se definidos
python3 e2e.py           # imagens e PDF vão para testes/saida/
```

O último resultado esperado é `FALHAS: []`. Nunca aponte estes testes para o banco de produção.
