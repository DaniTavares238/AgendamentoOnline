<?php

namespace App\Core;

use App\Config\Auth;
use App\Models\Negocio;
use App\Models\Usuario;

abstract class Controller
{
    // As mesmas regras de public/assets/js/campos.js: DDD que existe e celular com 9, ou fixo.
    private const WHATSAPP = '/^(1[1-9]|2[12478]|3[1-578]|4[1-9]|5[1345]|6[1-9]|7[134579]|8[1-9]|9[1-9])(9\d{8}|[2-5]\d{7})$/D';

    /** Quem está logado. Preenchido por negocioLogado(). */
    protected array $usuario;

    protected function json(mixed $dados, int $status = 200): void
    {
        http_response_code($status);
        header('Content-Type: application/json; charset=utf-8');
        header('Cache-Control: no-store');
        echo json_encode($dados, JSON_UNESCAPED_UNICODE);
    }

    /** Roda a ação e transforma recusa de regra em resposta JSON. O resto sobe para o handler global. */
    protected function responder(callable $acao): void
    {
        try {
            $this->json($acao());
        } catch (RegraException $e) {
            $this->json(['erro' => $e->getMessage()], $e->status);
        }
    }

    /** Exigir JSON também impede que um formulário de outro site use a sessão do profissional (CSRF). */
    protected function corpo(): array
    {
        if (!str_starts_with($_SERVER['CONTENT_TYPE'] ?? '', 'application/json')) {
            throw new RegraException('formato-invalido', 415);
        }
        $dados = json_decode(file_get_contents('php://input'), true);

        return is_array($dados) ? $dados : throw new RegraException('formato-invalido');
    }

    protected function negocio(): array
    {
        return Negocio::doAcesso(is_string($_GET['n'] ?? null) ? $_GET['n'] : null)
            ?? throw new RegraException('negocio-nao-encontrado', 404);
    }

    protected function negocioLogado(): array
    {
        $negocio = $this->negocio();
        $this->usuario = Auth::exigir($negocio['id']);

        return $negocio;
    }

    protected function negocioDoAdministrador(): array
    {
        $negocio = $this->negocioLogado();
        if ($this->usuario['nivel'] !== Usuario::ADMINISTRADOR) {
            throw new RegraException('so-o-administrador', 403);
        }

        return $negocio;
    }

    /** Profissional a que o usuário está limitado, ou null para o administrador. Chamar depois de negocioLogado(). */
    protected function limite(): ?string
    {
        return $this->usuario['nivel'] === Usuario::ADMINISTRADOR ? null : (string) $this->usuario['profissional_id'];
    }

    /** Funcionário só mexe na própria agenda; administrador, na de qualquer um da equipe. */
    protected function profissionalPermitido(array $negocio, mixed $valor): string
    {
        $id = $this->id($valor);
        if (!in_array($id, $this->limite() === null ? array_column(Negocio::equipe($negocio['id']), 'id') : [$this->limite()], true)) {
            throw new RegraException('dados-invalidos');
        }

        return $id;
    }

    protected function texto(mixed $valor, int $maximo): string
    {
        $valor = is_string($valor) ? $valor : '';

        return mb_substr(trim(preg_replace('/[\x00-\x1F\x7F]/u', '', $valor) ?? ''), 0, $maximo);
    }

    protected function inteiro(mixed $valor, int $minimo, int $maximo): int
    {
        $n = filter_var($valor, FILTER_VALIDATE_INT, ['options' => ['min_range' => $minimo, 'max_range' => $maximo]]);

        return $n === false ? throw new RegraException('dados-invalidos') : $n;
    }

    protected function id(mixed $valor): string
    {
        return (string) $this->inteiro($valor, 1, 4294967295);
    }

    protected function dia(mixed $valor): string
    {
        return is_string($valor) && preg_match('/^(\d{4})-(\d{2})-(\d{2})$/D', $valor, $p) && checkdate((int) $p[2], (int) $p[3], (int) $p[1])
            ? $valor
            : throw new RegraException('dados-invalidos');
    }

    /** Devolve no formato (18) 99999-0000, ou recusa. */
    protected function whatsapp(mixed $valor): string
    {
        $d = preg_replace('/\D/', '', is_string($valor) ? $valor : '');
        if (strlen($d) > 11 && str_starts_with($d, '55')) {
            $d = substr($d, 2);
        }
        if (!preg_match(self::WHATSAPP, $d)) {
            throw new RegraException('whatsapp-invalido');
        }

        return sprintf('(%s) %s-%s', substr($d, 0, 2), substr($d, 2, -4), substr($d, -4));
    }
}
