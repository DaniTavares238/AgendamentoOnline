<?php

namespace App\Controllers;

use App\Config\Auth;
use App\Core\Controller;
use App\Models\Negocio;

class PaginaController extends Controller
{
    // Só roda script nosso: texto malicioso gravado por alguém não vira código na tela de outra pessoa.
    private const CSP = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; manifest-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'";

    public function inicio(): void
    {
        if (Negocio::porDominio() !== null) {
            $this->tela('cliente', null);
            return;
        }
        // Lista de demonstração: em produção não se expõe a carteira de clientes.
        if (getenv('AGENDA_AMBIENTE') !== 'local') {
            $this->naoEncontrada();
            return;
        }
        $negocios = Negocio::todos();
        require __DIR__ . '/../Views/inicio.php';
    }

    public function cliente(string $apelido): void
    {
        $this->tela('cliente', $apelido);
    }

    public function painel(?string $apelido = null): void
    {
        $this->tela('painel', $apelido);
    }

    /** Cada negócio instala o próprio painel, com o próprio nome, na tela inicial do celular. */
    public function manifesto(?string $apelido = null): void
    {
        $negocio = Negocio::doAcesso($apelido);
        if ($negocio === null) {
            $this->naoEncontrada();
            return;
        }
        $painel = ($apelido === null ? '' : '/' . $negocio['apelido']) . '/painel';
        $fundo = $negocio['visual']['fundo'] === 'escuro' ? '#121212' : '#ffffff';
        header('Content-Type: application/manifest+json; charset=utf-8');
        echo json_encode([
            'id' => $painel, 'name' => 'Agenda ' . $negocio['nome'], 'short_name' => 'Agenda', 'lang' => 'pt-BR',
            'start_url' => $painel, 'scope' => $painel, 'display' => 'standalone',
            'background_color' => $fundo, 'theme_color' => $fundo,
            'icons' => array_map(fn ($t) => ['src' => "/assets/img/icone-{$t}.png", 'sizes' => "{$t}x{$t}", 'type' => 'image/png'], [192, 512]),
        ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    }

    private function tela(string $modo, ?string $apelido): void
    {
        $negocio = Negocio::doAcesso($apelido);
        if ($negocio === null) {
            $this->naoEncontrada();
            return;
        }
        if ($modo === 'painel' && Auth::usuario($negocio['id']) === null) {
            $modo = 'login';
        }

        $base = $apelido === null ? '' : '/' . $negocio['apelido'];
        $config = [
            'modo' => $modo,
            'negocio' => $negocio['apelido'],
            'url' => $base ?: '/',
            'painel' => $base . '/painel',
            'marca' => ['segmento' => $negocio['segmento'], 'nome' => $negocio['nome'], 'frase' => $negocio['frase'], 'visual' => $negocio['visual']],
        ];
        header('Cache-Control: no-store');
        header('Content-Security-Policy: ' . self::CSP);
        header('Permissions-Policy: camera=(), microphone=(), geolocation=()');
        require __DIR__ . '/../Views/app.php';
    }

    private function naoEncontrada(): void
    {
        http_response_code(404);
        echo 'Página não encontrada.';
    }
}
