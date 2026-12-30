<?php

namespace App\Models;

use App\Config\Database;

class Usuario
{
    public const ADMINISTRADOR = 1; // o patrão: vê e muda tudo
    public const FUNCIONARIO = 2;   // só o que é do próprio profissional

    public static function buscarPorEmail(string $email, int $negocioId): ?array
    {
        return self::buscar('email = :valor', mb_strtolower($email), $negocioId);
    }

    public static function porId(int $id, int $negocioId): ?array
    {
        return self::buscar('id = :valor', $id, $negocioId);
    }

    private static function buscar(string $condicao, int|string $valor, int $negocioId): ?array
    {
        return Database::consultar(
            "SELECT id, email, senha_hash, nivel, profissional_id FROM usuarios WHERE {$condicao} AND negocio_id = :negocio",
            ['valor' => $valor, 'negocio' => $negocioId]
        )->fetch() ?: null;
    }

    public static function todos(int $negocioId): array
    {
        return array_map(
            fn ($u) => ['id' => (string) $u['id'], 'email' => $u['email'], 'nivel' => $u['nivel'], 'profissionalId' => $u['profissional_id'] === null ? null : (string) $u['profissional_id']],
            Database::consultar(
                'SELECT id, email, nivel, profissional_id FROM usuarios WHERE negocio_id = :negocio ORDER BY nivel, email',
                ['negocio' => $negocioId]
            )->fetchAll()
        );
    }

    public static function criar(int $negocioId, string $email, string $senha, int $nivel, ?string $profissionalId): void
    {
        Database::consultar(
            'INSERT INTO usuarios (negocio_id, email, senha_hash, nivel, profissional_id) VALUES (:negocio, :email, :senha, :nivel, :profissional)',
            ['negocio' => $negocioId, 'email' => mb_strtolower($email), 'senha' => password_hash($senha, PASSWORD_DEFAULT), 'nivel' => $nivel, 'profissional' => $profissionalId]
        );
    }

    public static function trocarSenha(int $id, string $senha): void
    {
        Database::consultar('UPDATE usuarios SET senha_hash = :senha WHERE id = :id', ['senha' => password_hash($senha, PASSWORD_DEFAULT), 'id' => $id]);
    }

    public static function excluir(int $id): void
    {
        Database::consultar('DELETE FROM usuarios WHERE id = :id', ['id' => $id]);
    }
}
