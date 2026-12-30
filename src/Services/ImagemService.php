<?php

namespace App\Services;

use App\Core\RegraException;

class ImagemService
{
    private const MAXIMO_BYTES = 2 * 1024 * 1024;
    private const MAXIMO_LADO = 2000;
    private const TIPOS = [IMAGETYPE_JPEG => 'jpg', IMAGETYPE_PNG => 'png', IMAGETYPE_WEBP => 'webp'];

    /** Confere o conteúdo, e não o que o navegador disse, e grava com nome aleatório. Devolve o endereço público. */
    public static function gravar(string $bytes): string
    {
        if ($bytes === '' || strlen($bytes) > self::MAXIMO_BYTES) {
            throw new RegraException('imagem-invalida');
        }
        $info = @getimagesizefromstring($bytes);
        $extensao = self::TIPOS[$info[2] ?? 0] ?? null;
        if ($extensao === null || max($info[0], $info[1]) > self::MAXIMO_LADO) {
            throw new RegraException('imagem-invalida');
        }
        $nome = bin2hex(random_bytes(16)) . '.' . $extensao;
        if (file_put_contents(self::pasta() . '/' . $nome, $bytes) === false) {
            throw new \RuntimeException('Não foi possível gravar a imagem em ' . self::pasta());
        }

        return '/uploads/' . $nome;
    }

    public static function apagar(string $endereco): void
    {
        if (preg_match('#^/uploads/([0-9a-f]{32}\.(?:jpg|png|webp))$#D', $endereco, $partes)) {
            @unlink(self::pasta() . '/' . $partes[1]);
        }
    }

    private static function pasta(): string
    {
        return getenv('AGENDA_UPLOADS_DIR') ?: '/var/www/uploads';
    }
}
