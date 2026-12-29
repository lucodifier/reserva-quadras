# Especificação: site

Uma página, `web/index.html`, servida em `http://localhost:5173`, HTML, CSS e JavaScript puro. Responsiva, textos em português.

Status: Realizada

## Elementos

1. Título.
2. Filtro **Quadra** (`select`), com **Todos** selecionado ao entrar; opções vindas de `GET /api/quadras`.
3. Seletor **Amanhã** (padrão) / **Hoje**.
4. Lista de quadras, cada uma com nome, tipo, tamanho e sua grade de horários (`08:00 - 09:00`).
5. Área de checkout (reserva), aberta ao escolher um horário livre:
   - se o usuário **não estiver logado**: formulário com **login** e **senha** para autenticação via `POST /api/login`;
   - se o usuário **estiver logado**: resumo da reserva exibindo o **nome do usuário**, quadra, data e horário escolhidos, com botão para confirmar a reserva.
6. "Minhas reservas".

## Estados do horário

| Situação | Texto | Clicável |
|----------|-------|----------|
| livre | Livre | sim |
| reservado | Reservado | não |

O texto acompanha a cor. Hoje sem horários restantes: "Não há mais horários hoje".

## Fluxo

1. Ao entrar, sem nenhum clique, lista todas as quadras e seus horários. Trocar o filtro ou a data recarrega a lista e mantém a escolha nas atualizações automáticas.
2. Cliente escolhe um horário livre para abrir o checkout (reserva).
3. Se o usuário **não estiver logado**, o checkout solicita **login** e **senha** e chama `POST /api/login` (botão desabilitado durante o envio):
   - 200: armazena o usuário logado (`usuario_id` e `nome`), passa a exibir o **nome do usuário** nos dados do checkout (reserva) e habilita a confirmação da reserva;
   - 401: exibe "Login ou senha inválidos" junto ao formulário.
4. Com o usuário logado, os dados do checkout exibem o **nome do usuário** e o resumo do horário escolhido; ao enviar, chama `POST /api/reservas` com o `usuario_id` (botão desabilitado durante o envio).
5. 201: a reserva já está confirmada e entra em "Minhas reservas".
6. 409: "Este horário acabou de ser reservado" e recarrega a lista.

## Sessão e atualização

- Os dados do usuário logado (`usuario_id` e `nome`) ficam no `localStorage` para manter a sessão e reaproveitar nas próximas reservas sem pedir login novamente.
- Os `token` ficam no `localStorage`; ao recarregar, consultar `GET /api/reservas/:token`.
- Grade atualizada a cada 10 s e quando a aba volta ao foco.

## Erros e acessibilidade

- Falha de rede: mensagem com "Tentar novamente".
- Login ou senha vazios: mensagem junto ao campo; credenciais inválidas (401): mensagem junto ao formulário.
- Avisos em região `aria-live`; horários são `button`.
- Inserir o nome do usuário na tela com `textContent`, nunca `innerHTML`.

## Aceite

- Ao abrir a tela, "Todos" está selecionado e todas as quadras aparecem com horários.
- Selecionar uma quadra mostra só ela.
- Ao escolher um horário sem estar logado, solicita login e senha via `POST /api/login`.
- Após o login, exibe o nome do usuário nos dados do checkout (reserva) e permite concluir a reserva; reservas seguintes reaproveitam o usuário logado.
- Duas abas no mesmo horário: só uma consegue.
- Após reservar, o horário aparece como "Reservado".
