<?php

namespace App\Services;

/** CSV no formato que o Excel em português abre direto: ponto e vírgula, vírgula decimal e acentos certos. */
class PlanilhaService
{
    private const SITUACAO = ['concluido' => 'Concluído', 'faltou' => 'Faltou', 'cancelado' => 'Cancelado', 'marcado' => 'A confirmar'];

    public static function enviar(string $nome, iterable $registros): void
    {
        header('Content-Type: text/csv; charset=utf-8');
        header("Content-Disposition: attachment; filename=\"{$nome}.csv\"");
        header('Cache-Control: no-store');

        $saida = fopen('php://output', 'w');
        fwrite($saida, "\xEF\xBB\xBF");
        fputcsv($saida, ['Data', 'Hora', 'Cliente', 'WhatsApp', 'Serviço', 'Profissional', 'Valor', 'Situação'], ';', '"', '');
        foreach ($registros as $r) {
            fputcsv($saida, [
                implode('/', array_reverse(explode('-', $r['dia']))),
                sprintf('%02d:%02d', intdiv($r['inicio'], 60), $r['inicio'] % 60),
                self::texto($r['nome']),
                self::texto($r['whatsapp']),
                self::texto($r['servico']),
                self::texto($r['profissional']),
                number_format($r['preco'], 2, ',', ''),
                self::SITUACAO[$r['status']],
            ], ';', '"', '');
        }
        fclose($saida);
    }

    /** Nome digitado pelo cliente que comece com = + - @ viraria fórmula no Excel. */
    private static function texto(string $valor): string
    {
        return preg_match('/^\s*[=+\-@]/', $valor) ? "'" . $valor : $valor;
    }
}
