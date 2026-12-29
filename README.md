# Reserva de quadra

API em Rails 8 (`api/`), tela em HTML e JavaScript (`web/`) e Postgres.

## Requisitos

- Postgres 13+ rodando, com um usuário que possa criar bancos e a extensão `btree_gist`
- Docker, ou Ruby 3.3+ com Bundler
- Python 3, para servir a tela

## 1. Configurar o ambiente

```bash
cp api/.env.example api/.env
cp web/.env.example web/.env
```

Em `api/.env`, ajuste usuário, senha e porta do Postgres nas duas URLs.
Com Docker, troque também `localhost` por `host.docker.internal` nas URLs.

## 2. Gerar o banco, rodar as migrations e subir a API

Escolha uma das opções.

### Com Docker (Git Bash)

```bash
cd api

# gems, bancos (embarca e embarca_test), migrations e seed
MSYS_NO_PATHCONV=1 docker run --rm -v "$(pwd -W):/app" -v embarca_gems:/usr/local/bundle -w /app \
  ruby:3.3 bash -c "bundle install && ruby bin/rails db:create db:migrate db:seed"

# API em http://localhost:3000
MSYS_NO_PATHCONV=1 docker run -d --name embarca-api -p 127.0.0.1:3000:3000 \
  -v "$(pwd -W):/app" -v embarca_gems:/usr/local/bundle -w /app \
  ruby:3.3 bash -c "rm -f tmp/pids/server.pid && exec ruby bin/rails server -b 0.0.0.0"
```

Depois de criado o container, use `docker start embarca-api`, `docker stop embarca-api` e `docker logs -f embarca-api`.

### Com Ruby instalado

```bash
cd api
bundle install
ruby bin/rails db:create db:migrate db:seed
ruby bin/rails server
```

## 3. Definir a senha do usuário demo

O seed cria o usuário `demo` sem senha. Para entrar na tela, defina uma (troque `SUA_SENHA`).

Com Docker, dentro de `api/`:

```bash
MSYS_NO_PATHCONV=1 docker run --rm -v "$(pwd -W):/app" -v embarca_gems:/usr/local/bundle -w /app \
  ruby:3.3 ruby bin/rails runner 'User.find_by!(login: "demo").update!(password: "SUA_SENHA")'
```

Com Ruby instalado:

```bash
ruby bin/rails runner 'User.find_by!(login: "demo").update!(password: "SUA_SENHA")'
```

## 4. Subir a tela

Em outro terminal, na raiz do projeto:

```bash
cd web
python -m http.server 5173
```

Acesse `http://localhost:5173`.

## Novas migrations

Para aplicar migrations em um banco já criado, rode `ruby bin/rails db:migrate` (com Docker, use o primeiro comando do passo 2).

## Testes

Os testes usam o banco `embarca_test` e apagam os dados dele.

```bash
# com Ruby instalado
ruby bin/rails test

# com Docker
MSYS_NO_PATHCONV=1 docker run --rm -v "$(pwd -W):/app" -v embarca_gems:/usr/local/bundle -w /app ruby:3.3 ruby bin/rails test
```
