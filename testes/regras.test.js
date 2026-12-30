// Rodar na raiz do projeto: node --test testes/regras.test.js
const test = require('node:test'), assert = require('node:assert');
const { VALIDAR, formatarTelefone } = require('../public/assets/js/campos.js');
const Regras = require('../public/assets/js/regras.js'), FICHAS = require('./fichas.js');
const f = FICHAS.barbearia, agora = new Date(2027, 0, 5, 10, 15); // terça, 5/1/2027, 10h15
const p = (x = {}) => ({ profissionalId: 'p1', dia: '2027-01-06', inicio: 600, minutos: 60, ...x });
const livre = (x, reservas = [], bloqueios = []) => Regras.estaLivre(f, reservas, bloqueios, p(x), agora);
const r = { id: 'a', profissionalId: 'p1', dia: '2027-01-06', inicio: 600, minutos: 60, status: 'marcado' };

test('horário comum está livre', () => assert.equal(livre(), true));
test('domingo, feriado e passado não abrem', () => {
  assert.equal(livre({ dia: '2027-01-10' }), false);
  assert.equal(livre({ dia: '2027-04-21' }), false);
  assert.equal(livre({ dia: '2027-01-04' }), false);
  assert.equal(livre({ dia: '2027-01-05', inicio: 600 }), false);
});
test('serviço não atravessa o almoço nem o fechamento', () => {
  assert.equal(livre({ inicio: 690 }), false);
  assert.equal(livre({ inicio: 660 }), true);
  assert.equal(livre({ inicio: 1110 }), false);
  assert.equal(livre({ inicio: 1080 }), true);
});
test('feriado é decisão de cada profissional', () => {
  const g = { ...f, equipe: f.equipe.map(x => ({ ...x, feriadosAbertos: x.id === 'p2' ? ['2027-04-21'] : [] })) }, em = (profissionalId, dia = '2027-04-21') => Regras.quemAtende(g, [], [], p({ profissionalId, dia }), agora);
  assert.deepEqual([em('p1'), em('p2'), em(''), em('p2', '2027-05-01')], [null, 'p2', 'p2', null]);
  assert.deepEqual([Regras.fechadoPor(g, '2027-04-21'), Regras.fechadoPor(g, '2027-04-21', 'p1')], ['', 'Tiradentes']);
});
test('almoço é de cada profissional', () => {
  const g = { ...f, equipe: f.equipe.map((x, i) => ({ ...x, almoco: [[720, 780], [780, 840], null][i] })) }, em = (profissionalId, inicio) => Regras.quemAtende(g, [], [], p({ profissionalId, inicio, minutos: 30 }), agora);
  assert.deepEqual(['p1', 'p2', 'p3'].map(id => [em(id, 720), em(id, 780)]), [[null, 'p1'], ['p2', null], ['p3', 'p3']]);
  assert.equal(em('', 720), 'p2');
  assert.equal(Regras.horariosDe(g, 'p1').includes(750), false);
  assert.equal(Regras.horariosDe(g, '').includes(750), true);
});
test('duas reservas não se cruzam, mas podem encostar', () => {
  assert.equal(livre({ inicio: 570 }, [r]), false);
  assert.equal(livre({ inicio: 630 }, [r]), false);
  assert.equal(livre({ inicio: 660 }, [r]), true);
  assert.equal(livre({ inicio: 540 }, [r]), true);
});
test('cancelada libera; remarcar ignora a própria reserva; outro profissional não atrapalha', () => {
  assert.equal(livre({}, [{ ...r, status: 'cancelado' }]), true);
  assert.equal(livre({ inicio: 630, ignorar: 'a' }, [r]), true);
  assert.equal(livre({ profissionalId: 'p2' }, [r]), true);
});
test('bloqueio de dia inteiro e de horário', () => {
  assert.equal(livre({}, [], [{ profissionalId: 'p1', dia: '2027-01-06', inicio: null }]), false);
  assert.equal(livre({}, [], [{ profissionalId: 'p1', dia: '2027-01-06', inicio: 630, minutos: 30 }]), false);
});
test('semana vai de segunda a domingo e o mês fecha certo', () => {
  assert.deepEqual(Regras.semanaDe('2027-01-10'), { de: '2027-01-04', ate: '2027-01-10' });
  assert.deepEqual(Regras.semanaDe('2026-12-29'), { de: '2026-12-28', ate: '2027-01-03' });
  assert.deepEqual(Regras.mesDe('2027-02-15'), { de: '2027-02-01', ate: '2027-02-28' });
});
test('qualquer profissional escolhe quem está livre', () => {
  assert.equal(Regras.quemAtende(f, [r], [], p({ profissionalId: '' }), agora), 'p2');
});
test('WhatsApp: DDD que existe, celular com 9 ou fixo', () => {
  const ok = v => VALIDAR.whatsapp(v) === '';
  assert.deepEqual(['(18) 99999-0000', '+55 18 99999-0000', '(18) 3222-1111'].map(ok), [true, true, true]);
  assert.deepEqual(['', '1', '(18) 9999-0000', '(20) 99999-0000', '(18) 89999-0000', '(18) 3222-11112'].map(ok), [false, false, false, false, false, false]);
  assert.equal(VALIDAR.whatsapp('20').jaErrado, true);
  assert.equal(VALIDAR.whatsapp('(18) 9999').jaErrado, undefined);
  assert.equal(formatarTelefone('+55 (18) 99999-0000'), '(18) 99999-0000');
});
test('e-mail, senha, preço e duração', () => {
  const ok = (tipo, v) => VALIDAR[tipo](v) === '';
  assert.deepEqual([ok('email', 'a@b.com'), ok('email', 'a@b'), ok('senha', '12345678'), ok('senha', '1234567'), ok('preco', '0'), ok('preco', '-1'), ok('minutos', '45'), ok('minutos', '47')], [true, false, true, false, true, false, true, false]);
});
