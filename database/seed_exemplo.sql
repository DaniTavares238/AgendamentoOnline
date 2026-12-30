-- Só para o ambiente local. Negócios fictícios.
SET NAMES utf8mb4;

insert into negocios (apelido, plano, segmento, nome, frase, endereco, visual, mostrar, mensagem_retorno) values
('barbearia', 'equipe', 'barbearia', 'Navalha Norte', 'Corte clássico, sem fila', 'Rua das Palmeiras, 120',
 '{"cor":"#d3202e","fundo":"escuro","letra":"classica","cantos":12,"logo":"","capa":""}', '{"precos":true,"qualquerProfissional":true,"endereco":true}', 'Já está na hora de dar um trato no visual?'),
('cilios', 'solo', 'cilios', 'Studio Olhar Claro', 'Seu olhar pronto ao acordar', 'Av. Central, 845, sala 3',
 '{"cor":"#b0506b","fundo":"claro","letra":"classica","cantos":24,"logo":"","capa":""}', '{"precos":true,"qualquerProfissional":false,"endereco":true}', 'Já está na hora da manutenção dos cílios?'),
('unhas', 'solo', 'unhas', 'Ateliê Ponta Firme', 'Unhas bem-feitas, com hora marcada', 'Rua Sete, 18',
 '{"cor":"#6b2a5b","fundo":"claro","letra":"moderna","cantos":12,"logo":"","capa":""}', '{"precos":true,"qualquerProfissional":true,"endereco":true}', 'Já está na hora da manutenção das unhas?');

insert into funcionamento (negocio_id, dia_semana, abre, fecha)
select n.id, d.dia, '09:00', '19:00'
  from negocios n cross join (select 1 dia union all select 2 union all select 3 union all select 4 union all select 5 union all select 6) d;

insert into profissionais (negocio_id, nome, ordem, almoco_inicio, almoco_fim)
select n.id, x.nome, x.ordem, 720, 780 from negocios n join (
  select 'barbearia' apelido, 'Caio' nome, 1 ordem union all select 'barbearia', 'Renan', 2 union all select 'barbearia', 'Téo', 3
  union all select 'cilios', 'Marina', 1 union all select 'unhas', 'Bia', 1 union all select 'unhas', 'Joana', 2
) x using (apelido);

-- Patrão (nível 1): <apelido>@exemplo.com. Funcionários (nível 2): <nome>@exemplo.com. Senha de todos: demo1234.
insert into usuarios (negocio_id, email, senha_hash, nivel, profissional_id)
select id, concat(apelido, '@exemplo.com'), '$2y$10$/LaFCj.XW85pIKE2Hvr5yOU.GkspLrF.q8eyWVLDzEJzArsnGKitW', 1, null from negocios
union all
select p.negocio_id, concat(replace(lower(p.nome), 'é', 'e'), '@exemplo.com'), '$2y$10$/LaFCj.XW85pIKE2Hvr5yOU.GkspLrF.q8eyWVLDzEJzArsnGKitW', 2, p.id
  from profissionais p join negocios n on n.id = p.negocio_id where n.apelido <> 'cilios';

insert into servicos (negocio_id, nome, minutos, preco_centavos, ordem)
select n.id, x.nome, x.minutos, x.preco, x.ordem from negocios n join (
  select 'barbearia' apelido, 'Corte' nome, 30 minutos, 4500 preco, 1 ordem union all select 'barbearia', 'Barba', 30, 4000, 2
  union all select 'barbearia', 'Corte e barba', 60, 7500, 3 union all select 'barbearia', 'Sobrancelha', 30, 2000, 4
  union all select 'cilios', 'Fio a fio', 120, 13000, 1 union all select 'cilios', 'Volume brasileiro', 150, 16000, 2
  union all select 'cilios', 'Manutenção', 90, 8000, 3 union all select 'cilios', 'Remoção', 30, 3000, 4
  union all select 'unhas', 'Manicure', 60, 3500, 1 union all select 'unhas', 'Esmaltação em gel', 60, 6000, 2
  union all select 'unhas', 'Alongamento em gel', 150, 14000, 3 union all select 'unhas', 'Manutenção', 90, 8000, 4
) x using (apelido);

-- Reservas de exemplo: 24 dias para trás, para os ganhos terem o que mostrar, e os próximos 10. "vao" é o espaço até o próximo início, para nenhuma se cruzar.
insert into reservas (codigo, negocio_id, profissional_id, servico_id, servico_nome, preco_centavos, dia, inicio, minutos, cliente_nome, cliente_whatsapp, situacao)
with recursive dias as (select current_date - interval 24 day dia, -24 i union all select dia + interval 1 day, i + 1 from dias where i < 10),
inicios as (
  select 'barbearia' segmento, 540 inicio, 60 vao union all select 'barbearia', 600, 60 union all select 'barbearia', 660, 60
  union all select 'barbearia', 780, 60 union all select 'barbearia', 840, 60 union all select 'barbearia', 900, 60
  union all select 'barbearia', 960, 60 union all select 'barbearia', 1020, 60 union all select 'barbearia', 1080, 60
  union all select 'outros', 540, 180 union all select 'outros', 780, 150 union all select 'outros', 930, 150 union all select 'outros', 1080, 60
),
sorteio as (
  select p.negocio_id, p.id profissional_id, s.id servico_id, s.nome, s.preco_centavos, d.dia, t.inicio, s.minutos,
         row_number() over (partition by p.id, d.dia, t.inicio order by rand()) ordem,
         crc32(concat('s', p.id, d.dia, t.inicio)) % 100 sorte
    from profissionais p
    join negocios n on n.id = p.negocio_id
    join inicios t on t.segmento = if(n.segmento = 'barbearia', 'barbearia', 'outros')
    join servicos s on s.negocio_id = p.negocio_id and s.minutos <= t.vao
    join dias d
   where dayofweek(d.dia) <> 1
     and date_format(d.dia, '%m-%d') not in ('01-01','04-21','05-01','09-07','10-12','11-02','11-15','11-20','12-25')
)
select left(md5(concat(rand(), profissional_id, dia, inicio)), 24), negocio_id, profissional_id, servico_id, nome, preco_centavos, dia, inicio, minutos,
       elt(1 + floor(rand() * 7), 'Rafael', 'Camila', 'Bruno', 'Letícia', 'Igor', 'Renata', 'Samuel'), '',
       case when dia >= current_date or sorte < 5 then 'marcado' when sorte < 13 then 'faltou' else 'concluido' end
  from sorteio where ordem = 1 and rand() < 0.45;

insert into reserva_ocupacao (profissional_id, dia, minuto, reserva_id)
with recursive faixas as (select 0 m union all select m + 5 from faixas where m < 715)
select r.profissional_id, r.dia, r.inicio + f.m, r.id from reservas r join faixas f on f.m < r.minutos;
