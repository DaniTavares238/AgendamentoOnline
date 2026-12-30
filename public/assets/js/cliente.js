// Tela do cliente: serviço > profissional, dia e hora > dados > confirmação.
(async function () {
  const { esc, reais, quando, botao, marcado, faixaDeDias, calendario, vitrine, capa, logo, faixaDaEquipe, linkWhatsApp, desenhar } = Comum, n = Comum.negocio();
  const e = { tela: 'inicio', servicoId: '', profissionalId: '', dia: '', inicio: null, nome: '', whatsapp: '', reserva: '', remarcar: '', remarcou: false, confirmaCancelar: false, aviso: '' };
  const pedido = new URLSearchParams(location.search).get('h');
  if (pedido) { e.reserva = pedido; e.tela = 'meu'; }
  let base = await Dados.carregar(n, e.reserva);

  const servicoExiste = id => base.ficha.servicos.some(s => s.id === id);
  const servico = () => base.ficha.servicos.find(s => s.id === e.servicoId);
  const pessoa = id => base.ficha.equipe.find(p => p.id === id);
  const reserva = () => base.reservas.find(r => r.id === e.reserva && r.status !== 'cancelado');
  const livre = inicio => Regras.quemAtende(base.ficha, base.reservas, base.bloqueios, { profissionalId: e.profissionalId, dia: e.dia, inicio, minutos: servico().minutos, ignorar: e.remarcar }, Dados.agora());
  const podeMudar = r => { const a = Dados.agora(), hoje = Regras.chaveDoDia(a); return r.status === 'marcado' && (r.dia > hoje || (r.dia === hoje && r.inicio > a.getHours() * 60 + a.getMinutes())); };
  const linkDaReserva = r => `${location.origin}${AGENDA.url}?h=${r.id}`;

  function googleAgenda(r) {
    const f = base.ficha, hora = m => r.dia.replaceAll('-', '') + 'T' + Regras.emHora(m).replace(':', '') + '00';
    return 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: `${r.servico} em ${f.nome}`, dates: hora(r.inicio) + '/' + hora(r.inicio + r.minutos), ctz: f.fuso, location: f.endereco, details: 'Remarcar ou cancelar: ' + linkDaReserva(r) });
  }
  const endereco = f => `${esc(f.endereco)}<br>${Regras.SEMANA[f.funcionamento.dias[0]]} a ${Regras.SEMANA[f.funcionamento.dias.at(-1)]}, ${f.funcionamento.abre} às ${f.funcionamento.fecha}`;

  const telas = {
    inicio() {
      const f = base.ficha;
      return `<div class="capa so-celular">${capa(f)}</div><main><div class="so-celular"><div class="logo">${logo(f)}</div>
        <h1>${esc(f.nome)}</h1><p>${esc(f.frase)}</p>${f.mostrar.endereco ? `<small>${endereco(f)}</small>` : ''}</div>
        <h2>O que vamos fazer?</h2>${f.servicos.filter(s => s.visivel).map(s => botao('servico', s.id, `<span><b>${esc(s.nome)}</b><small>${Regras.duracao(s.minutos)}</small></span>${f.mostrar.precos ? `<b>${reais(s.preco)}</b>` : ''}`, 'class="linha"')).join('')}</main>`;
    },
    horario() {
      const f = base.ficha, s = servico(), todos = Regras.horariosDe(f, e.profissionalId), equipe = f.equipe.filter(p => p.atende);
      const opcoes = f.mostrar.qualquerProfissional && equipe.length > 1 ? [{ id: '', nome: 'Qualquer um' }, ...equipe] : equipe;
      const grade = (titulo, lista) => lista.length ? `<h2>${titulo}</h2><div class="grade">${lista.map(t => botao('inicio', t, Regras.emHora(t), `${marcado(e.inicio === t)} ${livre(t) ? '' : 'disabled'}`)).join('')}</div>` : '';
      const dia = Regras.dias(f, Dados.agora(), e.profissionalId).find(d => d.dia === e.dia);
      return `<main>${botao('voltar', 'inicio', '‹ Voltar', 'class="voltar"')}<h1>Quando fica bom?</h1><p>${esc(s.nome)}, ${Regras.duracao(s.minutos)}</p>
        <div class="escolha"><div>${faixaDaEquipe(opcoes, e.profissionalId)}${faixaDeDias(Regras.dias(f, Dados.agora(), e.profissionalId), e.dia)}${calendario(Regras.dias(f, Dados.agora(), e.profissionalId), e.dia)}</div><div>
        ${e.aviso ? `<p role="alert"><b>${e.aviso}</b></p>` : ''}${todos.some(livre) ? '' : '<h2>Sem vaga neste dia</h2><p>Este serviço não cabe mais na agenda. Tente outra data.</p>'}
        ${grade('Manhã', todos.filter(t => t < 720))}${grade('Tarde', todos.filter(t => t >= 720))}</div></div></main>
        <footer>${botao('ir', 'dados', e.inicio === null ? 'Escolha um horário' : `Continuar, ${dia.rotulo} às ${Regras.emHora(e.inicio)}`, `class="principal" ${e.inicio === null ? 'disabled' : ''}`)}</footer>`;
    },
    dados() {
      const s = servico(), p = pessoa(livre(e.inicio));
      return `<main>${botao('voltar', 'horario', '‹ Voltar', 'class="voltar"')}<h1>Só falta seu nome</h1><div class="linha"><span><b>${esc(s.nome)}${p ? ' com ' + esc(p.nome) : ''}</b><small>${quando(e)}</small></span>${base.ficha.mostrar.precos ? `<b>${reais(s.preco)}</b>` : ''}</div>
        <form id="form" novalidate><label>Nome<input name="nome" value="${esc(e.nome)}" autocomplete="name" maxlength="60"></label>
        <label>WhatsApp<input name="whatsapp" value="${esc(e.whatsapp)}" type="tel" inputmode="tel" autocomplete="tel-national" placeholder="(18) 90000-0000" maxlength="16"></label>
        <p id="erro" role="alert"></p><small>Usamos seu número só para falar deste horário. Pagamento no local.</small></form></main>
        <footer><button class="principal" form="form">${e.remarcar ? 'Confirmar novo horário' : 'Confirmar horário'}</button></footer>`;
    },
    pronto() {
      const r = reserva(), f = base.ficha;
      const texto = `Olá! Sou ${r.nome} e marquei pelo site: ${r.servico} com ${pessoa(r.profissionalId).nome}, ${quando(r)}.`;
      return `<main><div class="certo"><svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="M4 13l5 5L20 6"/></svg></div>
        <h1>Horário marcado, ${esc(r.nome.split(' ')[0])}</h1><p>${esc(r.servico)} com ${esc(pessoa(r.profissionalId).nome)}, ${quando(r)}.</p>${f.mostrar.endereco ? `<h2>Onde</h2><p>${esc(f.endereco)}</p>` : ''}
        <a class="linha" target="_blank" rel="noopener" href="${esc(linkWhatsApp(f.whatsapp, texto))}"><b>Avisar pelo WhatsApp</b></a>
        <a class="linha" href="${esc(Dados.enderecoDoCalendario(n, r.codigo))}"><span><b>Salvar na minha agenda</b><small>Seu celular avisa 2 horas antes</small></span></a>
        <p><small>Usa o Google Agenda? <a target="_blank" rel="noopener" href="${esc(googleAgenda(r))}">Salvar por aqui</a>${e.remarcou ? '<br>Se você tinha salvo o horário antigo, apague ele da sua agenda.' : ''}</small></p>
        <h2>Imprevisto?</h2><p>Guarde este link para remarcar ou cancelar:<br><a href="${esc(linkDaReserva(r))}">${esc(linkDaReserva(r))}</a></p></main>
        <footer>${botao('ir', 'meu', 'Ver meu horário', 'class="principal"')}</footer>`;
    },
    meu() {
      const r = reserva();
      if (!r) return `<main><h1>Horário não encontrado</h1><p>Ele foi cancelado ou remarcado. A vaga já voltou para a agenda.</p></main><footer>${botao('voltar', 'inicio', 'Marcar outro', 'class="principal"')}</footer>`;
      return `<main><h1>Meu horário</h1><div class="linha"><span><b>${quando(r)}</b><small>${esc(r.servico)} com ${esc(pessoa(r.profissionalId).nome)}</small></span></div>
        ${base.ficha.mostrar.endereco ? `<p>${esc(base.ficha.endereco)}</p>` : ''}${!podeMudar(r) ? '' : botao('remarcar', '', 'Remarcar', 'class="linha"') + botao('cancelar', '', e.confirmaCancelar ? 'Toque de novo para cancelar' : 'Cancelar horário', 'class="linha"')}</main>
        <footer>${botao('voltar', 'inicio', 'Voltar ao início', 'class="principal"')}</footer>`;
    }
  };
  function mostrar() { Comum.aplicarVisual(base.ficha); desenhar(e.tela, telas[e.tela]() + vitrine(base.ficha, base.ficha.mostrar.endereco ? endereco(base.ficha) : '')); }
  function abrirHorario(servicoId, profissionalId) {
    const equipe = base.ficha.equipe.filter(p => p.atende), qualquer = base.ficha.mostrar.qualquerProfissional && equipe.length > 1;
    const valido = equipe.some(p => p.id === profissionalId) ? profissionalId : qualquer ? '' : equipe[0].id;
    Object.assign(e, { tela: 'horario', servicoId, profissionalId: valido, inicio: null, aviso: '' });
    const dias = Regras.dias(base.ficha, Dados.agora(), e.profissionalId).filter(d => !d.feriado);
    e.dia = dias[0].dia;
    for (const d of dias) { e.dia = d.dia; if (Regras.horariosDe(base.ficha, e.profissionalId).some(livre)) break; } // abre no primeiro dia com vaga
  }
  const manter = () => { if (e.inicio !== null && !livre(e.inicio)) e.inicio = null; };

  const acoes = {
    servico: v => abrirHorario(v, e.profissionalId),
    profissional: v => { e.profissionalId = v; e.aviso = ''; manter(); },
    dia: v => {
      const motivo = Regras.fechadoPor(base.ficha, v, e.profissionalId);
      e.aviso = motivo ? `Fechado em ${v.split('-').reverse().slice(0, 2).map(Number).join('/')}: ${motivo}.` : '';
      if (!motivo) { e.dia = v; manter(); }
    },
    inicio: v => { e.inicio = Number(v); e.aviso = ''; },
    ir: v => { e.tela = v; },
    voltar: v => { e.tela = v; if (v === 'inicio') e.remarcar = ''; },
    remarcar: () => { const r = reserva(); e.remarcar = r.id; e.nome = r.nome; e.whatsapp = r.whatsapp; 
      // Se o serviço foi excluído, o cliente escolhe outro no início.
      if (servicoExiste(r.servicoId)) abrirHorario(r.servicoId, r.profissionalId); else e.tela = 'inicio'; },
    cancelar: async () => { if (!e.confirmaCancelar) { e.confirmaCancelar = true; return; } await Dados.cancelar(n, e.reserva); base = await Dados.carregar(n, e.reserva); }
  };
  document.getElementById('app').addEventListener('click', async ev => {
    const b = ev.target.closest('[data-acao]');
    if (!b || b.disabled) return;
    if (b.dataset.acao !== 'cancelar') e.confirmaCancelar = false;
    try { await acoes[b.dataset.acao](b.dataset.valor); } catch (x) { Comum.avisar(x); }
    mostrar();
  });
  document.getElementById('app').addEventListener('input', ev => {
    const c = ev.target;
    if (c.name === 'whatsapp' && ev.inputType !== 'deleteContentBackward' && c.selectionStart === c.value.length) {
      const d = c.value.replace(/\D/g, '').slice(0, 11);
      c.value = d.length > 7 ? `(${d.slice(0, 2)}) ${d.slice(2, -4)}-${d.slice(-4)}` : d.length > 2 ? `(${d.slice(0, 2)}) ${d.slice(2)}` : d;
    }
    if (c.name in e) e[c.name] = c.value;
  });
  document.getElementById('app').addEventListener('submit', async ev => {
    ev.preventDefault();
    const erro = m => { document.getElementById('erro').textContent = m; };
    if (e.nome.trim().length < 2) return erro('Escreva seu nome.');
    if (e.whatsapp.replace(/\D/g, '').length < 10) return erro('Confira o WhatsApp, com DDD.');
    const enviar = document.querySelector('[form=form]');
    if (enviar.disabled) return;
    enviar.disabled = true;
    try {
      const r = await Dados.reservar(n, { servicoId: e.servicoId, profissionalId: e.profissionalId, dia: e.dia, inicio: e.inicio, nome: e.nome.trim(), whatsapp: e.whatsapp, remarcar: e.remarcar });
      Object.assign(e, { reserva: r.id, remarcou: !!e.remarcar, remarcar: '', inicio: null, tela: 'pronto' });
    } catch (x) {
      if (x.message !== 'horario-ocupado') { enviar.disabled = false; return erro(Comum.textoDaFalha(x)); }
      Object.assign(e, { tela: 'horario', inicio: null, aviso: 'Esse horário acabou de ser ocupado. Escolha outro.' });
    }
    base = await Dados.carregar(n, e.reserva).catch(() => base);
    mostrar();
  });
  Dados.aoMudar(n, async () => { base = await Dados.carregar(n, e.reserva); if (e.tela === 'horario') { manter(); mostrar(); } });
  mostrar();
})();
