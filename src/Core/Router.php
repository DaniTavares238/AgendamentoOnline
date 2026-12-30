<?php

namespace App\Core;

class Router
{
    private array $rotas = [];

    public function get(string $caminho, array $acao): void
    {
        $this->adicionar('GET', $caminho, $acao);
    }

    public function post(string $caminho, array $acao): void
    {
        $this->adicionar('POST', $caminho, $acao);
    }

    public function patch(string $caminho, array $acao): void
    {
        $this->adicionar('PATCH', $caminho, $acao);
    }

    private function adicionar(string $metodo, string $caminho, array $acao): void
    {
        $this->rotas[] = compact('metodo', 'caminho', 'acao');
    }

    public function dispatch(string $metodo, string $uri): void
    {
        $caminho = parse_url($uri, PHP_URL_PATH) ?: '/';
        $caminho = $caminho === '/' ? '/' : rtrim($caminho, '/');

        foreach ($this->rotas as $rota) {
            $padrao = preg_replace('#\{(\w+)\}#', '(?P<$1>[^/]+)', $rota['caminho']);
            if ($rota['metodo'] === $metodo && preg_match('#^' . $padrao . '$#', $caminho, $partes)) {
                [$classe, $acao] = $rota['acao'];
                (new $classe())->$acao(...array_values(array_filter($partes, 'is_string', ARRAY_FILTER_USE_KEY)));
                return;
            }
        }

        http_response_code(404);
        echo 'Página não encontrada.';
    }
}
