const { test } = require('node:test');
const assert = require('node:assert/strict');
for (const f of ['creatures', 'engine', 'equipe', 'jogos']) require(`../js/${f}.js`);
const PD = globalThis.PD;

const HOJE = new Date(2026, 5, 10, 12).getTime(), AMANHA = HOJE + 24 * 3600000;
const pet = (extra) => Object.assign(PD.novoPet(HOJE, undefined, () => 0.5), { id: 'brasalto', animo: 1, energia: 0 }, extra);
// Sorteio com semente, para o teste dar sempre o mesmo resultado.
const dado = (s) => () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };

test('jogar não gasta energia, rende por medalha e para no limite do dia', () => {
  const p = pet(), antes = p.moedas;
  const r = PD.concluirJogo(p, 'chuva', 20, HOJE);
  assert.deepEqual([r.medalha, r.moedas, r.recorde, r.animo], [1, 3, true, true]);
  assert.deepEqual([p.energia, p.animo, p.moedas - antes], [0, 2, 3]);
  assert.equal(PD.concluirJogo(p, 'chuva', 5, HOJE).moedas, 0);
  assert.equal(p.jogos.recordes.chuva, 20, 'uma partida pior não apaga o recorde');
  for (let i = 0; i < 20; i++) PD.concluirJogo(p, 'subida', 9999, HOJE);
  assert.equal(p.moedas - antes, PD.ARCADE.limite);
  assert.equal(PD.concluirJogo(p, 'subida', 9999, AMANHA).moedas, 10, 'no dia seguinte recomeça');
});

test('medalha rende amizade, até o limite do dia', () => {
  const p = pet({ amizade: 10 });
  for (let i = 0; i < 9; i++) PD.concluirJogo(p, 'chuva', 60, HOJE);
  assert.equal(p.amizade, 10 + PD.ARCADE.amizade);
});

test('na Memória, menos jogadas é melhor', () => {
  const p = pet();
  assert.equal(PD.medalha('memoria', 13), 3);
  assert.equal(PD.medalha('memoria', 23), 0);
  assert.equal(PD.concluirJogo(p, 'memoria', 30, HOJE).recorde, false);
  PD.concluirJogo(p, 'memoria', 20, HOJE);
  assert.equal(PD.concluirJogo(p, 'memoria', 15, HOJE).recorde, true);
  assert.equal(PD.concluirJogo(p, 'memoria', 18, HOJE).recorde, false);
});

test('o jogo do dia muda todo dia e dá o prêmio uma vez', () => {
  const dias = Array.from({ length: 4 }, (_, i) => PD.jogoDoDia(HOJE + i * 24 * 3600000));
  assert.equal(new Set(dias).size, 4);
  const p = pet(), id = PD.jogoDoDia(HOJE), prata = PD.JOGOS[id].medalhas[1], bronze = PD.JOGOS[id].medalhas[0];
  assert.equal(PD.concluirJogo(p, id, bronze, HOJE).premio, null);
  assert.equal(PD.concluirJogo(p, id, prata, HOJE).premio, 'fruta');
  assert.equal(PD.concluirJogo(p, id, prata, HOJE).premio, null);
  assert.equal(p.mochila.fruta, 1);
});

test('doente só joga parado, e o ovo joga sem ganhar ânimo', () => {
  assert.equal(PD.podeJogar(pet({ doente: true }), 'chuva').ok, false);
  assert.equal(PD.podeJogar(pet({ recupera: 10 }), 'subida').ok, false);
  assert.equal(PD.podeJogar(pet({ doente: true }), 'memoria').ok, true);
  const ovo = pet({ id: 'ovo' });
  assert.equal(PD.podeJogar(ovo, 'chuva').ok, true);
  assert.equal(PD.concluirJogo(ovo, 'chuva', 60, HOJE).animo, false);
});

test('jogo salvo de antes ganha o campo, e recordes passam de geração', () => {
  const velho = pet();
  delete velho.jogos;
  assert.deepEqual(PD.migrar(velho, HOJE).jogos.recordes, {});
  const p = pet();
  PD.concluirJogo(p, 'chuva', 40, HOJE);
  const novo = PD.renascer(p, HOJE, 'despedida');
  assert.equal(novo.jogos.recordes.chuva, 40);
  assert.notEqual(novo.jogos.recordes, p.jogos.recordes);
});

test('Chuva: parado leva pedrada, e a partida sempre acaba', () => {
  for (let s = 0; s < 20; s++) {
    const j = PD.novaChuva(), rng = dado(s);
    while (!j.fim && j.t < 90) PD.passoChuva(j, 1 / 60, rng);
    assert.ok(j.fim && j.t < PD.CAMPO.DURA_CHUVA + 5);
  }
});

test('Subida: sempre há uma nuvem ao alcance, e quem para cai', () => {
  for (let s = 0; s < 30; s++) {
    const j = PD.novaSubida(), rng = dado(s);
    while (!j.fim && j.t < 60) {
      const alcance = j.y + Math.max(0, j.vy) ** 2 / 1800 - 2;
      const alvo = j.nuvens.filter((n) => n.y <= alcance).at(-1);
      if (alvo) j.alvo = alvo.x;
      PD.passoSubida(j, 1 / 60, rng);
    }
    assert.ok(j.t >= 60, `semente ${s}: caiu aos ${j.t.toFixed(1)} s`);
  }
  const j = PD.novaSubida();
  j.nuvens = [j.nuvens[0], { x: 20, y: 60, l: 30, v: 0 }];
  while (!j.fim && j.t < 60) { PD.passoSubida(j, 1 / 60, () => 0); }
  assert.ok(j.fim);
});

test('Memória: 8 pares, só com criaturas descobertas', () => {
  for (const dex of [['ovo'], ['ovo', 'gotim'], Object.keys(PD.CRIATURAS)]) {
    const j = PD.novaMemoria(pet({ dex }), dado(3)), chaves = j.cartas.map((c) => `${c.id}:${c.cor}`);
    assert.equal(chaves.length, 16);
    assert.ok(chaves.every((c) => chaves.filter((x) => x === c).length === 2));
    assert.ok(j.cartas.every((c) => dex.includes(c.id)));
    for (const c of new Set(chaves)) for (const [i, x] of chaves.entries()) if (x === c) PD.virar(j, i);
    assert.deepEqual([j.fim, j.pontos], [true, 8]);
  }
});

test('Junta iguais: cada par junta uma vez por movimento', () => {
  const j = { casas: [1, 1, 1, 1, 2, 0, 0, 2, 0, 0, 0, 0, 3, 1, 1, 0], pontos: 3, juntou: [], fim: false };
  assert.equal(PD.mover(j, 'esquerda', () => 0), 'juntou');
  assert.deepEqual(j.casas, [2, 2, 1, 0, 3, 0, 0, 0, 0, 0, 0, 0, 3, 2, 0, 0]);
  const cheio = { casas: [1, 2, 1, 2, 2, 1, 2, 1, 1, 2, 1, 2, 2, 1, 2, 3], pontos: 3, juntou: [], fim: false };
  assert.equal(PD.mover(cheio, 'cima'), null);
});
