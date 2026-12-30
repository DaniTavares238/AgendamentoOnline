// Conferência dos campos na hora: vermelho com o motivo quando está errado, verde quando está certo.
// O campo diz o que é em data-validar. Quem dá a palavra final é o servidor, com as mesmas regras.
(function (raiz) {
  const DDD = /^(1[1-9]|2[12478]|3[1-578]|4[1-9]|5[1345]|6[1-9]|7[134579]|8[1-9]|9[1-9])$/;
  // "falta" espera a pessoa parar de digitar; "errado" aparece no mesmo instante.
  const falta = texto => ({ texto }), errado = texto => ({ texto, jaErrado: true });
  const plural = (n, um, varios) => n === 1 ? `Falta 1 ${um}.` : `Faltam ${n} ${varios}.`;
  function digitos(v) { const d = String(v).replace(/\D/g, ''); return d.length > 11 && d.startsWith('55') ? d.slice(2) : d; }
  function formatarTelefone(v) {
    const d = digitos(v).slice(0, 11);
    return d.length > 7 ? `(${d.slice(0, 2)}) ${d.slice(2, -4)}-${d.slice(-4)}` : d.length > 2 ? `(${d.slice(0, 2)}) ${d.slice(2)}` : d;
  }

  // Devolvem '' quando está certo.
  const VALIDAR = {
    texto: () => '',
    nome: v => v.trim().length < 2 ? falta('Escreva o nome.') : '',
    whatsapp(v) {
      const d = digitos(v), total = !d[2] || d[2] === '9' ? 11 : 10;
      if (!d) return falta('Escreva o WhatsApp, com DDD.');
      if (d.length >= 2 && !DDD.test(d.slice(0, 2))) return errado(`O DDD ${d.slice(0, 2)} não existe.`);
      if (d[2] && !/[2-59]/.test(d[2])) return errado('Depois do DDD, celular começa com 9.');
      if (d.length > total) return errado('Tem número sobrando.');
      return d.length < total ? falta(plural(total - d.length, 'número', 'números')) : '';
    },
    email(v, c) {
      const usados = (c?.dataset.usados || '').split(',');
      if (!v.trim()) return falta('Escreva o e-mail.');
      if (usados.includes(v.trim().toLowerCase())) return errado('Esse e-mail já tem acesso.');
      return /^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/.test(v.trim()) ? '' : falta('O e-mail precisa ser como nome@site.com.');
    },
    senha(v) {
      const n = [...v].length;
      if (!v) return falta('Escreva a senha, com 8 caracteres ou mais.');
      if (new TextEncoder().encode(v).length > 72) return errado('A senha ficou longa demais.');
      return n < 8 ? falta(plural(8 - n, 'caractere', 'caracteres')) : '';
    },
    preenchido: v => v ? '' : falta('Escreva a senha.'),
    preco: v => v === '' ? falta('Escreva o preço. Use 0 se for grátis.') : Number(v) < 0 ? errado('O preço não pode ser negativo.') : Number(v) > 100000 ? errado('O máximo é R$ 100.000.') : '',
    minutos: v => !(Number(v) >= 30) ? falta('O mínimo é 30 minutos.') : Number(v) > 720 ? errado('O máximo é 720 minutos.') : Number(v) % 5 ? falta('Use de 5 em 5, como 45 ou 50.') : '',
    data: (v, c) => !v ? falta('Escolha o dia.') : c?.min && v < c.min ? falta(c.dataset.antes || 'Esse dia já passou.') : c?.max && v > c.max ? falta('Esse dia ainda não chegou.') : ''
  };
  if (typeof module !== 'undefined') { module.exports = { VALIDAR, formatarTelefone }; return; }

  // Recusas do servidor que têm um campo certo para aparecer.
  const RECUSAS = { 'whatsapp-invalido': '[data-validar=whatsapp]', 'email-invalido': '[data-validar=email]', 'usuario-repetido': '[data-validar=email]', 'nome-invalido': '[data-validar=nome]', 'senha-fraca': '[data-validar=senha]', 'senha-atual-errada': '[name=atual]', 'periodo-invalido': '[data-ausencia=de]', 'periodo-repetido': '[data-ausencia=de]' };
  const ALVO = '[data-validar]';

  function marcar(c, estado, texto = '') {
    const rotulo = c.closest('label');
    let recado = rotulo.querySelector('.recado');
    if (estado === 'errado') c.setAttribute('aria-invalid', 'true'); else c.removeAttribute('aria-invalid');
    c.classList.toggle('certo-campo', estado === 'certo' && !('semCerto' in c.dataset));
    if (!texto) { recado?.remove(); return; }
    if (!recado) { recado = document.createElement('small'); recado.className = 'recado'; recado.setAttribute('role', 'alert'); rotulo.append(recado); }
    if (recado.textContent !== texto) recado.textContent = texto;
  }
  // agora = false enquanto digita: só acusa o que já não tem como estar certo, ou o que já estava em vermelho.
  function conferir(c, agora = true) {
    if (!c.value && 'opcional' in c.dataset && !c.validity.badInput) { marcar(c, ''); return true; }
    const p = VALIDAR[c.dataset.validar](c.value, c);
    if (!p) marcar(c, 'certo');
    else if (agora || p.jaErrado || c.getAttribute('aria-invalid')) marcar(c, 'errado', p.texto);
    else marcar(c, '');
    return !p;
  }
  function chamarAtencao(c) {
    c.classList.remove('tremer');
    void c.offsetWidth; // reinicia a animação
    c.classList.add('tremer');
  }
  // Confere tudo de uma vez, leva ao primeiro errado e diz se pode enviar.
  function validar(area) {
    const errados = [...area.querySelectorAll(ALVO)].filter(c => !conferir(c));
    errados.forEach(chamarAtencao);
    errados[0]?.focus();
    return !errados.length;
  }
  function recusar(area, codigo, texto) {
    const c = RECUSAS[codigo] && area.querySelector(RECUSAS[codigo]);
    if (!c) return false;
    marcar(c, 'errado', texto);
    chamarAtencao(c);
    return true;
  }
  const senha = (rotulo, atributos) => `<label>${rotulo}<span class="com-olho"><input type="password" maxlength="72" ${atributos}><button type="button" class="olho" aria-label="Mostrar a senha">Mostrar</button></span></label>`;

  let espera;
  // Na fase de captura, para o telefone já estar formatado quando a tela ler o valor.
  document.addEventListener('input', ev => {
    const c = ev.target;
    if (!c.matches?.(ALVO)) return;
    if (c.dataset.validar === 'whatsapp' && !ev.inputType?.startsWith('delete') && c.selectionStart === c.value.length) c.value = formatarTelefone(c.value);
    c.dataset.mexido = '';
    conferir(c, false);
    clearTimeout(espera);
    espera = setTimeout(() => { if (c.isConnected) conferir(c); }, 1000);
  }, true);
  document.addEventListener('focusout', ev => { if (ev.target.matches?.(ALVO) && 'mexido' in ev.target.dataset) conferir(ev.target); });
  document.addEventListener('click', ev => {
    const b = ev.target.closest?.('.olho');
    if (!b) return;
    const c = b.previousElementSibling, mostrar = c.type === 'password';
    c.type = mostrar ? 'text' : 'password';
    b.textContent = mostrar ? 'Ocultar' : 'Mostrar';
    b.setAttribute('aria-label', mostrar ? 'Ocultar a senha' : 'Mostrar a senha');
    c.focus();
  });
  raiz.Campos = { conferir, validar, recusar, marcar, senha };
})(this);
