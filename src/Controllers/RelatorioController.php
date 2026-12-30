<?php

namespace App\Controllers;

use App\Core\Controller;
use App\Core\RegraException;
use App\Models\Historico;
use App\Services\GanhosService;
use App\Services\PlanilhaService;

/** O administrador vê o negócio inteiro; o funcionário, só os próprios atendimentos. */
class RelatorioController extends Controller
{
    private const POR_PAGINA = 50;

    public function ganhos(): void
    {
        $this->responder(function () {
            $negocio = $this->negocioLogado();
            $de = $this->dia($_GET['de'] ?? null);
            $ate = $this->dia($_GET['ate'] ?? null);
            if ($ate < $de || (new \DateTimeImmutable($de))->diff(new \DateTimeImmutable($ate))->days > 366) {
                throw new RegraException('dados-invalidos');
            }

            return GanhosService::resumo($negocio, $de, $ate, $this->limite());
        });
    }

    public function historico(): void
    {
        $this->responder(function () {
            $negocio = $this->negocioLogado();
            $filtro = $this->filtro();
            $pular = $this->inteiro($_GET['pular'] ?? 0, 0, 1000000);
            $itens = Historico::listar($negocio, $filtro, self::POR_PAGINA + 1, $pular);

            return [
                'itens' => array_slice($itens, 0, self::POR_PAGINA),
                'temMais' => count($itens) > self::POR_PAGINA,
                'resumo' => Historico::resumo($negocio, $filtro),
            ];
        });
    }

    public function clientes(): void
    {
        $this->responder(function () {
            $negocio = $this->negocioLogado();
            $ordem = $_GET['ordem'] ?? 'frequentes';
            if (!is_string($ordem) || !isset(Historico::ORDENS[$ordem])) {
                throw new RegraException('dados-invalidos');
            }
            $pular = $this->inteiro($_GET['pular'] ?? 0, 0, 1000000);
            $itens = Historico::clientes($negocio, $this->texto($_GET['busca'] ?? '', 60), $this->limite(), $ordem, self::POR_PAGINA + 1, $pular);

            return ['itens' => array_slice($itens, 0, self::POR_PAGINA), 'temMais' => count($itens) > self::POR_PAGINA];
        });
    }

    public function planilha(): void
    {
        try {
            $negocio = $this->negocioLogado();
            $filtro = $this->filtro();
        } catch (RegraException $e) {
            $this->json(['erro' => $e->getMessage()], $e->status);
            return;
        }
        PlanilhaService::enviar('historico' . ($filtro['de'] !== '' ? "-{$filtro['de']}-a-{$filtro['ate']}" : ''), Historico::percorrer($negocio, $filtro));
    }

    private function filtro(): array
    {
        $opcional = fn (string $campo, callable $validar) => ($_GET[$campo] ?? '') === '' ? '' : $validar($_GET[$campo]);
        $situacao = $_GET['situacao'] ?? 'todos';
        if (!in_array($situacao, Historico::SITUACOES, true)) {
            throw new RegraException('dados-invalidos');
        }

        return [
            'de' => $opcional('de', $this->dia(...)),
            'ate' => $opcional('ate', $this->dia(...)),
            'profissionalId' => $this->limite() ?? $opcional('profissionalId', $this->id(...)),
            'situacao' => $situacao,
            'busca' => $this->texto($_GET['busca'] ?? '', 60),
            'cliente' => $this->texto($_GET['cliente'] ?? '', 80),
        ];
    }
}
