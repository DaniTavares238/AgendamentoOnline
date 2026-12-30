# AgendamentoOnline

Agendamento online para barbearias, estúdios de cílios, manicures e parecidos. O cliente marca pelo link do negócio; a equipe acompanha tudo no painel, no celular ou no computador.

PHP 8.3 (MVC próprio, sem framework nem Composer), MySQL 8, HTML/CSS/JS puros.

## Rodar

O projeto roda dentro do [DockerAgendamentoOnline](https://github.com/DaniTavares238/DockerAgendamentoOnline). Siga o README de lá.

| Endereço | O que é |
|---|---|
| `http://localhost:84/<apelido>` | Página do cliente |
| `http://localhost:84/<apelido>/painel` | Painel da equipe |

Negócios de exemplo: `barbearia`, `cilios` e `unhas`. A senha de todos é `demo1234`, só para o ambiente local.

| Negócio | Patrão | Funcionários |
|---|---|---|
| `unhas` | `unhas@exemplo.com` | `joana@exemplo.com`, `bia@exemplo.com` |
| `barbearia` | `barbearia@exemplo.com` | `caio@exemplo.com`, `renan@exemplo.com`, `teo@exemplo.com` |
| `cilios` | `cilios@exemplo.com` | nenhum |

## Níveis de acesso

| Nível | Quem | O que pode |
|---|---|---|
| 1 | Patrão | Tudo: agenda e relatórios da equipe, serviços, marca e usuários |
| 2 | Funcionário | Só o que é dele: agenda, relatórios, almoço, férias, bloqueios e trabalhar ou não no feriado |

O patrão é cadastrado pelo terminal, na pasta do Docker. O mesmo comando troca a senha dele:

```
docker compose exec php php agenda-online/bin/administrador.php <apelido> <email>
```

Os funcionários são cadastrados pelo patrão em **Marca > Usuários**.

## Estrutura

```
bin/          cadastro do patrão pelo terminal
database/     schema.sql e seed_exemplo.sql (dados fictícios)
public/       index.php e assets, única pasta exposta na web
src/          Config, Core, Controllers, Models, Services, Views e rotas.php
testes/       testes das regras de horário
```

## Regras que não podem quebrar

- **Um sistema para todos os clientes.** Cada negócio é uma linha em `negocios`, achada pelo domínio próprio ou pelo apelido. Toda consulta filtra por `negocio_id`.
- **Sem horário duplicado.** `reserva_ocupacao` guarda uma linha a cada 5 minutos ocupados, com chave única. Ao cancelar direto no banco, apague também as linhas dela.
- **Regras de horário em dois lugares.** `public/assets/js/regras.js` monta a tela e `src/Services/HorarioService.php` dá a palavra final. Mudou um, mude o outro.
- **Campos também.** `public/assets/js/campos.js` mostra o vermelho e o verde na hora; o servidor repete a regra em `src/Core/Controller.php`. Campo novo leva `data-validar`.
- **SQL sempre com parâmetros** (`:nome`), nunca com valor colado no texto da consulta.
- **Feriado nacional vem fechado.** Cada profissional decide se trabalha (`feriados_abertos`).
- **Fechar um dia, tirar férias ou mudar o almoço não cancela** quem já marcou.

## Testes

```
node --test testes/regras.test.js
```
