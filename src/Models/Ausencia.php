<?php

namespace App\Models;

use App\Config\Database;

/** Férias e folgas de vários dias de um profissional. */
class Ausencia
{
    public const MOTIVOS = ['ferias', 'folga', 'outro'];

    public static function aPartirDe(int $negocioId, string $dia): array
    {
        return array_map(
            fn ($a) => ['id' => (string) $a['id'], 'profissionalId' => (string) $a['profissional_id'], 'de' => $a['de'], 'ate' => $a['ate'], 'motivo' => $a['motivo']],
            Database::consultar(
                'SELECT id, profissional_id, de, ate, motivo FROM ausencias WHERE negocio_id = :negocio AND ate >= :dia ORDER BY de',
                ['negocio' => $negocioId, 'dia' => $dia]
            )->fetchAll()
        );
    }

    /** O mesmo formato de Bloqueio: um dia inteiro para cada data do período. */
    public static function comoBloqueios(int $negocioId, string $dia): array
    {
        $dias = [];
        foreach (self::aPartirDe($negocioId, $dia) as $a) {
            for ($d = new \DateTimeImmutable(max($a['de'], $dia)); $d->format('Y-m-d') <= $a['ate']; $d = $d->modify('+1 day')) {
                $dias[] = ['profissionalId' => $a['profissionalId'], 'dia' => $d->format('Y-m-d'), 'inicio' => null, 'minutos' => Bloqueio::DIA_INTEIRO, 'motivo' => $a['motivo']];
            }
        }

        return $dias;
    }

    public static function cruza(int $negocioId, string $profissionalId, string $de, string $ate): bool
    {
        return (bool) Database::consultar(
            'SELECT 1 FROM ausencias WHERE negocio_id = :negocio AND profissional_id = :profissional AND de <= :ate AND ate >= :de LIMIT 1',
            ['negocio' => $negocioId, 'profissional' => $profissionalId, 'de' => $de, 'ate' => $ate]
        )->fetchColumn();
    }

    public static function criar(int $negocioId, string $profissionalId, string $de, string $ate, string $motivo): void
    {
        Database::consultar(
            'INSERT INTO ausencias (negocio_id, profissional_id, de, ate, motivo) VALUES (:negocio, :profissional, :de, :ate, :motivo)',
            ['negocio' => $negocioId, 'profissional' => $profissionalId, 'de' => $de, 'ate' => $ate, 'motivo' => $motivo]
        );
    }

    public static function excluir(int $negocioId, string $id, ?string $profissionalId): void
    {
        Database::consultar(
            'DELETE FROM ausencias WHERE id = :id AND negocio_id = :negocio AND profissional_id = COALESCE(:profissional, profissional_id)',
            ['id' => $id, 'negocio' => $negocioId, 'profissional' => $profissionalId]
        );
    }
}
