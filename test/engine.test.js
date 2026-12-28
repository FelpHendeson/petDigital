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

// Jogo salvo exatamente como a versão 1.1 gravava.
const SALVO_1_1 = {
  versao: 1, id: 'brasalto', relogio: DIA, nascidoEm: DIA - 5 * MIN, idade: 300, fome: 3, animo: 2, energia: 4, coco: 1,
  doente: false, minDoente: 0, minFome: 0, minTriste: 0, minSujo: 0, cFome: 5, cAnimo: 5, cCoco: 5, cEnergia: 5, cDoce: 5,
  docesSeguidos: 1, erros: 1, vitorias: 4, carne: 2, doce: 1, poder: 12, treinos: 6, totalVitorias: 4, totalBatalhas: 7,
  acordadoAte: 0, geracao: 2, heranca: 3, velocidade: 1, dex: ['ovo', 'gotim', 'brasalto'],
};

test('jogo da versão 1.1 continua igual, com as novidades', () => {
  const p = PD.migrar(structuredClone(SALVO_1_1));
  for (const [k, v] of Object.entries(SALVO_1_1)) if (k !== 'versao') assert.deepEqual(p[k], v, k);
  assert.equal(p.versao, 2);
  assert.equal(p.moedas, 70);
  assert.equal(PD.nomeDe(p), 'Brasalto');
  p.moedas = 5;
  assert.equal(PD.migrar(p).moedas, 5);
  assert.equal(PD.migrar({ versao: 1, id: 'nada' }), null);
  assert.equal(PD.migrar(null), null);
});

test('loja, mochila e cenários', () => {
  const p = pet('brasalto', { moedas: 40, energia: 1 });
  assert.equal(PD.comprar(p, 'item', 'elixir').ok, false);
  assert.ok(PD.comprar(p, 'item', 'fruta').ok);
  assert.ok(PD.usarItem(p, 'fruta').ok);
  assert.deepEqual([p.moedas, p.energia, p.mochila], [25, 4, {}]);
  assert.equal(PD.usarItem(p, 'fruta').ok, false);
  p.mochila.elixir = 1;
  assert.equal(PD.usarItem(p, 'elixir').ok, false);
  assert.equal(p.mochila.elixir, 1);
  p.moedas = 80;
  PD.comprar(p, 'cenario', 'praia');
  PD.comprar(p, 'cenario', 'campo');
  assert.deepEqual([p.moedas, p.cenario, p.cenarios], [0, 'campo', ['campo', 'praia']]);
});

test('missões pagam uma vez e mudam no dia seguinte', () => {
  const p = pet('brasalto', { moedas: 0 });
  const lista = PD.missoesDoDia(p, DIA, () => 0);
  assert.deepEqual(lista.map((m) => m.id), ['carne', 'carinho', 'limpar']);
  assert.deepEqual(PD.contar(p, 'limpar', DIA), []);
  assert.equal(PD.contar(p, 'limpar', DIA).length, 1);
  assert.deepEqual(PD.contar(p, 'limpar', DIA), []);
  assert.equal(p.moedas, 15);
  assert.ok(PD.missoesDoDia(p, DIA + 24 * 60 * MIN).every((m) => m.feito === 0));
});

test('a previsão bate com o que acontece e não mexe no pet', () => {
  const p = pet('brasalto', { cFome: 0 });
  const copia = structuredClone(p);
  const linha = PD.prever(p, DIA);
  assert.deepEqual(p, copia);
  const fome = linha.find((e) => e.aviso?.includes('morrendo de fome'));
  assert.equal(fome.t, DIA + 240 * MIN);
  PD.avancar(p, fome.t);
  assert.equal(p.fome, 0);
  assert.ok(linha.every((e, i) => !i || e.t >= linha[i - 1].t));
  assert.ok(linha.every((e) => !e.aviso || !PD.noite(e.t)), 'ninguém é avisado de madrugada');
  assert.ok(linha.at(-1).aviso.includes('partiu'));
});

test('a previsão não revela a nova forma', () => {
  const linha = PD.prever(pet('gotim', { idade: 5 }), DIA);
  assert.ok(linha.some((e) => e.aviso?.includes('brilhando')));
  assert.ok(linha.every((e) => e.id === 'gotim' || e.id === 'ovo'));
});

test('renascer leva moedas, itens e cenários, mas não o apelido', () => {
  const n = PD.renascer(pet('solarion', { apelido: 'Sol', moedas: 99, mochila: { bola: 2 }, cenarios: ['campo', 'praia'], cenario: 'praia' }), DIA);
  assert.deepEqual([n.apelido, n.moedas, n.mochila, n.cenario], ['', 99, { bola: 2 }, 'praia']);
});
