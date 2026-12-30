<?php /** @var array $negocios */ ?>
<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Agenda: demonstração</title>
<style>
body { margin: 0; background: #17408b; color: #fff; font: 17px/1.5 Arial, sans-serif; }
main { max-width: 720px; margin: 0 auto; padding: 48px 20px; }
h1 { font-size: 34px; line-height: 1.1; margin: 0 0 12px; }
section { padding: 20px 0; border-top: 1px solid #ffffff59; }
h2 { font-size: 22px; margin: 0 0 12px; }
div { display: flex; flex-wrap: wrap; gap: 10px; }
a { display: grid; place-items: center; min-height: 48px; padding: 0 18px; border-radius: 8px; background: #fff; color: #101a30; font-weight: 700; text-decoration: none; }
:focus-visible { outline: 3px solid #ffb000; outline-offset: 2px; }
</style>
</head>
<body>
<main>
<h1>Negócios de demonstração</h1>
<p>Esta lista só aparece no ambiente local.</p>
<?php foreach ($negocios as $n): $url = '/' . rawurlencode($n['apelido']); ?>
<section><h2><?= htmlspecialchars($n['nome']) ?></h2><div><a href="<?= $url ?>" target="_blank">Tela do cliente</a><a href="<?= $url ?>/painel" target="_blank">Painel do profissional</a></div></section>
<?php endforeach; ?>
</main>
</body>
</html>
