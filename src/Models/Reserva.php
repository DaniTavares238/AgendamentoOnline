<?php

namespace App\Models;

use App\Config\Database;

class Reserva
{
    /** Tamanho, em minutos, de cada linha de reserva_ocupacao. Serviços duram múltiplos disso. */
    public const FAIXA = 5;

    /** Reservas que ocupam a agenda, da data informada em diante (ou só naquele dia). */
    public static function aPartirDe(int $negocioId, string $dia, bool $soODia = false): array
    {
        $linhas = Database::consultar(
            "SELECT * FROM reservas
              WHERE negocio_id = :negocio AND situacao <> 'cancelado' AND dia " . ($soODia ? '=' : '>=') . ' :dia
              ORDER BY dia, inicio',
            ['negocio' => $negocioId, 'dia' => $dia]
        )->fetchAll();

        return array_map(self::paraTela(...), $linhas);
    }

    public static function entre(int $negocioId, string $de, string $ate): array
    {
        $linhas = Database::consultar(
            "SELECT * FROM reservas
              WHERE negocio_id = :negocio AND situacao <> 'cancelado' AND dia BETWEEN :de AND :ate
              ORDER BY dia, inicio",
            ['negocio' => $negocioId, 'de' => $de, 'ate' => $ate]
        )->fetchAll();

        return array_map(self::paraTela(...), $linhas);
    }

    /** Somas por profissional, serviço e situação, já separando o que passou do que ainda vai acontecer. */
    public static function totais(int $negocioId, string $de, string $ate, string $hoje, int $minuto, ?string $profissionalId): array
    {
        return array_map(
            fn ($t) => ['quantidade' => (int) $t['quantidade'], 'centavos' => (int) $t['centavos']] + $t,
            Database::consultar(
                "SELECT p.nome AS profissional, r.servico_nome, r.situacao,
                        (r.dia < :hoje OR (r.dia = :mesmo_dia AND r.inicio + r.minutos <= :minuto)) AS passou,
                        COUNT(*) AS quantidade, SUM(r.preco_centavos) AS centavos
                   FROM reservas r JOIN profissionais p ON p.id = r.profissional_id
                  WHERE r.negocio_id = :negocio AND r.situacao <> 'cancelado' AND r.dia BETWEEN :de AND :ate" . self::soDo($profissionalId) . "
                  GROUP BY p.id, r.servico_nome, r.situacao, passou",
                ['hoje' => $hoje, 'mesmo_dia' => $hoje, 'minuto' => $minuto, 'negocio' => $negocioId, 'de' => $de, 'ate' => $ate]
            )->fetchAll()
        );
    }

    public static function pendentes(int $negocioId, string $de, string $ate, string $hoje, int $minuto, ?string $profissionalId): array
    {
        $linhas = Database::consultar(
            "SELECT * FROM reservas
              WHERE negocio_id = :negocio AND situacao = 'marcado' AND dia BETWEEN :de AND :ate
                AND (dia < :hoje OR (dia = :mesmo_dia AND inicio + minutos <= :minuto))" . self::soDo($profissionalId) . "
              ORDER BY dia DESC, inicio DESC",
            ['negocio' => $negocioId, 'de' => $de, 'ate' => $ate, 'hoje' => $hoje, 'mesmo_dia' => $hoje, 'minuto' => $minuto]
        )->fetchAll();

        return array_map(self::paraTela(...), $linhas);
    }

    public static function marcarLembrado(int $negocioId, string $id, ?string $profissionalId): void
    {
        Database::consultar(
            'UPDATE reservas SET lembrado_em = NOW() WHERE id = :id AND negocio_id = :negocio' . self::soDo($profissionalId),
            ['id' => $id, 'negocio' => $negocioId]
        );
    }

    public static function porCodigo(int $negocioId, string $codigo, bool $travar = false): ?array
    {
        $linha = Database::consultar(
            "SELECT * FROM reservas WHERE negocio_id = :negocio AND codigo = :codigo AND situacao <> 'cancelado'"
                . ($travar ? ' FOR UPDATE' : ''),
            ['negocio' => $negocioId, 'codigo' => $codigo]
        )->fetch();

        return $linha ? self::paraTela($linha) : null;
    }

    /** Chamar dentro de transação: se alguma faixa já estiver ocupada, o banco recusa e nada fica gravado. */
    public static function criar(int $negocioId, array $servico, string $profissionalId, array $pedido): string
    {
        $codigo = bin2hex(random_bytes(12));
        Database::consultar(
            'INSERT INTO reservas (codigo, negocio_id, profissional_id, servico_id, servico_nome, preco_centavos, dia, inicio, minutos, cliente_nome, cliente_whatsapp)
             VALUES (:codigo, :negocio, :profissional, :servico, :servico_nome, :preco, :dia, :inicio, :minutos, :nome, :whatsapp)',
            [
                'codigo' => $codigo, 'negocio' => $negocioId, 'profissional' => $profissionalId,
                'servico' => $servico['id'], 'servico_nome' => $servico['nome'], 'preco' => (int) round($servico['preco'] * 100),
                'dia' => $pedido['dia'], 'inicio' => $pedido['inicio'], 'minutos' => $servico['minutos'],
                'nome' => $pedido['nome'], 'whatsapp' => $pedido['whatsapp'],
            ]
        );
        $id = (int) Database::connection()->lastInsertId();

        $faixas = range($pedido['inicio'], $pedido['inicio'] + $servico['minutos'] - 1, self::FAIXA);
        $valores = [];
        foreach ($faixas as $minuto) {
            array_push($valores, $profissionalId, $pedido['dia'], $minuto, $id);
        }
        Database::consultar(
            'INSERT INTO reserva_ocupacao (profissional_id, dia, minuto, reserva_id) VALUES ' . implode(',', array_fill(0, count($faixas), '(?,?,?,?)')),
            $valores
        );

        return $codigo;
    }

    /** Chamar dentro de transação: cancelar também libera as faixas ocupadas. */
    public static function mudarSituacao(int $negocioId, string $id, string $situacao, ?string $profissionalId = null): bool
    {
        $mudou = Database::consultar(
            "UPDATE reservas SET situacao = :situacao WHERE id = :id AND negocio_id = :negocio AND situacao <> 'cancelado'" . self::soDo($profissionalId),
            ['situacao' => $situacao, 'id' => $id, 'negocio' => $negocioId]
        )->rowCount() === 1;

        if ($mudou && $situacao === 'cancelado') {
            Database::consultar('DELETE FROM reserva_ocupacao WHERE reserva_id = :id', ['id' => $id]);
        }

        return $mudou;
    }

    /** Trecho de SQL que limita ao profissional; vazio para o administrador. */
    private static function soDo(?string $profissionalId): string
    {
        return $profissionalId === null ? '' : ' AND profissional_id = ' . (int) $profissionalId;
    }

    private static function paraTela(array $r): array
    {
        return [
            'id' => (string) $r['id'], 'codigo' => $r['codigo'], 'profissionalId' => (string) $r['profissional_id'], 'servicoId' => (string) $r['servico_id'],
            'servico' => $r['servico_nome'], 'minutos' => $r['minutos'], 'preco' => $r['preco_centavos'] / 100,
            'dia' => $r['dia'], 'inicio' => $r['inicio'], 'nome' => $r['cliente_nome'], 'whatsapp' => $r['cliente_whatsapp'], 'status' => $r['situacao'],
            'lembrado' => $r['lembrado_em'] !== null,
        ];
    }
}
