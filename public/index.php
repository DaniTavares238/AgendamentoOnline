<?php

require __DIR__ . '/../src/bootstrap.php';

$router = require __DIR__ . '/../src/rotas.php';
$router->dispatch($_SERVER['REQUEST_METHOD'], $_SERVER['REQUEST_URI']);
