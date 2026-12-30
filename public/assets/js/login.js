// Entrada do painel do profissional.
(function () {
  const { esc, vitrine, aplicarVisual, desenhar, textoDaFalha } = Comum;
  aplicarVisual(AGENDA.marca);
  desenhar('login', `<main><h1><span class="so-celular">${esc(AGENDA.marca.nome)}</span><span class="so-desktop">Entrar no painel</span></h1><p>Entre para ver sua agenda.</p>
    <form id="form"><label>E-mail<input name="email" type="email" autocomplete="username" required maxlength="120"></label>
    <label>Senha<input name="senha" type="password" autocomplete="current-password" required></label>
    <p id="erro" role="alert"></p><button class="principal">Entrar</button></form></main>${vitrine(AGENDA.marca)}`);
  document.getElementById('form').addEventListener('submit', async ev => {
    ev.preventDefault();
    const f = ev.target, botao = f.querySelector('button');
    botao.disabled = true;
    try { await Dados.entrar(AGENDA.negocio, f.email.value.trim(), f.senha.value); location.reload(); }
    catch (x) { document.getElementById('erro').textContent = textoDaFalha(x); botao.disabled = false; }
  });
})();
