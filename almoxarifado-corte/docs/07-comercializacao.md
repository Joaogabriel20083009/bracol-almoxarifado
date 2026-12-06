# Informações para comercialização

## Perfis atendidos

Gestão (administrador), quem registra no setor (operador) e quem só acompanha (usuário comum). Indicado para setores que medem retrabalho ou perda de material com custo unitário, como corte de couro e outros materiais.

## Requisitos mínimos

**Usuário:** internet e navegador atualizado (Chrome ou Edge 105+, Safari 15.4+, Firefox 121+). Versões mínimas estimadas pelos recursos usados no código; não testadas uma a uma.

**Infraestrutura:** projeto na Vercel (ou adaptação para outro host Node 22), banco Neon (outro PostgreSQL exige trocar o adaptador em `api/index.js`) e, se desejado, domínio próprio. Não há servidor a manter.

**Planos:** o plano gratuito Hobby da Vercel é restrito a uso não comercial; uso em empresa ou venda exige plano pago (Pro ou Enterprise). Confira as [regras da Vercel](https://vercel.com/docs/limits/fair-use-guidelines) e os limites do plano do Neon antes de vender.

## Modelo de entrega

Hoje é **uma instalação por empresa** (um projeto Vercel e um banco para cada). Não há multiempresa, assinatura, cobrança ou cadastro público.

## Personalização por empresa

| Item | Como |
|---|---|
| Imagem de fundo do login | Pela tela (administrador) |
| Logotipo | Trocar `public/logo.png` |
| Nome da empresa e do setor, título | `public/index.html` e cabeçalho do PDF em `public/conta.js` |
| Nome do primeiro administrador | `lib/auth.js` |
| Cores | `--verm` e `--verm-esc` em `public/style.css`; `#ea0029` em `graficos.js`, `style.css` e `conta.css` |
| Rodapé de autoria | `public/index.html` (conforme contrato) |
| Dados iniciais | `lib/seed.js` |

## Implantação

Siga [06](06-implantacao-manutencao.md). Colete antes: logotipo, cores, lista de materiais com custos, motivos, pessoas e níveis. **Não há importação de planilha pela tela**: cargas grandes são feitas por `seed.js` (antes da primeira execução) ou SQL.

## Suporte: pontos de atenção

- Definir quem faz backup e testar a restauração.
- Acompanhar custos e limites de Vercel e Neon.
- Atualizar o custo médio muda o valor de períodos passados: explicar ao cliente.
- Cada cliente tem sua cópia: correções precisam ser aplicadas em todas. Um repositório Git é recomendado.
- Definir em contrato propriedade do código, licença, suporte e tratamento de dados. O projeto não inclui arquivo de licença.

## Antes de apresentar a outra empresa

Use uma instalação de demonstração **sem dados reais** e entregue esta documentação sem `lib/seed.js` original. Veja as [limitações](08-status.md).
