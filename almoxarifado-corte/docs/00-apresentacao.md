# Almoxarifado do Corte: apresentação do produto

Sistema web para registrar, valorizar e analisar **retrabalho, perdas e consumo de processo** de materiais no setor de corte. Funciona no navegador do celular ou do computador, sem instalação.

Documentação referente à versão publicada em 05/12/2026 (1.0.0).

## Problemas que resolve

- Controle em planilha: um só lugar, com vários usuários.
- Valor da perda difícil de enxergar: quantidade vezes custo médio, calculado na tela.
- Falta de responsabilidade pelo registro: cada novo lançamento guarda quem registrou e quem alterou.
- Falta de controle de acesso: três níveis de usuário.
- Relatórios manuais: resumo, gráficos, relatório por material e PDF.

## O que o sistema não é

Não é um controle de estoque: **não há saldo, entradas, saídas, inventário, pedidos de compra ou fornecedores**. Ele controla lançamentos de retrabalho/perda sobre um cadastro de materiais.

## Principais recursos

- Resumo com indicadores, rankings por motivo, grupo, subgrupo, departamento e sessão, e evolução de 12 meses
- Lançamentos com prévia de valor, busca e filtro por período
- Relatório com subtotais por subgrupo e destaque acima de um limite
- Cadastro de materiais e de motivos
- PDF pela impressão do navegador
- Usuários, níveis de acesso, perfil com foto, tema claro/escuro e acessibilidade

## Índice

| Documento | Conteúdo |
|---|---|
| [01 Funcional](01-funcional.md) | Como usar cada parte |
| [02 Fluxogramas](02-fluxogramas.md) | Processos principais |
| [03 Diagramas técnicos](03-diagramas-tecnicos.md) | Arquitetura, dados, casos de uso, sequências, componentes |
| [04 Técnico](04-tecnico.md) | Tecnologias, pastas, banco, API |
| [05 Segurança](05-seguranca.md) | Permissões, validações e riscos |
| [06 Implantação e manutenção](06-implantacao-manutencao.md) | Instalação, publicação, rotinas e problemas |
| [07 Comercialização](07-comercializacao.md) | Requisitos, personalização, nova empresa |
| [08 Status e limitações](08-status.md) | Implementado, parcial e futuro |

Desenvolvido por **João Gabriel Marcelino dos Santos**.
