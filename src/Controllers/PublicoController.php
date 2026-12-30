<?php

namespace App\Controllers;

use App\Core\Controller;
use App\Core\RegraException;
use App\Models\Bloqueio;
use App\Models\Negocio;
use App\Models\Reserva;
use App\Models\Tentativa;
use App\Services\CalendarioService;
use App\Services\ReservaService;

class PublicoController extends Controller
{
    /** Ficha e períodos ocupados, sem nenhum dado de quem marcou. Com ?h=codigo, inclui a reserva de quem tem o link. */
    public function ficha(): void
    {
        $this->responder(function () {
            $negocio = $this->negocio();
            $agora = Negocio::agora($negocio);
            $hoje = $agora->format('Y-m-d');
            $codigo = $this->texto($_GET['h'] ?? '', 40);
            $minha = $codigo === '' ? null : Reserva::porCodigo($negocio['id'], $codigo);

            $ocupados = [];
            foreach ([...Reserva::aPartirDe($negocio['id'], $hoje), ...Bloqueio::aPartirDe($negocio['id'], $hoje)] as $o) {
                if (($o['id'] ?? null) !== ($minha['id'] ?? false)) {
                    $ocupados[] = ['profissionalId' => $o['profissionalId'], 'dia' => $o['dia'], 'inicio' => $o['inicio'], 'minutos' => $o['minutos']];
                }
            }

            $ficha = Negocio::ficha($negocio);
            $ficha['servicos'] = array_values(array_filter($ficha['servicos'], fn ($s) => $s['visivel'] || $s['id'] === ($minha['servicoId'] ?? null)));
            $ficha['equipe'] = array_values(array_filter($ficha['equipe'], fn ($p) => $p['atende'] || $p['id'] === ($minha['profissionalId'] ?? null)));
            return ['agora' => $agora->format('Y-m-d\TH:i:s'), 'ficha' => $ficha, 'ocupados' => $ocupados, 'reserva' => $minha === null ? null : $this->paraCliente($minha)];
        });
    }

    /** O id do banco é sequencial e não sai para o público: quem tem o link conhece só o código. */
    private function paraCliente(array $reserva): array
    {
        unset($reserva['lembrado']);

        return ['id' => $reserva['codigo']] + $reserva;
    }

    public function reservar(): void
    {
        $this->responder(function () {
            $negocio = $this->negocio();
            $d = $this->corpo();
            $pedido = [
                'servicoId' => $this->id($d['servicoId'] ?? null),
                'profissionalId' => ($d['profissionalId'] ?? '') === '' ? '' : $this->id($d['profissionalId']),
                'dia' => $this->dia($d['dia'] ?? null),
                'inicio' => $this->inteiro($d['inicio'] ?? null, 0, 1439),
                'nome' => $this->texto($d['nome'] ?? '', 60),
                'whatsapp' => $this->whatsapp($d['whatsapp'] ?? null),
                'remarcar' => $this->texto($d['remarcar'] ?? '', 40),
            ];
            if (mb_strlen($pedido['nome']) < 2) {
                throw new RegraException('nome-invalido');
            }

            $chave = 'reserva:' . $negocio['id'] . ':' . $_SERVER['REMOTE_ADDR'];
            Tentativa::exigirAbaixoDe(10, 10, $chave);
            Tentativa::registrar($chave);

            return $this->paraCliente(Reserva::porCodigo($negocio['id'], ReservaService::reservar($negocio, $pedido)));
        });
    }

    /** Arquivo que o celular abre direto na agenda, com aviso 2 horas antes. */
    public function calendario(string $codigo): void
    {
        try {
            $negocio = $this->negocio();
            $reserva = Reserva::porCodigo($negocio['id'], $codigo) ?? throw new RegraException('reserva-encerrada', 404);
        } catch (RegraException $e) {
            http_response_code($e->status);
            echo 'Horário não encontrado.';
            return;
        }
        header('Content-Type: text/calendar; charset=utf-8');
        header('Content-Disposition: inline; filename="meu-horario.ics"');
        header('Cache-Control: no-store');
        echo CalendarioService::arquivo($negocio, $reserva, Negocio::endereco($negocio) . '?h=' . $reserva['codigo']);
    }

    public function cancelar(string $codigo): void
    {
        $this->responder(function () use ($codigo) {
            $negocio = $this->negocio();
            $this->corpo();
            ReservaService::cancelarPeloCliente($negocio, $codigo);

            return ['ok' => true];
        });
    }
}
