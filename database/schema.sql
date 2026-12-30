-- MySQL 8. Um banco só, com todos os negócios separados por negocio_id.
-- Dia e hora são sempre os do fuso do negócio. Início é em minutos desde a meia-noite (9h = 540).
SET NAMES utf8mb4;

CREATE TABLE negocios (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  apelido VARCHAR(40) NOT NULL UNIQUE,            -- usado em seudominio.com.br/apelido
  dominio VARCHAR(120) UNIQUE,                    -- domínio próprio, registrado em nome do cliente
  plano ENUM('solo','equipe') NOT NULL DEFAULT 'solo',   -- solo: até 2 profissionais atendendo
  segmento ENUM('barbearia','cilios','unhas','outro') NOT NULL,
  nome VARCHAR(60) NOT NULL,
  frase VARCHAR(120) NOT NULL DEFAULT '',
  endereco VARCHAR(160) NOT NULL DEFAULT '',
  whatsapp VARCHAR(20) NOT NULL DEFAULT '',
  visual JSON NOT NULL,                           -- cor, fundo, letra, cantos, logo, capa
  mostrar JSON NOT NULL,                          -- precos, qualquerProfissional, endereco
  mensagem_retorno VARCHAR(255) NOT NULL DEFAULT '',
  fuso VARCHAR(40) NOT NULL DEFAULT 'America/Sao_Paulo',
  intervalo_minutos SMALLINT UNSIGNED NOT NULL DEFAULT 30,
  dias_para_frente SMALLINT UNSIGNED NOT NULL DEFAULT 26,
  situacao ENUM('teste','ativo','suspenso','cancelado') NOT NULL DEFAULT 'teste',
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT apelido_valido CHECK (REGEXP_LIKE(apelido, '^[a-z0-9-]{3,40}$', 'c') AND apelido NOT IN ('api','painel','assets','uploads')),
  CONSTRAINT intervalo_valido CHECK (intervalo_minutos > 0 AND intervalo_minutos % 5 = 0),
  CONSTRAINT dias_validos CHECK (dias_para_frente BETWEEN 1 AND 180)
);

CREATE TABLE profissionais (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  negocio_id INT UNSIGNED NOT NULL,
  nome VARCHAR(60) NOT NULL,
  foto VARCHAR(80) NOT NULL DEFAULT '',           -- endereço do arquivo
  atende TINYINT(1) NOT NULL DEFAULT 1,
  ordem INT NOT NULL DEFAULT 0,
  almoco_inicio SMALLINT UNSIGNED,                -- todo dia, em minutos; vazio = não para
  almoco_fim SMALLINT UNSIGNED,
  UNIQUE KEY do_negocio (negocio_id, id),
  CONSTRAINT almoco_valido CHECK ((almoco_inicio IS NULL) = (almoco_fim IS NULL) AND (almoco_inicio IS NULL OR almoco_fim > almoco_inicio)),
  FOREIGN KEY (negocio_id) REFERENCES negocios (id) ON DELETE CASCADE
);

CREATE TABLE usuarios (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  negocio_id INT UNSIGNED NOT NULL,
  email VARCHAR(120) NOT NULL,
  senha_hash VARCHAR(255) NOT NULL,
  nivel TINYINT UNSIGNED NOT NULL DEFAULT 2,      -- 1 = administrador (vê tudo), 2 = funcionário (só o que é dele)
  profissional_id INT UNSIGNED UNIQUE,            -- de quem é a agenda; obrigatório para funcionário
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY email_no_negocio (negocio_id, email),
  CONSTRAINT nivel_valido CHECK (nivel IN (1, 2) AND (nivel = 1 OR profissional_id IS NOT NULL)),
  FOREIGN KEY (negocio_id) REFERENCES negocios (id) ON DELETE CASCADE,
  FOREIGN KEY (negocio_id, profissional_id) REFERENCES profissionais (negocio_id, id)
);

CREATE TABLE servicos (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  negocio_id INT UNSIGNED NOT NULL,
  nome VARCHAR(60) NOT NULL,
  minutos SMALLINT UNSIGNED NOT NULL,
  preco_centavos INT UNSIGNED NOT NULL,
  visivel TINYINT(1) NOT NULL DEFAULT 1,
  excluido_em DATETIME,                           -- excluir é marcar aqui, para não perder o histórico
  ordem INT NOT NULL DEFAULT 0,
  UNIQUE KEY do_negocio (negocio_id, id),
  CONSTRAINT duracao_valida CHECK (minutos > 0 AND minutos % 5 = 0),
  FOREIGN KEY (negocio_id) REFERENCES negocios (id) ON DELETE CASCADE
);

CREATE TABLE funcionamento (
  negocio_id INT UNSIGNED NOT NULL,
  dia_semana TINYINT UNSIGNED NOT NULL,           -- 0 = domingo
  abre TIME NOT NULL,
  fecha TIME NOT NULL,
  PRIMARY KEY (negocio_id, dia_semana),
  CONSTRAINT dia_valido CHECK (dia_semana <= 6),
  CONSTRAINT expediente_valido CHECK (fecha > abre),
  FOREIGN KEY (negocio_id) REFERENCES negocios (id) ON DELETE CASCADE
);

-- Feriado nacional já vem fechado; aqui ficam os dias em que cada profissional decidiu trabalhar.
CREATE TABLE feriados_abertos (
  negocio_id INT UNSIGNED NOT NULL,
  profissional_id INT UNSIGNED NOT NULL,
  dia DATE NOT NULL,
  PRIMARY KEY (profissional_id, dia),
  FOREIGN KEY (negocio_id, profissional_id) REFERENCES profissionais (negocio_id, id) ON DELETE CASCADE
);

CREATE TABLE bloqueios (
  profissional_id INT UNSIGNED NOT NULL,
  dia DATE NOT NULL,
  inicio SMALLINT UNSIGNED NOT NULL,
  minutos SMALLINT UNSIGNED NOT NULL,             -- 1440 = dia inteiro
  negocio_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (profissional_id, dia, inicio, minutos),
  KEY por_dia (negocio_id, dia),
  FOREIGN KEY (negocio_id, profissional_id) REFERENCES profissionais (negocio_id, id) ON DELETE CASCADE
);

-- Férias e folgas de vários dias. Contam como dia inteiro bloqueado.
CREATE TABLE ausencias (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  negocio_id INT UNSIGNED NOT NULL,
  profissional_id INT UNSIGNED NOT NULL,
  de DATE NOT NULL,
  ate DATE NOT NULL,
  motivo ENUM('ferias','folga','outro') NOT NULL DEFAULT 'ferias',
  KEY por_periodo (negocio_id, ate),
  CONSTRAINT periodo_valido CHECK (ate >= de),
  FOREIGN KEY (negocio_id, profissional_id) REFERENCES profissionais (negocio_id, id) ON DELETE CASCADE
);

CREATE TABLE reservas (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  codigo VARCHAR(40) NOT NULL UNIQUE,             -- aleatório; vai no link do cliente
  negocio_id INT UNSIGNED NOT NULL,
  profissional_id INT UNSIGNED NOT NULL,
  servico_id INT UNSIGNED NOT NULL,
  servico_nome VARCHAR(60) NOT NULL,              -- cópia do momento da reserva
  preco_centavos INT UNSIGNED NOT NULL,           -- cópia do momento da reserva
  dia DATE NOT NULL,
  inicio SMALLINT UNSIGNED NOT NULL,
  minutos SMALLINT UNSIGNED NOT NULL,
  cliente_nome VARCHAR(60) NOT NULL,
  cliente_whatsapp VARCHAR(20) NOT NULL,
  situacao ENUM('marcado','concluido','faltou','cancelado') NOT NULL DEFAULT 'marcado',
  lembrado_em DATETIME,                           -- quando o profissional abriu a mensagem de lembrete
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY por_dia (negocio_id, dia),
  CONSTRAINT codigo_longo CHECK (CHAR_LENGTH(codigo) >= 12),
  CONSTRAINT faixas_inteiras CHECK (minutos > 0 AND minutos % 5 = 0 AND inicio % 5 = 0),
  FOREIGN KEY (negocio_id) REFERENCES negocios (id) ON DELETE CASCADE,
  FOREIGN KEY (negocio_id, profissional_id) REFERENCES profissionais (negocio_id, id),
  FOREIGN KEY (negocio_id, servico_id) REFERENCES servicos (negocio_id, id)
);

-- A regra mais importante do sistema: cada reserva ocupa uma linha a cada 5 minutos, e a chave
-- primária recusa duas reservas no mesmo horário do mesmo profissional. Cancelar apaga as linhas.
CREATE TABLE reserva_ocupacao (
  profissional_id INT UNSIGNED NOT NULL,
  dia DATE NOT NULL,
  minuto SMALLINT UNSIGNED NOT NULL,
  reserva_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (profissional_id, dia, minuto),
  FOREIGN KEY (reserva_id) REFERENCES reservas (id) ON DELETE CASCADE
);

-- Limite de tentativas de login e de reserva pública.
CREATE TABLE tentativas (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  chave VARCHAR(200) NOT NULL,
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY por_chave (chave, criado_em)
);
