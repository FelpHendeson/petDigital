const test = require('node:test');
const assert = require('node:assert/strict');
require('../js/creatures.js');
require('../js/engine.js');
require('../js/arena.js');
require('../js/equipe.js');
const PD = globalThis.PD;

const MIN = 60000, HORA = 60 * MIN, DIA = 24 * HORA;
const T = new Date(2026, 0, 10, 9, 0).getTime(); // 9h da manhã
const pet = (id, extra) => PD.completar(Object.assign(PD.novoPet(T), { id, fome: 4, animo: 4, variante: 'comum' }, extra));
// Jogo com "a" selecionado e "b" no time.
function dupla(a, b, xa, xb) {
  const p = pet(a, xa), g = pet(b, { lugar: 1, ...xb });
  p.equipe = [Object.fromEntries(Object.entries(g).filter(([k]) => !PD.DO_JOGADOR.has(k)))];
  return p;
}

test('mais um ovo entra no time, e o que é do jogador fica com ele', () => {
  const p = pet('brasalto', { moedas: 77, mochila: { bola: 2 }, ninho: { fogo: 1 }, dex: ['ovo', 'brasalto'], apelido: 'Bia', heranca: 9, geracao: 4 });
  assert.ok(PD.chocarOutro(p, 'fogo', T).ok);
  assert.deepEqual([p.id, p.ovo, p.geracao, p.heranca, p.moedas, p.ninho, p.lugar], ['ovo', 'fogo', 1, 0, 77, {}, 1]);
  assert.deepEqual([p.equipe.length, p.equipe[0].apelido, p.equipe[0].heranca, p.equipe[0].lugar], [1, 'Bia', 9, 0]);
  for (const k of ['moedas', 'mochila', 'equipe', 'dex', 'memorias']) assert.ok(!(k in p.equipe[0]), k);
  assert.ok(!PD.jogoNovo(p));
  assert.ok(PD.chocarOutro(p, 'sombra', T).ok);
  assert.equal(p.moedas, 77 - PD.PRECO_OVO, 'sem ovo no Ninho, custa moedas');
  assert.equal(PD.chocarOutro(p, 'agua', T).ok, false, 'faltam moedas');
  p.moedas = 999;
  assert.equal(PD.chocarOutro(p, 'raro', T).ok, false, 'o raro só vem do Ninho');
  while (p.equipe.length + 1 < PD.EQUIPE.vagas) assert.ok(PD.chocarOutro(p, 'luz', T).ok);
  assert.equal(PD.chocarOutro(p, 'luz', T).ok, false);
  assert.deepEqual([p, ...p.equipe].map((q) => q.lugar).sort(), [0, 1, 2, 3, 4]);
});

test('o tempo passa para todos, e cada acontecimento diz de quem é', () => {
  const p = dupla('brasalto', 'gotim', {}, { idade: PD.ESTAGIOS.bebe.dura - 1 });
  const ev = PD.avancarTime(p, T + 3 * MIN);
  assert.deepEqual(ev.filter((e) => e.tipo === 'evoluiu').map((e) => [e.lugar, e.para]), [[1, 'marulho']]);
  assert.equal(p.equipe[0].id, 'marulho');
  assert.ok(p.dex.includes('marulho'), 'a descoberta é do jogador');
  PD.avancarTime(p, T + 5 * HORA);
  assert.ok(p.fome < 4 && p.equipe[0].fome < 4);
});

test('selecionar troca quem está em foco sem perder nada', () => {
  const p = dupla('brasalto', 'faisquito', { doente: true, moedas: 50, apelido: 'A' }, { apelido: 'B', fome: 2 }), antes = structuredClone(p);
  assert.ok(PD.selecionar(p, 0).ok, 'doente também pode ser deixado de lado');
  assert.deepEqual([p.id, p.fome, p.moedas, p.equipe[0].id, p.equipe[0].doente], ['faisquito', 2, 50, 'brasalto', true]);
  PD.selecionar(p, 0);
  assert.deepEqual(p, antes);
  assert.ok(PD.enviar(p, 0, 'bosque', 'curta', T).ok);
  assert.ok(!PD.selecionar(p, 0).ok, 'em expedição não');
});

test('abandono vale para todos, e visitar o jogo cuida de todos', () => {
  const p = dupla('brasalto', 'solarion');
  assert.deepEqual(PD.avancarTime(structuredClone(p), T + 9 * DIA).filter((e) => e.tipo === 'partiu').map((e) => [e.lugar, e.causa]), [[0, 'abandono'], [1, 'abandono']]);
  PD.avancarTime(p, T + 5 * DIA);
  PD.visitar(p, T + 5 * DIA);
  assert.deepEqual([p.visto, p.equipe[0].visto], [T + 5 * DIA, T + 5 * DIA]);
});

test('cada par de elementos diferentes tem uma fusão, e só uma', () => {
  const els = Object.keys(PD.ELEMENTOS).filter((e) => e !== 'neutro');
  const vistos = Object.values(PD.FUSOES).flat().map((par) => [...par].sort().join());
  assert.equal(new Set(vistos).size, vistos.length);
  assert.equal(vistos.length, els.length * (els.length - 1) / 2);
  for (const [id, pares] of Object.entries(PD.FUSOES)) for (const par of pares) assert.ok(par.includes(PD.CRIATURAS[id].elemento));
});

test('fusão: soma os dois, guarda a lembrança e não perde conquistas', () => {
  const p = dupla('solarion', 'abissaur', { poder: 90, heranca: 3, totalVitorias: 10, treinos: 4 }, { poder: 60, heranca: 8, totalVitorias: 7, variante: 'dourada' });
  const antes = PD.CONQUISTAS.vencer100.valor(p);
  const { ok, pet: f } = PD.fundir(p, 0, T);
  assert.ok(ok);
  assert.deepEqual([f.id, f.poder, f.heranca, f.variante, f.equipe.length, f.memorias.length], ['geiserion', 110, 8, 'dourada', 0, 2]);
  assert.equal(PD.CONQUISTAS.vencer100.valor(f), antes);
  assert.ok(f.dex.includes('geiserion'));
  assert.deepEqual(PD.ataques(f.id, f.herdados).slice(4).map((a) => a.nome), ['Coroa Solar', 'Pressão Abissal']);
  assert.ok(!PD.fundir(dupla('solarion', 'vulcanor'), 0, T).ok); // mesmo elemento
  assert.ok(!PD.fundir(dupla('solarion', 'gelurso'), 0, T).ok); // Campeão ainda não
});

test('filhote: pais ficam e descansam, cores e golpes se misturam', () => {
  const p = dupla('fornalux', 'gelurso', { geracao: 3 }, { variante: 'aurora' });
  const r = PD.terFilhote(p, 0, T, () => 0.1);
  assert.ok(r.ok, r.msg);
  const ovo = p.equipe[1];
  assert.deepEqual([ovo.id, ovo.bebe, ovo.variante, ovo.geracao, ovo.herdados], ['ovo', 'fagulim', 'aurora', 4, ['fornalux', 'gelurso']]);
  assert.equal(ovo.cor.length, 12);
  assert.ok(ovo.cor.every(Number.isFinite));
  assert.ok(!PD.terFilhote(p, 0, T + 23 * HORA).ok);
  assert.ok(PD.terFilhote(p, 0, T + 24 * HORA).ok);
  PD.avancarTime(p, T + 24 * HORA + 20 * MIN);
  const f = p.equipe[1];
  assert.notEqual(f.id, 'ovo', 'choca sem precisar ser selecionado');
  assert.deepEqual(PD.tinta(f), ovo.cor);
  assert.equal(PD.CONQUISTAS.ovo1.valor(p), 0); // não é ovo da Aventura
  assert.ok(!PD.terFilhote(dupla('brasalto', 'gelurso'), 0, T).ok);
});

test('a cor não estoura depois de muitas gerações', () => {
  for (const [a, b] of [['fornalux', 'gelurso'], ['raiozil', 'lodaco'], ['auralume', 'florumbra']]) {
    let cor = null;
    for (let i = 0; i < 40; i++) cor = PD.misturarCores(pet(a, { cor }), pet(b, { cor }));
    assert.ok(cor.every((v, k) => Math.abs(v) <= (k % 4 < 3 ? 1.5 : 255)), cor.join(' '));
  }
});

test('golpe herdado conta com o elemento de quem o passou', () => {
  const p = pet('fornalux', { herdados: ['marejao'] });
  const luta = (qual) => {
    const { batalha: b } = PD.novaBatalha(p, () => 0);
    Object.assign(b.rival, { id: 'magmoro', hp: 9999, max: 9999 });
    p.energia = 5;
    return PD.atacar(b.eu, b.rival, b.eu.golpes.find((g) => g.id === qual), 1).dano;
  };
  assert.ok(luta('herdado-marejao') > luta('especial')); // água vence fogo
});

test('expedição: destino, limite, prêmio e chamada de volta', () => {
  const p = dupla('gotim', 'fornalux');
  p.equipe.push(structuredClone(p.equipe[0]), structuredClone(p.equipe[0]));
  assert.ok(!PD.enviar(p, 0, 'costa', 'media', T).ok); // fechada
  assert.ok(PD.enviar(p, 0, 'bosque', 'media', T).ok);
  assert.ok(PD.enviar(p, 1, 'bosque', 'curta', T).ok);
  assert.ok(!PD.enviar(p, 2, 'bosque', 'curta', T).ok);
  assert.ok(!PD.recolher(p, 0, T + 4 * HORA - 1).ok);
  const antes = p.moedas, r = PD.recolher(p, 0, T + 4 * HORA, () => 0);
  assert.equal(p.moedas - antes, Math.round(9 * 3 * 1.5)); // fogo vence planta
  assert.deepEqual([r.itens, r.ovo, p.mochila.fruta, p.ninho.planta, p.feitos.viagens], [['fruta'], 'planta', 1, 1, 1]);
  assert.ok(!PD.recolher(p, 0, T + 5 * HORA).ok);
  PD.chamarDeVolta(p, 1);
  assert.equal(PD.viajando(p), 0);
  assert.equal(p.feitos.viagens, 1);
});

test('a previsão avisa a volta da expedição, e de madrugada espera a manhã', () => {
  for (const ativo of ['ovo', 'brasalto']) {
    const p = dupla(ativo, 'fornalux', { nascidoEm: T });
    PD.enviar(p, 0, 'bosque', 'curta', T);
    const linha = PD.prever(p, T), i = linha.findIndex((e) => /voltou da expedição/.test(e.aviso));
    assert.equal(linha[i].t, T + HORA);
    assert.ok(linha.every((e, k) => !k || e.t >= linha[k - 1].t));
    p.equipe[0].viagem.volta = new Date(2026, 0, 11, 2, 0).getTime();
    assert.equal(new Date(PD.prever(p, T).find((e) => /expedição/.test(e.aviso)).t).getHours(), 8);
  }
});

test('jogo da 11.0: os guardados voltam à vida em um lugar da casa, sem fome atrasada', () => {
  const velho = dupla('gotim', 'solarion', { versao: 7, moedas: 12 }, { guardadoEm: T - 30 * DIA, relogio: T - 30 * DIA, visto: T - 30 * DIA, fome: 3 });
  for (const q of [velho, ...velho.equipe]) { delete q.lugar; delete q.mutacao; }
  const p = PD.migrar(velho, T);
  assert.deepEqual([p.versao, p.lugar, p.equipe[0].lugar, p.equipe[0].fome, p.mutacao, p.moedas], [PD.VERSAO_SALVO, 0, 1, 3, '', 12]);
  assert.deepEqual(PD.avancarTime(p, T + MIN).filter((e) => e.tipo === 'partiu'), []);
});

test('jogo da 5.0 ganha a equipe vazia sem perder nada, e o salvo cabe na nuvem', () => {
  const { equipe, feitos, cor, herdados, pais, descansaAte, ...velho } = pet('solarion', { versao: 4, moedas: 12, aliados: { lodaco: 2 } });
  const p = PD.migrar(structuredClone(velho), T);
  assert.deepEqual([p.versao, p.id, p.moedas, p.aliados, p.equipe, p.feitos.viagens, p.cor], [PD.VERSAO_SALVO, 'solarion', 12, { lodaco: 2 }, [], 0, null]);
  p.equipe = Array.from({ length: PD.EQUIPE.vagas }, () => structuredClone(dupla('gotim', 'solarion').equipe[0]));
  p.memorias = Array.from({ length: 30 }, () => ({ id: 'solarion', cor: PD.misturarCores(p, p), nome: 'x'.repeat(12), causa: 'despedida', quando: T }));
  assert.ok(JSON.stringify(PD.migrar(p, T)).length < 50000);
});
