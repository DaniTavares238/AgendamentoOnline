<?php

namespace App\Models;

use App\Config\Database;
use App\Core\RegraException;

class Tentativa
{
    public static function exigirAbaixoDe(int $limite, int $minutos, string $chave): void
    {
        $total = Database::consultar(
            'SELECT count(*) FROM tentativas WHERE chave = :chave AND criado_em > NOW() - INTERVAL :minutos MINUTE',
            ['chave' => $chave, 'minutos' => $minutos]
        )->fetchColumn();

        if ($total >= $limite) {
            throw new RegraException('muitas-tentativas', 429);
        }
    }

    public static function registrar(string ...$chaves): void
    {
        foreach ($chaves as $chave) {
            Database::consultar('INSERT INTO tentativas (chave) VALUES (:chave)', ['chave' => $chave]);
        }
        if (random_int(1, 50) === 1) {
            Database::consultar("DELETE FROM tentativas WHERE criado_em < NOW() - INTERVAL 1 DAY");
        }
    }

    public static function limpar(string $chave): void
    {
        Database::consultar('DELETE FROM tentativas WHERE chave = :chave', ['chave' => $chave]);
    }
}
