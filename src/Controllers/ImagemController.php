<?php

namespace App\Controllers;

use App\Core\Controller;
use App\Core\RegraException;
use App\Models\Negocio;
use App\Services\ImagemService;

class ImagemController extends Controller
{
    /** O arquivo vem no corpo. O tipo image/* também impede envio por formulário de outro site (CSRF). */
    public function enviar(): void
    {
        $this->responder(function () {
            $negocio = $this->negocioDoAdministrador();
            if (!str_starts_with($_SERVER['CONTENT_TYPE'] ?? '', 'image/')) {
                throw new RegraException('formato-invalido', 415);
            }
            [$alvo, $profissionalId] = $this->alvo($_GET);
            $endereco = ImagemService::gravar((string) file_get_contents('php://input'));

            return $this->trocar($negocio, $alvo, $profissionalId, $endereco);
        });
    }

    public function remover(): void
    {
        $this->responder(function () {
            $negocio = $this->negocioDoAdministrador();
            [$alvo, $profissionalId] = $this->alvo($this->corpo());

            return $this->trocar($negocio, $alvo, $profissionalId, '');
        });
    }

    private function trocar(array $negocio, string $alvo, string $profissionalId, string $endereco): array
    {
        $antiga = Negocio::trocarImagem($negocio['id'], $alvo, $profissionalId, $endereco);
        if ($antiga === null) {
            ImagemService::apagar($endereco);
            throw new RegraException('dados-invalidos');
        }
        ImagemService::apagar($antiga);

        return ['endereco' => $endereco];
    }

    private function alvo(array $dados): array
    {
        $alvo = $dados['alvo'] ?? null;
        if (!in_array($alvo, ['logo', 'capa', 'foto'], true)) {
            throw new RegraException('dados-invalidos');
        }

        return [$alvo, $alvo === 'foto' ? $this->id($dados['profissionalId'] ?? null) : ''];
    }
}
