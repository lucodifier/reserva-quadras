# Reserva de quadra

- `api/`: Rails 8 + Postgres
- `web/`: tela do cliente (a implementar)
- `docs/`: plano e especificação

## Rodar a API

Requisitos: Ruby 3.3+, Bundler e Postgres 13+ com o database `embarca`.

1. Em `api/.env`, ajuste usuário, senha e porta (modelo em `.env.example`).
2. No terminal, em `api/`:

```
bundle install
ruby bin/rails db:migrate
ruby bin/rails db:seed
ruby bin/rails server
```

O usuário do banco precisa poder criar a extensão `btree_gist`.

## Testes

Crie o database `embarca_test` (os testes apagam os dados) e rode:

```
ruby bin/rails test
```

## Endpoints

| Método e rota | Uso |
|---------------|-----|
| `POST /api/login` | `login`, `senha` |
| `GET /api/quadras` | lista as quadras |
| `GET /api/horarios?data=AAAA-MM-DD&quadra_id=` | horários do dia (hoje ou amanhã) |
| `POST /api/reservas` | `quadra_id`, `data`, `inicio`, `nome` ou `usuario_id` |
| `GET /api/reservas/:token` | situação da reserva |
