<?php

namespace App\Models;

use App\Config\Database;

/** Feriados em que cada profissional decidiu trabalhar. */
class FeriadoAberto
{
    /** @return array<int, string[]> dias por profissional */
    public static function porProfissional(int $negocioId): array
    {
        return Database::consultar(
            'SELECT profissional_id, dia FROM feriados_abertos WHERE negocio_id = :negocio ORDER BY dia',
            ['negocio' => $negocioId]
        )->fetchAll(\PDO::FETCH_GROUP | \PDO::FETCH_COLUMN);
    }

    public static function definir(int $negocioId, string $profissionalId, string $dia, bool $aberto): void
    {
        Database::consultar(
            $aberto
                ? 'INSERT IGNORE INTO feriados_abertos (negocio_id, profissional_id, dia) VALUES (:negocio, :profissional, :dia)'
                : 'DELETE FROM feriados_abertos WHERE negocio_id = :negocio AND profissional_id = :profissional AND dia = :dia',
            ['negocio' => $negocioId, 'profissional' => $profissionalId, 'dia' => $dia]
        );
    }
}
