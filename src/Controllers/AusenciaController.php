<?php

namespace App\Controllers;

use App\Core\Controller;
use App\Core\RegraException;
use App\Models\Ausencia;
use App\Models\Negocio;

class AusenciaController extends Controller
{
    private const MAXIMO_DIAS = 366;

    /** Não cancela quem já marcou no período: a tela lista essas pessoas para o profissional avisar. */
    public function criar(): void
    {
        $this->responder(function () {
            $negocio = $this->negocioLogado();
            $d = $this->corpo();
            $profissionalId = $this->profissionalPermitido($negocio, $d['profissionalId'] ?? null);
            $de = $this->dia($d['de'] ?? null);
            $ate = $this->dia($d['ate'] ?? null);
            $hoje = Negocio::agora($negocio);

            if (!in_array($d['motivo'] ?? null, Ausencia::MOTIVOS, true)
                || $ate < $de || $ate < $hoje->format('Y-m-d') || $de > $hoje->modify('+2 years')->format('Y-m-d')
                || (new \DateTimeImmutable($de))->diff(new \DateTimeImmutable($ate))->days > self::MAXIMO_DIAS) {
                throw new RegraException('periodo-invalido');
            }
            if (Ausencia::cruza($negocio['id'], $profissionalId, $de, $ate)) {
                throw new RegraException('periodo-repetido', 409);
            }
            Ausencia::criar($negocio['id'], $profissionalId, $de, $ate, $d['motivo']);

            return ['ok' => true];
        });
    }

    public function excluir(string $id): void
    {
        $this->responder(function () use ($id) {
            $negocio = $this->negocioLogado();
            $this->corpo();
            Ausencia::excluir($negocio['id'], $this->id($id), $this->limite());

            return ['ok' => true];
        });
    }
}
