# Especificação: base de dados

Postgres 13 ou superior. Database `embarca` (testes: `embarca_test`, pois a suíte limpa o banco).

Status: Realizada

## Relacionamentos

`quadras 1:N reservas N:1 users`

Não há tabela de horários: eles são calculados a partir da configuração da quadra.

Todas as tabelas têm `id`, `created_at` e `updated_at`. Todas as colunas são obrigatórias, salvo indicação.

## quadras

| Coluna | Tipo | Regra |
|--------|------|-------|
| nome | string | único |
| descricao | text | opcional |
| tamanho | string | ex.: `20x40 m` |
| tipo | string | ex.: `society`, `futsal` |
| status | string | `ativa` (padrão), `inativa` |
| abre_as | time | padrão 08:00 |
| fecha_as | time | padrão 22:00, maior que `abre_as` |
| duracao_minutos | integer | padrão 60, maior que zero |

## users

| Coluna | Tipo | Regra |
|--------|------|-------|
| nome | string | até 80 caracteres |
| login | string | opcional, único |
| password_digest | string | opcional; `has_secure_password` (bcrypt), nunca em texto |

Sem login no teste: a primeira reserva cria o user só com o nome; as seguintes reutilizam o `usuario_id`.

## reservas

| Coluna | Tipo | Regra |
|--------|------|-------|
| user_id | FK users | |
| quadra_id | FK quadras | |
| data | date | dia do jogo |
| inicio | time | hora local |
| fim | time | hora local, maior que `inicio` |
| status | string | `confirmada` (padrão), `cancelada` |
| token | uuid | único, padrão `gen_random_uuid()` |

`fim` é gravado para que a reserva não mude se a duração da quadra mudar.

## Sem sobreposição

Garante um cliente por intervalo, mesmo com durações diferentes:

```ruby
enable_extension "btree_gist"

execute <<~SQL
  ALTER TABLE reservas ADD CONSTRAINT reservas_sem_sobreposicao
  EXCLUDE USING gist (
    quadra_id WITH =,
    tsrange(data + inicio, data + fim) WITH &&
  ) WHERE (status = 'confirmada')
SQL
```

- `tsrange` é `[inicio, fim)`: 09:00 pode começar quando outra reserva termina às 09:00.
- Violação gera `ActiveRecord::StatementInvalid` com causa `PG::ExclusionViolation`; tratar como 409.
- A extensão exige permissão de criação no database.
- O `schema.rb` pode não registrar a constraint em todas as versões do Rails: usar `config.active_record.schema_format = :sql`.

## Geração dos horários

A partir de `abre_as`, somar `duracao_minutos` enquanto o fim for menor ou igual a `fecha_as`. A sobra é descartada.

| Duração | Horários | Quantidade |
|---------|----------|------------|
| 60 | 08:00-09:00 até 21:00-22:00 | 14 |
| 90 | 08:00-09:30 até 20:00-21:30 | 9 |

Fora do escopo: reserva com duração estendida e bloqueio de horário específico (futura tabela `bloqueios`).

## Migrations

1. `create_quadras`
2. `create_users`
3. `create_reservas` (com a extensão e a constraint)
4. `remove_pagamento_das_reservas`

Regras de status e intervalos validadas por check constraint e no model.

## Seed (idempotente, com `find_or_create_by!`)

| Tabela | Dados |
|--------|-------|
| quadras | Quadra 1 (`20x40 m`, `society`) e Quadra 2 (`18x30 m`, `futsal`), ativas, 08:00 às 22:00, 60 min |
| users | "Cliente Demo", login `demo`, sem senha |
| reservas | uma `confirmada` para amanhã, 18:00-19:00, na Quadra 1 |
