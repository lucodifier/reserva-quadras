# Especificação: API

Rails 8 (`--api`), JSON, fuso `America/Sao_Paulo`.

Status: Realizada

## Variáveis de ambiente

| Variável | Exemplo |
|----------|---------|
| `DB_URL` | `postgres://postgres:SENHA@localhost:5432/embarca` |
| `DB_TEST_URL` | `postgres://postgres:SENHA@localhost:5432/embarca_test` |
| `APP_TIME_ZONE` | `America/Sao_Paulo` |
| `RAILS_MAX_THREADS` | `5` |

Valores em `.env` (gem `dotenv-rails`), fora do Git; versionar `.env.example`. Em `database.yml`, usar `url: <%= ENV["DB_URL"] %>` e `DB_TEST_URL` no ambiente de teste. Não usar `DATABASE_URL`.

## Endpoints

| Necessidade | Rota |
|-------------|------|
| Lista de quadras | `GET /api/quadras` |
| Horários de todas as quadras no dia | `GET /api/horarios?data=` |
| Login do usuário | `POST /api/login` |
| Reservar por usuário | `POST /api/reservas` |

### GET /api/quadras
Lista as quadras ativas, ordenadas por nome. Alimenta o filtro do site.

```json
[ { "id": 1, "nome": "Quadra 1", "descricao": "...", "tamanho": "20x40 m", "tipo": "society" } ]
```

### GET /api/horarios?data=AAAA-MM-DD&quadra_id=1
Horários agrupados por quadra, em uma só chamada.

- `quadra_id` opcional: sem ele, retorna todas as quadras ativas.
- `data` aceita hoje ou amanhã (padrão: amanhã).

```json
{ "data": "2026-12-30", "server_now": "2026-12-29T11:36:00-03:00",
  "quadras": [ { "id": 1, "nome": "Quadra 1",
                 "horarios": [ { "inicio": "08:00", "fim": "09:00", "situacao": "livre" } ] } ] }
```

- `situacao`: `livre`, `reservado`.
- Para hoje, só horários que começam depois de agora.
- Horários gerados a partir de `abre_as`, `fecha_as` e `duracao_minutos`.
- Ocupado se houver reserva ativa que se sobreponha ao intervalo.
- Carregar quadras e reservas sem consultas N+1.

### POST /api/login
Autentica um usuário já cadastrado no banco (`users`) por `login` e `senha`.

Corpo: `{ "login": "demo", "senha": "..." }`

200: `{ "usuario_id": 1, "nome": "Cliente Demo", "login": "demo" }`

- Busca o usuário pelo `login` na tabela `users` e valida a `senha` contra `password_digest` (`has_secure_password` / bcrypt).
- Se `login` ou `senha` estiverem vazios, responde 422 (`dados_invalidos`).
- Se o usuário não existir ou a senha não conferir, responde 401 (`credenciais_invalidas`) com mensagem genérica, sem indicar se o login existe.

### POST /api/reservas
Corpo: `{ "quadra_id": 1, "data": "2026-12-30", "inicio": "08:00", "usuario_id": 1 }`

**Usuário:** toda reserva pertence a um `users` autenticado via `POST /api/login`. Enviar o `usuario_id` retornado no login. Um `usuario_id` ausente responde 422 e um `usuario_id` inexistente responde 404.

201: `{ "token", "usuario_id", "usuario_nome", "quadra_id", "data", "inicio", "fim", "status": "confirmada" }`

A reserva nasce confirmada: não há pagamento nem prazo.

### GET /api/reservas/:token
Mesmo formato, com o status `confirmada` ou `cancelada`.

## Erros

Formato: `{ "erro": "codigo", "mensagem": "texto" }`

| HTTP | Código | Quando |
|------|--------|--------|
| 401 | `credenciais_invalidas` | login inexistente ou senha incorreta |
| 404 | `nao_encontrado` | quadra, usuário ou token inexistente |
| 409 | `horario_ocupado` | já há reserva ativa |
| 422 | `dados_invalidos` | login ou senha vazios, `usuario_id` ausente, data fora de hoje/amanhã, horário passado ou fora da grade, quadra inativa |

## Regras

**Login:**
1. validar presença de `login` e `senha` (422 se vazios);
2. buscar o registro em `users` por `login` e verificar a senha via `authenticate` (`bcrypt` / `password_digest`);
3. retornar 401 (`credenciais_invalidas`) se não encontrado ou se a senha for inválida;
4. retornar 200 com `usuario_id`, `nome` e `login`.

**Criar reserva**, em uma transação:
1. validar quadra, data, `inicio` (deve estar na grade) e `usuario_id`; `fim` é calculado no servidor;
2. buscar o user por `usuario_id` (404 se inexistente) e criar a reserva `confirmada`.

A violação da constraint de sobreposição (`PG::ExclusionViolation`), tratada fora da transação, vira 409.

**Ocupado:** reserva `confirmada`.

## Testes (Minitest)

**Unitários:** nome obrigatório; autenticação por `login` e senha (`has_secure_password`); grade de 60 e de 90 minutos; início fora da grade; sobreposição; status inválido; reserva nasce confirmada; filtro de horários passados.

**Integração:**
- `POST /api/login` com credenciais válidas retorna 200 com `usuario_id`, `nome` e `login`;
- `POST /api/login` com login inexistente ou senha incorreta retorna 401;
- `POST /api/login` com login ou senha vazios retorna 422;
- listagem de quadras só com as ativas;
- horários sem `quadra_id` trazem todas as quadras; com ele, só a escolhida;
- amanhã com 14 horários por quadra; hoje só os futuros;
- reserva 201 com `usuario_id` autenticado, 404 com `usuario_id` inexistente e segunda no mesmo horário 409;
- o mesmo `usuario_id` reserva dois horários;
- a reserva nasce confirmada e continua ocupando o horário;
- duas threads no mesmo horário: uma vence (`use_transactional_tests = false`).

Usar `travel_to` para o tempo.
