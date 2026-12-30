<?php

namespace App\Services;

use App\Config\Database;
use App\Core\RegraException;
use App\Models\Negocio;
use App\Models\Usuario;

class UsuarioService
{
    private const CHAVE_DUPLICADA = 1062;

    /** Sem profissional escolhido, o funcionário entra também na equipe. Tudo ou nada. */
    public static function cadastrarFuncionario(array $negocio, ?string $profissionalId, string $nome, string $email, string $senha): void
    {
        $pdo = Database::connection();
        $pdo->beginTransaction();
        try {
            $profissionalId ??= Negocio::criarProfissional($negocio['id'], $nome);
            Usuario::criar($negocio['id'], $email, $senha, Usuario::FUNCIONARIO, $profissionalId);
            $pdo->commit();
        } catch (\Throwable $e) {
            $pdo->rollBack();
            throw $e instanceof \PDOException && ($e->errorInfo[1] ?? null) === self::CHAVE_DUPLICADA ? new RegraException('usuario-repetido', 409) : $e;
        }
    }

    /** O acesso cai na hora. O profissional sai da tela do cliente, mas o histórico dele continua. */
    public static function excluirFuncionario(array $negocio, array $usuario): void
    {
        $pdo = Database::connection();
        $pdo->beginTransaction();
        try {
            Usuario::excluir($usuario['id']);
            Negocio::pararDeAtender($negocio['id'], $usuario['profissional_id']);
            $pdo->commit();
        } catch (\Throwable $e) {
            $pdo->rollBack();
            throw $e;
        }
    }
}
