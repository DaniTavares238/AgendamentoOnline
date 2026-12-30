<?php

use App\Controllers\AusenciaController;
use App\Controllers\AuthController;
use App\Controllers\ImagemController;
use App\Controllers\PaginaController;
use App\Controllers\PainelController;
use App\Controllers\PublicoController;
use App\Controllers\RelatorioController;
use App\Controllers\ServicoController;
use App\Controllers\UsuarioController;
use App\Core\Router;

$router = new Router();

$router->get('/api/publico/ficha', [PublicoController::class, 'ficha']);
$router->post('/api/publico/reservas', [PublicoController::class, 'reservar']);
$router->post('/api/publico/reservas/{codigo}/cancelar', [PublicoController::class, 'cancelar']);
$router->get('/api/publico/reservas/{codigo}/horario.ics', [PublicoController::class, 'calendario']);

$router->post('/api/painel/login', [AuthController::class, 'login']);
$router->post('/api/painel/logout', [AuthController::class, 'logout']);
$router->get('/api/painel/agenda', [PainelController::class, 'agenda']);
$router->patch('/api/painel/reservas/{id}', [PainelController::class, 'mudarStatus']);
$router->post('/api/painel/reservas/{id}/lembrete', [PainelController::class, 'marcarLembrado']);
$router->get('/api/painel/ganhos', [RelatorioController::class, 'ganhos']);
$router->get('/api/painel/historico', [RelatorioController::class, 'historico']);
$router->get('/api/painel/historico/planilha', [RelatorioController::class, 'planilha']);
$router->get('/api/painel/clientes', [RelatorioController::class, 'clientes']);
$router->post('/api/painel/bloqueios', [PainelController::class, 'alternarBloqueio']);
$router->post('/api/painel/feriados', [PainelController::class, 'definirFeriado']);
$router->patch('/api/painel/profissionais/{id}/almoco', [PainelController::class, 'definirAlmoco']);
$router->post('/api/painel/ausencias', [AusenciaController::class, 'criar']);
$router->post('/api/painel/ausencias/{id}/excluir', [AusenciaController::class, 'excluir']);
$router->post('/api/painel/usuarios', [UsuarioController::class, 'criar']);
$router->post('/api/painel/usuarios/{id}/excluir', [UsuarioController::class, 'excluir']);
$router->patch('/api/painel/usuarios/{id}/senha', [UsuarioController::class, 'redefinirSenha']);
$router->patch('/api/painel/minha-senha', [UsuarioController::class, 'minhaSenha']);
$router->patch('/api/painel/ficha', [PainelController::class, 'salvarFicha']);
$router->post('/api/painel/servicos', [ServicoController::class, 'criar']);
$router->post('/api/painel/servicos/{id}/excluir', [ServicoController::class, 'excluir']);
$router->post('/api/painel/imagens', [ImagemController::class, 'enviar']);
$router->post('/api/painel/imagens/remover', [ImagemController::class, 'remover']);

// Com domínio próprio o negócio vem do host; sem domínio, vem do apelido no caminho.
$router->get('/', [PaginaController::class, 'inicio']);
$router->get('/painel', [PaginaController::class, 'painel']);
$router->get('/painel/app.webmanifest', [PaginaController::class, 'manifesto']);
$router->get('/{apelido}', [PaginaController::class, 'cliente']);
$router->get('/{apelido}/painel', [PaginaController::class, 'painel']);
$router->get('/{apelido}/painel/app.webmanifest', [PaginaController::class, 'manifesto']);

return $router;
