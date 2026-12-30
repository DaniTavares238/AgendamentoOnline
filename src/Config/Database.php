<?php

namespace App\Config;

use PDO;

class Database
{
    private static ?PDO $instancia = null;

    public static function connection(): PDO
    {
        return self::$instancia ??= new PDO(
            sprintf('mysql:host=%s;dbname=%s;charset=utf8mb4', getenv('DB_HOST'), getenv('AGENDA_DB_NAME')),
            getenv('AGENDA_DB_USER'),
            getenv('AGENDA_DB_PASSWORD'),
            [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                // O banco recebe o SQL e os valores separados, e recusa dois comandos na mesma consulta.
                PDO::ATTR_EMULATE_PREPARES => false,
                PDO::MYSQL_ATTR_MULTI_STATEMENTS => false,
                // rowCount() conta as linhas encontradas, mesmo quando o valor já era o mesmo.
                PDO::MYSQL_ATTR_FOUND_ROWS => true,
                // Depois de esperar a vez na trava, a leitura precisa enxergar o que a outra reserva gravou.
                PDO::MYSQL_ATTR_INIT_COMMAND => 'SET SESSION TRANSACTION ISOLATION LEVEL READ COMMITTED',
            ]
        );
    }

    public static function consultar(string $sql, array $parametros = []): \PDOStatement
    {
        $stmt = self::connection()->prepare($sql);
        $stmt->execute($parametros);

        return $stmt;
    }
}
