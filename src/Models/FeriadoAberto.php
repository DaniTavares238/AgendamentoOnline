<?php

namespace App\Models;

use App\Config\Database;

/** Feriados em que o profissional decidiu atender. */
class FeriadoAberto
{
    public static function dias(int $negocioId, string $de): array
    {
        return Database::consultar(
            'SELECT dia FROM feriados_abertos WHERE negocio_id = :negocio AND dia >= :de ORDER BY dia',
            ['negocio' => $negocioId, 'de' => $de]
        )->fetchAll(\PDO::FETCH_COLUMN);
    }

    public static function definir(int $negocioId, string $dia, bool $aberto): void
    {
        Database::consultar(
            $aberto
                ? 'INSERT IGNORE INTO feriados_abertos (negocio_id, dia) VALUES (:negocio, :dia)'
                : 'DELETE FROM feriados_abertos WHERE negocio_id = :negocio AND dia = :dia',
            ['negocio' => $negocioId, 'dia' => $dia]
        );
    }
}
