<?php

namespace App\Models;

use App\Config\Database;

class Bloqueio
{
    public const DIA_INTEIRO = 1440;

    /** Bloqueios avulsos e, dia a dia, as férias e folgas. */
    public static function aPartirDe(int $negocioId, string $dia): array
    {
        $linhas = Database::consultar(
            'SELECT profissional_id, dia, inicio, minutos FROM bloqueios WHERE negocio_id = :negocio AND dia >= :dia',
            ['negocio' => $negocioId, 'dia' => $dia]
        )->fetchAll();

        $avulsos = array_map(fn ($b) => [
            'profissionalId' => (string) $b['profissional_id'],
            'dia' => $b['dia'],
            'inicio' => $b['minutos'] === self::DIA_INTEIRO ? null : $b['inicio'],
            'minutos' => $b['minutos'],
        ], $linhas);

        return [...$avulsos, ...Ausencia::comoBloqueios($negocioId, $dia)];
    }

    /** Início null = dia inteiro. Chamar de novo com o mesmo período desfaz. */
    public static function alternar(array $negocio, string $profissionalId, string $dia, ?int $inicio): void
    {
        $valores = [
            'negocio' => $negocio['id'], 'profissional' => $profissionalId, 'dia' => $dia,
            'inicio' => $inicio ?? 0, 'minutos' => $inicio === null ? self::DIA_INTEIRO : $negocio['intervalo_minutos'],
        ];
        $apagados = Database::consultar(
            'DELETE FROM bloqueios
              WHERE negocio_id = :negocio AND profissional_id = :profissional AND dia = :dia AND inicio = :inicio AND minutos = :minutos',
            $valores
        )->rowCount();

        if ($apagados === 0) {
            Database::consultar(
                'INSERT IGNORE INTO bloqueios (negocio_id, profissional_id, dia, inicio, minutos)
                 VALUES (:negocio, :profissional, :dia, :inicio, :minutos)',
                $valores
            );
        }
    }
}
