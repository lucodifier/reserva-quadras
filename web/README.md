# Site (frontend)

Tela em HTML, CSS e JavaScript puro, conforme `../docs/spec/site.md`.

## Configuração da URL da API

Copie `.env.example` para `.env` em `web/` e ajuste `API_URL` (padrão: `http://localhost:3000`):

```env
API_URL=http://localhost:3000
```

O arquivo `web/.env` é ignorado pelo Git; `web/.env.example` é versionado.

## Como rodar em `http://localhost:5173`

A partir da pasta `web/`:

```bash
python -m http.server 5173
```

Ou com Node (garantindo servir `.env`):

```bash
npx --yes http-server -p 5173 --dotfiles
```
