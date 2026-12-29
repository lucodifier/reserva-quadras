# API (backend)

API em Rails 8 com Postgres. Os comandos abaixo são executados dentro de `api/`.

## Configuração

Copie `.env.example` para `.env` e ajuste usuário, senha e porta do Postgres em `DB_URL` e `DB_TEST_URL`.
Com Docker, use `host.docker.internal` no lugar de `localhost`.

O arquivo `.env` é ignorado pelo Git; `.env.example` é versionado.

O usuário do banco precisa poder criar bancos e a extensão `btree_gist`.

## Como rodar em `http://localhost:3000`

### Com Docker (Git Bash)

```bash
# gems, bancos (embarca e embarca_test), migrations e seed
MSYS_NO_PATHCONV=1 docker run --rm -v "$(pwd -W):/app" -v embarca_gems:/usr/local/bundle -w /app \
  ruby:3.3 bash -c "bundle install && ruby bin/rails db:create db:migrate db:seed"

# servidor
MSYS_NO_PATHCONV=1 docker run -d --name embarca-api -p 127.0.0.1:3000:3000 \
  -v "$(pwd -W):/app" -v embarca_gems:/usr/local/bundle -w /app \
  ruby:3.3 bash -c "rm -f tmp/pids/server.pid && exec ruby bin/rails server -b 0.0.0.0"
```

Depois de criado o container:

```bash
docker start embarca-api     # subir
docker restart embarca-api   # reiniciar
docker stop embarca-api      # parar
docker logs -f embarca-api   # ver os logs
```

### Com Ruby 3.3+ instalado

```bash
bundle install
ruby bin/rails db:create db:migrate db:seed
ruby bin/rails server
```

## Comandos Rails com Docker

Para os comandos das próximas seções, quem usa Docker deve antes criar este atalho no terminal:

```bash
rails_docker() {
  MSYS_NO_PATHCONV=1 docker run --rm -v "$(pwd -W):/app" -v embarca_gems:/usr/local/bundle -w /app \
    ruby:3.3 ruby bin/rails "$@"
}
```

Depois troque `ruby bin/rails` por `rails_docker`.

## Senha do usuário demo

O seed cria o usuário `demo` sem senha. Para entrar na tela, defina uma (troque `SUA_SENHA`):

```bash
ruby bin/rails runner 'User.find_by!(login: "demo").update!(password: "SUA_SENHA")'
```

## Migrations

```bash
ruby bin/rails db:migrate          # aplica as pendentes
ruby bin/rails db:migrate:status   # mostra a situação de cada uma
ruby bin/rails db:rollback         # desfaz a última
```

## Testes

Usam o banco `embarca_test` e apagam os dados dele.

```bash
ruby bin/rails test
```
