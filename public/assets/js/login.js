// Entrada do painel do profissional.
(function () {
  const { esc, vitrine, aplicarVisual, desenhar, textoDaFalha, ocupar } = Comum;
  aplicarVisual(AGENDA.marca);
  desenhar('login', `<main><h1><span class="so-celular">${esc(AGENDA.marca.nome)}</span><span class="so-desktop">Entrar no painel</span></h1><p>Entre para ver sua agenda.</p>
    <form id="form" novalidate><label>E-mail<input name="email" type="email" data-validar="email" autocomplete="username" maxlength="120"></label>
    ${Campos.senha('Senha', 'name="senha" data-validar="preenchido" data-sem-certo autocomplete="current-password"')}
    <p id="erro" role="alert"></p><button class="principal">Entrar</button></form></main>${vitrine(AGENDA.marca)}`);
  document.getElementById('form').addEventListener('submit', async ev => {
    ev.preventDefault();
    const f = ev.target, botao = f.querySelector('.principal'), erro = document.getElementById('erro');
    erro.textContent = '';
    if (botao.hasAttribute('aria-busy') || !Campos.validar(f)) return;
    ocupar(botao);
    try { await Dados.entrar(AGENDA.negocio, f.email.value.trim(), f.senha.value); location.reload(); }
    catch (x) {
      erro.textContent = textoDaFalha(x);
      if (x.message === 'login-invalido') { Campos.marcar(f.email, 'errado'); Campos.marcar(f.senha, 'errado'); f.senha.select(); }
      ocupar(botao, false);
    }
  });
})();
