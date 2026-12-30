// Painel do profissional: agenda, lembretes, atendimento, relatórios, horários, serviços e marca.
(async function () {
  const { esc, reais, quando, botao, marcado, faixaDeDias, calendario, ehDesktop, rosto, faixaDaEquipe, linkWhatsApp, desenhar, ocupar, icone, logo } = Comum, n = Comum.negocio();
  const CORES = [['#d3202e', 'Vermelho'], ['#0b6e75', 'Verde petróleo'], ['#f2b705', 'Amarelo'], ['#2457d6', 'Azul'], ['#c65a1e', 'Cobre'], ['#b0506b', 'Rosa'], ['#6b2a5b', 'Ameixa']];
  const SEM_SERVIDOR = ['aba', 'abrirServico', 'escolherProfissional', 'exportar', 'filtrar', 'dia', 'profissional', 'mensagem', 'abrir', 'visao', 'escolherFeriados', 'novaSenha', 'trocarMinhaSenha', 'mais', 'imprimir', 'sair'];
  // Telas do menu Relatórios.
  const ABAS = [['ganhos', 'Ganhos'], ['historico', 'Histórico'], ['clientes', 'Clientes']];
  // No celular, as telas longas são divididas em guias; no desktop, aparece tudo junto.
  const GUIAS = { bloqueios: [['bloquear', 'Bloquear'], ['ferias', 'Férias'], ['almoco', 'Almoço']], marca: [['dados', 'Dados'], ['visual', 'Aparência'], ['equipe', 'Equipe'], ['conta', 'Conta']] };
  const SITUACOES = [['todos', 'Todas'], ['concluido', 'Concluído'], ['aconfirmar', 'A confirmar'], ['faltou', 'Faltou'], ['cancelado', 'Cancelado ou remarcado']];
  const NOME_DA_SITUACAO = { concluido: 'Concluído', faltou: 'Faltou', cancelado: 'Cancelado', marcado: 'A confirmar' };
  Comum.aplicarVisual(AGENDA.marca);
  let base = await Dados.carregar(n).catch(Comum.semConexao), ganhos = null;
  const MOTIVOS = [['ferias', 'Férias'], ['folga', 'Folga'], ['outro', 'Ausente']];
  // Nível 1 é o administrador; os demais só veem o que é deles. Quem garante isso é o servidor.
  const ehAdministrador = base.usuario.nivel === 1;
  const MENU = [['agenda', 'Agenda'], ['ganhos', 'Relatórios'], ['bloqueios', 'Horários'], ...(ehAdministrador ? [['servicos', 'Serviços'], ['marca', 'Marca']] : [['conta', 'Conta']])];
  const dias = () => Regras.dias(base.ficha, Dados.agora());
  const hoje = () => Regras.chaveDoDia(Dados.agora());
  // Depois do fechamento, já abre no próximo dia de atendimento.
  function primeiroDia() {
    const agora = Dados.agora(), fechou = agora.getHours() * 60 + agora.getMinutes() >= Regras.emMinutos(base.ficha.funcionamento.fecha);
    return (dias().find(d => !d.feriado && !(fechou && d.dia === hoje())) || dias()[0]).dia;
  }
  const USUARIO_VAZIO = { profissionalId: '', nome: '', email: '', senha: '' };
  const e = { tela: 'agenda', profissionalId: base.ficha.equipe[0].id, dia: primeiroDia(), reserva: '', mensagem: 0, visao: 'dia', periodo: 'semana', referencia: hoje(), excluir: '', aba: { bloqueios: 'bloquear', marca: 'dados' }, servico: '', ausencia: { de: '', ate: '', motivo: 'ferias' }, usuario: { ...USUARIO_VAZIO } };
  // Relatórios: o que foi pedido e o que o servidor devolveu, por tela.
  const filtros = { historico: { ...ultimosDias(7), profissionalId: '', situacao: 'todos', busca: '' }, clientes: { ordem: 'frequentes', busca: '' }, cliente: { cliente: '' } };
  const relatorio = {};
  let origemDoCliente = 'historico';
  function ultimosDias(quantos) { const ate = hoje(); return { de: Regras.somarDias(ate, 1 - quantos), ate }; }
  const ATALHOS = { 7: () => ultimosDias(7), 30: () => ultimosDias(30), mes: () => ({ de: Regras.mesDe(hoje()).de, ate: hoje() }), passado: () => Regras.mesDe(Regras.somarDias(Regras.mesDe(hoje()).de, -1)) };
  const buscar = (tela, pular) => tela === 'clientes' ? Dados.clientes(n, filtros.clientes, pular) : Dados.historico(n, filtros[tela], pular);
  const dataDe = dia => { const [a, m, d] = dia.split('-').map(Number); return new Date(a, m - 1, d); };
  const dataCurta = dia => { const d = dataDe(dia); return d.getDate() + '/' + (d.getMonth() + 1); };
  const dataComAno = dia => dataCurta(dia) + (dia.slice(0, 4) === hoje().slice(0, 4) ? '' : '/' + dia.slice(0, 4));
  const nomeDoDia = dia => Regras.SEMANA[dataDe(dia).getDay()];
  const atendeNaSemana = dia => base.ficha.funcionamento.dias.includes(dataDe(dia).getDay());
  const aberto = (dia, id) => atendeNaSemana(dia) && !Regras.fechadoPor(base.ficha, dia, id);
  const diaPorExtenso = dia => dia === hoje() ? 'hoje' : `${nomeDoDia(dia)}, ${dataCurta(dia)}`;
  // Hoje, só quem ainda vai chegar.
  function paraLembrar(dia) {
    const agora = Dados.agora(), minuto = agora.getHours() * 60 + agora.getMinutes();
    return base.reservas.filter(r => r.dia === dia && r.status === 'marcado' && (dia > hoje() || r.inicio > minuto)).sort((a, b) => a.inicio - b.inicio);
  }
  const pessoa = id => base.ficha.equipe.find(p => p.id === id);
  const noDia = x => x.profissionalId === e.profissionalId && x.dia === e.dia;
  const doDia = (id, dia = e.dia) => base.reservas.filter(r => r.profissionalId === id && r.dia === dia && r.status !== 'cancelado').sort((a, b) => a.inicio - b.inicio);
  const link = h => location.origin + AGENDA.url + (h ? '?h=' + h : '');
  const MENSAGENS = [
    ['Confirmar', r => `Oi, ${r.nome.split(' ')[0]}! Seu horário em ${base.ficha.nome} está confirmado: ${r.servico} com ${pessoa(r.profissionalId).nome}, ${quando(r)}. Para remarcar ou cancelar: ${link(r.codigo)}`],
    ['Lembrar', r => `Oi, ${r.nome.split(' ')[0]}! Passando para lembrar do seu horário: ${r.servico} com ${pessoa(r.profissionalId).nome}, ${quando(r)}. Podemos te esperar?`],
    ['Chamar de volta', r => `Oi, ${r.nome.split(' ')[0]}! ${base.ficha.mensagemRetorno} Escolha seu horário: ${link()}`]
  ];
  const atual = () => base.reservas.find(r => r.id === e.reserva);

  const ausenciaEm = (id, dia) => base.ausencias.find(a => a.profissionalId === id && a.de <= dia && a.ate >= dia);
  const nomeDoMotivo = a => MOTIVOS.find(m => m[0] === a.motivo)[1];
  // Posição na grade do desktop: uma linha por intervalo, a partir da abertura.
  const linhas = (inicio, minutos) => { const f = base.ficha.funcionamento; return `style="grid-row:${Math.floor((inicio - Regras.emMinutos(f.abre)) / f.intervalo) + 1} / span ${Math.ceil(minutos / f.intervalo)}"`; };
  const reguaDeHoras = () => `<div class="regua so-desktop" aria-hidden="true">${Regras.horarios(base.ficha).map(t => `<span ${linhas(t, 1)}>${Regras.emHora(t)}</span>`).join('')}</div>`;
  function agendaDe(p, dia = e.dia, celular = false) {
    const agora = Dados.agora(), minutoAtual = agora.getHours() * 60 + agora.getMinutes();
    const ausente = ausenciaEm(p.id, dia);
    const bloqueado = t => base.bloqueios.some(b => b.profissionalId === p.id && b.dia === dia && (b.inicio === null || (t >= b.inicio && t < b.inicio + b.minutos)));
    const vazios = Regras.horariosDe(base.ficha, p.id).filter(t => !p.lista.some(r => t >= r.inicio && t < r.inicio + r.minutos)).map(t => ({ inicio: t, vazio: true }));
    const almoco = p.almoco ? [{ inicio: p.almoco[0], almoco: p.almoco }] : [];
    const itens = [...almoco, ...p.lista, ...vazios].sort((a, b) => a.inicio - b.inicio);
    const situacao = t => !aberto(dia, p.id) ? 'Fechado' : ausente ? nomeDoMotivo(ausente) : bloqueado(t) ? 'Bloqueado' : dia < hoje() || (dia === hoje() && t <= minutoAtual) ? 'Encerrado' : 'Livre';
    if (celular) return listaDoDia(itens, situacao, dia);
    return `<div class="agenda">${itens.map(r => r.almoco ? `<div class="pausa" ${linhas(r.inicio, r.almoco[1] - r.inicio)}><span>${Regras.emHora(r.inicio)}</span><span>Almoço até ${Regras.emHora(r.almoco[1])}</span></div>`
      : r.vazio ? `<div class="vago ${ausente ? 'bloqueado' : situacao(r.inicio).toLowerCase()}" ${linhas(r.inicio, 1)}><span>${Regras.emHora(r.inicio)}</span><span>${situacao(r.inicio)}</span></div>`
      : `<div class="ocupado ${r.status}" ${linhas(r.inicio, r.minutos)}><b>${Regras.emHora(r.inicio)}</b>${botao('abrir', r.id, `<span><b>${esc(r.nome)}</b><small>${esc(r.servico)}${r.status === 'faltou' ? ', faltou' : r.status === 'concluido' ? ', concluído' : ''}</small></span><small>${Regras.duracao(r.minutos)}</small>`, `class="linha" ${e.tela === 'atendimento' && r.id === e.reserva ? 'aria-current="true"' : ''}`)}</div>`).join('')}</div>`;
  }

  // Celular: horários vazios seguidos viram uma linha só, para os clientes aparecerem.
  function listaDoDia(itens, situacao, dia) {
    const { intervalo } = base.ficha.funcionamento, agora = Dados.agora(), minuto = agora.getHours() * 60 + agora.getMinutes(), linhasDoDia = [];
    const proximo = dia === hoje() ? itens.find(r => r.status === 'marcado' && r.inicio + r.minutos > minuto) : null;
    for (const r of itens) {
      const anterior = linhasDoDia.at(-1), texto = r.vazio ? situacao(r.inicio) : r.almoco ? 'Almoço' : '';
      if (r.vazio && anterior?.texto === texto && anterior.fim === r.inicio) anterior.fim += intervalo;
      else linhasDoDia.push({ r, texto, inicio: r.inicio, fim: r.vazio ? r.inicio + intervalo : r.almoco?.[1] });
    }
    return linhasDoDia.map(({ r, texto, inicio, fim }) => texto ? `<div class="vago ${texto.toLowerCase()}"><span>${Regras.emHora(inicio)}</span><span>${texto} até ${Regras.emHora(fim)}</span></div>`
      : `<div class="ocupado ${r.status} ${r === proximo ? 'proximo' : ''}"><b>${Regras.emHora(inicio)}</b>${botao('abrir', r.id, `<span><b>${esc(r.nome)}</b><small>${esc(r.servico)}, ${Regras.duracao(r.minutos)}</small></span><small>${r === proximo ? 'Próximo' : r.status === 'marcado' ? '' : NOME_DA_SITUACAO[r.status]}</small>`, 'class="linha"')}</div>`).join('');
  }
  const previsto = lista => lista.filter(r => r.status !== 'faltou').reduce((s, r) => s + r.preco, 0);
  const resumo = (lista, dia = e.dia) => `${lista.length} ${lista.length === 1 ? 'cliente' : 'clientes'}, ${reais(previsto(lista))}${dia < hoje() ? '' : ' previstos'}`;
  // Celular: só aparece quando ainda falta avisar alguém.
  function avisoDeLembrete() {
    const falta = e.dia >= hoje() ? paraLembrar(e.dia).filter(r => !r.lembrado).length : 0;
    return falta ? `<div class="so-celular">${botao('tela', 'lembretes', `${icone('sino')}<span><b>${quantas(falta, 'cliente', 'clientes')}${base.ficha.equipe.length > 1 ? ' da equipe' : ''} para lembrar</b></span><small>Avisar</small>`, 'class="linha lembrar"')}</div>` : '';
  }
  function topo(titulo, detalhe) {
    // Segue o dia selecionado. Dia que já passou não tem quem lembrar.
    const lista = paraLembrar(e.dia), falta = lista.filter(r => !r.lembrado).length;
    const lembrar = e.dia >= hoje() ? botao('tela', 'lembretes', `<span><b>Lembrar clientes de ${diaPorExtenso(e.dia)}</b><small>${falta ? falta + (falta === 1 ? ' falta avisar' : ' faltam avisar') : lista.length ? 'Todos avisados' : 'Ninguém para lembrar'}</small></span>`, 'class="linha"') : '';
    return `<div class="topo"><div class="dupla">${botao('visao', 'dia', 'Dia', marcado(e.visao === 'dia'))}${botao('visao', 'semana', 'Semana', marcado(e.visao === 'semana'))}</div>${lembrar}<div class="titulo"><h1>${titulo}</h1><p>${detalhe}</p></div></div>`;
  }
  // Por que o dia está fechado e a escolha de trabalhar ou não. Uma pessoa e um dia: botão direto. Mais que isso: modal.
  function avisoDeFeriado(dias, pessoas) {
    dias = dias.filter(dia => Regras.feriado(dia) && atendeNaSemana(dia));
    if (!dias.length) return '';
    const [dia] = dias, [p] = pessoas, varios = dias.length > 1, equipe = base.ficha.equipe.length > 1, trabalham = pessoas.filter(x => aberto(dia, x.id));
    const titulo = varios ? `${dias.length} feriados nesta semana` : `${trabalham.length ? 'Feriado' : 'Fechado'} em ${dataCurta(dia)}: ${Regras.feriado(dia)}`;
    const cartao = (texto, acao) => `<div class="linha feriado"><span><b>${titulo}</b><small>${texto}</small></span>${acao}</div>`;
    if (dias.every(x => x < hoje())) return cartao('', '');
    if (varios || pessoas.length > 1) {
      const texto = pessoas.length > 1 ? (trabalham.length ? `Trabalham: ${trabalham.map(x => esc(x.nome)).join(', ')}.` : 'Deseja abrir neste dia?') : dias.map(x => `${dataCurta(x)} ${aberto(x, p.id) ? 'aberto' : 'fechado'}`).join(', ');
      return cartao(texto, botao('escolherFeriados', dias.join() + ':' + pessoas.map(x => x.id).join(), pessoas.length > 1 ? 'Escolher quem trabalha' : 'Escolher dias', 'class="principal"'));
    }
    const abriu = trabalham.length > 0, marcados = base.reservas.some(x => x.dia === dia && x.profissionalId === p.id && x.status !== 'cancelado');
    return cartao(abriu ? `${equipe ? esc(p.nome) + ' trabalha' : 'Você trabalha'} neste dia.${marcados ? ' Fechar não cancela quem já marcou.' : ''}` : `Deseja abrir neste dia${equipe ? ' para ' + esc(p.nome) : ''}?`,
      botao('feriado', `${dia}:${p.id}:${abriu ? 'fechar' : 'abrir'}`, abriu ? 'Fechar' : 'Abrir neste dia', abriu ? '' : 'class="principal"'));
  }
  // Ação sem volta: o primeiro toque avisa, o segundo faz.
  const excluivel = (acao, id, texto, confirma = 'Toque de novo para excluir', classe = 'discreto') => botao(acao, id, e.excluir === id ? confirma : texto, `class="${classe} ${e.excluir === id ? 'perigo' : ''}"`);
  // Férias e folgas de vários dias, com quem já tinha marcado no período para o profissional avisar.
  function ausenciasDe(p) {
    const f = e.ausencia, periodo = a => a.de === a.ate ? dataComAno(a.de) : `${dataComAno(a.de)} a ${dataComAno(a.ate)}`;
    const cartoes = base.ausencias.filter(a => a.profissionalId === p.id).map(a => {
      const marcados = base.reservas.filter(r => r.profissionalId === p.id && r.status === 'marcado' && r.dia >= hoje() && r.dia >= a.de && r.dia <= a.ate);
      return `<div class="linha periodo-ausente"><span><b>${nomeDoMotivo(a)}: ${periodo(a)}</b><small>${marcados.length ? `<b>${quantas(marcados.length, 'cliente já marcado', 'clientes já marcados')}.</b> Toque para avisar:` : 'Ninguém marcado neste período.'}</small></span>${excluivel('excluirAusencia', a.id, 'Remover', 'Toque de novo')}
        ${marcados.length ? `<div class="faixa">${marcados.map(r => botao('abrir', r.id, `${esc(r.nome.split(' ')[0])}, ${dataCurta(r.dia)} ${Regras.emHora(r.inicio)}`)).join('')}</div>` : ''}</div>`;
    }).join('');
    return `<h2>Férias ou folga de vários dias</h2>${cartoes}
      <div class="filtros ausencia"><label>De<input type="date" data-ausencia="de" data-validar="data" value="${f.de}" min="${hoje()}"></label><label>Até<input type="date" data-ausencia="ate" data-validar="data" data-opcional data-antes="Precisa ser depois do começo." value="${f.ate}" min="${f.de || hoje()}"></label>
      <label>Motivo<select data-ausencia="motivo">${MOTIVOS.map(([v, t]) => `<option value="${v}" ${v === f.motivo ? 'selected' : ''}>${t}</option>`).join('')}</select></label>${botao('criarAusencia', '', 'Adicionar', 'class="principal"')}</div>
      <p><small>O cliente vê só que não há vaga, sem o motivo.</small></p>`;
  }
  function almocoDe(p) {
    const f = base.ficha.funcionamento, tempos = [...Regras.horarios(base.ficha), Regras.emMinutos(f.fecha)], [inicio, fim] = p.almoco || [];
    const opcoes = (lista, atual) => [...new Set(atual === undefined ? lista : [...lista, atual])].sort((a, b) => a - b).map(t => `<option value="${t}" ${t === atual ? 'selected' : ''}>${Regras.emHora(t)}</option>`).join('');
    const marcados = p.almoco ? base.reservas.filter(r => r.profissionalId === p.id && r.dia >= hoje() && r.status === 'marcado' && r.inicio < fim && r.inicio + r.minutos > inicio).length : 0;
    return `<h2>Almoço</h2><div class="dupla almoco"><label>Começa<select data-almoco="inicio"><option value="">Não para</option>${opcoes(tempos.slice(0, -1), inicio)}</select></label>
      ${p.almoco ? `<label>Termina<select data-almoco="fim">${opcoes(tempos.filter(t => t > inicio), fim)}</select></label>` : ''}</div>
      <p><small>Vale todos os dias, só para ${esc(p.nome)}. ${marcados ? `<b>${quantas(marcados, 'cliente já marcado', 'clientes já marcados')} nesse horário ${marcados === 1 ? 'continua' : 'continuam'} na agenda.</b>` : 'Os clientes não conseguem marcar nesse horário.'}</small></p>`;
  }
  // Na semana, a opção aparece qualquer que seja o dia selecionado.
  const feriadosDaSemana = () => Array.from({ length: 7 }, (_, i) => Regras.somarDias(Regras.semanaDe(e.dia).de, i)).filter(dia => dia >= hoje());
  // Fica fora do #app: a atualização da agenda a cada minuto não apaga o que está sendo preenchido.
  function abrirModal(conteudo, aoSalvar, { salvar: rotulo = 'Salvar', aviso = 'Salvo', classe = '' } = {}) {
    const modal = document.createElement('dialog');
    modal.className = `modal ${classe}`;
    modal.setAttribute('aria-labelledby', 'modal-titulo');
    modal.innerHTML = `<form novalidate>${conteudo}<p class="erro" role="alert"></p><div class="dupla"><button type="button" class="fechar">Cancelar</button><button class="principal">${rotulo}</button></div></form>`;
    let tentou = false;
    modal.addEventListener('close', async () => {
      modal.remove();
      if (!tentou) return;
      await recarregar().catch(Comum.avisar);
      mostrar();
    });
    // Só fecha quando deu certo: um erro não joga fora o que foi digitado.
    modal.querySelector('form').addEventListener('submit', async ev => {
      ev.preventDefault();
      const salvar = modal.querySelector('.principal'), erro = modal.querySelector('.erro');
      if (salvar.hasAttribute('aria-busy') || !Campos.validar(ev.target)) return;
      erro.textContent = '';
      ocupar(salvar);
      tentou = true;
      try { await aoSalvar(modal); modal.close(); if (aviso) Comum.confirmar(aviso); }
      catch (x) { const texto = Comum.textoDaFalha(x); if (!Campos.recusar(ev.target, x.message, texto)) erro.textContent = texto; ocupar(salvar, false); }
    });
    modal.querySelector('.fechar').addEventListener('click', () => modal.close());
    document.body.append(modal);
    modal.showModal();
    return modal;
  }
  function escolherFeriados(valor) {
    const [dias, ids] = valor.split(':').map(x => x.split(',')), porPessoa = ids.length > 1;
    const opcao = (dia, id, titulo, detalhe) => `<label class="marca"><input type="checkbox" data-dia="${dia}" data-id="${id}" ${aberto(dia, id) ? 'checked' : ''}><span><b>${titulo}</b>${detalhe ? `<small>${detalhe}</small>` : ''}</span></label>`;
    const quem = ehAdministrador && base.ficha.equipe.length > 1 ? esc(pessoa(ids[0]).nome) : 'você';
    abrirModal(`<h2 id="modal-titulo">${porPessoa ? `Quem vai trabalhar em ${dataCurta(dias[0])}?` : `Em quais feriados ${quem} vai trabalhar?`}</h2><p>${porPessoa ? `${Regras.feriado(dias[0])}. Quem ficar desmarcado não aparece para o cliente neste dia.` : 'Os dias desmarcados ficam fechados.'}</p>
      ${porPessoa ? ids.map(id => opcao(dias[0], id, esc(pessoa(id).nome))).join('') : dias.map(dia => opcao(dia, ids[0], `${nomeDoDia(dia)}, ${dataCurta(dia)}`, Regras.feriado(dia))).join('')}
      <p><small>Fechar um dia não cancela quem já marcou.</small></p>`, async modal => {
      for (const c of modal.querySelectorAll('input')) if (c.checked !== c.defaultChecked) await Dados.definirFeriado(n, c.dataset.id, c.dataset.dia, c.checked);
    });
  }
  const campoSenha = (rotulo, nome, nova) => Campos.senha(rotulo, `name="${nome}" ${nova ? 'data-validar="senha" autocomplete="new-password"' : 'data-validar="preenchido" data-sem-certo autocomplete="current-password"'}`);
  function novaSenha(id) {
    const u = base.usuarios.find(x => x.id === id);
    abrirModal(`<h2 id="modal-titulo">Nova senha</h2><p>Para ${esc(pessoa(u.profissionalId).nome)} (${esc(u.email)}). Quem estiver usando a senha antiga sai na hora.</p>${campoSenha('Nova senha, com 8 caracteres ou mais', 'senha', true)}`,
      modal => Dados.redefinirSenha(n, id, modal.querySelector('[name=senha]').value));
  }
  function trocarMinhaSenha() {
    abrirModal(`<h2 id="modal-titulo">Trocar minha senha</h2><p>Seus outros aparelhos vão pedir a senha nova.</p>${campoSenha('Senha atual', 'atual', false)}${campoSenha('Nova senha, com 8 caracteres ou mais', 'nova', true)}`,
      modal => Dados.minhaSenha(n, modal.querySelector('[name=atual]').value, modal.querySelector('[name=nova]').value));
  }
  // Funcionários com acesso ao painel. O administrador é cadastrado na instalação.
  function usuarios() {
    const f = e.usuario, semAcesso = base.ficha.equipe.filter(p => !base.usuarios.some(u => u.profissionalId === p.id));
    const campo = (nome, rotulo, tipo, extra = '') => `<label>${rotulo}<input type="${tipo}" data-usuario="${nome}" data-validar="${nome}" value="${esc(f[nome])}" ${extra}></label>`;
    return `<section class="usuarios"><h2>Usuários</h2><p>Cada funcionário entra com o próprio e-mail e vê só a agenda, os horários e os relatórios dele.</p>
      ${base.usuarios.map(u => `<div class="linha"><span><b>${u.nivel === 1 ? 'Administrador' : esc(pessoa(u.profissionalId).nome)}</b><small>${esc(u.email)}</small></span>${u.nivel === 1 ? '<small>Acesso total</small>' : `<span class="opcoes">${botao('novaSenha', u.id, 'Nova senha', 'class="discreto"')}${excluivel('excluirUsuario', u.id, 'Excluir')}</span>`}</div>`).join('')}
      <h2>Novo usuário</h2><div class="filtros novo-usuario"><label>Profissional<select data-usuario="profissionalId"><option value="">Novo na equipe</option>${semAcesso.map(p => `<option value="${p.id}" ${p.id === f.profissionalId ? 'selected' : ''}>${esc(p.nome)}</option>`).join('')}</select></label>
      ${f.profissionalId ? '' : campo('nome', 'Nome', 'text', 'maxlength="40" autocomplete="off"')}${campo('email', 'E-mail', 'email', `maxlength="120" autocomplete="off" data-usados="${esc(base.usuarios.map(u => u.email).join())}"`)}${Campos.senha('Senha inicial', `data-usuario="senha" data-validar="senha" value="${esc(f.senha)}" autocomplete="new-password"`)}${botao('criarUsuario', '', 'Cadastrar', 'class="principal"')}</div>
      <p><small>Excluir tira o acesso na hora e o profissional some da tela do cliente. Os atendimentos dele continuam na agenda e nos relatórios.</small></p></section>`;
  }
  const quantas = (total, um, varios) => `${total} ${total === 1 ? um : varios}`;
  const abas = () => `<div class="abas">${ABAS.map(a => botao('tela', a[0], a[1], marcado(a[0] === e.tela))).join('')}</div>`;
  const cabecalhoImpresso = titulo => `<p class="so-impressao"><b>${esc(base.ficha.nome)}</b><br>${titulo}</p>`;
  const imprimir = botao('imprimir', '', 'Imprimir ou PDF');
  const verMais = r => r.temMais ? botao('mais', '', 'Mostrar mais', 'class="linha mais"') : '';
  const numeros = lista => `<dl class="numeros">${lista.map(([t, v]) => `<div><dt>${t}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
  // Registros agrupados por dia. No cliente, o nome dá lugar ao serviço.
  function registros(itens, comNome) {
    let dia = '';
    return itens.map(r => {
      const novo = r.dia !== dia, equipe = base.ficha.equipe.length > 1 ? ' com ' + esc(r.profissional) : '';
      dia = r.dia;
      const conteudo = `<b class="hora">${Regras.emHora(r.inicio)}</b><span><b>${esc(comNome ? r.nome : r.servico)}</b><small>${comNome ? esc(r.servico) + equipe : esc(r.profissional)}</small></span><span class="valor"><b>${reais(r.preco)}</b><small>${NOME_DA_SITUACAO[r.status]}</small></span>`;
      return (novo ? `<h2>${nomeDoDia(dia)}, ${dataComAno(dia)}</h2>` : '') + (comNome ? botao('cliente', r.chave, conteudo, `class="linha registro ${r.status}"`) : `<div class="linha registro ${r.status}">${conteudo}</div>`);
    }).join('');
  }
  const envio = (alvo, atual, nome, p) => `<div class="imagem"><label class="envio">${atual ? 'Trocar' : 'Enviar'} ${nome}<input type="file" accept="image/*" data-imagem="${alvo}" data-profissional="${p ? p.id : ''}" ${p ? `aria-label="Foto de ${esc(p.nome)}"` : ''}></label>${atual ? botao('removerImagem', `${alvo}:${p ? p.id : ''}`, 'Remover', `class="discreto" aria-label="Remover ${nome}${p ? ' de ' + esc(p.nome) : ''}"`) : ''}</div>`;
  const barras = (titulo, itens) => {
    const maior = Math.max(1, ...itens.map(i => i[1]));
    return itens.length ? `<div><h2>${titulo}</h2>${itens.map(([nome, v]) => `<div class="barra"><span>${esc(nome)}</span><b>${reais(v)}</b><i style="width:${v / maior * 100}%"></i></div>`).join('')}</div>` : '';
  };

  const resumoDoServico = s => `<span><b>${esc(s.nome)}</b><small>${reais(s.preco)}, ${Regras.duracao(s.minutos)}${s.visivel ? '' : ', escondido do cliente'}</small></span>${icone('abaixo')}`;
  const equipeNoDesktop = () => `<div class="so-desktop">${faixaDaEquipe(base.ficha.equipe, e.profissionalId)}</div>`;
  const aba = (tela, nome, conteudo) => `<section class="aba ${e.aba[tela] === nome ? 'ativa' : ''}">${conteudo}</section>`;
  const nomeDoPeriodo = f => { const k = Object.keys(ATALHOS).find(a => { const p = ATALHOS[a](); return p.de === f.de && p.ate === f.ate; }); return { 7: '7 dias', 30: '30 dias', mes: 'Este mês', passado: 'Mês passado' }[k] || `${dataComAno(f.de)} a ${dataComAno(f.ate)}`; };
  const buscaNoCelular = (f, extra = '') => `<div class="so-celular"><div class="busca-rapida"><label>${icone('lupa')}<input type="search" data-filtro="busca" value="${esc(f.busca)}" placeholder="Nome ou WhatsApp" aria-label="Buscar cliente" maxlength="60" enterkeyhint="search"></label>${extra}</div></div>`;
  // Filtros ligados ficam à vista e saem com um toque.
  function filtrosDoCelular(f) {
    const ligados = [['profissionalId', f.profissionalId && pessoa(f.profissionalId).nome], ['situacao', f.situacao !== 'todos' && SITUACOES.find(s => s[0] === f.situacao)[1]]].filter(x => x[1]);
    return buscaNoCelular(f, botao('filtrar', '', `${icone('filtro')}Filtros${ligados.length ? `<b class="conta">${ligados.length}</b>` : ''}`))
      + `<div class="so-celular"><div class="ligados">${botao('filtrar', 'periodo', `${nomeDoPeriodo(f)}${icone('abaixo')}`)}${ligados.map(([campo, texto]) => botao('limparFiltro', campo, esc(texto) + icone('fechar'), `aria-label="Tirar o filtro ${esc(texto)}"`)).join('')}</div></div>`;
  }
  // O que a barra do topo mostra em cada tela, no celular: título, informação e a ação principal.
  function barra() {
    const p = pessoa(e.profissionalId), equipe = base.ficha.equipe.length > 1, r = e.tela === 'atendimento' ? atual() : null, visiveis = base.ficha.servicos.filter(s => s.visivel).length;
    const diaCurto = dia => dia === hoje() ? `Hoje, ${dataCurta(dia)}` : `${nomeDoDia(dia)}, ${dataCurta(dia)}`, { de, ate } = Regras.semanaDe(e.dia);
    const quem = equipe ? botao('escolherProfissional', '', `<span>${esc(p.nome)}</span>${icone('abaixo')}`, `class="acao" aria-label="Ver outro profissional. Agora: ${esc(p.nome)}"`) : '';
    const exportar = botao('exportar', '', icone('baixar'), 'class="acao" aria-label="Baixar ou imprimir"');
    const cliente = relatorio.cliente?.itens[0];
    const daSemana = Array.from({ length: 7 }, (_, i) => Regras.somarDias(de, i)).flatMap(dia => doDia(p.id, dia));
    const INFO = {
      agenda: () => e.visao === 'semana' ? [`${dataCurta(de)} a ${dataCurta(ate)}`, resumo(daSemana, ate), quem] : [diaCurto(e.dia), resumo(doDia(p.id)), quem],
      lembretes: () => ['Lembrar clientes', diaCurto(e.dia)], atendimento: () => [esc(r.nome), quando(r)],
      ganhos: () => ['Relatórios', esc(base.ficha.nome), exportar], historico: () => ['Relatórios', esc(base.ficha.nome), exportar], clientes: () => ['Relatórios', esc(base.ficha.nome), exportar],
      cliente: () => [cliente ? esc(cliente.nome) : 'Cliente não encontrado', cliente ? esc(cliente.whatsapp || 'Sem WhatsApp') : ''], pendentes: () => ['O cliente veio?', quantas(ganhos.pendentes.length, 'atendimento', 'atendimentos') + ' para confirmar'],
      bloqueios: () => ['Horários', p.almoco ? `Almoço das ${Regras.emHora(p.almoco[0])} às ${Regras.emHora(p.almoco[1])}` : 'Sem pausa para almoço', quem],
      servicos: () => ['Serviços', `${visiveis} à vista do cliente`, botao('novoServico', '', `${icone('mais')}<span>Novo</span>`, 'class="acao" aria-label="Novo serviço"')],
      marca: () => ['Meu negócio', esc(base.ficha.nome)], conta: () => ['Minha conta', esc(base.usuario.email)]
    };
    const [titulo, info, acao = ''] = INFO[e.tela](), volta = { lembretes: 'agenda', atendimento: 'agenda', pendentes: 'ganhos', cliente: origemDoCliente }[e.tela];
    const guias = e.tela === 'agenda' ? [['visao', 'dia', 'Dia', e.visao === 'dia'], ['visao', 'semana', 'Semana', e.visao === 'semana']]
      : ABAS.some(a => a[0] === e.tela) ? ABAS.map(a => ['tela', a[0], a[1], a[0] === e.tela]) : (GUIAS[e.tela] || []).map(a => ['aba', a[0], a[1], a[0] === e.aba[e.tela]]);
    return `<header class="cabecalho so-celular"><div class="linha-do-topo">${volta ? botao('tela', volta, icone('voltar'), 'class="acao" aria-label="Voltar"') : `<span class="selo">${logo(base.ficha)}</span>`}<div><h1>${titulo}</h1><p>${info}</p></div>${acao}</div>
      ${guias.length ? `<div class="guias">${guias.map(g => botao(g[0], g[1], g[2], marcado(g[3]))).join('')}</div>` : ''}</header>`;
  }
  // Folha que sobe de baixo, com opções. O toque vale como se fosse na tela.
  function abrirFolha(titulo, opcoes) {
    const folha = document.createElement('dialog');
    folha.className = 'modal folha';
    folha.setAttribute('aria-labelledby', 'folha-titulo');
    folha.innerHTML = `<h2 id="folha-titulo">${titulo}</h2>${opcoes}<button class="fechar">Cancelar</button>`;
    folha.addEventListener('close', () => folha.remove());
    folha.addEventListener('click', ev => {
      if (ev.target === folha || ev.target.closest('button, a')) folha.close();
      if (ev.target.closest('[data-acao]')) agir(ev);
    });
    document.body.append(folha);
    folha.showModal();
  }
  const escolherProfissional = () => abrirFolha('De quem é a agenda?', base.ficha.equipe.map(p => botao('profissional', p.id, `<span class="pessoa">${rosto(p)}<b>${esc(p.nome)}</b></span>`, `class="linha" ${marcado(p.id === e.profissionalId)}`)).join(''));
  const exportar = () => abrirFolha('Baixar ou imprimir', `${e.tela === 'historico' ? `<a class="linha" href="${esc(Dados.enderecoDaPlanilha(n, filtros.historico))}" download><span><b>Planilha</b><small>Com os filtros que estão ligados</small></span></a>` : ''}${botao('imprimir', '', '<span><b>Imprimir ou PDF</b><small>Só o que aparece neste relatório</small></span>', 'class="linha"')}`);
  function filtrar() {
    const f = filtros.historico, opcoes = (lista, atual) => lista.map(([v, t]) => `<option value="${v}" ${v === atual ? 'selected' : ''}>${esc(t)}</option>`).join('');
    const modal = abrirModal(`<h2 id="modal-titulo">Filtros</h2><div class="atalhos">${[['7', '7 dias'], ['30', '30 dias'], ['mes', 'Este mês'], ['passado', 'Mês passado']].map(([v, t]) => `<button type="button" data-atalho="${v}" ${marcado(t === nomeDoPeriodo(f))}>${t}</button>`).join('')}</div>
      <div class="dupla"><label>De<input type="date" name="de" data-validar="data" data-sem-certo value="${f.de}" max="${hoje()}"></label><label>Até<input type="date" name="ate" data-validar="data" data-sem-certo data-antes="Precisa ser depois do começo." value="${f.ate}" min="${f.de}" max="${hoje()}"></label></div>
      ${base.ficha.equipe.length > 1 ? `<label>Profissional<select name="profissionalId">${opcoes([['', 'Todos'], ...base.ficha.equipe.map(p => [p.id, p.nome])], f.profissionalId)}</select></label>` : ''}<label>Situação<select name="situacao">${opcoes(SITUACOES, f.situacao)}</select></label>`,
      () => { for (const c of modal.querySelectorAll('[name]')) f[c.name] = c.value; }, { salvar: 'Ver atendimentos', aviso: '', classe: 'folha' });
    const [de, ate] = ['de', 'ate'].map(x => modal.querySelector(`[name=${x}]`));
    const marcarAtalho = v => modal.querySelectorAll('[data-atalho]').forEach(b => b.setAttribute('aria-pressed', b.dataset.atalho === v));
    modal.addEventListener('click', ev => { const v = ev.target.dataset.atalho; if (!v) return; const p = ATALHOS[v](); de.value = ate.min = p.de; ate.value = p.ate; marcarAtalho(v); [de, ate].forEach(c => Campos.conferir(c)); });
    modal.addEventListener('change', ev => { if (ev.target.type !== 'date') return; ate.min = de.value; marcarAtalho(''); if (ate.value) Campos.conferir(ate); });
  }

  const telas = {
    agenda() {
      if (e.visao === 'semana') return telas.semana();
      // No celular aparece só o profissional escolhido; no desktop, a equipe inteira lado a lado.
      const equipe = base.ficha.equipe.filter(p => p.atende || p.id === e.profissionalId || doDia(p.id).length).map(p => ({ ...p, lista: doDia(p.id) }));
      const titulo = dataDe(e.dia).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
      const escolhido = equipe.find(p => p.id === e.profissionalId);
      const naFaixa = dias().some(d => d.dia === e.dia);
      return `${topo(`<span class="so-celular">Agenda de ${esc(escolhido.nome)}</span><span class="so-desktop maiuscula">${titulo}</span>`, `<span class="so-celular">${naFaixa ? '' : `${nomeDoDia(e.dia)}, ${dataCurta(e.dia)}: `}${resumo(escolhido.lista)}</span><span class="so-desktop">${resumo(equipe.flatMap(p => p.lista))}</span>`)}
        ${faixaDeDias(dias(), e.dia)}${avisoDeLembrete()}${avisoDeFeriado([e.dia], equipe)}
        <div class="quadro" style="--equipe:${equipe.length}">${reguaDeHoras()}${equipe.map(p => `<section class="${p.id === e.profissionalId ? 'escolhido' : ''}"><h2 class="so-desktop">${p.foto ? rosto(p) : ''}<span>${esc(p.nome)}<small>${ausenciaEm(p.id, e.dia) && !p.lista.length ? `${nomeDoMotivo(ausenciaEm(p.id, e.dia))} até ${dataComAno(ausenciaEm(p.id, e.dia).ate)}` : resumo(p.lista)}</small></span></h2><div class="so-desktop">${agendaDe(p)}</div>${p.id === e.profissionalId ? `<div class="so-celular">${agendaDe(p, e.dia, true)}</div>` : ''}</section>`).join('')}</div>`;
    },
    // No celular, um cartão por dia; no desktop, os dias lado a lado com as horas alinhadas.
    semana() {
      const { de, ate } = Regras.semanaDe(e.dia), p = pessoa(e.profissionalId);
      const semana = Array.from({ length: 7 }, (_, i) => Regras.somarDias(de, i)).map(dia => ({ dia, aberto: aberto(dia, p.id), lista: doDia(p.id, dia) }));
      const destaque = d => atendeNaSemana(d.dia) && !d.aberto ? 'dia-feriado' : d.dia === hoje() ? 'dia-hoje' : '';
      const fechado = d => `Fechado${atendeNaSemana(d.dia) ? ': ' + Regras.feriado(d.dia) : ''}`;
      const cartoes = semana.map(d => !atendeNaSemana(d.dia) && !d.lista.length ? `<div class="linha fechado"><b>${nomeDoDia(d.dia)}, ${dataCurta(d.dia)}</b><small>Fechado</small></div>`
        : botao('abrirDia', d.dia, `<span><b>${nomeDoDia(d.dia)}, ${dataCurta(d.dia)}</b><small>${d.aberto && ausenciaEm(p.id, d.dia) ? nomeDoMotivo(ausenciaEm(p.id, d.dia)) + (d.lista.length ? ': ' : '') : ''}${d.lista.length ? d.lista.map(r => Regras.emHora(r.inicio) + ' ' + esc(r.nome.split(' ')[0])).join(', ') : d.aberto ? (ausenciaEm(p.id, d.dia) ? '' : 'Sem clientes') : fechado(d)}</small></span><b>${d.lista.length}</b>`, `class="linha ${destaque(d)} ${d.lista.length ? '' : 'sem-cliente'}"`)).join('');
      const colunas = semana.filter(d => d.lista.length || atendeNaSemana(d.dia));
      return `${topo(`${dataCurta(de)} a ${dataCurta(ate)}`, `Semana de ${esc(p.nome)}: ${resumo(semana.flatMap(d => d.lista), ate)}`)}
        <div class="semana-nav">${equipeNoDesktop()}<div class="dupla">${botao('mudarSemana', -7, '‹ Anterior')}${botao('mudarSemana', 7, 'Próxima ›')}</div></div>${avisoDeFeriado(feriadosDaSemana(), [p])}
        <div class="so-celular">${cartoes}</div>
        <div class="so-desktop"><div class="quadro da-semana" style="--equipe:${colunas.length}">${reguaDeHoras()}${colunas.map(d => `<section class="${destaque(d)}"><h2><span>${nomeDoDia(d.dia)}, ${dataCurta(d.dia)}<small>${d.aberto || d.lista.length ? `${Regras.feriado(d.dia) ? 'Feriado, ' : ''}${d.lista.length} ${d.lista.length === 1 ? 'cliente' : 'clientes'}` : Regras.feriado(d.dia) || 'Fechado'}</small></span></h2>${agendaDe({ ...p, lista: d.lista }, d.dia)}</section>`).join('')}</div></div>`;
    },
    lembretes() {
      const lista = paraLembrar(e.dia);
      return `${botao('tela', 'agenda', '‹ Agenda', 'class="voltar"')}<h1>Lembrar clientes de ${diaPorExtenso(e.dia)}</h1><p>Cada toque abre o WhatsApp com a mensagem pronta. Você só aperta enviar.</p>${faixaDeDias(dias(), e.dia)}
        ${lista.length ? lista.map(r => `<a class="linha" data-lembrar="${r.id}" target="_blank" rel="noopener" href="${esc(linkWhatsApp(r.whatsapp, MENSAGENS[1][1](r)))}"><span><b>${Regras.emHora(r.inicio)} ${esc(r.nome)}</b><small>${esc(r.servico)}${base.ficha.equipe.length > 1 ? ' com ' + esc(pessoa(r.profissionalId).nome) : ''}</small></span><small>${r.lembrado ? 'Avisado' : 'Avisar'}</small></a>`).join('') : '<h2>Ninguém para lembrar</h2><p>Quando alguém marcar para esse dia, aparece aqui.</p>'}`;
    },
    ganhos() {
      const semana = e.periodo === 'semana', { de, ate } = periodo(), r = ganhos, quantos = r.pendentes.length;
      const titulo = semana ? `${dataCurta(de)} a ${dataCurta(ate)}` : dataDe(de).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
      return `${abas()}${cabecalhoImpresso('Ganhos')}<div class="dupla escolha-periodo">${botao('periodo', 'semana', 'Semana', marcado(semana))}${botao('periodo', 'mes', 'Mês', marcado(!semana))}</div>
        <div class="periodo">${botao('mudarPeriodo', -1, '‹', 'aria-label="Período anterior"')}<h1 class="maiuscula">${titulo}</h1>${botao('mudarPeriodo', 1, '›', 'aria-label="Próximo período"')}</div>
        <div class="total"><small>Recebido</small><strong>${reais(r.recebido)}</strong><small>${r.atendidos} ${r.atendidos === 1 ? 'atendimento' : 'atendimentos'}</small></div>
        <dl class="numeros"><div><dt>Previsto</dt><dd>${reais(r.previsto)}</dd></div><div><dt>A confirmar</dt><dd>${reais(r.aConfirmar)}</dd></div><div><dt>${r.faltas} ${r.faltas === 1 ? 'falta' : 'faltas'}</dt><dd>${reais(r.perdido)}</dd></div></dl>
        ${quantos ? botao('tela', 'pendentes', `<span><b>Confirmar ${quantos} ${quantos === 1 ? 'atendimento' : 'atendimentos'}</b><small>Já passaram e falta dizer se o cliente veio</small></span><b>${reais(r.aConfirmar)}</b>`, 'class="linha"') : ''}
        <div class="graficos">${base.ficha.equipe.length > 1 ? barras('Por profissional', r.porProfissional) : ''}${barras('Por serviço', r.porServico)}</div>
        <p><br><small>Só entra em “Recebido” o atendimento marcado como concluído.</small></p><div class="so-desktop"><div class="acoes">${imprimir}</div></div>`;
    },
    historico() {
      const f = filtros.historico, r = relatorio.historico, s = r.resumo;
      const atalho = Object.keys(ATALHOS).find(k => { const p = ATALHOS[k](); return p.de === f.de && p.ate === f.ate; });
      const lista = (campo, rotulo, opcoes) => `<label>${rotulo}<select data-filtro="${campo}">${opcoes.map(([v, t]) => `<option value="${v}" ${v === f[campo] ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
      return `${abas()}${cabecalhoImpresso(`Histórico de ${dataComAno(f.de)} a ${dataComAno(f.ate)}`)}
        ${filtrosDoCelular(f)}<div class="so-desktop"><div class="faixa">${[['7', '7 dias'], ['30', '30 dias'], ['mes', 'Este mês'], ['passado', 'Mês passado']].map(a => botao('atalho', a[0], a[1], marcado(a[0] === atalho))).join('')}</div>
        <div class="filtros"><label>De<input type="date" data-filtro="de" data-validar="data" data-sem-certo value="${f.de}" max="${hoje()}"></label><label>Até<input type="date" data-filtro="ate" data-validar="data" data-sem-certo value="${f.ate}" max="${hoje()}"></label>
        ${base.ficha.equipe.length > 1 ? lista('profissionalId', 'Profissional', [['', 'Todos'], ...base.ficha.equipe.map(p => [p.id, p.nome])]) : ''}${lista('situacao', 'Situação', SITUACOES)}
        <label class="busca">Buscar cliente<input type="search" data-filtro="busca" value="${esc(f.busca)}" placeholder="Nome ou WhatsApp" maxlength="60"></label></div></div>
        ${numeros([['Atendidos', s.atendidos], ['Recebido', reais(s.recebido)], ['Faltas', s.faltas]])}
        ${s.registros ? `<div class="so-desktop"><div class="acoes"><a class="linha" href="${esc(Dados.enderecoDaPlanilha(n, f))}" download>Baixar planilha</a>${imprimir}</div></div>${registros(r.itens, true)}${verMais(r)}` : '<h2>Nada neste período</h2><p>Mude as datas ou os filtros para ver outros atendimentos.</p>'}`;
    },
    clientes() {
      const f = filtros.clientes, r = relatorio.clientes;
      return `${abas()}${cabecalhoImpresso('Clientes')}${buscaNoCelular(f)}<div class="faixa ordens">${[['frequentes', 'Mais frequentes'], ['gastaram', 'Mais gastaram'], ['sumidos', 'Sumidos']].map(a => botao('ordem', a[0], a[1], marcado(a[0] === f.ordem))).join('')}</div>
        <div class="so-desktop"><div class="filtros"><label class="busca">Buscar cliente<input type="search" data-filtro="busca" value="${esc(f.busca)}" placeholder="Nome ou WhatsApp" maxlength="60"></label></div></div>
        ${f.ordem === 'sumidos' ? '<p>Primeiro, quem está há mais tempo sem voltar.</p>' : ''}
        ${r.itens.length ? `<div class="so-desktop"><div class="acoes">${imprimir}</div></div>` + r.itens.map(c => botao('cliente', c.chave, `<span><b>${esc(c.nome)}</b><small>${quantas(c.visitas, 'visita', 'visitas')}${c.faltas ? ', ' + quantas(c.faltas, 'falta', 'faltas') : ''}. Última em ${dataComAno(c.ultima)}</small></span><b>${reais(c.total)}</b>`, 'class="linha"')).join('') + verMais(r) : '<h2>Nenhum cliente</h2><p>Aqui aparece quem já teve atendimento marcado como concluído.</p>'}`;
    },
    cliente() {
      const r = relatorio.cliente, s = r.resumo, c = r.itens[0];
      const voltar = botao('tela', origemDoCliente, `‹ ${origemDoCliente === 'clientes' ? 'Clientes' : 'Histórico'}`, 'class="voltar"');
      if (!c) return `${voltar}<h1>Cliente não encontrado</h1>`;
      return `${voltar}${cabecalhoImpresso('Histórico do cliente')}<h1>${esc(c.nome)}</h1><p>${esc(c.whatsapp || 'Sem WhatsApp')}</p>
        ${numeros([['Visitas', s.atendidos], ['Total gasto', reais(s.recebido)], ['Faltas', s.faltas], ['Última visita', s.ultima ? dataComAno(s.ultima) : 'Nenhuma']])}
        <div class="acoes">${c.whatsapp ? `<a class="linha" target="_blank" rel="noopener" href="${esc(linkWhatsApp(c.whatsapp, MENSAGENS[2][1](c)))}">Chamar de volta no WhatsApp</a>` : ''}${imprimir}</div>
        ${registros(r.itens, false)}${verMais(r)}`;
    },
    pendentes() {
      const lista = ganhos.pendentes;
      return `${botao('tela', 'ganhos', '‹ Ganhos', 'class="voltar"')}<h1>O cliente veio?</h1><p>${lista.length ? 'Concluído entra em “Recebido”. Falta fica separada.' : 'Tudo confirmado neste período.'}</p>
        ${lista.map(r => `<div class="linha pendente"><span><b>${esc(r.nome)}</b><small>${quando(r)}<br>${esc(r.servico)}${base.ficha.equipe.length > 1 ? ' com ' + esc(pessoa(r.profissionalId).nome) : ''}, ${reais(r.preco)}</small></span><div class="dupla">${botao('confirmar', r.id + ':concluido', 'Concluído', `aria-label="Concluído: ${esc(r.nome)}"`)}${botao('confirmar', r.id + ':faltou', 'Faltou', `aria-label="Faltou: ${esc(r.nome)}"`)}</div></div>`).join('')}`;
    },
    atendimento() {
      const r = atual(), texto = MENSAGENS[e.mensagem][1](r);
      return `${botao('tela', 'agenda', '<span class="so-celular">‹ Agenda</span><span class="so-desktop">Fechar</span>', 'class="voltar"')}<h1>${esc(r.nome)}</h1><p>${esc(r.whatsapp || 'Sem WhatsApp (reserva de exemplo)')}</p><div class="linha"><span><b>${quando(r)}</b><small>${esc(r.servico)}, ${Regras.duracao(r.minutos)}</small></span><b>${reais(r.preco)}</b></div>
        <h2>Mensagem para enviar</h2><div class="faixa">${MENSAGENS.map((m, i) => botao('mensagem', i, m[0], marcado(i === e.mensagem))).join('')}</div><div class="linha"><span id="texto">${esc(texto)}</span></div>
        <div class="dupla">${botao('copiar', '', 'Copiar', '')}<a class="principal" target="_blank" rel="noopener" href="${esc(linkWhatsApp(r.whatsapp, texto))}">Abrir WhatsApp</a></div>
        <h2>Atendimento</h2><div class="dupla">${botao('status', 'concluido', 'Concluído', marcado(r.status === 'concluido'))}${botao('status', 'faltou', 'Faltou', marcado(r.status === 'faltou'))}</div><br>${excluivel('cancelar', r.id, 'Cancelar e liberar vaga', 'Toque de novo para cancelar', 'linha')}`;
    },
    bloqueios() {
      const inteiro = base.bloqueios.some(b => noDia(b) && b.inicio === null);
      return `<h1>Horários de ${esc(pessoa(e.profissionalId).nome)}</h1>${equipeNoDesktop()}${aba('bloqueios', 'almoco', almocoDe(pessoa(e.profissionalId)))}${aba('bloqueios', 'ferias', ausenciasDe(pessoa(e.profissionalId)))}${aba('bloqueios', 'bloquear', `<h2>Bloquear um dia ou horário</h2><p class="so-desktop">Escolha o dia no calendário: ${diaPorExtenso(e.dia)}.</p>${faixaDeDias(dias(), e.dia)}${avisoDeFeriado([e.dia], [pessoa(e.profissionalId)])}${!aberto(e.dia, e.profissionalId) ? '' : ausenciaEm(e.profissionalId, e.dia) ? `<div class="linha"><span><b>${nomeDoMotivo(ausenciaEm(e.profissionalId, e.dia))} neste dia</b><small>Para liberar, remova o período acima.</small></span></div>` : `<br>
        ${botao('bloquear', '', inteiro ? 'Dia bloqueado. Toque para abrir' : 'Bloquear o dia inteiro', `class="linha" ${marcado(inteiro)}`)}<h2>Ou só alguns horários</h2>
        <div class="grade">${Regras.horariosDe(base.ficha, e.profissionalId).map(t => { const ocupado = base.reservas.some(r => noDia(r) && r.status !== 'cancelado' && t >= r.inicio && t < r.inicio + r.minutos), b = base.bloqueios.some(x => noDia(x) && x.inicio === t); return botao('bloquear', t, Regras.emHora(t), `${marcado(b && !ocupado)} ${ocupado || inteiro ? 'disabled' : ''}`); }).join('')}</div>
        <p><br><small>Riscado: já tem cliente ou o dia está fechado. Bloquear o dia não cancela quem já marcou.</small></p>`}`)}`;
    },
    servicos() {
      return `<h1>Serviços e preços</h1><p>Vale para as próximas reservas. As já marcadas mantêm o preço.</p>${botao('novoServico', '', '+ Novo serviço', 'class="principal novo so-desktop"')}<div class="servicos">${base.ficha.servicos.map((s, i) => `<div class="servico ${e.servico === s.id ? 'aberto' : ''}">${botao('abrirServico', s.id, resumoDoServico(s), `class="linha so-celular" aria-expanded="${e.servico === s.id}"`)}<fieldset><legend>${esc(s.nome)}</legend><label>Nome<input data-campo="servicos.${i}.nome" data-validar="nome" value="${esc(s.nome)}" maxlength="40"></label><div class="dupla"><label>Preço (R$)<input type="number" min="0" step="any" inputmode="decimal" data-campo="servicos.${i}.preco" data-validar="preco" value="${s.preco}"></label><label>Minutos<input type="number" min="30" step="5" inputmode="numeric" data-campo="servicos.${i}.minutos" data-validar="minutos" value="${s.minutos}"></label></div><label class="marca"><input type="checkbox" data-campo="servicos.${i}.visivel" ${s.visivel ? 'checked' : ''}>Mostrar ao cliente</label>${base.ficha.servicos.length > 1 ? excluivel('excluirServico', s.id, 'Excluir serviço') : ''}</fieldset></div>`).join('')}</div>`;
    },
    marca() {
      const f = base.ficha;
      return `<h1>Meu negócio</h1><div class="colunas"><div>${aba('marca', 'dados', `<label>Nome<input data-campo="nome" data-validar="nome" value="${esc(f.nome)}" maxlength="32"></label><label>Frase curta<input data-campo="frase" data-validar="texto" data-opcional value="${esc(f.frase)}" maxlength="60"></label><label>Endereço<input data-campo="endereco" data-validar="texto" data-opcional value="${esc(f.endereco)}" maxlength="80"></label><label>WhatsApp do negócio<input data-campo="whatsapp" type="tel" data-validar="whatsapp" data-opcional value="${esc(f.whatsapp)}" placeholder="(18) 90000-0000" maxlength="20"></label>`)}</div>
        <div>${aba('marca', 'visual', `<h2>Cor da marca</h2><div class="cores">${CORES.map(c => botao('cor', c[0], '', `style="background:${c[0]}" aria-label="${c[1]}" ${marcado(c[0] === f.visual.cor)}`)).join('')}<input type="color" data-campo="visual.cor" value="${esc(f.visual.cor)}" aria-label="Outra cor"></div>
        <h2>Fundo</h2><div class="dupla">${botao('fundo', 'escuro', 'Escuro', marcado(f.visual.fundo === 'escuro'))}${botao('fundo', 'claro', 'Claro', marcado(f.visual.fundo === 'claro'))}</div>
        <h2>Imagens</h2><div class="dupla">${envio('logo', f.visual.logo, 'logo')}${envio('capa', f.visual.capa, 'capa')}</div>`)}
        ${aba('marca', 'equipe', `<h2>Equipe</h2>${f.equipe.map((p, i) => `<div class="membro">${rosto(p)}<label class="marca"><input type="checkbox" data-campo="equipe.${i}.atende" ${p.atende ? 'checked' : ''}>${esc(p.nome)}</label>${envio('foto', p.foto, 'foto', p)}</div>`).join('')}`)}
        </div></div>${aba('marca', 'equipe', usuarios())}${aba('marca', 'conta', `<div class="so-celular"><h2>Na tela do celular</h2><p>No Chrome, abra o menu e toque em “Adicionar à tela inicial”. No iPhone, use Compartilhar, “Adicionar à Tela de Início”.</p></div><div class="acoes"><a class="linha" href="${esc(AGENDA.url)}" target="_blank"><b>Ver como o cliente vê</b></a>${botao('trocarMinhaSenha', '', 'Trocar minha senha', 'class="linha"')}${botao('sair', '', 'Sair', 'class="linha"')}</div>`)}`;
    },
    conta() {
      const p = base.ficha.equipe[0];
      return `<h1>Minha conta</h1><div class="linha"><span><b>${esc(p.nome)}</b><small>${esc(base.usuario.email)}</small></span></div>
        <div class="acoes">${botao('trocarMinhaSenha', '', 'Trocar minha senha')}${botao('sair', '', 'Sair')}</div>
        <div class="so-celular"><h2>Na tela do celular</h2><p>No Chrome, abra o menu e toque em “Adicionar à tela inicial”. No iPhone, use Compartilhar, “Adicionar à Tela de Início”.</p></div>`;
    }
  };
  function mostrar() {
    Comum.aplicarVisual(base.ficha);
    if (e.tela === 'atendimento' && !atual()) e.tela = 'agenda';
    const atendendo = e.tela === 'atendimento', menu = atendendo || e.tela === 'lembretes' ? 'agenda' : ['pendentes', 'historico', 'clientes', 'cliente'].includes(e.tela) ? 'ganhos' : e.tela, desktop = ehDesktop();
    const conteudo = atendendo && desktop ? `<div class="com-detalhe"><div>${telas.agenda()}</div><aside class="detalhe">${telas.atendimento()}</aside></div>` : telas[e.tela]();
    const lateral = ['agenda', 'atendimento', 'lembretes', 'bloqueios'].includes(e.tela) ? calendario(dias(), e.dia) : '';
    // No desktop o atendimento abre ao lado da agenda: a rolagem fica onde estava.
    desenhar(desktop && atendendo ? 'agenda' : e.tela, `${desktop ? '' : barra()}<main class="tela-${atendendo ? 'agenda' : e.tela}">${conteudo}</main><nav aria-label="Menu do profissional"><strong class="so-desktop">${esc(base.ficha.nome)}</strong>${MENU.map(m => botao('tela', m[0], `${icone(m[0])}<span>${m[1]}</span>`, m[0] === menu ? 'aria-current="page"' : '')).join('')}${lateral}</nav>`, atendendo && !desktop || ['lembretes', 'pendentes', 'cliente'].includes(e.tela) ? 1 : 0);
  }
  const periodo = () => e.periodo === 'semana' ? Regras.semanaDe(e.referencia) : Regras.mesDe(e.referencia);
  async function recarregar() {
    base = await Dados.carregar(n, Regras.semanaDe(e.dia).de);
    if (['ganhos', 'pendentes'].includes(e.tela)) { const { de, ate } = periodo(); ganhos = await Dados.ganhos(n, de, ate); }
    if (filtros[e.tela]) relatorio[e.tela] = await buscar(e.tela);
  }
  async function carregarMais() {
    const r = relatorio[e.tela], novo = await buscar(e.tela, r.itens.length);
    r.itens.push(...novo.itens);
    r.temMais = novo.temMais && novo.itens.length > 0;
  }
  // Reduz no aparelho antes de enviar. O Safari não gera WebP: a foto sai em JPG e o logo em PNG, para manter a transparência.
  async function reduzir(arquivo, alvo) {
    const img = await createImageBitmap(arquivo).catch(() => { throw new Error('imagem-invalida'); }), k = Math.min(1, (alvo === 'capa' ? 1600 : 360) / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const gerar = tipo => new Promise(ok => c.toBlob(ok, tipo, .82)), webp = await gerar('image/webp');
    return webp?.type === 'image/webp' ? webp : gerar(alvo === 'logo' ? 'image/png' : 'image/jpeg');
  }
  const salvar = () => Dados.salvarFicha(n, base.ficha);
  // Texto devolvido vira confirmação na tela; false = nada mudou.
  const acoes = {
    tela: v => { e.tela = v; }, profissional: v => { e.profissionalId = v; }, dia: v => { e.dia = v; if (e.tela === 'atendimento') e.tela = 'agenda'; },
    abrir: v => { if (e.tela === 'bloqueios') { e.dia = base.reservas.find(r => r.id === v).dia; e.visao = 'dia'; } e.reserva = v; e.mensagem = 0; e.tela = 'atendimento'; }, mensagem: v => { e.mensagem = Number(v); },
    status: async v => { const novo = atual().status === v ? 'marcado' : v; await Dados.mudarStatus(n, e.reserva, novo); return { concluido: 'Marcado como concluído', faltou: 'Marcado como falta', marcado: 'Situação desfeita' }[novo]; },
    cancelar: async v => { if (e.excluir !== v) { e.excluir = v; return; } e.excluir = ''; await Dados.mudarStatus(n, e.reserva, 'cancelado'); e.tela = 'agenda'; return 'Cancelado. A vaga voltou para a agenda.'; },
    bloquear: v => Dados.alternarBloqueio(n, { profissionalId: e.profissionalId, dia: e.dia, inicio: v === '' ? null : Number(v), minutos: base.ficha.funcionamento.intervalo }),
    feriado: async v => { const [dia, id, acao] = v.split(':'); await Dados.definirFeriado(n, id, dia, acao === 'abrir'); return `${dataCurta(dia)} ${acao === 'abrir' ? 'aberto para clientes' : 'fechado'}`; }, escolherFeriados,
    visao: v => { e.visao = v; if (e.tela === 'atendimento') e.tela = 'agenda'; }, abrirDia: v => { e.dia = v; e.visao = 'dia'; },
    mudarSemana: v => {
      const dia = Regras.somarDias(e.dia, Number(v));
      // Na semana atual, não para num dia que já passou.
      e.dia = dia < hoje() && Regras.semanaDe(dia).ate >= hoje() ? hoje() : dia;
      if (e.tela === 'atendimento') e.tela = 'agenda';
    },
    periodo: v => { e.periodo = v; e.referencia = hoje(); },
    mudarPeriodo: v => { const { de, ate } = periodo(); e.referencia = Regras.somarDias(Number(v) > 0 ? ate : de, Number(v)); },
    atalho: v => { Object.assign(filtros.historico, ATALHOS[v]()); }, ordem: v => { filtros.clientes.ordem = v; },
    cliente: v => { origemDoCliente = e.tela; filtros.cliente.cliente = v; e.tela = 'cliente'; },
    mais: carregarMais,
    // O papel sai completo: carrega o que ainda não apareceu na tela.
    imprimir: async () => { while (relatorio[e.tela]?.temMais) await carregarMais(); mostrar(); print(); },
    confirmar: async v => { const [id, status] = v.split(':'); await Dados.mudarStatus(n, id, status); return status === 'concluido' ? 'Entrou em Recebido' : 'Marcado como falta'; },
    criarAusencia: async () => { if (!Campos.validar(document.querySelector('.ausencia'))) return false; await Dados.criarAusencia(n, { profissionalId: e.profissionalId, ...e.ausencia, ate: e.ausencia.ate || e.ausencia.de }); e.ausencia = { de: '', ate: '', motivo: 'ferias' }; return 'Período adicionado'; },
    excluirAusencia: async v => { if (e.excluir !== v) { e.excluir = v; return; } e.excluir = ''; await Dados.excluirAusencia(n, v); return 'Período removido'; },
    novaSenha, trocarMinhaSenha,
    criarUsuario: async () => { if (!Campos.validar(document.querySelector('.novo-usuario'))) return false; await Dados.criarUsuario(n, e.usuario); e.usuario = { ...USUARIO_VAZIO }; return 'Acesso criado'; },
    excluirUsuario: async v => { if (e.excluir !== v) { e.excluir = v; return; } e.excluir = ''; await Dados.excluirUsuario(n, v); return 'Acesso excluído'; },
    aba: v => { e.aba[e.tela] = v; }, abrirServico: v => { e.servico = e.servico === v ? '' : v; }, escolherProfissional: () => { escolherProfissional(); return false; }, exportar: () => { exportar(); return false; }, filtrar: () => { filtrar(); return false; },
    limparFiltro: v => { filtros.historico[v] = v === 'situacao' ? 'todos' : ''; },
    novoServico: async () => { await Dados.criarServico(n); await recarregar(); e.servico = base.ficha.servicos[0].id; return 'Criado, escondido do cliente. Preencha e marque “Mostrar ao cliente”.'; },
    excluirServico: async v => { if (e.excluir !== v) { e.excluir = v; return; } e.excluir = ''; await Dados.excluirServico(n, v); return 'Serviço excluído'; },
    removerImagem: async v => { const [alvo, id] = v.split(':'); await Dados.removerImagem(n, alvo, id); return 'Imagem removida'; },
    sair: async () => { await Dados.sair(n); location.reload(); },
    cor: async v => { base.ficha.visual.cor = v; await salvar(); return 'Salvo'; }, fundo: async v => { base.ficha.visual.fundo = v; await salvar(); return 'Salvo'; }
  };
  async function agir(ev) {
    const lembrar = ev.target.closest('[data-lembrar]');
    if (lembrar) {
      await Dados.marcarLembrado(n, lembrar.dataset.lembrar).then(recarregar).catch(Comum.avisar);
      return mostrar();
    }
    const b = ev.target.closest('[data-acao]');
    if (!b || b.disabled || b.hasAttribute('aria-busy')) return;
    if (b.dataset.acao === 'copiar') {
      try { await navigator.clipboard.writeText(document.getElementById('texto').textContent); b.textContent = 'Copiada'; } catch { getSelection().selectAllChildren(document.getElementById('texto')); b.textContent = 'Selecionada, copie'; }
      return;
    }
    document.querySelector('.falha')?.remove();
    if (!['excluirServico', 'excluirAusencia', 'excluirUsuario', 'cancelar'].includes(b.dataset.acao)) e.excluir = '';
    let feito, recusa;
    ocupar(b);
    try {
      feito = await acoes[b.dataset.acao](b.dataset.valor);
      if (feito === false) return ocupar(b, false);
      if (!SEM_SERVIDOR.includes(b.dataset.acao)) await recarregar();
    } catch (x) {
      recusa = x;
      await recarregar().catch(() => { if ((['ganhos', 'pendentes'].includes(e.tela) && !ganhos) || (filtros[e.tela] && !relatorio[e.tela])) e.tela = 'agenda'; });
    }
    mostrar();
    if (recusa) { if (!Campos.recusar(document.getElementById('app'), recusa.message, Comum.textoDaFalha(recusa))) Comum.avisar(recusa); }
    else if (typeof feito === 'string') Comum.confirmar(feito);
  }
  document.getElementById('app').addEventListener('click', agir);
  document.getElementById('app').addEventListener('change', async ev => {
    const c = ev.target;
    if (c.dataset.imagem && c.files[0]) {
      ocupar(c.closest('.envio'));
      try { await Dados.enviarImagem(n, await reduzir(c.files[0], c.dataset.imagem), c.dataset.imagem, c.dataset.profissional); await recarregar(); Comum.confirmar('Imagem salva'); } catch (x) { Comum.avisar(x); }
      return mostrar();
    }
    if (c.dataset.usuario) { e.usuario[c.dataset.usuario] = c.value; if (c.dataset.usuario === 'profissionalId') mostrar(); return; }
    if (c.dataset.ausencia) {
      e.ausencia[c.dataset.ausencia] = c.value;
      const ate = document.querySelector('[data-ausencia=ate]');
      ate.min = e.ausencia.de || hoje();
      if (c.dataset.ausencia === 'de' && ate.value < c.value) ate.value = e.ausencia.ate = c.value;
      Campos.conferir(c);
      Campos.conferir(ate);
      return;
    }
    if (c.dataset.almoco) {
      const p = pessoa(e.profissionalId), fecha = Regras.emMinutos(base.ficha.funcionamento.fecha), v = Number(c.value), duracao = p.almoco ? p.almoco[1] - p.almoco[0] : 60;
      // Mudar o começo mantém a duração.
      const novo = c.value === '' ? null : c.dataset.almoco === 'fim' ? [p.almoco[0], v] : [v, Math.min(v + duracao, fecha)];
      try { await Dados.definirAlmoco(n, p.id, novo); await recarregar(); Comum.confirmar('Almoço salvo'); } catch (x) { Comum.avisar(x); }
      return mostrar();
    }
    if (c.dataset.filtro) {
      // Digitar o ano passa por 0002, 0020, 0202: espera completar.
      if (c.type === 'date' && c.value && (c.value < '1900' || !Campos.conferir(c))) return;
      const f = filtros[e.tela], antes = { ...f };
      f[c.dataset.filtro] = c.value.trim();
      if (c.type === 'date' && !c.value) Object.assign(f, antes);
      if (f.de > f.ate) f[c.dataset.filtro === 'de' ? 'ate' : 'de'] = c.value;
      try { await recarregar(); } catch (x) { Object.assign(f, antes); Comum.avisar(x); }
      return mostrar();
    }
    const caminho = c.dataset.campo?.split('.');
    if (!caminho) return;
    const ultimo = caminho.pop(), alvo = caminho.reduce((o, k) => o[k], base.ficha);
    if (c.type === 'checkbox' && !c.checked && (ultimo === 'atende' ? base.ficha.equipe : base.ficha.servicos).filter(x => x[ultimo]).length === 1) { c.checked = true; Comum.avisar(new Error(ultimo === 'atende' ? 'ultimo-profissional' : 'ultimo-visivel')); return; } // sempre sobra um
    if (c.dataset.validar && !Campos.conferir(c)) return; // errado não salva; o motivo fica embaixo do campo
    alvo[ultimo] = c.type === 'checkbox' ? c.checked : c.type === 'number' ? Number(c.value) : c.value.trim();
    try { await salvar(); Comum.confirmar('Salvo'); } catch (x) { Comum.avisar(x); await recarregar().catch(() => {}); mostrar(); }
    if (c.closest('fieldset')) {
      c.closest('fieldset').querySelector('legend').textContent = alvo.nome;
      c.closest('.servico').querySelector('[data-acao=abrirServico]').innerHTML = resumoDoServico(alvo);
    }
    Comum.aplicarVisual(base.ficha);
  });
  Dados.aoMudar(n, async () => { if (!['agenda', 'lembretes', 'ganhos'].includes(e.tela)) return; await recarregar(); mostrar(); });
  matchMedia('(min-width: 900px)').addEventListener('change', mostrar);
  mostrar();
})();
