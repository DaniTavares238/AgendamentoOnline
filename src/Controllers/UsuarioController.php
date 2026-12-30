<?php

namespace App\Controllers;

use App\Config\Auth;
use App\Core\Controller;
use App\Core\RegraException;
use App\Models\Negocio;
use App\Models\Tentativa;
use App\Models\Usuario;
use App\Services\UsuarioService;

class UsuarioController extends Controller
{
    public function criar(): void
    {
        $this->responder(function () {
            $negocio = $this->negocioDoAdministrador();
            $d = $this->corpo();
            $email = $this->texto($d['email'] ?? '', 120);
            if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
                throw new RegraException('email-invalido');
            }
            $senha = $this->senha($d['senha'] ?? null);
            $nome = $this->texto($d['nome'] ?? '', 40);
            $profissionalId = ($d['profissionalId'] ?? '') === '' ? null : $this->id($d['profissionalId']);
            if ($profissionalId === null && mb_strlen($nome) < 2) {
                throw new RegraException('nome-invalido');
            }
            if ($profissionalId !== null && !in_array($profissionalId, array_column(Negocio::equipe($negocio['id']), 'id'), true)) {
                throw new RegraException('dados-invalidos');
            }
            UsuarioService::cadastrarFuncionario($negocio, $profissionalId, $nome, $email, $senha);

            return ['ok' => true];
        });
    }

    public function excluir(string $id): void
    {
        $this->responder(function () use ($id) {
            $negocio = $this->negocioDoAdministrador();
            $this->corpo();
            UsuarioService::excluirFuncionario($negocio, $this->funcionario($negocio, $id));

            return ['ok' => true];
        });
    }

    /** O patrão define uma senha nova para quem esqueceu. */
    public function redefinirSenha(string $id): void
    {
        $this->responder(function () use ($id) {
            $negocio = $this->negocioDoAdministrador();
            $senha = $this->senha($this->corpo()['senha'] ?? null);
            Usuario::trocarSenha($this->funcionario($negocio, $id)['id'], $senha);

            return ['ok' => true];
        });
    }

    public function minhaSenha(): void
    {
        $this->responder(function () {
            $negocio = $this->negocioLogado();
            $d = $this->corpo();
            $nova = $this->senha($d['nova'] ?? null);
            $chave = 'senha:' . $this->usuario['id'];
            Tentativa::exigirAbaixoDe(8, 15, $chave);
            if (!is_string($d['atual'] ?? null) || !password_verify($d['atual'], $this->usuario['senha_hash'])) {
                Tentativa::registrar($chave);
                throw new RegraException('senha-atual-errada');
            }
            Usuario::trocarSenha($this->usuario['id'], $nova);
            Auth::autenticar($negocio['id'], $this->usuario['email'], $nova);

            return ['ok' => true];
        });
    }

    /** Administrador não é excluído nem tem a senha trocada por aqui. */
    private function funcionario(array $negocio, string $id): array
    {
        $usuario = Usuario::porId((int) $this->id($id), $negocio['id']);

        return $usuario !== null && $usuario['nivel'] === Usuario::FUNCIONARIO ? $usuario : throw new RegraException('dados-invalidos');
    }

    private function senha(mixed $valor): string
    {
        // O bcrypt só considera os primeiros 72 bytes.
        return is_string($valor) && mb_strlen($valor) >= 8 && strlen($valor) <= 72 ? $valor : throw new RegraException('senha-fraca');
    }
}
