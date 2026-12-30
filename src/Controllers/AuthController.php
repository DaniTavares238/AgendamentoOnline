<?php

namespace App\Controllers;

use App\Config\Auth;
use App\Core\Controller;
use App\Core\RegraException;
use App\Models\Tentativa;

class AuthController extends Controller
{
    public function login(): void
    {
        $this->responder(function () {
            $negocio = $this->negocio();
            $d = $this->corpo();
            $email = $this->texto($d['email'] ?? '', 120);
            $senha = is_string($d['senha'] ?? null) ? $d['senha'] : '';
            $doIp = 'login:' . $_SERVER['REMOTE_ADDR'];
            $doEmail = 'login:' . $negocio['id'] . ':' . mb_strtolower($email);

            Tentativa::exigirAbaixoDe(30, 15, $doIp);
            Tentativa::exigirAbaixoDe(8, 15, $doEmail);
            if (!Auth::autenticar($negocio['id'], $email, $senha)) {
                Tentativa::registrar($doIp, $doEmail);
                throw new RegraException('login-invalido', 401);
            }
            Tentativa::limpar($doEmail);

            return ['ok' => true];
        });
    }

    public function logout(): void
    {
        $this->responder(function () {
            $negocio = $this->negocio();
            $this->corpo();
            Auth::sair($negocio['id']);

            return ['ok' => true];
        });
    }
}
