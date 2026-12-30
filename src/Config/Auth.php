<?php

namespace App\Config;

use App\Core\RegraException;
use App\Models\Usuario;

class Auth
{
    private const DURACAO = 60 * 60 * 24 * 30;
    // Hash sem dono: mantém o tempo de resposta igual quando o e-mail não existe.
    private const HASH_VAZIO = '$2y$10$UTK/faxjWizb5hw/4zynY.sio.QlsME9vMhmyKQfaXAVmO7hgmUYa';

    public static function iniciarSessao(): void
    {
        if (session_status() === PHP_SESSION_ACTIVE) {
            return;
        }
        session_name('agenda');
        session_set_cookie_params([
            'lifetime' => self::DURACAO,
            'path' => '/',
            'httponly' => true,
            'samesite' => 'Lax',
            'secure' => ($_SERVER['HTTPS'] ?? '') === 'on',
        ]);
        session_start(['use_strict_mode' => true]);
    }

    /** O acesso é guardado por negócio: login em um nunca vale para outro. */
    public static function usuario(int $negocioId): ?array
    {
        self::iniciarSessao();
        $acesso = $_SESSION['acessos'][$negocioId] ?? null;
        session_write_close();
        $usuario = is_array($acesso) ? Usuario::porId($acesso['id'], $negocioId) : null;

        // Trocar a senha derruba os outros aparelhos.
        return $usuario !== null && hash_equals($acesso['marca'], self::marca($usuario)) ? $usuario : null;
    }

    public static function exigir(int $negocioId): array
    {
        return self::usuario($negocioId) ?? throw new RegraException('nao-autorizado', 401);
    }

    private static function marca(array $usuario): string
    {
        return hash('sha256', $usuario['senha_hash']);
    }

    public static function autenticar(int $negocioId, string $email, string $senha): bool
    {
        $usuario = Usuario::buscarPorEmail($email, $negocioId);
        if (!password_verify($senha, $usuario['senha_hash'] ?? self::HASH_VAZIO) || $usuario === null) {
            return false;
        }

        self::iniciarSessao();
        session_regenerate_id(true);
        $_SESSION['acessos'][$negocioId] = ['id' => $usuario['id'], 'marca' => self::marca($usuario)];

        return true;
    }

    public static function sair(int $negocioId): void
    {
        self::iniciarSessao();
        unset($_SESSION['acessos'][$negocioId]);
    }
}
