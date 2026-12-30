// ÚNICO arquivo que fala com o servidor. As telas só conhecem estas funções.
(function () {
  window.AGENDA = JSON.parse(document.getElementById('config').textContent);
  let diferenca = 0; // entre o relógio do negócio (servidor) e o do aparelho

  // Corpo Blob vai como está (imagem); o resto vai como JSON.
  async function api(metodo, rota, corpo, parametros = {}, extra = {}) {
    const busca = new URLSearchParams({ n: AGENDA.negocio, ...parametros });
    const r = await fetch(`/api/${rota}?${busca}`, corpo ? { method: metodo, headers: { 'Content-Type': corpo instanceof Blob ? corpo.type : 'application/json' }, body: corpo instanceof Blob ? corpo : JSON.stringify(corpo), ...extra } : { method: metodo });
    const d = await r.json().catch(() => ({}));
    if (r.status === 401 && AGENDA.modo === 'painel') { location.reload(); return new Promise(() => {}); } // sessão venceu: volta ao login
    if (!r.ok) throw new Error(d.erro || 'falha');
    if (d.agora) diferenca = new Date(d.agora) - Date.now();
    return d;
  }

  window.Dados = {
    // "Hoje" e "agora" são do fuso do negócio, não do celular de quem acessa.
    agora: () => new Date(Date.now() + diferenca),
    // Cliente: segundo argumento é o código da reserva. Painel: a segunda-feira da semana em tela.
    async carregar(n, codigo) {
      if (AGENDA.modo === 'painel') return api('GET', 'painel/agenda', null, codigo ? { de: codigo } : {});
      const d = await api('GET', 'publico/ficha', null, codigo ? { h: codigo } : {});
      return { ficha: d.ficha, reservas: d.reserva ? [d.reserva] : [], bloqueios: d.ocupados };
    },
    reservar: (n, pedido) => api('POST', 'publico/reservas', pedido).then(r => ({ ...r, id: r.codigo })),
    cancelar: (n, codigo) => api('POST', `publico/reservas/${encodeURIComponent(codigo)}/cancelar`, {}),
    mudarStatus: (n, id, status) => api('PATCH', `painel/reservas/${id}`, { status }),
    // keepalive: o pedido termina mesmo com o WhatsApp abrindo por cima da página.
    marcarLembrado: (n, id) => api('POST', `painel/reservas/${id}/lembrete`, {}, {}, { keepalive: true }),
    ganhos: (n, de, ate) => api('GET', 'painel/ganhos', null, { de, ate }),
    historico: (n, filtro, pular = 0) => api('GET', 'painel/historico', null, { ...filtro, pular }),
    clientes: (n, filtro, pular = 0) => api('GET', 'painel/clientes', null, { ...filtro, pular }),
    enderecoDaPlanilha: (n, filtro) => '/api/painel/historico/planilha?' + new URLSearchParams({ n, ...filtro }),
    criarServico: () => api('POST', 'painel/servicos', {}),
    excluirServico: (n, id) => api('POST', `painel/servicos/${id}/excluir`, {}),
    enviarImagem: (n, imagem, alvo, profissionalId) => api('POST', 'painel/imagens', imagem, { alvo, ...(profissionalId && { profissionalId }) }),
    removerImagem: (n, alvo, profissionalId) => api('POST', 'painel/imagens/remover', { alvo, profissionalId }),
    enderecoDoCalendario: (n, codigo) => `/api/publico/reservas/${encodeURIComponent(codigo)}/horario.ics?n=${encodeURIComponent(n)}`,
    // inicio null = dia inteiro. Chamar de novo desfaz.
    alternarBloqueio: (n, bloqueio) => api('POST', 'painel/bloqueios', bloqueio),
    // almoco: [início, fim] em minutos, ou null para quem não para.
    definirAlmoco: (n, id, almoco) => api('PATCH', `painel/profissionais/${id}/almoco`, { inicio: almoco?.[0] ?? null, fim: almoco?.[1] ?? null }),
    criarAusencia: (n, ausencia) => api('POST', 'painel/ausencias', ausencia),
    excluirAusencia: (n, id) => api('POST', `painel/ausencias/${id}/excluir`, {}),
    definirFeriado: (n, profissionalId, dia, aberto) => api('POST', 'painel/feriados', { profissionalId, dia, aberto }),
    criarUsuario: (n, usuario) => api('POST', 'painel/usuarios', usuario),
    excluirUsuario: (n, id) => api('POST', `painel/usuarios/${id}/excluir`, {}),
    redefinirSenha: (n, id, senha) => api('PATCH', `painel/usuarios/${id}/senha`, { senha }),
    minhaSenha: (n, atual, nova) => api('PATCH', 'painel/minha-senha', { atual, nova }),
    salvarFicha: (n, ficha) => api('PATCH', 'painel/ficha', ficha),
    entrar: (n, email, senha) => api('POST', 'painel/login', { email, senha }),
    sair: () => api('POST', 'painel/logout', {}),
    // Confere a cada minuto e quando a pessoa volta para a tela.
    aoMudar(n, fn) {
      const conferir = () => { if (!document.hidden) fn().catch(() => {}); };
      setInterval(conferir, 60000);
      document.addEventListener('visibilitychange', conferir);
    }
  };
})();
