<?php

/**
 * Casca das três telas (cliente, painel e login). O conteúdo é desenhado pelo JS do modo.
 *
 * @var string $modo
 * @var array  $config
 * @var array  $negocio
 */

$versao = fn (string $arquivo) => '/assets/' . $arquivo . '?v=' . filemtime(__DIR__ . '/../../public/assets/' . $arquivo);
$escuro = $negocio['visual']['fundo'] === 'escuro';
?>
<!DOCTYPE html>
<html lang="pt-BR" data-tema="<?= $escuro ? 'escuro' : 'claro' ?>" style="<?= $escuro ? '--fundo:#121212;--caixa:#1f1f1f;--texto:#e8e6e3' : '--fundo:#fff;--caixa:#eceef1;--texto:#17191d' ?>">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title><?= htmlspecialchars($negocio['nome']) ?></title>
<?php if ($modo !== 'cliente'): ?><meta name="robots" content="noindex">
<meta name="theme-color" content="<?= $escuro ? '#1a1a1a' : htmlspecialchars($negocio['visual']['cor']) ?>">
<link rel="manifest" href="<?= htmlspecialchars($config['painel']) ?>/app.webmanifest">
<link rel="apple-touch-icon" href="/assets/img/icone-192.png">
<?php endif; ?>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wght@400;600;700;800&family=Oswald:wght@400;600;700&family=Zilla+Slab:wght@400;600;700&display=swap">
<link rel="stylesheet" href="<?= $versao('css/telas.css') ?>">
</head>
<body class="<?= $modo ?>">
<div id="app"><?php if ($modo !== 'login'): ?><main class="esqueleto" aria-busy="true" aria-label="Carregando"><i></i><i></i><i></i><i></i><i></i></main><?php endif; ?></div>
<script type="application/json" id="config"><?= json_encode($config, JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP) ?></script>
<?php foreach (['regras', 'dados', 'capas', 'campos', 'comum', $modo] as $js): ?>
<script src="<?= $versao("js/{$js}.js") ?>"></script>
<?php endforeach; ?>
</body>
</html>
