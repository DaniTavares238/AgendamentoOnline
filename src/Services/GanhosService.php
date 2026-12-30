<?php

namespace App\Services;

use App\Models\Negocio;
use App\Models\Reserva;

class GanhosService
{
    /**
     * Recebido é só o que foi marcado como concluído.
     * "A confirmar" já passou e ninguém disse se o cliente veio: vai também em lista, para ser resolvido.
     */
    public static function resumo(array $negocio, string $de, string $ate, ?string $profissionalId): array
    {
        $agora = Negocio::agora($negocio);
        $hoje = $agora->format('Y-m-d');
        $minuto = (int) $agora->format('G') * 60 + (int) $agora->format('i');
        $r = ['recebido' => 0, 'previsto' => 0, 'aConfirmar' => 0, 'perdido' => 0, 'atendidos' => 0, 'faltas' => 0,
            'porProfissional' => [], 'porServico' => [], 'pendentes' => []];

        foreach (Reserva::totais($negocio['id'], $de, $ate, $hoje, $minuto, $profissionalId) as $t) {
            if ($t['situacao'] === 'faltou') {
                $r['faltas'] += $t['quantidade'];
                $r['perdido'] += $t['centavos'];
            } elseif ($t['situacao'] === 'concluido') {
                $r['atendidos'] += $t['quantidade'];
                $r['recebido'] += $t['centavos'];
                $r['porProfissional'][$t['profissional']] = ($r['porProfissional'][$t['profissional']] ?? 0) + $t['centavos'];
                $r['porServico'][$t['servico_nome']] = ($r['porServico'][$t['servico_nome']] ?? 0) + $t['centavos'];
            } else {
                $r[$t['passou'] ? 'aConfirmar' : 'previsto'] += $t['centavos'];
            }
        }
        foreach (['recebido', 'previsto', 'aConfirmar', 'perdido'] as $campo) {
            $r[$campo] /= 100;
        }
        foreach (['porProfissional', 'porServico'] as $grupo) {
            arsort($r[$grupo]);
            $r[$grupo] = array_map(fn ($nome, $centavos) => [(string) $nome, $centavos / 100], array_keys($r[$grupo]), $r[$grupo]);
        }
        $r['pendentes'] = Reserva::pendentes($negocio['id'], $de, $ate, $hoje, $minuto, $profissionalId);

        return $r;
    }
}
