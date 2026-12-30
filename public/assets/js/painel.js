// Painel do profissional: agenda, lembretes, atendimento, relatórios, horários, serviços e marca.
(async function () {
  const { esc, reais, quando, botao, marcado, faixaDeDias, calendario, ehDesktop, rosto, faixaDaEquipe, linkWhatsApp, desenhar } = Comum, n = Comum.negocio();
  const CORES = [['#d3202e', 'Vermelho'], ['#0b6e75', 'Verde petróleo'], ['#f2b705', 'Amarelo'], ['#2457d6', 'Azul'], ['#c65a1e', 'Cobre'], ['#b0506b', 'Rosa'], ['#6b2a5b', 'Ameixa']];
  const SEM_SERVIDOR = ['dia', 'profissional', 'mensagem', 'abrir', 'visao', 'escolherFeriados', 'novaSenha', 'trocarMinhaSenha', 'mais', 'imprimir', 'sair'];
  // Telas do menu Relatórios.
  const ABAS = [['ganhos', 'Ganhos'], ['historico', 'Histórico'], ['clientes', 'Clientes']];
  const SITUACOES = [['todos', 'Todas'], ['concluido', 'Concluído'], ['aconfirmar', 'A confirmar'], ['faltou', 'Faltou'], ['cancelado', 'Cancelado ou remarcado']];
  const NOME_DA_SITUACAO = { concluido: 'Concluído', faltou: 'Faltou', cancelado: 'Cancelado', marcado: 'A confirmar' };
  let base = await Dados.carregar(n), ganhos = null;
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
  const e = { tela: 'agenda', profissionalId: base.ficha.equipe[0].id, dia: primeiroDia(), reserva: '', mensagem: 0, visao: 'dia', periodo: 'semana', referencia: hoje(), excluir: '', ausencia: { de: '', ate: '', motivo: 'ferias' }, usuario: { ...USUARIO_VAZIO } };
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
  function agendaDe(p, dia = e.dia) {
    const agora = Dados.agora(), minutoAtual = agora.getHours() * 60 + agora.getMinutes();
    const ausente = ausenciaEm(p.id, dia);
    const bloqueado = t => base.bloqueios.some(b => b.profissionalId === p.id && b.dia === dia && (b.inicio === null || (t >= b.inicio && t < b.inicio + b.minutos)));
    const vazios = Regras.horariosDe(base.ficha, p.id).filter(t => !p.lista.some(r => t >= r.inicio && t < r.inicio + r.minutos)).map(t => ({ inicio: t, vazio: true }));
    const almoco = p.almoco ? [{ inicio: p.almoco[0], almoco: p.almoco }] : [];
    const itens = [...almoco, ...p.lista, ...vazios].sort((a, b) => a.inicio - b.inicio);
    const situacao = t => !aberto(dia, p.id) ? 'Fechado' : ausente ? nomeDoMotivo(ausente) : bloqueado(t) ? 'Bloqueado' : dia < hoje() || (dia === hoje() && t <= minutoAtual) ? 'Encerrado' : 'Livre';
    return `<div class="agenda">${itens.map(r => r.almoco ? `<div class="pausa" ${linhas(r.inicio, r.almoco[1] - r.inicio)}><span>${Regras.emHora(r.inicio)}</span><span>Almoço até ${Regras.emHora(r.almoco[1])}</span></div>`
      : r.vazio ? `<div class="vago ${ausente ? 'bloqueado' : situacao(r.inicio).toLowerCase()}" ${linhas(r.inicio, 1)}><span>${Regras.emHora(r.inicio)}</span><span>${situacao(r.inicio)}</span></div>`
      : `<div class="ocupado ${r.status}" ${linhas(r.inicio, r.minutos)}><b>${Regras.emHora(r.inicio)}</b>${botao('abrir', r.id, `<span><b>${esc(r.nome)}</b><small>${esc(r.servico)}${r.status === 'faltou' ? ', faltou' : r.status === 'concluido' ? ', concluído' : ''}</small></span><small>${Regras.duracao(r.minutos)}</small>`, `class="linha" ${e.tela === 'atendimento' && r.id === e.reserva ? 'aria-current="true"' : ''}`)}</div>`).join('')}</div>`;
  }

  const previsto = lista => lista.filter(r => r.status !== 'faltou').reduce((s, r) => s + r.preco, 0);
  const resumo = (lista, dia = e.dia) => `${lista.length} ${lista.length === 1 ? 'cliente' : 'clientes'}, ${reais(previsto(lista))}${dia < hoje() ? '' : ' previstos'}`;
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
  // Férias e folgas de vários dias, com quem já tinha marcado no período para o profissional avisar.
  function ausenciasDe(p) {
    const f = e.ausencia, periodo = a => a.de === a.ate ? dataComAno(a.de) : `${dataComAno(a.de)} a ${dataComAno(a.ate)}`;
    const cartoes = base.ausencias.filter(a => a.profissionalId === p.id).map(a => {
      const marcados = base.reservas.filter(r => r.profissionalId === p.id && r.status === 'marcado' && r.dia >= hoje() && r.dia >= a.de && r.dia <= a.ate);
      return `<div class="linha periodo-ausente"><span><b>${nomeDoMotivo(a)}: ${periodo(a)}</b><small>${marcados.length ? `<b>${quantas(marcados.length, 'cliente já marcado', 'clientes já marcados')}.</b> Toque para avisar:` : 'Ninguém marcado neste período.'}</small></span>${botao('excluirAusencia', a.id, e.excluir === a.id ? 'Toque de novo' : 'Remover', 'class="discreto"')}
        ${marcados.length ? `<div class="faixa">${marcados.map(r => botao('abrir', r.id, `${esc(r.nome.split(' ')[0])}, ${dataCurta(r.dia)} ${Regras.emHora(r.inicio)}`)).join('')}</div>` : ''}</div>`;
    }).join('');
    return `<h2>Férias ou folga de vários dias</h2>${cartoes}
      <div class="filtros ausencia"><label>De<input type="date" data-ausencia="de" value="${f.de}" min="${hoje()}"></label><label>Até<input type="date" data-ausencia="ate" value="${f.ate}" min="${f.de || hoje()}"></label>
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
  function abrirModal(conteudo, aoSalvar) {
    const modal = document.createElement('dialog');
    modal.className = 'modal';
    modal.setAttribute('aria-labelledby', 'modal-titulo');
    modal.innerHTML = `<form method="dialog">${conteudo}<div class="dupla"><button type="button">Cancelar</button><button value="salvar" class="principal">Salvar</button></div></form>`;
    modal.addEventListener('close', async () => {
      modal.remove();
      if (modal.returnValue !== 'salvar') return;
      try { await aoSalvar(modal); } catch (x) { Comum.avisar(x); }
      await recarregar().catch(Comum.avisar);
      mostrar();
    });
    modal.querySelector('[type=button]').addEventListener('click', () => modal.close());
    document.body.append(modal);
    modal.showModal();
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
  const campoSenha = (rotulo, nome, uso) => `<label>${rotulo}<input type="password" name="${nome}" autocomplete="${uso}" required ${uso === 'new-password' ? 'minlength="8"' : ''} maxlength="72"></label>`;
  function novaSenha(id) {
    const u = base.usuarios.find(x => x.id === id);
    abrirModal(`<h2 id="modal-titulo">Nova senha</h2><p>Para ${esc(pessoa(u.profissionalId).nome)} (${esc(u.email)}). Quem estiver usando a senha antiga sai na hora.</p>${campoSenha('Nova senha, com 8 caracteres ou mais', 'senha', 'new-password')}`,
      modal => Dados.redefinirSenha(n, id, modal.querySelector('[name=senha]').value));
  }
  function trocarMinhaSenha() {
    abrirModal(`<h2 id="modal-titulo">Trocar minha senha</h2><p>Seus outros aparelhos vão pedir a senha nova.</p>${campoSenha('Senha atual', 'atual', 'current-password')}${campoSenha('Nova senha, com 8 caracteres ou mais', 'nova', 'new-password')}`,
      modal => Dados.minhaSenha(n, modal.querySelector('[name=atual]').value, modal.querySelector('[name=nova]').value));
  }
  // Funcionários com acesso ao painel. O administrador é cadastrado na instalação.
  function usuarios() {
    const f = e.usuario, semAcesso = base.ficha.equipe.filter(p => !base.usuarios.some(u => u.profissionalId === p.id));
    const campo = (nome, rotulo, tipo, extra = '') => `<label>${rotulo}<input type="${tipo}" data-usuario="${nome}" value="${esc(f[nome])}" ${extra}></label>`;
    return `<section class="usuarios"><h2>Usuários</h2><p>Cada funcionário entra com o próprio e-mail e vê só a agenda, os horários e os relatórios dele.</p>
      ${base.usuarios.map(u => `<div class="linha"><span><b>${u.nivel === 1 ? 'Administrador' : esc(pessoa(u.profissionalId).nome)}</b><small>${esc(u.email)}</small></span>${u.nivel === 1 ? '<small>Acesso total</small>' : `<span class="opcoes">${botao('novaSenha', u.id, 'Nova senha', 'class="discreto"')}${botao('excluirUsuario', u.id, e.excluir === u.id ? 'Toque de novo para excluir' : 'Excluir', 'class="discreto"')}</span>`}</div>`).join('')}
      <h2>Novo usuário</h2><div class="filtros novo-usuario"><label>Profissional<select data-usuario="profissionalId"><option value="">Novo na equipe</option>${semAcesso.map(p => `<option value="${p.id}" ${p.id === f.profissionalId ? 'selected' : ''}>${esc(p.nome)}</option>`).join('')}</select></label>
      ${f.profissionalId ? '' : campo('nome', 'Nome', 'text', 'maxlength="40" autocomplete="off"')}${campo('email', 'E-mail', 'email', 'maxlength="120" autocomplete="off"')}${campo('senha', 'Senha inicial', 'password', 'maxlength="72" autocomplete="new-password"')}${botao('criarUsuario', '', 'Cadastrar', 'class="principal"')}</div>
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

  const telas = {
    agenda() {
      if (e.visao === 'semana') return telas.semana();
      // No celular aparece só o profissional escolhido; no desktop, a equipe inteira lado a lado.
      const equipe = base.ficha.equipe.filter(p => p.atende || p.id === e.profissionalId || doDia(p.id).length).map(p => ({ ...p, lista: doDia(p.id) }));
      const titulo = dataDe(e.dia).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
      const escolhido = equipe.find(p => p.id === e.profissionalId);
      const naFaixa = dias().some(d => d.dia === e.dia);
      return `${topo(`<span class="so-celular">Agenda de ${esc(escolhido.nome)}</span><span class="so-desktop maiuscula">${titulo}</span>`, `<span class="so-celular">${naFaixa ? '' : `${nomeDoDia(e.dia)}, ${dataCurta(e.dia)}: `}${resumo(escolhido.lista)}</span><span class="so-desktop">${resumo(equipe.flatMap(p => p.lista))}</span>`)}
        <div class="so-celular">${faixaDaEquipe(base.ficha.equipe, e.profissionalId)}</div>${faixaDeDias(dias(), e.dia)}${avisoDeFeriado([e.dia], equipe)}
        <div class="quadro" style="--equipe:${equipe.length}">${reguaDeHoras()}${equipe.map(p => `<section class="${p.id === e.profissionalId ? 'escolhido' : ''}"><h2 class="so-desktop">${p.foto ? rosto(p) : ''}<span>${esc(p.nome)}<small>${ausenciaEm(p.id, e.dia) && !p.lista.length ? `${nomeDoMotivo(ausenciaEm(p.id, e.dia))} até ${dataComAno(ausenciaEm(p.id, e.dia).ate)}` : resumo(p.lista)}</small></span></h2>${agendaDe(p)}</section>`).join('')}</div>`;
    },
    // No celular, um cartão por dia; no desktop, os dias lado a lado com as horas alinhadas.
    semana() {
      const { de, ate } = Regras.semanaDe(e.dia), p = pessoa(e.profissionalId);
      const semana = Array.from({ length: 7 }, (_, i) => Regras.somarDias(de, i)).map(dia => ({ dia, aberto: aberto(dia, p.id), lista: doDia(p.id, dia) }));
      const destaque = d => atendeNaSemana(d.dia) && !d.aberto ? 'dia-feriado' : d.dia === hoje() ? 'dia-hoje' : '';
      const fechado = d => `Fechado${atendeNaSemana(d.dia) ? ': ' + Regras.feriado(d.dia) : ''}`;
      const cartoes = semana.map(d => !atendeNaSemana(d.dia) && !d.lista.length ? `<div class="linha fechado"><b>${nomeDoDia(d.dia)}, ${dataCurta(d.dia)}</b><small>Fechado</small></div>`
        : botao('abrirDia', d.dia, `<span><b>${nomeDoDia(d.dia)}, ${dataCurta(d.dia)}</b><small>${d.aberto && ausenciaEm(p.id, d.dia) ? nomeDoMotivo(ausenciaEm(p.id, d.dia)) + (d.lista.length ? ': ' : '') : ''}${d.lista.length ? d.lista.map(r => Regras.emHora(r.inicio) + ' ' + esc(r.nome.split(' ')[0])).join(', ') : d.aberto ? (ausenciaEm(p.id, d.dia) ? '' : 'Sem clientes') : fechado(d)}</small></span><b>${d.lista.length}</b>`, `class="linha ${destaque(d)}"`)).join('');
      const colunas = semana.filter(d => d.lista.length || atendeNaSemana(d.dia));
      return `${topo(`${dataCurta(de)} a ${dataCurta(ate)}`, `Semana de ${esc(p.nome)}: ${resumo(semana.flatMap(d => d.lista), ate)}`)}
        <div class="semana-nav">${faixaDaEquipe(base.ficha.equipe, e.profissionalId)}<div class="dupla">${botao('mudarSemana', -7, '‹ Anterior')}${botao('mudarSemana', 7, 'Próxima ›')}</div></div>${avisoDeFeriado(feriadosDaSemana(), [p])}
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
        <p><br><small>Só entra em “Recebido” o atendimento marcado como concluído.</small></p><div class="acoes">${imprimir}</div>`;
    },
    historico() {
      const f = filtros.historico, r = relatorio.historico, s = r.resumo;
      const atalho = Object.keys(ATALHOS).find(k => { const p = ATALHOS[k](); return p.de === f.de && p.ate === f.ate; });
      const lista = (campo, rotulo, opcoes) => `<label>${rotulo}<select data-filtro="${campo}">${opcoes.map(([v, t]) => `<option value="${v}" ${v === f[campo] ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
      return `${abas()}${cabecalhoImpresso(`Histórico de ${dataComAno(f.de)} a ${dataComAno(f.ate)}`)}
        <div class="faixa">${[['7', '7 dias'], ['30', '30 dias'], ['mes', 'Este mês'], ['passado', 'Mês passado']].map(a => botao('atalho', a[0], a[1], marcado(a[0] === atalho))).join('')}</div>
        <div class="filtros"><label>De<input type="date" data-filtro="de" value="${f.de}" max="${hoje()}"></label><label>Até<input type="date" data-filtro="ate" value="${f.ate}" max="${hoje()}"></label>
        ${base.ficha.equipe.length > 1 ? lista('profissionalId', 'Profissional', [['', 'Todos'], ...base.ficha.equipe.map(p => [p.id, p.nome])]) : ''}${lista('situacao', 'Situação', SITUACOES)}
        <label class="busca">Buscar cliente<input type="search" data-filtro="busca" value="${esc(f.busca)}" placeholder="Nome ou WhatsApp" maxlength="60"></label></div>
        ${numeros([['Atendidos', s.atendidos], ['Recebido', reais(s.recebido)], ['Faltas', s.faltas]])}
        ${s.registros ? `<div class="acoes"><a class="linha" href="${esc(Dados.enderecoDaPlanilha(n, f))}" download>Baixar planilha</a>${imprimir}</div>${registros(r.itens, true)}${verMais(r)}` : '<h2>Nada neste período</h2><p>Mude as datas ou os filtros para ver outros atendimentos.</p>'}`;
    },
    clientes() {
      const f = filtros.clientes, r = relatorio.clientes;
      return `${abas()}${cabecalhoImpresso('Clientes')}<div class="faixa">${[['frequentes', 'Mais frequentes'], ['gastaram', 'Mais gastaram'], ['sumidos', 'Sumidos']].map(a => botao('ordem', a[0], a[1], marcado(a[0] === f.ordem))).join('')}</div>
        <div class="filtros"><label class="busca">Buscar cliente<input type="search" data-filtro="busca" value="${esc(f.busca)}" placeholder="Nome ou WhatsApp" maxlength="60"></label></div>
        ${f.ordem === 'sumidos' ? '<p>Primeiro, quem está há mais tempo sem voltar.</p>' : ''}
        ${r.itens.length ? `<div class="acoes">${imprimir}</div>` + r.itens.map(c => botao('cliente', c.chave, `<span><b>${esc(c.nome)}</b><small>${quantas(c.visitas, 'visita', 'visitas')}${c.faltas ? ', ' + quantas(c.faltas, 'falta', 'faltas') : ''}. Última em ${dataComAno(c.ultima)}</small></span><b>${reais(c.total)}</b>`, 'class="linha"')).join('') + verMais(r) : '<h2>Nenhum cliente</h2><p>Aqui aparece quem já teve atendimento marcado como concluído.</p>'}`;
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
        <h2>Atendimento</h2><div class="dupla">${botao('status', 'concluido', 'Concluído', marcado(r.status === 'concluido'))}${botao('status', 'faltou', 'Faltou', marcado(r.status === 'faltou'))}</div><br>${botao('cancelar', '', 'Cancelar e liberar vaga', 'class="linha"')}`;
    },
    bloqueios() {
      const inteiro = base.bloqueios.some(b => noDia(b) && b.inicio === null);
      return `<h1>Horários de ${esc(pessoa(e.profissionalId).nome)}</h1>${faixaDaEquipe(base.ficha.equipe, e.profissionalId)}${almocoDe(pessoa(e.profissionalId))}${ausenciasDe(pessoa(e.profissionalId))}<h2>Bloquear um dia ou horário</h2><p class="so-desktop">Escolha o dia no calendário: ${diaPorExtenso(e.dia)}.</p>${faixaDeDias(dias(), e.dia)}${avisoDeFeriado([e.dia], [pessoa(e.profissionalId)])}${!aberto(e.dia, e.profissionalId) ? '' : ausenciaEm(e.profissionalId, e.dia) ? `<div class="linha"><span><b>${nomeDoMotivo(ausenciaEm(e.profissionalId, e.dia))} neste dia</b><small>Para liberar, remova o período acima.</small></span></div>` : `<br>
        ${botao('bloquear', '', inteiro ? 'Dia bloqueado. Toque para abrir' : 'Bloquear o dia inteiro', `class="linha" ${marcado(inteiro)}`)}<h2>Ou só alguns horários</h2>
        <div class="grade">${Regras.horariosDe(base.ficha, e.profissionalId).map(t => { const ocupado = base.reservas.some(r => noDia(r) && r.status !== 'cancelado' && t >= r.inicio && t < r.inicio + r.minutos), b = base.bloqueios.some(x => noDia(x) && x.inicio === t); return botao('bloquear', t, Regras.emHora(t), `${marcado(b && !ocupado)} ${ocupado || inteiro ? 'disabled' : ''}`); }).join('')}</div>
        <p><br><small>Riscado: já tem cliente ou o dia está fechado. Bloquear o dia não cancela quem já marcou.</small></p>`}`;
    },
    servicos() {
      return `<h1>Serviços e preços</h1><p>Vale para as próximas reservas. As já marcadas mantêm o preço.</p>${botao('novoServico', '', '+ Novo serviço', 'class="principal novo"')}<div class="servicos">${base.ficha.servicos.map((s, i) => `<fieldset><legend>${esc(s.nome)}</legend><label>Nome<input data-campo="servicos.${i}.nome" value="${esc(s.nome)}" maxlength="40"></label><div class="dupla"><label>Preço (R$)<input type="number" min="0" step="1" inputmode="decimal" data-campo="servicos.${i}.preco" value="${s.preco}"></label><label>Minutos<input type="number" min="30" step="30" inputmode="numeric" data-campo="servicos.${i}.minutos" value="${s.minutos}"></label></div><label class="marca"><input type="checkbox" data-campo="servicos.${i}.visivel" ${s.visivel ? 'checked' : ''}>Mostrar ao cliente</label>${base.ficha.servicos.length > 1 ? botao('excluirServico', s.id, e.excluir === s.id ? 'Toque de novo para excluir' : 'Excluir serviço', 'class="discreto"') : ''}</fieldset>`).join('')}</div>`;
    },
    marca() {
      const f = base.ficha;
      return `<h1>Meu negócio</h1><div class="colunas"><div><label>Nome<input data-campo="nome" value="${esc(f.nome)}" maxlength="32"></label><label>Frase curta<input data-campo="frase" value="${esc(f.frase)}" maxlength="60"></label><label>Endereço<input data-campo="endereco" value="${esc(f.endereco)}" maxlength="80"></label><label>WhatsApp do negócio<input data-campo="whatsapp" type="tel" value="${esc(f.whatsapp)}" placeholder="(18) 90000-0000" maxlength="16"></label></div>
        <div><h2>Cor da marca</h2><div class="cores">${CORES.map(c => botao('cor', c[0], '', `style="background:${c[0]}" aria-label="${c[1]}" ${marcado(c[0] === f.visual.cor)}`)).join('')}<input type="color" data-campo="visual.cor" value="${esc(f.visual.cor)}" aria-label="Outra cor"></div>
        <h2>Fundo</h2><div class="dupla">${botao('fundo', 'escuro', 'Escuro', marcado(f.visual.fundo === 'escuro'))}${botao('fundo', 'claro', 'Claro', marcado(f.visual.fundo === 'claro'))}</div>
        <h2>Imagens</h2><div class="dupla">${envio('logo', f.visual.logo, 'logo')}${envio('capa', f.visual.capa, 'capa')}</div>
        <h2>Equipe</h2>${f.equipe.map((p, i) => `<div class="membro">${rosto(p)}<label class="marca"><input type="checkbox" data-campo="equipe.${i}.atende" ${p.atende ? 'checked' : ''}>${esc(p.nome)}</label>${envio('foto', p.foto, 'foto', p)}</div>`).join('')}
        <div class="so-celular"><h2>Na tela do celular</h2><p>No Chrome, abra o menu e toque em “Adicionar à tela inicial”. No iPhone, use Compartilhar, “Adicionar à Tela de Início”.</p></div><p id="aviso" role="alert"></p></div></div>${usuarios()}<div class="acoes"><a class="linha" href="${esc(AGENDA.url)}" target="_blank"><b>Ver como o cliente vê</b></a>${botao('trocarMinhaSenha', '', 'Trocar minha senha', 'class="linha"')}${botao('sair', '', 'Sair', 'class="linha"')}</div>`;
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
    desenhar(desktop && atendendo ? 'agenda' : e.tela, `<main class="tela-${atendendo ? 'agenda' : e.tela}">${conteudo}</main><nav aria-label="Menu do profissional"><strong class="so-desktop">${esc(base.ficha.nome)}</strong>${MENU.map(m => botao('tela', m[0], m[1], m[0] === menu ? 'aria-current="page"' : '')).join('')}${lateral}</nav>`);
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
    const img = await createImageBitmap(arquivo).catch(() => { throw new Error('imagem-invalida'); }), k = Math.min(1, (alvo === 'capa' ? 1100 : 360) / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const gerar = tipo => new Promise(ok => c.toBlob(ok, tipo, .82)), webp = await gerar('image/webp');
    return webp?.type === 'image/webp' ? webp : gerar(alvo === 'logo' ? 'image/png' : 'image/jpeg');
  }
  const salvar = () => Dados.salvarFicha(n, base.ficha);
  const acoes = {
    tela: v => { e.tela = v; }, profissional: v => { e.profissionalId = v; }, dia: v => { e.dia = v; if (e.tela === 'atendimento') e.tela = 'agenda'; },
    abrir: v => { if (e.tela === 'bloqueios') { e.dia = base.reservas.find(r => r.id === v).dia; e.visao = 'dia'; } e.reserva = v; e.mensagem = 0; e.tela = 'atendimento'; }, mensagem: v => { e.mensagem = Number(v); },
    status: v => Dados.mudarStatus(n, e.reserva, atual().status === v ? 'marcado' : v),
    cancelar: async () => { await Dados.mudarStatus(n, e.reserva, 'cancelado'); e.tela = 'agenda'; },
    bloquear: v => Dados.alternarBloqueio(n, { profissionalId: e.profissionalId, dia: e.dia, inicio: v === '' ? null : Number(v), minutos: base.ficha.funcionamento.intervalo }),
    feriado: v => { const [dia, id, acao] = v.split(':'); return Dados.definirFeriado(n, id, dia, acao === 'abrir'); }, escolherFeriados,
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
    confirmar: v => { const [id, status] = v.split(':'); return Dados.mudarStatus(n, id, status); },
    criarAusencia: async () => { if (!e.ausencia.de) throw new Error('periodo-invalido'); await Dados.criarAusencia(n, { profissionalId: e.profissionalId, ...e.ausencia, ate: e.ausencia.ate || e.ausencia.de }); e.ausencia = { de: '', ate: '', motivo: 'ferias' }; },
    excluirAusencia: async v => { if (e.excluir !== v) { e.excluir = v; return; } e.excluir = ''; await Dados.excluirAusencia(n, v); },
    novaSenha, trocarMinhaSenha,
    criarUsuario: async () => { await Dados.criarUsuario(n, e.usuario); e.usuario = { ...USUARIO_VAZIO }; },
    excluirUsuario: async v => { if (e.excluir !== v) { e.excluir = v; return; } e.excluir = ''; await Dados.excluirUsuario(n, v); },
    novoServico: () => Dados.criarServico(n),
    excluirServico: async v => { if (e.excluir !== v) { e.excluir = v; return; } e.excluir = ''; await Dados.excluirServico(n, v); },
    removerImagem: v => { const [alvo, id] = v.split(':'); return Dados.removerImagem(n, alvo, id); },
    sair: async () => { await Dados.sair(n); location.reload(); },
    cor: v => { base.ficha.visual.cor = v; return salvar(); }, fundo: v => { base.ficha.visual.fundo = v; return salvar(); }
  };
  document.getElementById('app').addEventListener('click', async ev => {
    const lembrar = ev.target.closest('[data-lembrar]');
    if (lembrar) {
      await Dados.marcarLembrado(n, lembrar.dataset.lembrar).then(recarregar).catch(Comum.avisar);
      return mostrar();
    }
    const b = ev.target.closest('[data-acao]');
    if (!b || b.disabled) return;
    if (b.dataset.acao === 'copiar') {
      try { await navigator.clipboard.writeText(document.getElementById('texto').textContent); b.textContent = 'Copiada'; } catch { getSelection().selectAllChildren(document.getElementById('texto')); b.textContent = 'Selecionada, copie'; }
      return;
    }
    document.querySelector('.falha')?.remove();
    if (!['excluirServico', 'excluirAusencia', 'excluirUsuario'].includes(b.dataset.acao)) e.excluir = '';
    try {
      await acoes[b.dataset.acao](b.dataset.valor);
      if (!SEM_SERVIDOR.includes(b.dataset.acao)) await recarregar();
    } catch (x) {
      Comum.avisar(x);
      await recarregar().catch(() => { if ((['ganhos', 'pendentes'].includes(e.tela) && !ganhos) || (filtros[e.tela] && !relatorio[e.tela])) e.tela = 'agenda'; });
    }
    mostrar();
  });
  document.getElementById('app').addEventListener('change', async ev => {
    const c = ev.target;
    if (c.dataset.imagem && c.files[0]) {
      try { await Dados.enviarImagem(n, await reduzir(c.files[0], c.dataset.imagem), c.dataset.imagem, c.dataset.profissional); await recarregar(); } catch (x) { Comum.avisar(x); }
      return mostrar();
    }
    if (c.dataset.usuario) { e.usuario[c.dataset.usuario] = c.value; if (c.dataset.usuario === 'profissionalId') mostrar(); return; }
    if (c.dataset.ausencia) {
      e.ausencia[c.dataset.ausencia] = c.value;
      const ate = document.querySelector('[data-ausencia=ate]');
      ate.min = e.ausencia.de || hoje();
      if (c.dataset.ausencia === 'de' && ate.value < c.value) ate.value = e.ausencia.ate = c.value;
      return;
    }
    if (c.dataset.almoco) {
      const p = pessoa(e.profissionalId), fecha = Regras.emMinutos(base.ficha.funcionamento.fecha), v = Number(c.value), duracao = p.almoco ? p.almoco[1] - p.almoco[0] : 60;
      // Mudar o começo mantém a duração.
      const novo = c.value === '' ? null : c.dataset.almoco === 'fim' ? [p.almoco[0], v] : [v, Math.min(v + duracao, fecha)];
      try { await Dados.definirAlmoco(n, p.id, novo); await recarregar(); } catch (x) { Comum.avisar(x); }
      return mostrar();
    }
    if (c.dataset.filtro) {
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
    if (c.type === 'checkbox' && !c.checked && (ultimo === 'atende' ? base.ficha.equipe : base.ficha.servicos).filter(x => x[ultimo]).length === 1) { c.checked = true; return; } // sempre sobra um
    if (c.type === 'number' && !(Number(c.value) >= Number(c.min)) || (c.type === 'number' && c.value === '')) { c.value = alvo[ultimo]; return; }
    if (ultimo === 'nome' && !c.value.trim()) { c.value = alvo[ultimo]; return; }
    alvo[ultimo] = c.type === 'checkbox' ? c.checked : c.type === 'number' ? Number(c.value) : c.value.trim();
    try { await salvar(); } catch (x) { Comum.avisar(x); await recarregar().catch(() => {}); mostrar(); }
    if (ultimo === 'nome' && c.closest('fieldset')) c.closest('fieldset').querySelector('legend').textContent = c.value;
    Comum.aplicarVisual(base.ficha);
  });
  Dados.aoMudar(n, async () => { if (!['agenda', 'lembretes', 'ganhos'].includes(e.tela)) return; await recarregar(); mostrar(); });
  matchMedia('(min-width: 900px)').addEventListener('change', mostrar);
  mostrar();
})();
