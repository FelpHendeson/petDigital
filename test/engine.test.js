const test = require('node:test');
const assert = require('node:assert/strict');
require('../js/creatures.js');
require('../js/engine.js');
const PD = globalThis.PD;

const MIN = 60000;
const DIA = new Date(2026, 0, 10, 9, 0).getTime(); // 9h da manhã
const pet = (id, extra) => Object.assign(PD.novoPet(DIA), { id, fome: 4, animo: 4 }, extra);

test('ovo choca com o tempo ou com dez toques', () => {
  const a = PD.novoPet(DIA);
  PD.avancar(a, DIA + MIN);
  assert.equal(a.id, 'gotim');
  const b = PD.novoPet(DIA);
  for (let i = 0; i < 9; i++) PD.aquecer(b);
  assert.equal(b.id, 'ovo');
  PD.aquecer(b);
  assert.equal(b.id, 'gotim');
});

test('a dieta do bebê decide o novato', () => {
  for (const [dieta, id] of [[{ carne: 2, doce: 1 }, 'brasalto'], [{ carne: 1, doce: 2 }, 'musgoto']]) {
    const p = pet('gotim', dieta);
    PD.avancar(p, DIA + 10 * MIN);
    assert.equal(p.id, id);
  }
});

test('cuidado e vitórias decidem o campeão', () => {
  const evo = (x) => PD.EVOLUCAO.brasalto(pet('brasalto', x));
  assert.equal(evo({}), 'fornalux');
  assert.equal(evo({ vitorias: 5 }), 'raiozil');
  assert.equal(evo({ vitorias: 5, erros: 4 }), 'lodaco');
});

test('campeão espera até cumprir os requisitos', () => {
  const p = pet('fornalux', { idade: 9999 });
  PD.avancar(p, DIA + MIN);
  assert.equal(p.id, 'fornalux');
  p.vitorias = 5;
  PD.avancar(p, DIA + 2 * MIN);
  assert.equal(p.id, 'solarion');
});

test('fome esquecida conta um único descuido e depois adoece', () => {
  const p = pet('brasalto', { fome: 0 });
  const ev = PD.avancar(p, DIA + 120 * MIN);
  assert.equal(ev.filter((e) => e.motivo === 'fome').length, 1);
  assert.equal(p.doente, false);
  PD.avancar(p, DIA + 361 * MIN);
  assert.equal(p.doente, true);
});

test('dormindo não sente fome e recupera energia', () => {
  const noite = new Date(2026, 0, 10, 23, 0).getTime();
  const p = pet('brasalto', { relogio: noite, energia: 0 });
  PD.avancar(p, noite + 6 * 60 * MIN);
  assert.equal(p.fome, 4);
  assert.equal(p.energia, 5);
  assert.ok(PD.dormindo(p));
  PD.acordar(p, p.relogio);
  assert.ok(!PD.dormindo(p));
});

test('doença sem remédio por 48h faz o pet partir, também no ritmo rápido', () => {
  for (const velocidade of [1, 12]) {
    const p = pet('fornalux', { doente: true, velocidade });
    assert.ok(!PD.avancar(p, DIA + 12 * 60 * MIN).some((e) => e.tipo === 'partiu'));
    assert.ok(PD.avancar(p, DIA + 6 * 24 * 60 * MIN).some((e) => e.tipo === 'partiu'));
  }
});

test('sexto doce seguido adoece', () => {
  const p = pet('brasalto');
  for (let i = 0; i < 6; i++) { p.animo = 0; PD.alimentar(p, 'doce'); }
  assert.equal(p.doente, true);
});

test('treino respeita energia e teto do estágio', () => {
  const p = pet('brasalto', { poder: 24 });
  assert.equal(PD.treinar(p, 3).ganho, 1);
  p.energia = 0;
  assert.equal(PD.treinar(p, 3).ok, false);
});

test('mirar bem vence, mirar mal perde', () => {
  const taxa = (precisao) => {
    let v = 0;
    for (let i = 0; i < 400; i++) {
      const p = pet('brasalto', { poder: 5 });
      const b = PD.novaBatalha(p).batalha;
      while (!b.fim) PD.golpear(p, b, precisao);
      if (b.fim === 'vitoria') v++;
    }
    return v / 400;
  };
  assert.ok(taxa(0.9) > 0.85);
  assert.ok(taxa(0.1) < 0.5);
});

test('renascer mantém o álbum e deixa herança', () => {
  assert.equal(PD.renascer(pet('fornalux'), DIA), null);
  const n = PD.renascer(pet('solarion', { poder: 60, dex: ['ovo', 'solarion'] }), DIA);
  assert.deepEqual([n.id, n.geracao, n.heranca], ['ovo', 2, 6]);
  assert.ok(n.dex.includes('solarion'));
});
