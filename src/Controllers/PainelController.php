<?php

namespace App\Controllers;

use App\Core\Controller;
use App\Core\RegraException;
use App\Models\Ausencia;
use App\Models\Bloqueio;
use App\Models\FeriadoAberto;
use App\Models\Negocio;
use App\Models\Reserva;
use App\Models\Usuario;
use App\Services\FeriadoService;
use App\Services\ReservaService;

class PainelController extends Controller
{
    public function agenda(): void
    {
        $this->responder(function () {
            $negocio = $this->negocioLogado();
            $agora = Negocio::agora($negocio);
            // A semana atual inteira e, quando a tela volta no tempo, também a semana pedida.
            $segunda = $agora->modify('monday this week')->format('Y-m-d');
            $domingoPassado = $agora->modify('monday this week')->modify('-1 day')->format('Y-m-d');
            $de = isset($_GET['de']) ? $this->dia($_GET['de']) : $segunda;
            $fim = (new \DateTimeImmutable($de))->modify('+6 days')->format('Y-m-d');
            $antigas = $de < $segunda ? Reserva::entre($negocio['id'], $de, min($fim, $domingoPassado)) : [];

            // Funcionário recebe só o que é dele: nada dos colegas sai do servidor.
            $limite = $this->limite();
            $meus = fn (array $lista, string $campo = 'profissionalId') => $limite === null ? $lista : array_values(array_filter($lista, fn ($x) => $x[$campo] === $limite));
            $ficha = Negocio::ficha($negocio);
            $ficha['equipe'] = $meus($ficha['equipe'], 'id');

            return [
                'agora' => $agora->format('Y-m-d\TH:i:s'),
                'usuario' => ['nivel' => $this->usuario['nivel'], 'email' => $this->usuario['email']],
                'usuarios' => $limite === null ? Usuario::todos($negocio['id']) : [],
                'ficha' => $ficha,
                'reservas' => $meus([...$antigas, ...Reserva::aPartirDe($negocio['id'], $segunda)]),
                'bloqueios' => $meus(Bloqueio::aPartirDe($negocio['id'], min($de, $segunda))),
                'ausencias' => $meus(Ausencia::aPartirDe($negocio['id'], $agora->format('Y-m-d'))),
            ];
        });
    }

    public function mudarStatus(string $id): void
    {
        $this->responder(function () use ($id) {
            $negocio = $this->negocioLogado();
            $status = $this->corpo()['status'] ?? null;
            if (!in_array($status, ['marcado', 'concluido', 'faltou', 'cancelado'], true)) {
                throw new RegraException('dados-invalidos');
            }
            if (!ReservaService::mudarSituacao($negocio, $this->id($id), $status, $this->limite())) {
                throw new RegraException('reserva-encerrada', 409);
            }

            return ['ok' => true];
        });
    }

    public function marcarLembrado(string $id): void
    {
        $this->responder(function () use ($id) {
            $negocio = $this->negocioLogado();
            $this->corpo();
            Reserva::marcarLembrado($negocio['id'], $this->id($id), $this->limite());

            return ['ok' => true];
        });
    }

    public function alternarBloqueio(): void
    {
        $this->responder(function () {
            $negocio = $this->negocioLogado();
            $d = $this->corpo();
            $profissionalId = $this->profissionalPermitido($negocio, $d['profissionalId'] ?? null);
            $inicio = ($d['inicio'] ?? null) === null ? null : $this->inteiro($d['inicio'], 0, 1439);
            Bloqueio::alternar($negocio, $profissionalId, $this->dia($d['dia'] ?? null), $inicio);

            return ['ok' => true];
        });
    }

    /** Mudar o almoço não cancela quem já marcou. */
    public function definirAlmoco(string $id): void
    {
        $this->responder(function () use ($id) {
            $negocio = $this->negocioLogado();
            $d = $this->corpo();
            $inicio = $fim = null;
            if (($d['inicio'] ?? null) !== null) {
                $inicio = $this->inteiro($d['inicio'], 0, 1439);
                $fim = $this->inteiro($d['fim'] ?? null, $inicio + 1, 1440);
            }
            Negocio::definirAlmoco($negocio['id'], $this->profissionalPermitido($negocio, $id), $inicio, $fim);

            return ['ok' => true];
        });
    }

    /** Cada profissional decide se trabalha no feriado. Fechar não cancela quem já marcou. */
    public function definirFeriado(): void
    {
        $this->responder(function () {
            $negocio = $this->negocioLogado();
            $d = $this->corpo();
            $dia = $this->dia($d['dia'] ?? null);
            if (FeriadoService::nome($dia) === null || !is_bool($d['aberto'] ?? null)) {
                throw new RegraException('dados-invalidos');
            }
            FeriadoAberto::definir($negocio['id'], $this->profissionalPermitido($negocio, $d['profissionalId'] ?? null), $dia, $d['aberto']);

            return ['ok' => true];
        });
    }

    public function salvarFicha(): void
    {
        $this->responder(function () {
            $negocio = $this->negocioDoAdministrador();
            $d = $this->corpo();
            $dados = [
                'nome' => $this->texto($d['nome'] ?? '', 32),
                'frase' => $this->texto($d['frase'] ?? '', 60),
                'endereco' => $this->texto($d['endereco'] ?? '', 80),
                'whatsapp' => ($d['whatsapp'] ?? '') === '' ? '' : $this->whatsapp($d['whatsapp']),
                'cor' => $d['visual']['cor'] ?? '',
                'fundo' => $d['visual']['fundo'] ?? '',
            ];
            if ($dados['nome'] === '' || !is_string($dados['cor']) || !preg_match('/^#[0-9a-f]{6}$/iD', $dados['cor']) || !in_array($dados['fundo'], ['claro', 'escuro'], true)) {
                throw new RegraException('dados-invalidos');
            }

            $servicos = array_map(fn ($s) => [
                'id' => $this->id($s['id'] ?? null),
                'nome' => $this->texto($s['nome'] ?? '', 40) ?: throw new RegraException('dados-invalidos'),
                'preco' => $this->centavos($s['preco'] ?? null),
                'minutos' => $this->minutos($s['minutos'] ?? null),
                'visivel' => empty($s['visivel']) ? 0 : 1,
            ], $this->lista($d['servicos'] ?? null));
            $equipe = array_map(fn ($p) => [
                'id' => $this->id($p['id'] ?? null),
                'atende' => empty($p['atende']) ? 0 : 1,
            ], $this->lista($d['equipe'] ?? null));
            if (!in_array(1, array_column($servicos, 'visivel'), true) || !in_array(1, array_column($equipe, 'atende'), true)) {
                throw new RegraException('dados-invalidos');
            }
            Negocio::salvar($negocio['id'], $dados, $servicos, $equipe);

            return ['ok' => true];
        });
    }

    private function lista(mixed $valor): array
    {
        return is_array($valor) && array_filter($valor, 'is_array') === $valor ? $valor : throw new RegraException('dados-invalidos');
    }

    private function minutos(mixed $valor): int
    {
        $minutos = $this->inteiro($valor, 5, 720);

        return $minutos % Reserva::FAIXA === 0 ? $minutos : throw new RegraException('dados-invalidos');
    }

    private function centavos(mixed $valor): int
    {
        return is_numeric($valor) && $valor >= 0 && $valor <= 100000
            ? (int) round($valor * 100)
            : throw new RegraException('dados-invalidos');
    }
}
