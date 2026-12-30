<?php

namespace App\Services;

/** Feriados nacionais em que todo negócio já vem fechado. Mesma lista de public/assets/js/regras.js. */
class FeriadoService
{
    private const FIXOS = [
        '01-01' => 'Confraternização Universal', '04-21' => 'Tiradentes', '05-01' => 'Dia do Trabalho',
        '09-07' => 'Independência do Brasil', '10-12' => 'Nossa Senhora Aparecida', '11-02' => 'Finados',
        '11-15' => 'Proclamação da República', '11-20' => 'Consciência Negra', '12-25' => 'Natal',
    ];

    public static function nome(string $dia): ?string
    {
        return self::FIXOS[substr($dia, 5)]
            ?? ($dia === self::sextaFeiraSanta((int) substr($dia, 0, 4)) ? 'Sexta-feira Santa' : null);
    }

    /** Dois dias antes da Páscoa (algoritmo gregoriano anônimo). */
    private static function sextaFeiraSanta(int $ano): string
    {
        $a = $ano % 19;
        $b = intdiv($ano, 100);
        $c = $ano % 100;
        $h = (19 * $a + $b - intdiv($b, 4) - intdiv($b - intdiv($b + 8, 25) + 1, 3) + 15) % 30;
        $l = (32 + 2 * ($b % 4) + 2 * intdiv($c, 4) - $h - $c % 4) % 7;
        $n = $h + $l - 7 * intdiv($a + 11 * $h + 22 * $l, 451) + 114;

        return (new \DateTimeImmutable(sprintf('%04d-%02d-%02d', $ano, intdiv($n, 31), $n % 31 + 1)))->modify('-2 days')->format('Y-m-d');
    }
}
