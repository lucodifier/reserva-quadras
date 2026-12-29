(() => {
  "use strict";

  const DEFAULT_API_BASE = "http://localhost:3000";
  const STORAGE_USUARIO = "embarca_usuario";
  const STORAGE_RESERVAS = "embarca_reservas";
  const POLL_MS = 10000;

  let apiBase = window.API_URL || DEFAULT_API_BASE;

  const SITUACAO_TEXTO = {
    livre: "Livre",
    reservado: "Reservado",
  };

  const STATUS_TEXTO = {
    confirmada: "Confirmada",
    cancelada: "Cancelada",
  };

  const state = {
    quadrasCatalogo: [],
    quadrasPorId: new Map(),
    filtroQuadraId: "",
    dataSelecionada: "",
    datasServidor: { hoje: null, amanha: null },
    ultimaGrade: null,
    selecao: null,
    usuario: carregarUsuario(),
    reservas: new Map(),
    modalReservasAberto: false,
    carregandoInicial: true,
    pollTimer: null,
  };

  const el = {
    usuarioBarra: document.getElementById("usuario-barra"),
    usuarioBarraNome: document.getElementById("usuario-barra-nome"),
    btnMinhasReservas: document.getElementById("btn-minhas-reservas"),
    badgeReservas: document.getElementById("badge-reservas"),
    btnSair: document.getElementById("btn-sair"),
    filtroQuadra: document.getElementById("filtro-quadra"),
    filtroData: document.getElementById("filtro-data"),
    avisos: document.getElementById("avisos"),
    conteudoPrincipal: document.getElementById("conteudo-principal"),
    dataExibida: document.getElementById("data-exibida"),
    erroRede: document.getElementById("erro-rede"),
    erroRedeMsg: document.getElementById("erro-rede-msg"),
    btnTentarNovamente: document.getElementById("btn-tentar-novamente"),
    carregando: document.getElementById("carregando"),
    listaQuadras: document.getElementById("lista-quadras"),
    colunaCheckout: document.getElementById("coluna-checkout"),
    checkout: document.getElementById("checkout"),
    btnFecharCheckout: document.getElementById("btn-fechar-checkout"),
    checkoutQuadra: document.getElementById("checkout-quadra"),
    checkoutData: document.getElementById("checkout-data"),
    checkoutHorario: document.getElementById("checkout-horario"),
    checkoutUsuarioLinha: document.getElementById("checkout-usuario-linha"),
    checkoutUsuarioNome: document.getElementById("checkout-usuario-nome"),
    formLogin: document.getElementById("form-login"),
    inputLogin: document.getElementById("input-login"),
    inputSenha: document.getElementById("input-senha"),
    erroLogin: document.getElementById("erro-login"),
    erroSenha: document.getElementById("erro-senha"),
    erroFormLogin: document.getElementById("erro-form-login"),
    btnEntrar: document.getElementById("btn-entrar"),
    formReserva: document.getElementById("form-reserva"),
    erroFormReserva: document.getElementById("erro-form-reserva"),
    btnConfirmarReserva: document.getElementById("btn-confirmar-reserva"),
    modalReservas: document.getElementById("modal-reservas"),
    btnFecharReservas: document.getElementById("btn-fechar-reservas"),
    reservasVazio: document.getElementById("reservas-vazio"),
    listaReservas: document.getElementById("lista-reservas"),
  };

  // --- Armazenamento local ---

  function carregarUsuario() {
    try {
      const raw = localStorage.getItem(STORAGE_USUARIO);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.usuario_id && parsed.nome) return parsed;
    } catch (_) {
      // ignora JSON inválido
    }
    return null;
  }

  function salvarUsuario(usuario) {
    state.usuario = usuario;
    if (usuario) {
      localStorage.setItem(STORAGE_USUARIO, JSON.stringify(usuario));
    } else {
      localStorage.removeItem(STORAGE_USUARIO);
      fecharModalReservas();
    }
    renderizarUsuarioBarra();
    renderizarCheckout();
    renderizarReservas();
  }

  function carregarTokensSalvos() {
    try {
      const raw = localStorage.getItem(STORAGE_RESERVAS);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function salvarTokens() {
    const lista = Array.from(state.reservas.values()).map((r) => ({
      token: r.token,
      quadra_nome: r.quadra_nome || "",
      usuario_nome: r.usuario_nome || "",
    }));
    localStorage.setItem(STORAGE_RESERVAS, JSON.stringify(lista));
  }

  // --- Utilitários de data e texto ---

  function somarDiasIso(iso, dias) {
    const [ano, mes, dia] = iso.split("-").map(Number);
    const dt = new Date(Date.UTC(ano, mes - 1, dia + dias));
    return dt.toISOString().slice(0, 10);
  }

  function formatarDataBR(iso) {
    if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso || "";
    const [ano, mes, dia] = iso.split("-");
    return `${dia}/${mes}/${ano}`;
  }

  function obterNomeQuadra(quadraId, fallback) {
    const q = state.quadrasPorId.get(Number(quadraId));
    if (q && q.nome) return q.nome;
    return fallback || `Quadra ${quadraId}`;
  }

  function reservasDoUsuarioAtual() {
    if (!state.usuario) return [];
    return Array.from(state.reservas.values())
      .filter((r) => Number(r.usuario_id) === Number(state.usuario.usuario_id))
      .reverse();
  }

  // --- Configuração (.env) ---

  function normalizarUrlBase(url) {
    return String(url || "").trim().replace(/\/+$/, "");
  }

  function parsearEnv(texto) {
    const vars = {};
    String(texto || "")
      .split(/\r?\n/)
      .forEach((linha) => {
        const limpa = linha.trim();
        if (!limpa || limpa.startsWith("#")) return;
        const idx = limpa.indexOf("=");
        if (idx <= 0) return;
        const chave = limpa.slice(0, idx).trim();
        let valor = limpa.slice(idx + 1).trim();
        if (
          (valor.startsWith('"') && valor.endsWith('"')) ||
          (valor.startsWith("'") && valor.endsWith("'"))
        ) {
          valor = valor.slice(1, -1);
        }
        vars[chave] = valor;
      });
    return vars;
  }

  async function carregarEnv() {
    if (window.API_URL) {
      apiBase = normalizarUrlBase(window.API_URL) || DEFAULT_API_BASE;
      return;
    }

    try {
      const res = await fetch("./.env", { cache: "no-store" });
      if (!res.ok) return;
      const texto = await res.text();
      const env = parsearEnv(texto);
      if (env.API_URL) {
        apiBase = normalizarUrlBase(env.API_URL) || DEFAULT_API_BASE;
      }
    } catch (_) {
      // mantém fallback padrão se .env não estiver disponível
    }
  }

  // --- Requisições HTTP ---

  async function apiFetch(caminho, opcoes = {}) {
    const res = await fetch(`${apiBase}${caminho}`, {
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        ...(opcoes.headers || {}),
      },
      ...opcoes,
    });

    let body = null;
    try {
      body = await res.json();
    } catch (_) {
      body = null;
    }

    return { ok: res.ok, status: res.status, body };
  }

  // --- Avisos (aria-live) ---

  function mostrarAviso(mensagem, tipo = "info") {
    const box = document.createElement("div");
    box.className = `aviso ${tipo}`;
    box.setAttribute("role", tipo === "erro" ? "alert" : "status");

    const texto = document.createElement("span");
    texto.textContent = mensagem;
    box.appendChild(texto);

    const acoes = document.createElement("div");
    acoes.className = "aviso-acoes";

    const btnFechar = document.createElement("button");
    btnFechar.type = "button";
    btnFechar.className = "btn-fechar";
    btnFechar.setAttribute("aria-label", "Fechar aviso");
    btnFechar.textContent = "×";
    btnFechar.addEventListener("click", () => box.remove());
    acoes.appendChild(btnFechar);

    box.appendChild(acoes);
    el.avisos.prepend(box);
  }

  // --- Carregamento de quadras e horários ---

  async function carregarQuadras() {
    const { ok, body } = await apiFetch("/api/quadras");
    if (!ok || !Array.isArray(body)) {
      throw new Error("Falha ao listar quadras");
    }

    state.quadrasCatalogo = body;
    state.quadrasPorId.clear();
    body.forEach((q) => state.quadrasPorId.set(Number(q.id), q));

    const valorAtual = state.filtroQuadraId;
    el.filtroQuadra.textContent = "";

    const optTodos = document.createElement("option");
    optTodos.value = "";
    optTodos.textContent = "Todos";
    el.filtroQuadra.appendChild(optTodos);

    body.forEach((q) => {
      const opt = document.createElement("option");
      opt.value = String(q.id);
      opt.textContent = q.nome;
      el.filtroQuadra.appendChild(opt);
    });

    el.filtroQuadra.value = valorAtual;
  }

  async function carregarHorarios({ silencioso = false } = {}) {
    if (!silencioso && state.carregandoInicial) {
      el.carregando.hidden = false;
    }

    const params = new URLSearchParams();
    if (state.dataSelecionada) params.set("data", state.dataSelecionada);
    if (state.filtroQuadraId) params.set("quadra_id", state.filtroQuadraId);

    const query = params.toString() ? `?${params.toString()}` : "";

    try {
      const { ok, body } = await apiFetch(`/api/horarios${query}`);
      if (!ok || !body) {
        const msg =
          (body && body.mensagem) ||
          "Não foi possível carregar os horários. Verifique sua conexão e tente novamente.";
        state.carregandoInicial = false;
        el.carregando.hidden = true;
        el.erroRedeMsg.textContent = msg;
        el.erroRede.hidden = false;
        return;
      }

      if (body.server_now) {
        const hojeServidor = body.server_now.slice(0, 10);
        const amanhaServidor = somarDiasIso(hojeServidor, 1);
        state.datasServidor.hoje = hojeServidor;
        state.datasServidor.amanha = amanhaServidor;
        el.filtroData.min = hojeServidor;
        el.filtroData.max = amanhaServidor;
      }

      if (body.data) {
        state.dataSelecionada = body.data;
        el.filtroData.value = body.data;
      }

      state.ultimaGrade = body;
      state.carregandoInicial = false;
      el.carregando.hidden = true;
      el.erroRede.hidden = true;

      renderizarGrade(body);
    } catch (_) {
      state.carregandoInicial = false;
      el.carregando.hidden = true;
      el.erroRedeMsg.textContent =
        "Não foi possível carregar os horários. Verifique sua conexão e tente novamente.";
      el.erroRede.hidden = false;
    }
  }

  function renderizarGrade(dados) {
    el.dataExibida.textContent = dados.data ? formatarDataBR(dados.data) : "";
    el.listaQuadras.textContent = "";

    const quadras = Array.isArray(dados.quadras) ? dados.quadras : [];
    if (quadras.length === 0) {
      const vazio = document.createElement("div");
      vazio.className = "estado-vazio";
      vazio.textContent = "Nenhuma quadra disponível.";
      el.listaQuadras.appendChild(vazio);
      return;
    }

    const ehHoje =
      Boolean(state.datasServidor.hoje) && dados.data === state.datasServidor.hoje;

    quadras.forEach((quadra) => {
      if (!state.quadrasPorId.has(Number(quadra.id))) {
        state.quadrasPorId.set(Number(quadra.id), quadra);
      }

      const card = document.createElement("article");
      card.className = "quadra-card";

      const topo = document.createElement("div");
      topo.className = "quadra-topo";

      const titulo = document.createElement("h3");
      titulo.textContent = quadra.nome;
      topo.appendChild(titulo);

      const meta = document.createElement("div");
      meta.className = "quadra-meta";

      const infoCatalogo = state.quadrasPorId.get(Number(quadra.id)) || quadra;
      const tipo = quadra.tipo || infoCatalogo.tipo;
      const tamanho = quadra.tamanho || infoCatalogo.tamanho;

      if (tipo) {
        const tagTipo = document.createElement("span");
        tagTipo.className = "tag";
        tagTipo.textContent = tipo;
        meta.appendChild(tagTipo);
      }
      if (tamanho) {
        const tagTamanho = document.createElement("span");
        tagTamanho.className = "tag";
        tagTamanho.textContent = tamanho;
        meta.appendChild(tagTamanho);
      }

      topo.appendChild(meta);
      card.appendChild(topo);

      const horarios = Array.isArray(quadra.horarios) ? quadra.horarios : [];
      if (horarios.length === 0) {
        const msg = document.createElement("p");
        msg.className = "sem-horarios";
        msg.textContent = ehHoje
          ? "Não há mais horários hoje"
          : "Nenhum horário disponível para esta data.";
        card.appendChild(msg);
      } else {
        const grade = document.createElement("div");
        grade.className = "grade-horarios";

        horarios.forEach((h) => {
          const btn = document.createElement("button");
          btn.type = "button";
          const situacao = h.situacao || "livre";
          btn.className = `slot-btn slot-${situacao}`;

          const selecionado =
            state.selecao &&
            Number(state.selecao.quadra_id) === Number(quadra.id) &&
            state.selecao.data === dados.data &&
            state.selecao.inicio === h.inicio;
          if (selecionado && situacao === "livre") {
            btn.classList.add("selecionado");
          }

          btn.disabled = situacao !== "livre";

          const spanHora = document.createElement("span");
          spanHora.className = "slot-hora";
          spanHora.textContent = `${h.inicio} - ${h.fim}`;

          const spanStatus = document.createElement("span");
          spanStatus.className = "slot-status";
          spanStatus.textContent = SITUACAO_TEXTO[situacao] || situacao;

          btn.appendChild(spanHora);
          btn.appendChild(spanStatus);

          if (situacao === "livre") {
            btn.addEventListener("click", () => {
              abrirCheckout({
                quadra_id: quadra.id,
                quadra_nome: quadra.nome,
                data: dados.data,
                inicio: h.inicio,
                fim: h.fim,
              });
            });
          }

          grade.appendChild(btn);
        });

        card.appendChild(grade);
      }

      el.listaQuadras.appendChild(card);
    });
  }

  // --- Menu do usuário e modal Minhas reservas ---

  function renderizarUsuarioBarra() {
    if (state.usuario) {
      el.usuarioBarraNome.textContent = state.usuario.nome;
      el.usuarioBarra.hidden = false;
      atualizarBadgeReservas();
    } else {
      el.usuarioBarraNome.textContent = "";
      el.usuarioBarra.hidden = true;
      el.badgeReservas.hidden = true;
    }
  }

  function atualizarBadgeReservas() {
    const total = reservasDoUsuarioAtual().length;
    if (state.usuario && total > 0) {
      el.badgeReservas.textContent = String(total);
      el.badgeReservas.hidden = false;
    } else {
      el.badgeReservas.textContent = "0";
      el.badgeReservas.hidden = true;
    }
  }

  function abrirModalReservas() {
    if (!state.usuario) return;
    state.modalReservasAberto = true;
    renderizarReservas();
    el.modalReservas.hidden = false;
    el.btnMinhasReservas.setAttribute("aria-expanded", "true");
    el.btnFecharReservas.focus();
  }

  function fecharModalReservas() {
    state.modalReservasAberto = false;
    el.modalReservas.hidden = true;
    el.btnMinhasReservas.setAttribute("aria-expanded", "false");
  }

  // --- Checkout e Login ---

  function limparErrosLogin() {
    el.erroLogin.textContent = "";
    el.erroSenha.textContent = "";
    el.inputLogin.removeAttribute("aria-invalid");
    el.inputSenha.removeAttribute("aria-invalid");
    el.erroFormLogin.hidden = true;
    el.erroFormLogin.textContent = "";
  }

  function limparErrosReserva() {
    el.erroFormReserva.hidden = true;
    el.erroFormReserva.textContent = "";
  }

  function abrirCheckout(selecao) {
    state.selecao = selecao;
    limparErrosLogin();
    limparErrosReserva();
    renderizarCheckout();
    if (state.ultimaGrade) renderizarGrade(state.ultimaGrade);

    el.checkout.scrollIntoView({ behavior: "smooth", block: "nearest" });
    if (state.usuario) {
      el.btnConfirmarReserva.focus();
    } else {
      el.inputLogin.focus();
    }
  }

  function fecharCheckout() {
    state.selecao = null;
    el.checkout.hidden = true;
    el.colunaCheckout.hidden = true;
    el.conteudoPrincipal.classList.remove("com-checkout");
    limparErrosLogin();
    limparErrosReserva();
    if (state.ultimaGrade) renderizarGrade(state.ultimaGrade);
  }

  function renderizarCheckout() {
    if (!state.selecao) {
      el.checkout.hidden = true;
      el.colunaCheckout.hidden = true;
      el.conteudoPrincipal.classList.remove("com-checkout");
      el.formReserva.hidden = true;
      el.btnConfirmarReserva.hidden = true;
      return;
    }

    el.colunaCheckout.hidden = false;
    el.checkout.hidden = false;
    el.conteudoPrincipal.classList.add("com-checkout");

    el.checkoutQuadra.textContent = state.selecao.quadra_nome;
    el.checkoutData.textContent = formatarDataBR(state.selecao.data);
    el.checkoutHorario.textContent = `${state.selecao.inicio} - ${state.selecao.fim}`;

    if (state.usuario) {
      el.checkoutUsuarioNome.textContent = state.usuario.nome;
      el.checkoutUsuarioLinha.hidden = false;
      el.formLogin.hidden = true;
      el.formReserva.hidden = false;
      el.btnConfirmarReserva.hidden = false;
    } else {
      el.checkoutUsuarioNome.textContent = "";
      el.checkoutUsuarioLinha.hidden = true;
      el.formLogin.hidden = false;
      el.formReserva.hidden = true;
      el.btnConfirmarReserva.hidden = true;
    }
  }

  async function enviarLogin(event) {
    event.preventDefault();
    limparErrosLogin();

    const login = el.inputLogin.value.trim();
    const senha = el.inputSenha.value;
    let valido = true;

    if (!login) {
      el.erroLogin.textContent = "Informe o login.";
      el.inputLogin.setAttribute("aria-invalid", "true");
      valido = false;
    }
    if (!senha) {
      el.erroSenha.textContent = "Informe a senha.";
      el.inputSenha.setAttribute("aria-invalid", "true");
      valido = false;
    }
    if (!valido) return;

    el.btnEntrar.disabled = true;
    el.btnEntrar.textContent = "Entrando...";

    try {
      const { ok, status, body } = await apiFetch("/api/login", {
        method: "POST",
        body: JSON.stringify({ login, senha }),
      });

      if (ok && body && body.usuario_id && body.nome) {
        el.inputSenha.value = "";
        salvarUsuario({
          usuario_id: body.usuario_id,
          nome: body.nome,
          login: body.login || login,
        });
        el.btnConfirmarReserva.focus();
      } else if (status === 401) {
        el.erroFormLogin.textContent = "Login ou senha inválidos";
        el.erroFormLogin.hidden = false;
      } else {
        el.erroFormLogin.textContent =
          (body && body.mensagem) || "Não foi possível realizar o login.";
        el.erroFormLogin.hidden = false;
      }
    } catch (_) {
      el.erroFormLogin.textContent = "Falha de rede ao autenticar. Tente novamente.";
      el.erroFormLogin.hidden = false;
    } finally {
      el.btnEntrar.disabled = false;
      el.btnEntrar.textContent = "Entrar";
    }
  }

  async function enviarReserva(event) {
    event.preventDefault();
    if (!state.selecao || !state.usuario) return;

    limparErrosReserva();
    el.btnConfirmarReserva.disabled = true;
    el.btnConfirmarReserva.textContent = "Reservando...";

    const selecaoAtual = { ...state.selecao };

    try {
      const { status, body } = await apiFetch("/api/reservas", {
        method: "POST",
        body: JSON.stringify({
          quadra_id: selecaoAtual.quadra_id,
          data: selecaoAtual.data,
          inicio: selecaoAtual.inicio,
          usuario_id: state.usuario.usuario_id,
        }),
      });

      if (status === 201 && body) {
        registrarReserva(body, {
          quadra_nome: selecaoAtual.quadra_nome,
          usuario_nome: body.usuario_nome || state.usuario.nome,
        });
        fecharCheckout();
        abrirModalReservas();
        mostrarAviso(
          `Horário ${body.inicio} - ${body.fim} na ${selecaoAtual.quadra_nome} reservado.`,
          "sucesso"
        );
        await carregarHorarios({ silencioso: true });
      } else if (status === 409) {
        fecharCheckout();
        mostrarAviso("Este horário acabou de ser reservado", "alerta");
        await carregarHorarios({ silencioso: true });
      } else if (status === 404) {
        el.erroFormReserva.textContent =
          (body && body.mensagem) || "Usuário ou quadra não encontrados.";
        el.erroFormReserva.hidden = false;
      } else {
        el.erroFormReserva.textContent =
          (body && body.mensagem) || "Não foi possível concluir a reserva.";
        el.erroFormReserva.hidden = false;
      }
    } catch (_) {
      el.erroFormReserva.textContent = "Falha de rede ao reservar. Tente novamente.";
      el.erroFormReserva.hidden = false;
    } finally {
      el.btnConfirmarReserva.disabled = false;
      el.btnConfirmarReserva.textContent = "Confirmar reserva";
    }
  }

  // --- Minhas reservas ---

  function registrarReserva(dados, meta = {}) {
    const anterior = state.reservas.get(dados.token);
    const quadraNome = obterNomeQuadra(
      dados.quadra_id,
      meta.quadra_nome || (anterior && anterior.quadra_nome)
    );
    const usuarioNome =
      dados.usuario_nome ||
      meta.usuario_nome ||
      (anterior && anterior.usuario_nome) ||
      (state.usuario && Number(state.usuario.usuario_id) === Number(dados.usuario_id)
        ? state.usuario.nome
        : "");

    state.reservas.set(dados.token, {
      token: dados.token,
      usuario_id: dados.usuario_id,
      usuario_nome: usuarioNome,
      quadra_id: dados.quadra_id,
      quadra_nome: quadraNome,
      data: dados.data,
      inicio: dados.inicio,
      fim: dados.fim,
      status: dados.status,
    });

    salvarTokens();
    renderizarReservas();
  }

  function renderizarReservas() {
    atualizarBadgeReservas();
    const lista = reservasDoUsuarioAtual();
    el.listaReservas.textContent = "";
    el.reservasVazio.hidden = lista.length > 0;

    lista.forEach((reserva) => {
      const li = document.createElement("li");
      li.className = "reserva-item";
      li.dataset.token = reserva.token;

      const topo = document.createElement("div");
      topo.className = "reserva-topo";

      const nomeQuadra = document.createElement("span");
      nomeQuadra.className = "reserva-quadra";
      nomeQuadra.textContent = obterNomeQuadra(reserva.quadra_id, reserva.quadra_nome);

      const badge = document.createElement("span");
      badge.className = `badge-status badge-${reserva.status}`;
      badge.textContent = STATUS_TEXTO[reserva.status] || reserva.status;

      topo.appendChild(nomeQuadra);
      topo.appendChild(badge);
      li.appendChild(topo);

      const detalhes = document.createElement("div");
      detalhes.className = "reserva-detalhes";

      const linhaHorario = document.createElement("span");
      linhaHorario.textContent = `${formatarDataBR(reserva.data)} • ${reserva.inicio} - ${reserva.fim}`;
      detalhes.appendChild(linhaHorario);

      if (reserva.usuario_nome) {
        const linhaUsuario = document.createElement("span");
        linhaUsuario.textContent = `Usuário: ${reserva.usuario_nome}`;
        detalhes.appendChild(linhaUsuario);
      }

      li.appendChild(detalhes);

      el.listaReservas.appendChild(li);
    });
  }

  async function restaurarReservasSalvas() {
    const salvas = carregarTokensSalvos();
    if (salvas.length === 0) return;

    await Promise.all(
      salvas.map(async (item) => {
        const token = typeof item === "string" ? item : item && item.token;
        if (!token) return;

        try {
          const { ok, status, body } = await apiFetch(
            `/api/reservas/${encodeURIComponent(token)}`
          );
          if (ok && body) {
            registrarReserva(body, {
              quadra_nome: typeof item === "object" ? item.quadra_nome : "",
              usuario_nome: typeof item === "object" ? item.usuario_nome : "",
            });
          } else if (status === 404) {
            state.reservas.delete(token);
            salvarTokens();
          }
        } catch (_) {
          // mantém salvo para tentar novamente no próximo reload
        }
      })
    );
  }

  // --- Eventos e inicialização ---

  function registrarEventos() {
    el.filtroQuadra.addEventListener("change", () => {
      state.filtroQuadraId = el.filtroQuadra.value;
      carregarHorarios();
    });

    el.filtroData.addEventListener("change", () => {
      if (!el.filtroData.value) return;
      state.dataSelecionada = el.filtroData.value;
      carregarHorarios();
    });

    el.btnTentarNovamente.addEventListener("click", () => inicializarDados());
    el.btnFecharCheckout.addEventListener("click", fecharCheckout);
    el.formLogin.addEventListener("submit", enviarLogin);
    el.formReserva.addEventListener("submit", enviarReserva);
    el.btnSair.addEventListener("click", () => salvarUsuario(null));

    el.btnMinhasReservas.addEventListener("click", () => {
      if (state.modalReservasAberto) {
        fecharModalReservas();
      } else {
        abrirModalReservas();
      }
    });

    el.btnFecharReservas.addEventListener("click", fecharModalReservas);

    el.modalReservas.addEventListener("click", (event) => {
      if (event.target === el.modalReservas) {
        fecharModalReservas();
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && state.modalReservasAberto) {
        fecharModalReservas();
      }
    });

    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") {
        carregarHorarios({ silencioso: true });
      }
    });

    window.addEventListener("focus", () => {
      carregarHorarios({ silencioso: true });
    });
  }

  async function inicializarDados() {
    el.erroRede.hidden = true;
    try {
      await carregarQuadras();
    } catch (_) {
      // tenta carregar horários mesmo se falhar quadras
    }
    await carregarHorarios();
    await restaurarReservasSalvas();
  }

  async function iniciar() {
    renderizarUsuarioBarra();
    registrarEventos();
    await carregarEnv();
    inicializarDados();

    state.pollTimer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        carregarHorarios({ silencioso: true });
      }
    }, POLL_MS);
  }

  iniciar();
})();
