<?php

namespace App\Models;

use App\Config\Database;

/** O que já aconteceu: consultas para o histórico e para a lista de clientes. */
class Historico
{
    public const SITUACOES = ['todos', 'concluido', 'aconfirmar', 'faltou', 'cancelado'];
    public const ORDENS = ['frequentes' => 'visitas DESC, total DESC', 'gastaram' => 'total DESC, visitas DESC', 'sumidos' => 'ultima ASC'];

    // Cliente não tem cadastro: quem tem WhatsApp é reconhecido por ele, e quem não tem, pelo nome.
    private const CHAVE = "IF(r.cliente_whatsapp <> '', r.cliente_whatsapp, CONCAT('nome:', r.cliente_nome))";

    public static function listar(array $negocio, array $filtro, int $limite, int $pular): array
    {
        [$onde, $valores] = self::onde($negocio, $filtro);

        return array_map(self::paraTela(...), Database::consultar(
            self::selecao($onde) . " LIMIT {$limite} OFFSET {$pular}",
            $valores
        )->fetchAll());
    }

    /** Uma linha por vez, para a planilha não carregar tudo na memória. */
    public static function percorrer(array $negocio, array $filtro): \Generator
    {
        [$onde, $valores] = self::onde($negocio, $filtro);
        $consulta = Database::consultar(self::selecao($onde), $valores);
        while ($linha = $consulta->fetch()) {
            yield self::paraTela($linha);
        }
    }

    public static function resumo(array $negocio, array $filtro): array
    {
        [$onde, $valores] = self::onde($negocio, $filtro);
        $r = Database::consultar(
            "SELECT COUNT(*) AS registros, COUNT(DISTINCT " . self::CHAVE . ") AS clientes,
                    COALESCE(SUM(r.situacao = 'concluido'), 0) AS atendidos, COALESCE(SUM(r.situacao = 'faltou'), 0) AS faltas,
                    COALESCE(SUM(IF(r.situacao = 'concluido', r.preco_centavos, 0)), 0) AS recebido,
                    MAX(IF(r.situacao = 'concluido', r.dia, NULL)) AS ultima
               FROM reservas r WHERE {$onde}",
            $valores
        )->fetch();

        return [
            'registros' => (int) $r['registros'], 'clientes' => (int) $r['clientes'], 'atendidos' => (int) $r['atendidos'],
            'faltas' => (int) $r['faltas'], 'recebido' => $r['recebido'] / 100, 'ultima' => $r['ultima'],
        ];
    }

    /** Só entra quem já foi atendido ao menos uma vez. */
    public static function clientes(array $negocio, string $busca, ?string $profissionalId, string $ordem, int $limite, int $pular): array
    {
        [$onde, $valores] = self::onde($negocio, ['busca' => $busca, 'profissionalId' => $profissionalId ?? '']);
        $linhas = Database::consultar(
            'SELECT ' . self::CHAVE . " AS chave, MAX(r.cliente_whatsapp) AS whatsapp,
                    SUBSTRING_INDEX(GROUP_CONCAT(r.cliente_nome ORDER BY r.dia DESC, r.id DESC SEPARATOR '\\n'), '\\n', 1) AS nome,
                    SUM(r.situacao = 'concluido') AS visitas, SUM(r.situacao = 'faltou') AS faltas,
                    SUM(IF(r.situacao = 'concluido', r.preco_centavos, 0)) AS total,
                    MAX(IF(r.situacao = 'concluido', r.dia, NULL)) AS ultima
               FROM reservas r WHERE {$onde}
              GROUP BY chave HAVING visitas > 0
              ORDER BY " . self::ORDENS[$ordem] . ", chave LIMIT {$limite} OFFSET {$pular}",
            $valores
        )->fetchAll();

        return array_map(fn ($c) => [
            'chave' => $c['chave'], 'nome' => $c['nome'], 'whatsapp' => $c['whatsapp'], 'visitas' => (int) $c['visitas'],
            'faltas' => (int) $c['faltas'], 'total' => $c['total'] / 100, 'ultima' => $c['ultima'],
        ], $linhas);
    }

    private static function selecao(string $onde): string
    {
        return 'SELECT r.*, p.nome AS profissional, ' . self::CHAVE . " AS chave
                  FROM reservas r JOIN profissionais p ON p.id = r.profissional_id
                 WHERE {$onde} ORDER BY r.dia DESC, r.inicio DESC, r.id DESC";
    }

    /** Passado: já terminou, ou o profissional já disse se o cliente veio. */
    private static function onde(array $negocio, array $f): array
    {
        $agora = Negocio::agora($negocio);
        $hoje = $agora->format('Y-m-d');
        $partes = [
            'r.negocio_id = :negocio',
            "(r.dia < :hoje OR (r.dia = :mesmo_dia AND (r.inicio + r.minutos <= :minuto OR r.situacao IN ('concluido','faltou'))))",
        ];
        $valores = ['negocio' => $negocio['id'], 'hoje' => $hoje, 'mesmo_dia' => $hoje, 'minuto' => (int) $agora->format('G') * 60 + (int) $agora->format('i')];

        $partes[] = match ($f['situacao'] ?? 'todos') {
            'concluido' => "r.situacao = 'concluido'",
            'faltou' => "r.situacao = 'faltou'",
            'cancelado' => "r.situacao = 'cancelado'",
            'aconfirmar' => "r.situacao = 'marcado'",
            default => "r.situacao <> 'cancelado'",
        };
        foreach (['de' => 'r.dia >= :de', 'ate' => 'r.dia <= :ate', 'profissionalId' => 'r.profissional_id = :profissionalId'] as $campo => $sql) {
            if (($f[$campo] ?? '') !== '') {
                $partes[] = $sql;
                $valores[$campo] = $f[$campo];
            }
        }
        if (($f['cliente'] ?? '') !== '') {
            $partes[] = self::CHAVE . ' = :cliente';
            $valores['cliente'] = $f['cliente'];
        }
        if (($f['busca'] ?? '') !== '') {
            $numeros = preg_replace('/\D/', '', $f['busca']);
            $porNome = 'r.cliente_nome LIKE :nome';
            $valores['nome'] = '%' . addcslashes($f['busca'], '%_\\') . '%';
            if (strlen($numeros) >= 4) {
                $porNome .= " OR REGEXP_REPLACE(r.cliente_whatsapp, '[^0-9]', '') LIKE :numeros";
                $valores['numeros'] = '%' . $numeros . '%';
            }
            $partes[] = "({$porNome})";
        }

        return [implode(' AND ', $partes), $valores];
    }

    private static function paraTela(array $r): array
    {
        return [
            'chave' => $r['chave'], 'dia' => $r['dia'], 'inicio' => $r['inicio'], 'nome' => $r['cliente_nome'], 'whatsapp' => $r['cliente_whatsapp'],
            'servico' => $r['servico_nome'], 'profissional' => $r['profissional'], 'preco' => $r['preco_centavos'] / 100, 'status' => $r['situacao'],
        ];
    }
}
