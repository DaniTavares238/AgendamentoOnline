// Peças usadas pelas duas telas.
(function () {
  const LETRAS = { moderna: 'Archivo, Arial, sans-serif', classica: '"Zilla Slab", Georgia, serif', marcante: 'Oswald, "Arial Narrow", sans-serif' };
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const negocio = () => AGENDA.negocio;
  const reais = v => Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const quando = r => { const [a, m, d] = r.dia.split('-').map(Number); return `${Regras.SEMANA[new Date(a, m - 1, d).getDay()]}, ${d}/${m}, às ${Regras.emHora(r.inicio)}`; };
  // Preto ou branco sobre a cor do cliente, o que for mais legível.
  const canais = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  function luz(hex) {
    const [r, g, b] = canais(hex).map(c => { const v = c / 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
    return .2126 * r + .7152 * g + .0722 * b;
  }
  const corDoTexto = hex => luz(hex) > .18 ? '#111' : '#fff';
  const misturar = (a, b, quanto) => '#' + canais(a).map((c, i) => Math.round(c + (canais(b)[i] - c) * quanto).toString(16).padStart(2, '0')).join('');
  // Véu sobre a foto da capa: a cor da marca, escurecida só o bastante para o texto branco ficar legível.
  function veuDaCapa(cor) {
    let veu = cor;
    for (let q = .05; 1.05 / (luz(veu) + .05) < 5.5 && q <= 1; q += .05) veu = misturar(cor, '#0b0b0b', q);
    return veu;
  }
  // No escuro a marca aparece em dois tons: suavizada no botão principal e clareada, até dar leitura, nos detalhes.
  function tonsNoEscuro(cor) {
    let acento = cor;
    for (let q = .05; (luz(acento) + .05) / (luz('#1e1e1e') + .05) < 6 && q <= 1; q += .05) acento = misturar(cor, '#ffffff', q);
    return { cor: luz(cor) > .12 ? misturar(cor, '#121212', .14) : cor, acento, tom: misturar('#1c1c1c', acento, .16) };
  }
  function aplicarVisual({ nome, visual }) {
    const e = document.documentElement, escuro = visual.fundo === 'escuro';
    const tons = escuro ? tonsNoEscuro(visual.cor) : { cor: visual.cor };
    const v = { ...tons, veu: veuDaCapa(visual.cor), sobre: corDoTexto(tons.cor), fundo: escuro ? '#121212' : '#fff', texto: escuro ? '#e8e6e3' : '#17191d', caixa: escuro ? '#1f1f1f' : '#eceef1', suave: escuro ? '#a6a29e' : '#555c66', erro: escuro ? '#ff9a8f' : '#b3202a', ok: escuro ? '#6fd694' : '#17733a', canto: visual.cantos + 'px', letra: LETRAS[visual.letra] };
    for (const k in v) e.style.setProperty('--' + k, v[k]);
    e.dataset.tema = visual.fundo;
    e.style.colorScheme = escuro ? 'dark' : 'light';
    document.title = nome;
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', escuro ? '#1a1a1a' : visual.cor);
  }
  const botao = (acao, valor, html, extra = '') => `<button data-acao="${acao}" data-valor="${esc(valor)}" ${extra}>${html}</button>`;
  const ICONES = {
    agenda: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>', ganhos: '<path d="M5 20v-8M12 20V4M19 20v-5"/>',
    bloqueios: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>', servicos: '<path d="M3.5 12V4h8l9 9-8 8z"/><path d="M8 8.5v.01"/>',
    marca: '<path d="M4.5 11v9h15v-9M3 9.5 5 4h14l2 5.5a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0z"/>', conta: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c1-4 4-5.5 7.5-5.5s6.5 1.5 7.5 5.5"/>',
    voltar: '<path d="M15 5l-7 7 7 7"/>', abaixo: '<path d="M6 9l6 6 6-6"/>', lupa: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>', filtro: '<path d="M4 7h16M7 12h10M10 17h4"/>',
    baixar: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>', mais: '<path d="M12 5v14M5 12h14"/>', fechar: '<path d="M7 7l10 10M17 7L7 17"/>', sino: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15zM10 21h4"/>'
  };
  const icone = nome => `<svg class="icone" viewBox="0 0 24 24" aria-hidden="true">${ICONES[nome]}</svg>`;
  const marcado = v => `aria-pressed="${!!v}"`;
  // Feriado fechado continua clicável: o toque explica o motivo.
  const fechado = d => d.feriado ? `data-fechado title="Fechado: ${esc(d.feriado)}"` : '';
  const faixaDeDias = (lista, escolhido) => `<div class="faixa so-celular">${lista.map(d => botao('dia', d.dia, `<small>${d.feriado ? 'feriado' : d.rotulo}</small><b>${d.numero}</b>`, `class="dia" ${marcado(d.dia === escolhido)} ${fechado(d)}`)).join('')}</div>`;
  // Desktop: os mesmos dias em calendário, uma coluna para cada dia da semana em que o negócio abre.
  function calendario(lista, escolhido) {
    const data = d => { const [a, m, n] = d.dia.split('-').map(Number); return new Date(a, m - 1, n); };
    const colunas = [...new Set(lista.map(d => (data(d).getDay() + 6) % 7))].sort();
    let mes = -1;
    return `<div class="calendario" style="--colunas:${colunas.length}">${colunas.map(c => `<small>${Regras.SEMANA[(c + 1) % 7]}</small>`).join('')}${lista.map(d => {
      const dt = data(d), novo = dt.getMonth() !== mes;
      mes = dt.getMonth();
      const nome = dt.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }) + (d.feriado ? `. Fechado: ${d.feriado}` : '');
      return botao('dia', d.dia, `<b>${dt.getDate()}</b>${novo ? `<small>${dt.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')}</small>` : ''}`, `style="grid-column:${colunas.indexOf((dt.getDay() + 6) % 7) + 1}" aria-label="${nome}" title="${nome}" ${marcado(d.dia === escolhido)} ${d.feriado ? 'data-fechado' : ''}`);
    }).join('')}</div>`;
  }
  // Desktop: painel fixo com a marca do negócio ao lado do conteúdo.
  function vitrine(f, detalhes = '') {
    return `<aside class="vitrine ${f.visual.capa ? 'com-foto' : ''}"><div><div class="logo">${logo(f)}</div><p class="nome">${esc(f.nome)}</p><p>${esc(f.frase)}</p>${detalhes ? `<p class="detalhes">${detalhes}</p>` : ''}</div><div class="arte">${capa(f)}</div></aside>`;
  }
  const capa = f => f.visual.capa ? `<img src="${esc(f.visual.capa)}" alt="">` : CAPAS[f.segmento] || '';
  const logo = f => f.visual.logo ? `<img src="${esc(f.visual.logo)}" alt="">` : esc(f.nome.split(' ').filter(p => p.length > 2).map(p => p[0]).slice(0, 2).join(''));
  const rosto = p => p.foto ? `<img class="rosto" src="${esc(p.foto)}" alt="">` : `<span class="rosto" aria-hidden="true">${esc(p.nome[0])}</span>`;
  const ehDesktop = () => matchMedia('(min-width: 900px)').matches;
  const faixaDaEquipe = (lista, escolhido) => lista.length < 2 ? '' : `<div class="faixa">${lista.map(p => botao('profissional', p.id, (p.foto ? rosto(p) : '') + esc(p.nome), `class="pessoa" ${marcado(p.id === escolhido)}`)).join('')}</div>`;
  const linkWhatsApp = (numero, texto) => { const n = numero.replace(/\D/g, ''); return 'https://wa.me/' + (n ? '55' + n : '') + '?text=' + encodeURIComponent(texto); };

  // Desenha a tela sem perder a posição das faixas nem o foco do teclado.
  // ordem: profundidade da tela. Ir mais fundo entra pela direita; voltar, pela esquerda.
  let telaAtual = '', ordemAtual = 0;
  const TROCAM_O_CONTEUDO = ['aba', 'dia', 'profissional', 'visao', 'periodo', 'atalho', 'ordem'];
  const chaveDe = c => c.dataset.acao ? c.dataset.acao + ':' + c.dataset.valor : c.name || c.dataset.filtro || c.dataset.campo || c.dataset.usuario || c.dataset.ausencia || c.dataset.almoco;
  function desenhar(tela, html, ordem = 0) {
    const app = document.getElementById('app'), rolagens = [...app.querySelectorAll('.faixa')].map(f => f.scrollLeft), a = document.activeElement, foco = app.contains(a) ? chaveDe(a) : null;
    const marcados = new Set([...app.querySelectorAll('[aria-pressed=true]')].map(chaveDe)), tinhaDetalhe = !!app.querySelector('.detalhe');
    const conferidos = new Set([...app.querySelectorAll('[aria-invalid=true], .certo-campo')].map(chaveDe));
    app.innerHTML = html;
    // Anima só o que mudou: a tela, o que acabou de ser escolhido ou o painel que abriu.
    app.dataset.entrada = tela === telaAtual ? '' : ordem > ordemAtual ? 'frente' : ordem < ordemAtual ? 'volta' : 'troca';
    if (tela === telaAtual) {
      for (const b of app.querySelectorAll('[aria-pressed=true]')) {
        if (marcados.has(chaveDe(b))) continue;
        b.classList.add('recem');
        if (TROCAM_O_CONTEUDO.includes(b.dataset.acao)) app.dataset.entrada = 'conteudo';
      }
      if (!tinhaDetalhe) app.querySelector('.detalhe')?.classList.add('recem');
      for (const c of app.querySelectorAll('[data-validar]')) if (conferidos.has(chaveDe(c)) && c.value) Campos.conferir(c);
    }
    ordemAtual = ordem;
    if (tela === telaAtual) app.querySelectorAll('.faixa').forEach((f, i) => { f.scrollLeft = rolagens[i] || 0; });
    else {
      scrollTo(0, 0);
      // O dia escolhido pode estar fora da vista na faixa.
      for (const b of app.querySelectorAll('.faixa .dia[aria-pressed=true]')) b.parentElement.scrollLeft = b.offsetLeft - 90;
    }
    telaAtual = tela;
    if (!foco) return;
    const alvo = [...app.querySelectorAll('button, input, select')].find(b => chaveDe(b) === foco && !b.disabled && b.offsetParent) || [...app.querySelectorAll('h1')].find(h => h.offsetParent);
    if (!alvo) return;
    if (alvo.tagName === 'H1') alvo.tabIndex = -1;
    alvo.focus({ preventScroll: true });
  }
  // Falha de rede ou recusa do servidor: avisa sem trocar de tela.
  const FALHAS = { 'reserva-encerrada': 'Esta reserva não pode mais ser alterada.', 'whatsapp-invalido': 'Confira o WhatsApp, com DDD.', 'login-invalido': 'E-mail ou senha inválidos.', 'muitas-tentativas': 'Muitas tentativas. Espere alguns minutos.', 'periodo-invalido': 'Confira as datas: o fim não pode ser antes do começo nem já ter passado.', 'periodo-repetido': 'Já existe um período marcado nessas datas.', 'so-o-administrador': 'Só o administrador pode fazer isso.', 'email-invalido': 'Confira o e-mail.', 'nome-invalido': 'Escreva o nome.', 'senha-fraca': 'A senha precisa ter pelo menos 8 caracteres.', 'senha-atual-errada': 'A senha atual não confere.', 'usuario-repetido': 'Esse e-mail ou esse profissional já tem acesso.', 'ultimo-visivel': 'O cliente precisa ver pelo menos um serviço.', 'ultimo-profissional': 'Pelo menos um profissional precisa atender.', 'ultimo-servico': 'É preciso ter pelo menos um serviço.', 'imagem-invalida': 'Não deu para usar essa imagem. Tente outra, em JPG ou PNG.', 'servico-indisponivel': 'Este serviço não está mais disponível.' };
  const textoDaFalha = x => FALHAS[x.message] || 'Não deu certo agora. Confira a internet e tente de novo.';
  function recado(texto, falhou) {
    document.querySelector('.falha')?.remove();
    const d = document.createElement('div');
    d.className = falhou ? 'falha' : 'falha sucesso'; d.setAttribute('role', falhou ? 'alert' : 'status'); d.textContent = texto;
    document.body.append(d);
    setTimeout(() => d.remove(), falhou ? 5000 : 2500);
  }
  const avisar = x => recado(textoDaFalha(x), true), confirmar = texto => recado(texto, false);
  // Enquanto o servidor responde: mostra que está andando e segura o segundo toque.
  function ocupar(b, sim = true) { if (sim) b.setAttribute('aria-busy', 'true'); else b.removeAttribute('aria-busy'); }
  // Sem resposta logo na abertura. Não devolve o controle: a pessoa tenta de novo.
  function semConexao(x) {
    const app = document.getElementById('app');
    app.innerHTML = `<main><h1>Não deu para carregar</h1><p>${textoDaFalha(x)}</p><button class="principal novo">Tentar de novo</button></main>`;
    app.querySelector('button').addEventListener('click', () => location.reload());
    return new Promise(() => {});
  }
  window.Comum = { icone, rosto, calendario, vitrine, capa, logo, ehDesktop, textoDaFalha, avisar, confirmar, ocupar, semConexao, esc, negocio, reais, quando, aplicarVisual, botao, marcado, faixaDeDias, faixaDaEquipe, linkWhatsApp, desenhar };
})();
