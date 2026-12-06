# Status das funcionalidades

## Implementado

- Login, logout, sessão de 12 h, bloqueio por tentativas
- Três níveis de acesso conferidos no servidor
- Gestão de usuários
- Perfil, foto, tema, tamanho de fonte, redução de animações, tela inicial, troca de senha
- Cadastro de materiais e motivos
- Lançamentos com autoria e último editor
- Resumo, gráficos e relatório com alerta
- PDF pela impressão do navegador
- Imagem do login configurável

## Parcialmente implementado

| Item | O que falta |
|---|---|
| Autoria | Registros anteriores ao recurso ficam "Não registrado" |
| Auditoria | Só criador e último editor; sem histórico nem registro de exclusões |
| PDF | Depende do navegador; não há arquivo gerado pelo servidor |
| Celular | Layout adaptado, mas sem teste documentado em aparelhos físicos |
| Testes | Ponta a ponta em ambiente local; sem testes unitários ou integração contínua |
| Personalização | Marca fixa no código, exceto a imagem do login |
| Backup | Depende dos recursos do Neon e de rotina manual |
| Região do servidor | `vercel.json` pede `gru1`, mas a implantação atual informou `iad1` |

## Removido

- Exportação para Excel (a pedido do cliente).

## Melhorias futuras (não existem hoje)

- Recuperação de senha e autenticação em dois fatores
- Histórico de auditoria e lixeira
- Custo histórico gravado em cada lançamento
- Cadastro de departamentos e sessões
- Importação de planilhas
- Paginação e consultas agregadas no servidor
- Multiempresa e configuração de marca pela tela
- Backup automático e monitoramento
- Controle de estoque (saldo, entradas e saídas)
- Funcionamento offline
