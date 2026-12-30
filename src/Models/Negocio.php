<?php

namespace App\Models;

use App\Config\Database;

class Negocio
{
    private const NO_AR = "situacao IN ('teste','ativo')";

    /** O domínio acessado manda; o apelido só vale quando o host não é de nenhum negócio. */
    public static function doAcesso(?string $apelido): ?array
    {
        return self::porDominio()
            ?? ($apelido === null ? null : self::buscar('apelido = :valor', $apelido));
    }

    public static function porDominio(): ?array
    {
        $host = strtolower(preg_replace('/:\d+$/', '', $_SERVER['HTTP_HOST'] ?? ''));

        return self::buscar('dominio = :valor', preg_replace('/^www\./', '', $host));
    }

    /** Endereço completo da tela do cliente, pelo domínio próprio ou pelo apelido. */
    public static function endereco(array $negocio): string
    {
        $raiz = (($_SERVER['HTTPS'] ?? '') === 'on' ? 'https://' : 'http://') . $_SERVER['HTTP_HOST'];

        return $raiz . (self::porDominio() === null ? '/' . $negocio['apelido'] : '/');
    }

    private static function buscar(string $condicao, string $valor): ?array
    {
        $negocio = Database::consultar(
            "SELECT * FROM negocios WHERE {$condicao} AND " . self::NO_AR,
            ['valor' => $valor]
        )->fetch();
        if (!$negocio) {
            return null;
        }
        $negocio['visual'] = json_decode($negocio['visual'], true);
        $negocio['mostrar'] = json_decode($negocio['mostrar'], true);

        return $negocio;
    }

    public static function todos(): array
    {
        return Database::consultar('SELECT apelido, nome FROM negocios WHERE ' . self::NO_AR . ' ORDER BY nome')->fetchAll();
    }

    public static function agora(array $negocio): \DateTimeImmutable
    {
        return new \DateTimeImmutable('now', new \DateTimeZone($negocio['fuso']));
    }

    /** Horário de funcionamento, com o dia da semana (0 = domingo) na chave. */
    public static function semana(int $negocioId): array
    {
        $linhas = Database::consultar(
            "SELECT dia_semana, TIME_FORMAT(abre, '%H:%i') abre, TIME_FORMAT(fecha, '%H:%i') fecha
               FROM funcionamento WHERE negocio_id = :negocio ORDER BY dia_semana",
            ['negocio' => $negocioId]
        )->fetchAll();

        return array_column($linhas, null, 'dia_semana');
    }

    public static function equipe(int $negocioId): array
    {
        return array_map(
            fn ($p) => ['id' => (string) $p['id'], 'nome' => $p['nome'], 'foto' => $p['foto'], 'atende' => (bool) $p['atende'],
                'almoco' => $p['almoco_inicio'] === null ? null : [$p['almoco_inicio'], $p['almoco_fim']]],
            Database::consultar(
                'SELECT id, nome, foto, atende, almoco_inicio, almoco_fim FROM profissionais WHERE negocio_id = :negocio ORDER BY ordem, nome',
                ['negocio' => $negocioId]
            )->fetchAll()
        );
    }

    public static function criarProfissional(int $negocioId, string $nome): string
    {
        $ordem = Database::consultar('SELECT COALESCE(MAX(ordem), 0) + 1 FROM profissionais WHERE negocio_id = :negocio', ['negocio' => $negocioId])->fetchColumn();
        Database::consultar(
            'INSERT INTO profissionais (negocio_id, nome, ordem) VALUES (:negocio, :nome, :ordem)',
            ['negocio' => $negocioId, 'nome' => $nome, 'ordem' => $ordem]
        );

        return Database::connection()->lastInsertId();
    }

    /** Sempre sobra alguém atendendo: o último da equipe continua na tela do cliente. */
    public static function pararDeAtender(int $negocioId, int $profissionalId): void
    {
        $outros = Database::consultar(
            'SELECT COUNT(*) FROM profissionais WHERE negocio_id = :negocio AND atende = 1 AND id <> :id',
            ['negocio' => $negocioId, 'id' => $profissionalId]
        )->fetchColumn();
        if ($outros > 0) {
            Database::consultar('UPDATE profissionais SET atende = 0 WHERE id = :id AND negocio_id = :negocio', ['id' => $profissionalId, 'negocio' => $negocioId]);
        }
    }

    /** Vale todos os dias. Null = o profissional não para. */
    public static function definirAlmoco(int $negocioId, string $profissionalId, ?int $inicio, ?int $fim): void
    {
        Database::consultar(
            'UPDATE profissionais SET almoco_inicio = :inicio, almoco_fim = :fim WHERE id = :id AND negocio_id = :negocio',
            ['inicio' => $inicio, 'fim' => $fim, 'id' => $profissionalId, 'negocio' => $negocioId]
        );
    }

    public static function servicos(int $negocioId): array
    {
        return array_map(
            fn ($s) => ['id' => (string) $s['id'], 'nome' => $s['nome'], 'minutos' => $s['minutos'], 'preco' => $s['preco_centavos'] / 100, 'visivel' => (bool) $s['visivel']],
            Database::consultar(
                'SELECT id, nome, minutos, preco_centavos, visivel FROM servicos WHERE negocio_id = :negocio AND excluido_em IS NULL ORDER BY ordem, nome',
                ['negocio' => $negocioId]
            )->fetchAll()
        );
    }

    /** Ficha no formato que as telas usam. */
    public static function ficha(array $negocio): array
    {
        $semana = self::semana($negocio['id']);
        $padrao = reset($semana);

        return [
            'fuso' => $negocio['fuso'],
            'segmento' => $negocio['segmento'],
            'nome' => $negocio['nome'],
            'frase' => $negocio['frase'],
            'endereco' => $negocio['endereco'],
            'whatsapp' => $negocio['whatsapp'],
            'visual' => $negocio['visual'],
            'mostrar' => $negocio['mostrar'],
            'mensagemRetorno' => $negocio['mensagem_retorno'],
            // As telas ainda usam um horário único para a semana; o servidor confere o de cada dia.
            'funcionamento' => [
                'dias' => array_keys($semana),
                'abre' => $padrao['abre'],
                'fecha' => $padrao['fecha'],
                'intervalo' => $negocio['intervalo_minutos'],
                'diasParaFrente' => $negocio['dias_para_frente'],
                'feriadosAbertos' => FeriadoAberto::dias($negocio['id'], self::agora($negocio)->modify('-1 year')->format('Y-m-d')),
            ],
            'servicos' => self::servicos($negocio['id']),
            'equipe' => self::equipe($negocio['id']),
        ];
    }

    /** Uma reserva por vez em cada negócio, para conferir a agenda e gravar sem disputa. */
    public static function travarAgenda(int $id): void
    {
        Database::consultar('SELECT id FROM negocios WHERE id = :id FOR UPDATE', ['id' => $id])->fetch();
    }

    /** Troca logo, capa ou foto de um profissional e devolve o endereço da imagem antiga. */
    public static function trocarImagem(int $id, string $alvo, string $profissionalId, string $endereco): ?string
    {
        if ($alvo === 'foto') {
            $filtro = ['id' => $profissionalId, 'negocio' => $id];
            $antiga = Database::consultar('SELECT foto FROM profissionais WHERE id = :id AND negocio_id = :negocio', $filtro)->fetchColumn();
            if ($antiga === false) {
                return null;
            }
            Database::consultar('UPDATE profissionais SET foto = :foto WHERE id = :id AND negocio_id = :negocio', $filtro + ['foto' => $endereco]);

            return $antiga;
        }
        $campo = $alvo === 'logo' ? '$.logo' : '$.capa';
        $antiga = Database::consultar("SELECT visual->>'{$campo}' FROM negocios WHERE id = :id", ['id' => $id])->fetchColumn();
        Database::consultar("UPDATE negocios SET visual = JSON_SET(visual, '{$campo}', :imagem) WHERE id = :id", ['imagem' => $endereco, 'id' => $id]);

        return (string) $antiga;
    }

    public static function salvar(int $id, array $dados, array $servicos, array $equipe): void
    {
        $pdo = Database::connection();
        $pdo->beginTransaction();
        try {
            Database::consultar(
                'UPDATE negocios SET nome = :nome, frase = :frase, endereco = :endereco, whatsapp = :whatsapp,
                        visual = JSON_SET(visual, \'$.cor\', :cor, \'$.fundo\', :fundo)
                  WHERE id = :id',
                $dados + ['id' => $id]
            );
            foreach ($servicos as $s) {
                Database::consultar(
                    'UPDATE servicos SET nome = :nome, preco_centavos = :preco, minutos = :minutos, visivel = :visivel
                      WHERE id = :id AND negocio_id = :negocio',
                    ['negocio' => $id] + $s
                );
            }
            foreach ($equipe as $p) {
                Database::consultar(
                    'UPDATE profissionais SET atende = :atende WHERE id = :id AND negocio_id = :negocio',
                    ['negocio' => $id] + $p
                );
            }
            $pdo->commit();
        } catch (\Throwable $e) {
            $pdo->rollBack();
            throw $e;
        }
    }
}
