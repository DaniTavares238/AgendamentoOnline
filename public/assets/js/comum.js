// Peças usadas pelas duas telas.
(function () {
  const LETRAS = { moderna: 'Archivo, Arial, sans-serif', classica: '"Zilla Slab", Georgia, serif', marcante: 'Oswald, "Arial Narrow", sans-serif' };
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const negocio = () => AGENDA.negocio;
  const reais = v => Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const quando = r => { const [a, m, d] = r.dia.split('-').map(Number); return `${Regras.SEMANA[new Date(a, m - 1, d).getDay()]}, ${d}/${m}, às ${Regras.emHora(r.inicio)}`; };
  // Preto ou branco sobre a cor do cliente, o que for mais legível.
  function corDoTexto(hex) {
    const [r, g, b] = [1, 3, 5].map(i => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
    return .2126 * r + .7152 * g + .0722 * b > .18 ? '#111' : '#fff';
  }
  function aplicarVisual({ nome, visual }) {
    const e = document.documentElement, escuro = visual.fundo === 'escuro';
    const v = { cor: visual.cor, sobre: corDoTexto(visual.cor), fundo: escuro ? '#151313' : '#fff', texto: escuro ? '#f7f3ef' : '#17191d', caixa: escuro ? '#2b2827' : '#eceef1', suave: escuro ? '#bdb4ae' : '#555c66', canto: visual.cantos + 'px', letra: LETRAS[visual.letra] };
    for (const k in v) e.style.setProperty('--' + k, v[k]);
    e.style.colorScheme = escuro ? 'dark' : 'light';
    document.title = nome;
  }
  const botao = (acao, valor, html, extra = '') => `<button data-acao="${acao}" data-valor="${esc(valor)}" ${extra}>${html}</button>`;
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
    return `<aside class="vitrine"><div><div class="logo">${logo(f)}</div><p class="nome">${esc(f.nome)}</p><p>${esc(f.frase)}</p>${detalhes ? `<p class="detalhes">${detalhes}</p>` : ''}</div><div class="arte">${capa(f)}</div></aside>`;
  }
  const capa = f => f.visual.capa ? `<img src="${esc(f.visual.capa)}" alt="">` : CAPAS[f.segmento] || '';
  const logo = f => f.visual.logo ? `<img src="${esc(f.visual.logo)}" alt="">` : esc(f.nome.split(' ').filter(p => p.length > 2).map(p => p[0]).slice(0, 2).join(''));
  const rosto = p => p.foto ? `<img class="rosto" src="${esc(p.foto)}" alt="">` : `<span class="rosto" aria-hidden="true">${esc(p.nome[0])}</span>`;
  const ehDesktop = () => matchMedia('(min-width: 900px)').matches;
  const faixaDaEquipe = (lista, escolhido) => lista.length < 2 ? '' : `<div class="faixa">${lista.map(p => botao('profissional', p.id, (p.foto ? rosto(p) : '') + esc(p.nome), `class="pessoa" ${marcado(p.id === escolhido)}`)).join('')}</div>`;
  const linkWhatsApp = (numero, texto) => { const n = numero.replace(/\D/g, ''); return 'https://wa.me/' + (n ? '55' + n : '') + '?text=' + encodeURIComponent(texto); };

  // Desenha a tela sem perder a posição das faixas nem o foco do teclado.
  let telaAtual = '';
  function desenhar(tela, html) {
    const app = document.getElementById('app'), rolagens = [...app.querySelectorAll('.faixa')].map(f => f.scrollLeft), a = document.activeElement, foco = app.contains(a) ? [a.dataset.acao, a.dataset.valor] : null;
    app.innerHTML = html;
    if (tela === telaAtual) app.querySelectorAll('.faixa').forEach((f, i) => { f.scrollLeft = rolagens[i] || 0; }); else scrollTo(0, 0);
    telaAtual = tela;
    if (!foco) return;
    const alvo = [...app.querySelectorAll('[data-acao]')].find(b => b.dataset.acao === foco[0] && b.dataset.valor === foco[1] && !b.disabled && b.offsetParent) || [...app.querySelectorAll('h1')].find(h => h.offsetParent);
    if (!alvo) return;
    if (alvo.tagName === 'H1') alvo.tabIndex = -1;
    alvo.focus({ preventScroll: true });
  }
  // Falha de rede ou recusa do servidor: avisa sem trocar de tela.
  const FALHAS = { 'reserva-encerrada': 'Esta reserva não pode mais ser alterada.', 'whatsapp-invalido': 'Confira o WhatsApp, com DDD.', 'login-invalido': 'E-mail ou senha inválidos.', 'muitas-tentativas': 'Muitas tentativas. Espere alguns minutos.', 'periodo-invalido': 'Confira as datas: o fim não pode ser antes do começo nem já ter passado.', 'periodo-repetido': 'Já existe um período marcado nessas datas.', 'so-o-administrador': 'Só o administrador pode fazer isso.', 'email-invalido': 'Confira o e-mail.', 'nome-invalido': 'Escreva o nome.', 'senha-fraca': 'A senha precisa ter pelo menos 8 caracteres.', 'senha-atual-errada': 'A senha atual não confere.', 'usuario-repetido': 'Esse e-mail ou esse profissional já tem acesso.', 'ultimo-servico': 'É preciso ter pelo menos um serviço.', 'imagem-invalida': 'Não deu para usar essa imagem. Tente outra, em JPG ou PNG.', 'servico-indisponivel': 'Este serviço não está mais disponível.' };
  const textoDaFalha = x => FALHAS[x.message] || 'Não deu certo agora. Confira a internet e tente de novo.';
  function avisar(x) {
    document.querySelector('.falha')?.remove();
    const d = document.createElement('div');
    d.className = 'falha'; d.setAttribute('role', 'alert'); d.textContent = textoDaFalha(x);
    document.body.append(d);
    setTimeout(() => d.remove(), 5000);
  }
  window.Comum = { rosto, calendario, vitrine, capa, logo, ehDesktop, textoDaFalha, avisar, esc, negocio, reais, quando, aplicarVisual, botao, marcado, faixaDeDias, faixaDaEquipe, linkWhatsApp, desenhar };
})();
