<?php

namespace App\Models;

use App\Config\Database;

class Servico
{
    /** Nasce escondido do cliente, no topo da lista, para o profissional preencher antes de mostrar. */
    public static function criar(array $negocio): void
    {
        $ordem = Database::consultar(
            'SELECT COALESCE(MIN(ordem), 1) - 1 FROM servicos WHERE negocio_id = :negocio',
            ['negocio' => $negocio['id']]
        )->fetchColumn();
        Database::consultar(
            "INSERT INTO servicos (negocio_id, nome, minutos, preco_centavos, visivel, ordem) VALUES (:negocio, 'Novo serviço', :minutos, 0, 0, :ordem)",
            ['negocio' => $negocio['id'], 'minutos' => $negocio['intervalo_minutos'], 'ordem' => $ordem]
        );
    }

    /** As reservas antigas continuam: elas guardam nome, preço e duração próprios. */
    public static function excluir(int $negocioId, string $id): void
    {
        Database::consultar(
            'UPDATE servicos SET excluido_em = NOW() WHERE id = :id AND negocio_id = :negocio AND excluido_em IS NULL',
            ['id' => $id, 'negocio' => $negocioId]
        );
    }

    public static function mostrar(int $negocioId, string $id): void
    {
        Database::consultar(
            'UPDATE servicos SET visivel = 1 WHERE id = :id AND negocio_id = :negocio',
            ['id' => $id, 'negocio' => $negocioId]
        );
    }
}
