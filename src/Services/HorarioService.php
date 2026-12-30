<?php

namespace App\Services;

/** Mesmas regras de public/assets/js/regras.js. A tela antecipa; aqui é a palavra final. */
class HorarioService
{
    /**
     * Profissionais que podem atender o pedido inteiro, na ordem da equipe.
     *
     * @param array $semana   Negocio::semana()
     * @param array $ocupados reservas e bloqueios do dia
     */
    public static function livres(array $negocio, array $semana, array $equipe, array $ocupados, array $pedido, \DateTimeImmutable $agora): array
    {
        if (!self::cabeNoDia($negocio, $semana, $pedido, $agora)) {
            return [];
        }
        $fim = $pedido['inicio'] + $pedido['minutos'];

        return array_values(array_filter(
            array_column(array_filter($equipe, fn ($p) => $p['atende'] && !self::folgaNoFeriado($p, $pedido['dia']) && !self::noAlmoco($p, $pedido['inicio'], $fim)), 'id'),
            function ($id) use ($ocupados, $pedido, $fim) {
                if ($pedido['profissionalId'] !== '' && $pedido['profissionalId'] !== $id) {
                    return false;
                }
                foreach ($ocupados as $o) {
                    if ($o['profissionalId'] === $id && $o['dia'] === $pedido['dia']
                        && ($o['inicio'] === null || self::cruza($pedido['inicio'], $fim, $o['inicio'], $o['inicio'] + $o['minutos']))) {
                        return false;
                    }
                }
                return true;
            }
        ));
    }

    private static function cabeNoDia(array $negocio, array $semana, array $pedido, \DateTimeImmutable $agora): bool
    {
        ['dia' => $dia, 'inicio' => $inicio, 'minutos' => $minutos] = $pedido;
        $hoje = $agora->format('Y-m-d');
        $limite = $agora->modify('+' . $negocio['dias_para_frente'] . ' days')->format('Y-m-d');
        $horario = $semana[(int) (new \DateTimeImmutable($dia))->format('w')] ?? null;

        if ($horario === null || $dia < $hoje || $dia > $limite) {
            return false;
        }
        if ($dia === $hoje && $inicio <= self::emMinutos($agora->format('H:i'))) {
            return false;
        }
        $abre = self::emMinutos($horario['abre']);

        return $inicio >= $abre && $inicio + $minutos <= self::emMinutos($horario['fecha']) && ($inicio - $abre) % $negocio['intervalo_minutos'] === 0;
    }

    /** Feriado vem fechado; cada profissional decide se trabalha. */
    private static function folgaNoFeriado(array $profissional, string $dia): bool
    {
        return FeriadoService::nome($dia) !== null && !in_array($dia, $profissional['feriadosAbertos'], true);
    }

    private static function noAlmoco(array $profissional, int $inicio, int $fim): bool
    {
        return $profissional['almoco'] !== null && self::cruza($inicio, $fim, ...$profissional['almoco']);
    }

    private static function cruza(int $a, int $fimA, int $b, int $fimB): bool
    {
        return $a < $fimB && $b < $fimA;
    }

    private static function emMinutos(string $hora): int
    {
        [$h, $m] = explode(':', $hora);

        return (int) $h * 60 + (int) $m;
    }
}
