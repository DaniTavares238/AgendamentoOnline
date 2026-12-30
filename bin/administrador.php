<?php

/**
 * Cadastra o patrão (nível 1) de um negócio, ou troca a senha dele se o e-mail já existir.
 * Uso: docker compose exec php php agenda-online/bin/administrador.php <apelido> <email>
 */

require __DIR__ . '/../src/bootstrap.php';

use App\Config\Database;
use App\Models\Usuario;

set_exception_handler(function (\Throwable $e): void {
    fwrite(STDERR, 'Erro: ' . $e->getMessage() . PHP_EOL);
    exit(1);
});

[, $apelido, $email] = $argv + [null, '', ''];
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    throw new RuntimeException('Use: php bin/administrador.php <apelido> <email>');
}
$negocioId = Database::consultar('SELECT id FROM negocios WHERE apelido = :apelido', ['apelido' => $apelido])->fetchColumn();
if ($negocioId === false) {
    throw new RuntimeException("Não existe negócio com o apelido \"{$apelido}\".");
}
$usuario = Usuario::buscarPorEmail($email, $negocioId);
if ($usuario !== null && $usuario['nivel'] !== Usuario::ADMINISTRADOR) {
    throw new RuntimeException('Esse e-mail já é de um funcionário deste negócio.');
}

echo 'Senha (mínimo de 8 caracteres): ';
$senha = rtrim((string) fgets(STDIN), "\r\n");
if (mb_strlen($senha) < 8 || strlen($senha) > 72) {
    throw new RuntimeException('A senha precisa ter de 8 a 72 caracteres.');
}

if ($usuario === null) {
    Usuario::criar($negocioId, $email, $senha, Usuario::ADMINISTRADOR, null);
    echo 'Administrador cadastrado.' . PHP_EOL;
} else {
    Usuario::trocarSenha($usuario['id'], $senha);
    echo 'Senha do administrador trocada.' . PHP_EOL;
}
