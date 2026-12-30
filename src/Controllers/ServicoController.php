<?php

namespace App\Controllers;

use App\Core\Controller;
use App\Core\RegraException;
use App\Models\Negocio;
use App\Models\Servico;

class ServicoController extends Controller
{
    public function criar(): void
    {
        $this->responder(function () {
            $negocio = $this->negocioDoAdministrador();
            $this->corpo();
            Servico::criar($negocio);

            return ['ok' => true];
        });
    }

    public function excluir(string $id): void
    {
        $this->responder(function () use ($id) {
            $negocio = $this->negocioDoAdministrador();
            $this->corpo();
            $id = $this->id($id);
            $resto = array_values(array_filter(Negocio::servicos($negocio['id']), fn ($s) => $s['id'] !== $id));
            if ($resto === []) {
                throw new RegraException('ultimo-servico');
            }
            Servico::excluir($negocio['id'], $id);
            // Sempre sobra um serviço à vista do cliente.
            if (!in_array(true, array_column($resto, 'visivel'), true)) {
                Servico::mostrar($negocio['id'], $resto[0]['id']);
            }

            return ['ok' => true];
        });
    }
}
