<?php

date_default_timezone_set('America/Sao_Paulo');

// Senha e dado de cliente não podem parar no log junto com o erro.
ini_set('zend.exception_ignore_args', '1');

// O erro real vai para o log; quem acessa nunca vê detalhe do banco.
set_exception_handler(function (\Throwable $e): void {
    error_log((string) $e);
    http_response_code(500);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['erro' => 'erro-interno']);
});

spl_autoload_register(function (string $classe): void {
    if (!str_starts_with($classe, 'App\\')) {
        return;
    }
    $arquivo = __DIR__ . '/' . str_replace('\\', '/', substr($classe, 4)) . '.php';
    if (is_file($arquivo)) {
        require $arquivo;
    }
});
