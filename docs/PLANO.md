# Reserva de quadra: plano

## Decisões

| Tema | Decisão |
|------|---------|
| Reservas por cliente | Pode reservar mais de um horário |
| Horários exibidos | Hoje, a partir do momento da consulta, e amanhã (o enunciado pede amanhã) |
| Pagamento | Não há. A reserva nasce confirmada |
| Login | Fora do teste. Tabela `users` existe; o cliente informa só o nome |
| Cancelamento pelo cliente | Fora da primeira versão (premissa) |
| Horários | Calculados por quadra: abertura, fechamento e duração |
| Fuso | America/Sao_Paulo |
| Banco | Postgres da infra-base, database `embarca` |

## Arquitetura

- Monorepo: `api/` (Rails 8 em modo API), `web/` (tela) e `docs/`.
- Tela em `web/index.html` com JavaScript puro, sem build; a API libera a origem por CORS.
- Sem Redis ou job.

```
Navegador (web/)
   | JSON
Controllers -> Models (regras)
   |
Postgres (embarca)
```

## Especificação

- [Base de dados](spec/banco-de-dados.md)
- [API](spec/api.md)
- [Site](spec/site.md)

## Ordem de execução

1. Projeto Rails, variáveis de ambiente e conexão.
2. Migrations, models, seed e testes unitários.
3. Endpoints e testes de integração.
4. Tela e avisos.
5. README.

Se faltar tempo, cortar nesta ordem: atualização automática, retomada após recarregar. Não cortar: constraint de sobreposição, testes e README.
