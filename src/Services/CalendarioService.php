<?php

namespace App\Services;

class CalendarioService
{
    public static function arquivo(array $negocio, array $reserva, string $link): string
    {
        $utc = fn (int $minuto) => (new \DateTimeImmutable($reserva['dia'], new \DateTimeZone($negocio['fuso'])))
            ->setTime(0, $minuto)->setTimezone(new \DateTimeZone('UTC'))->format('Ymd\THis\Z');

        $linhas = [
            'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Agenda//PT', 'METHOD:PUBLISH',
            'BEGIN:VEVENT',
            'UID:' . $reserva['codigo'] . '@agenda',
            'DTSTAMP:' . gmdate('Ymd\THis\Z'),
            'DTSTART:' . $utc($reserva['inicio']),
            'DTEND:' . $utc($reserva['inicio'] + $reserva['minutos']),
            'SUMMARY:' . self::texto($reserva['servico'] . ' em ' . $negocio['nome']),
            'LOCATION:' . self::texto($negocio['endereco']),
            'DESCRIPTION:' . self::texto('Remarcar ou cancelar: ' . $link),
            'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' . self::texto('Seu horário em ' . $negocio['nome']), 'TRIGGER:-PT2H', 'END:VALARM',
            'END:VEVENT', 'END:VCALENDAR',
        ];

        return implode("\r\n", array_map(self::dobrar(...), $linhas)) . "\r\n";
    }

    private static function texto(string $valor): string
    {
        return str_replace(["\r", "\n"], ['', '\\n'], preg_replace('/([\\\\;,])/', '\\\\$1', $valor));
    }

    /** O formato limita a linha a 75 bytes; a continuação começa com um espaço. */
    private static function dobrar(string $linha): string
    {
        $partes = [];
        while (strlen($linha) > 73) {
            $parte = mb_strcut($linha, 0, 73);
            $partes[] = $parte;
            $linha = substr($linha, strlen($parte));
        }

        return implode("\r\n ", [...$partes, $linha]);
    }
}
