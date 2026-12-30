// Regras da agenda, sem tela e sem banco. Podem ir para o servidor como estão.
// Dia é 'AAAA-MM-DD'. Início é em minutos desde a meia-noite (9h = 540).
(function (raiz) {
  // Feriados nacionais. Carnaval, Corpus Christi e feriados locais entram como bloqueio.
  const FERIADOS = { '01-01': 'Confraternização Universal', '04-21': 'Tiradentes', '05-01': 'Dia do Trabalho', '09-07': 'Independência do Brasil', '10-12': 'Nossa Senhora Aparecida', '11-02': 'Finados', '11-15': 'Proclamação da República', '11-20': 'Consciência Negra', '12-25': 'Natal' };
  const SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  const dois = n => String(n).padStart(2, '0');
  const emMinutos = h => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };
  const emHora = m => dois(Math.floor(m / 60)) + ':' + dois(m % 60);
  const chaveDoDia = d => d.getFullYear() + '-' + dois(d.getMonth() + 1) + '-' + dois(d.getDate());
  const duracao = m => m < 60 ? m + ' min' : Math.floor(m / 60) + 'h' + (m % 60 ? dois(m % 60) : '');
  const cruza = (a, fimA, b, fimB) => a < fimB && b < fimA;

  // Dois dias antes da Páscoa (algoritmo gregoriano anônimo).
  function sextaFeiraSanta(ano) {
    const div = (x, y) => Math.floor(x / y), a = ano % 19, b = div(ano, 100), c = ano % 100;
    const h = (19 * a + b - div(b, 4) - div(b - div(b + 8, 25) + 1, 3) + 15) % 30, l = (32 + 2 * (b % 4) + 2 * div(c, 4) - h - c % 4) % 7;
    const n = h + l - 7 * div(a + 11 * h + 22 * l, 451) + 114;
    return chaveDoDia(new Date(ano, div(n, 31) - 1, n % 31 + 1 - 2));
  }
  // Nome do feriado, ou '' se for dia comum.
  const feriado = dia => FERIADOS[dia.slice(5)] || (dia === sextaFeiraSanta(Number(dia.slice(0, 4))) ? 'Sexta-feira Santa' : '');
  // Nome do feriado que mantém o dia fechado para o profissional; '' se ele decidiu trabalhar.
  // Sem profissional, basta alguém da equipe trabalhar para o dia abrir.
  const fechadoPor = (ficha, dia, profissionalId) => ficha.equipe.some(p => (profissionalId ? p.id === profissionalId : p.atende) && p.feriadosAbertos?.includes(dia)) ? '' : feriado(dia);

  function dias(ficha, agora, profissionalId) {
    const lista = [], f = ficha.funcionamento;
    for (let i = 0; i <= f.diasParaFrente; i++) {
      const d = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + i);
      if (!f.dias.includes(d.getDay())) continue;
      const dia = chaveDoDia(d);
      lista.push({ dia, rotulo: i ? SEMANA[d.getDay()] : 'hoje', numero: d.getDate() + '/' + (d.getMonth() + 1), feriado: fechadoPor(ficha, dia, profissionalId) });
    }
    return lista;
  }

  // Todos os inícios possíveis do expediente.
  function horarios(ficha) {
    const f = ficha.funcionamento, fim = emMinutos(f.fecha), lista = [];
    for (let t = emMinutos(f.abre); t < fim; t += f.intervalo) {
      lista.push(t);
    }
    return lista;
  }

  // Sem os do almoço do profissional. Vazio = "qualquer um": basta alguém da equipe não estar almoçando.
  function horariosDe(ficha, profissionalId) {
    const equipe = ficha.equipe.filter(p => profissionalId ? p.id === profissionalId : p.atende);
    return horarios(ficha).filter(t => equipe.some(p => !p.almoco || t < p.almoco[0] || t >= p.almoco[1]));
  }

  // pedido: { profissionalId, dia, inicio, minutos, ignorar } — ignorar é o id da reserva que está sendo remarcada.
  function estaLivre(ficha, reservas, bloqueios, pedido, agora) {
    const { profissionalId, dia, inicio, minutos, ignorar } = pedido, f = ficha.funcionamento, fim = inicio + minutos;
    const [ano, mes, d] = dia.split('-').map(Number), semana = new Date(ano, mes - 1, d).getDay(), hoje = chaveDoDia(agora);
    if (!f.dias.includes(semana) || fechadoPor(ficha, dia, profissionalId) || dia < hoje) return false;
    if (dia === hoje && inicio <= agora.getHours() * 60 + agora.getMinutes()) return false;
    if (inicio < emMinutos(f.abre) || fim > emMinutos(f.fecha)) return false;
    const almoco = ficha.equipe.find(p => p.id === profissionalId)?.almoco;
    if (almoco && cruza(inicio, fim, almoco[0], almoco[1])) return false;
    const doDia = x => x.profissionalId === profissionalId && x.dia === dia;
    if (bloqueios.some(b => doDia(b) && (b.inicio === null || cruza(inicio, fim, b.inicio, b.inicio + b.minutos)))) return false;
    return !reservas.some(r => doDia(r) && r.status !== 'cancelado' && r.id !== ignorar && cruza(inicio, fim, r.inicio, r.inicio + r.minutos));
  }

  // profissionalId vazio = "qualquer um": devolve o primeiro que estiver livre, ou null.
  function quemAtende(ficha, reservas, bloqueios, pedido, agora) {
    const ids = pedido.profissionalId ? [pedido.profissionalId] : ficha.equipe.filter(p => p.atende).map(p => p.id);
    return ids.find(id => estaLivre(ficha, reservas, bloqueios, { ...pedido, profissionalId: id }, agora)) || null;
  }

  // Soma dias a 'AAAA-MM-DD'.
  function somarDias(dia, n) { const [a, m, d] = dia.split('-').map(Number); return chaveDoDia(new Date(a, m - 1, d + n)); }
  // Segunda a domingo da semana em que o dia está.
  function semanaDe(dia) { const [a, m, d] = dia.split('-').map(Number), s = new Date(a, m - 1, d).getDay(), de = somarDias(dia, s ? 1 - s : -6); return { de, ate: somarDias(de, 6) }; }
  function mesDe(dia) { const [a, m] = dia.split('-').map(Number); return { de: `${a}-${dois(m)}-01`, ate: chaveDoDia(new Date(a, m, 0)) }; }

  const Regras = { feriado, fechadoPor, SEMANA, emMinutos, emHora, chaveDoDia, duracao, dias, horarios, horariosDe, estaLivre, quemAtende, somarDias, semanaDe, mesDe };
  if (typeof module !== 'undefined') module.exports = Regras; else raiz.Regras = Regras;
})(this);
