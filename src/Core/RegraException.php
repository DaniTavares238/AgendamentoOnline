<?php

namespace App\Core;

/** Recusa prevista: a mensagem é um código curto que a tela sabe explicar. */
class RegraException extends \RuntimeException
{
    public function __construct(string $codigo, public readonly int $status = 422)
    {
        parent::__construct($codigo);
    }
}
