<?php

namespace App\Services;

use App\Config\Database;
use App\Core\RegraException;
use App\Models\Bloqueio;
use App\Models\FeriadoAberto;
use App\Models\Negocio;
use App\Models\Reserva;

class ReservaService
{
    private const CHAVE_DUPLICADA = 1062;

    /** Remarcar cancela a antiga e cria a nova na mesma transação: ou as duas coisas valem, ou nenhuma. */
    public static function reservar(array $negocio, array $pedido): string
    {
        return self::emTransacao($negocio, function () use ($negocio, $pedido) {
            $antiga = $pedido['remarcar'] === '' ? null : self::cancelarAinda($negocio, $pedido['remarcar']);

            $servico = array_column(Negocio::servicos($negocio['id']), null, 'id')[$pedido['servicoId']] ?? null;
            if ($servico === null || (!$servico['visivel'] && $servico['id'] !== ($antiga['servicoId'] ?? null))) {
                throw new RegraException('servico-indisponivel');
            }

            $livres = HorarioService::livres(
                $negocio,
                Negocio::semana($negocio['id']),
                FeriadoAberto::dias($negocio['id'], $pedido['dia']),
                Negocio::equipe($negocio['id']),
                [...Reserva::aPartirDe($negocio['id'], $pedido['dia'], true), ...Bloqueio::aPartirDe($negocio['id'], $pedido['dia'])],
                $pedido + ['minutos' => $servico['minutos']],
                Negocio::agora($negocio)
            );
            if ($livres === []) {
                throw new RegraException('horario-ocupado', 409);
            }

            try {
                return Reserva::criar($negocio['id'], $servico, $livres[0], $pedido);
            } catch (\PDOException $e) {
                // A chave única de reserva_ocupacao é a última barreira contra horário duplo.
                throw ($e->errorInfo[1] ?? null) === self::CHAVE_DUPLICADA ? new RegraException('horario-ocupado', 409) : $e;
            }
        });
    }

    public static function cancelarPeloCliente(array $negocio, string $codigo): void
    {
        self::emTransacao($negocio, fn () => self::cancelarAinda($negocio, $codigo));
    }

    public static function mudarSituacao(array $negocio, string $id, string $situacao, ?string $profissionalId): bool
    {
        return self::emTransacao($negocio, fn () => Reserva::mudarSituacao($negocio['id'], $id, $situacao, $profissionalId));
    }

    /** O cliente só mexe no que ainda vai acontecer. */
    private static function cancelarAinda(array $negocio, string $codigo): array
    {
        $reserva = Reserva::porCodigo($negocio['id'], $codigo, true);
        $agora = Negocio::agora($negocio);
        $minuto = (int) $agora->format('G') * 60 + (int) $agora->format('i');

        if ($reserva === null || $reserva['status'] !== 'marcado' || [$reserva['dia'], $reserva['inicio']] <= [$agora->format('Y-m-d'), $minuto]) {
            throw new RegraException('reserva-encerrada', 409);
        }
        Reserva::mudarSituacao($negocio['id'], $reserva['id'], 'cancelado');

        return $reserva;
    }

    private static function emTransacao(array $negocio, callable $acao): mixed
    {
        $pdo = Database::connection();
        $pdo->beginTransaction();
        try {
            Negocio::travarAgenda($negocio['id']);
            $resultado = $acao();
            $pdo->commit();
            return $resultado;
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }
}
