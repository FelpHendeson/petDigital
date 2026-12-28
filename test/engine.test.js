const test = require('node:test');
const assert = require('node:assert/strict');
require('../js/creatures.js');
require('../js/engine.js');
const PD = globalThis.PD;

const MIN = 60000;
const DIA = new Date(2026, 0, 10, 9, 0).getTime(); // 9h da manhã
const pet = (id, extra) => Object.assign(PD.novoPet(DIA), { id, fome: 4, animo: 4, variante: 'comum' }, extra);

test('o bebê é sorteado e o calor só muda o tempo do ovo', () => {
  const chocar = (cuidar, sorte = 0) => {
    const p = PD.novoPet(DIA, undefined, () => sorte);
    let min = 0;
    while (p.id === 'ovo') { cuidar(p, min); PD.avancar(p, DIA + ++min * MIN); }
    return [p.id, min];
  };
  assert.deepEqual(chocar((p) => { while (PD.aquecer(p).ok); }), ['fagulim', 5]);
  assert.deepEqual(chocar((p, min) => { if (!min) while (PD.aquecer(p).ok); }), ['fagulim', 6]);
  assert.deepEqual(chocar(() => {}), ['fagulim', 9]);
  assert.deepEqual([0.1, 0.5, 0.99].map((s) => chocar(() => {}, s)[0]), ['fagulim', 'gotim', 'nevim']);
});

test('ovo salvo na versão 3.0 ganha um bebê, e o sorteio não muda depois', () => {
  const { bebe, ...velho } = PD.novoPet(DIA);
  const p = PD.migrar({ ...velho, somaCalor: 9, minOvo: 3 }), sorteado = p.bebe;
  assert.ok(PD.ROTAS.ovo.some(([id]) => id === sorteado));
  for (let i = 0; i < 20; i++) assert.equal(PD.migrar(structuredClone(p)).bebe, sorteado);
  PD.avancar(p, DIA + 10 * MIN);
  assert.equal(p.id, sorteado);
});

test('a dieta do bebê decide o novato', () => {
  const casos = [['gotim', { carne: 2, doce: 1 }, 'brasalto'], ['gotim', { carne: 1, doce: 2 }, 'musgoto'], ['gotim', {}, 'marulho'],
    ['fagulim', { doce: 1 }, 'faisquito'], ['nevim', { doce: 1 }, 'lumico'], ['nevim', { fome: 0 }, 'breuzim']];
  for (const [bebe, x, id] of casos) {
    const p = pet(bebe, x);
    PD.avancar(p, DIA + 10 * MIN);
    assert.equal(p.id, id);
  }
});

test('cuidado, vitórias e treinos decidem o campeão', () => {
  const evo = (x) => PD.rotaAtual(pet('brasalto', x))[0];
  assert.equal(evo({}), 'fornalux');
  assert.equal(evo({ treinosFase: 10 }), 'magmoro');
  assert.equal(evo({ vitorias: 5 }), 'raiozil');
  assert.equal(evo({ vitorias: 5, erros: 4 }), 'lodaco');
});

test('toda criatura é alcançável, e cada rota pode mesmo acontecer', () => {
  const ordem = Object.keys(PD.ESTAGIOS), vistos = new Set(['ovo']);
  for (const [de, rotas] of Object.entries(PD.ROTAS)) {
    for (const [para, quando] of rotas) {
      vistos.add(para);
      assert.equal(ordem.indexOf(PD.CRIATURAS[para].estagio), ordem.indexOf(PD.CRIATURAS[de].estagio) + 1, `${de} > ${para}`);
      // Cumpre só o que a rota pede. Nas que não falam de descuidos, basta existir uma quantidade que leve até ela.
      const chega = [quando.errosMin ?? quando.errosMax ?? 0, 1].some((erros) => PD.rotaAtual(pet(de, {
        bebe: quando.sorteio, fome: quando.faminto ? 0 : 4, carne: quando.dieta === 'carne' ? 1 : 0, doce: quando.dieta === 'doce' ? 1 : 0,
        erros, vitorias: quando.vitorias ?? 0, treinosFase: quando.treinos ?? 0,
      }))?.[0] === para);
      assert.ok(chega, `${de} > ${para}`);
    }
  }
  assert.deepEqual(Object.keys(PD.CRIATURAS).filter((id) => !vistos.has(id)), []);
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

const partida = (ev) => ev.find((e) => e.tipo === 'partiu')?.causa;

test('doença vista e sem remédio por 48h faz o pet partir, também no ritmo rápido', () => {
  for (const velocidade of [1, 12]) {
    const p = pet('fornalux', { doente: true, velocidade });
    PD.visitar(p, DIA);
    assert.equal(partida(PD.avancar(p, DIA + 12 * 60 * MIN)), undefined);
    assert.equal(partida(PD.avancar(p, DIA + 6 * 24 * 60 * MIN)), 'doença');
  }
});

test('só mais de uma semana sem visita é abandono, mesmo que adoeça sozinho', () => {
  const D = 24 * 60 * MIN;
  for (const velocidade of [1, 12]) {
    const p = pet('fornalux', { velocidade });
    assert.equal(partida(PD.avancar(p, DIA + 6.9 * D)), undefined);
    assert.equal(p.doente, true);
    assert.equal(partida(PD.avancar(structuredClone(p), DIA + 7 * D)), 'abandono');
    PD.visitar(p, DIA + 6.9 * D);
    PD.medicar(p);
    assert.equal(partida(PD.avancar(p, DIA + 13 * D)), undefined);
  }
  const ovo = PD.novoPet(DIA);
  assert.equal(partida(PD.avancar(ovo, DIA + 30 * D)), undefined);
});

test('visitado todo dia e medicado, não morre nunca', () => {
  const p = pet('fenixal');
  for (let d = 1; d <= 400; d++) {
    assert.equal(partida(PD.avancar(p, DIA + d * 24 * 60 * MIN)), undefined);
    PD.visitar(p, p.relogio);
    PD.medicar(p); p.fome = p.animo = 4; PD.limpar(p);
  }
});

test('remédio pede repouso antes de lutar', () => {
  const p = pet('brasalto', { doente: true });
  assert.ok(PD.medicar(p).ok);
  assert.equal(PD.podeLutar(p).ok, false);
  PD.avancar(p, DIA + 30 * MIN);
  assert.ok(PD.podeLutar(p).ok);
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
      while (!b.fim) PD.golpear(p, b, b.eu.carga ? 'especial' : 'rapido', precisao);
      if (b.fim === 'vitoria') v++;
    }
    return v / 400;
  };
  assert.ok(taxa(0.9) > 0.85);
  assert.ok(taxa(0.1) < 0.5);
});

test('efeitos dos ataques', () => {
  const luta = (id, carga = 3) => {
    const p = pet(id, { poder: 20 }), { batalha: b } = PD.novaBatalha(p, () => 0.99);
    Object.assign(b.eu, { carga, hp: 50 });
    b.rival.hp = b.rival.max = 5000;
    return [p, b];
  };
  let [p, b] = luta('raiozil');
  const r = PD.golpear(p, b, 'tecnica', 0.5);
  assert.ok(r.presoRival && !r.dele && !b.rival.preso);
  assert.equal(b.eu.carga, 1);
  [p, b] = luta('auralume');
  assert.ok(PD.golpear(p, b, 'tecnica', 0.5).meio.eu > 50);
  [p, b] = luta('fornalux');
  assert.ok(PD.golpear(p, b, 'tecnica', 0.5).queimaRival > 0);
  assert.deepEqual(PD.ataques('brasalto').map((a) => !!a.falta), [false, false, true, true]);
  assert.deepEqual(PD.ataques('fenixal').map((a) => !!a.falta), [false, false, false, false]);
});

test('elementos e tipos', () => {
  assert.equal(PD.vantagemElemento('fornalux', 'florumbra'), 1.25);
  assert.equal(PD.vantagemElemento('florumbra', 'fornalux'), 0.8);
  assert.equal(PD.vantagemElemento('alvorel', 'eclipsor'), 1.25);
  assert.equal(PD.vantagemElemento('eclipsor', 'alvorel'), 1.25);
  assert.equal(PD.vantagemTipo('fornalux', 'magmoro'), 1.15);
});

test('variantes: sorteio, troca e coleção', () => {
  assert.equal(PD.novoPet(DIA, undefined, () => 0.01).variante, 'aurora');
  assert.equal(PD.novoPet(DIA, undefined, () => 0.9).variante, 'comum');
  const p = pet('brasalto', { mochila: { prisma: 1 } });
  assert.ok(PD.usarItem(p, 'prisma').ok);
  assert.notEqual(p.variante, 'comum');
  assert.deepEqual(p.dexVariantes, [`brasalto:${p.variante}`]);
});

test('começar outro ovo mantém o álbum, deixa herança e guarda a lembrança', () => {
  assert.equal(PD.renascer(PD.novoPet(DIA), DIA), null);
  const velho = pet('solarion', { poder: 60, dex: ['ovo', 'solarion'], apelido: 'Sol' });
  const n = PD.renascer(velho, DIA);
  assert.deepEqual([n.id, n.geracao, n.heranca], ['ovo', 2, 6]);
  assert.ok(n.dex.includes('solarion'));
  assert.deepEqual([n.memorias[0].nome, n.memorias[0].causa], ['Sol', 'despedida']);
  assert.equal(PD.renascer(velho, DIA, 'abandono').heranca, 0);
  assert.equal(PD.renascer(pet('brasalto'), DIA).heranca, 0);
});

// Jogo salvo exatamente como a versão 1.1 gravava.
const SALVO_1_1 = {
  versao: 1, id: 'brasalto', relogio: DIA, nascidoEm: DIA - 5 * MIN, idade: 300, fome: 3, animo: 2, energia: 4, coco: 1,
  doente: false, minDoente: 0, minFome: 0, minTriste: 0, minSujo: 0, cFome: 5, cAnimo: 5, cCoco: 5, cEnergia: 5, cDoce: 5,
  docesSeguidos: 1, erros: 1, vitorias: 4, carne: 2, doce: 1, poder: 12, treinos: 6, totalVitorias: 4, totalBatalhas: 7,
  acordadoAte: 0, geracao: 2, heranca: 3, velocidade: 1, dex: ['ovo', 'gotim', 'brasalto'],
};

// E como a versão 2.0 gravava: um Supremo doente, parado há dez dias.
const SALVO_2_0 = {
  ...SALVO_1_1, versao: 2, id: 'trovanor', idade: 9000, doente: true, minDoente: 2000, apelido: 'Zeus', amuleto: true, moedas: 123, mochila: { bola: 2 },
  cenarios: ['campo', 'praia'], cenario: 'praia', missoes: { dia: '', lista: [] }, opcoes: { som: false, vibrar: true, avisos: true, perguntou: true },
};

test('jogo da versão 2.0 continua igual e não morre por atualizar', () => {
  const agora = DIA + 10 * 24 * 60 * MIN;
  const p = PD.migrar(structuredClone(SALVO_2_0), agora);
  const { versao, opcoes, ...igual } = SALVO_2_0;
  for (const [k, v] of Object.entries(igual)) assert.deepEqual(p[k], v, k);
  assert.deepEqual(p.opcoes, { ...opcoes, tutorial: ['ovo', 'bebe', 'novato'] }, 'quem já jogava não vê o tutorial');
  assert.deepEqual([p.versao, p.variante, p.memorias], [3, 'comum', []]);
  assert.equal(partida(PD.avancar(p, agora)), undefined);
  assert.deepEqual([p.id, p.apelido], ['trovanor', 'Zeus']);
  PD.visitar(p, agora);
  assert.equal(partida(PD.avancar(p, agora + 24 * 60 * MIN)), undefined);
});

test('jogo da versão 1.1 continua igual, com as novidades', () => {
  const p = PD.migrar(structuredClone(SALVO_1_1));
  for (const [k, v] of Object.entries(SALVO_1_1)) if (k !== 'versao') assert.deepEqual(p[k], v, k);
  assert.equal(p.versao, 3);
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
  assert.equal(linha.at(-1).t, DIA + 7 * 24 * 60 * MIN);
  assert.equal(linha.filter((e) => e.aviso?.includes('vai embora em')).length, 2);
  const rapido = PD.prever(pet('brasalto', { velocidade: 12 }), DIA);
  assert.equal(rapido.at(-1).t, DIA + 7 * 24 * 60 * MIN);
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

test('um presente por dia, em ciclo, sem perder o lugar ao faltar', () => {
  const p = pet('brasalto', { moedas: 0 }), dia = (n) => DIA + n * 24 * 60 * MIN;
  assert.ok(PD.pegarPresente(p, DIA).ok);
  assert.equal(PD.pegarPresente(p, DIA + 60 * MIN).ok, false);
  assert.equal(p.moedas, 15);
  PD.pegarPresente(p, dia(5));
  assert.deepEqual(p.mochila, { fruta: 1 });
  for (let n = 6; n < 11; n++) PD.pegarPresente(p, dia(n));
  assert.deepEqual([p.mochila.prisma, p.presente.passo], [1, 0]);
});

test('conquistas pagam uma vez e somam as gerações', () => {
  const p = pet('solarion', { moedas: 0, totalVitorias: 20, treinos: 9, dex: ['ovo', 'fagulim', 'solarion'] });
  assert.deepEqual(PD.novasConquistas(p).map((c) => c.nome), ['Olá, mundo', 'Primeira vitória', 'Força suprema']);
  assert.equal(p.moedas, 80);
  assert.deepEqual(PD.novasConquistas(p), []);
  const n = PD.renascer(p, DIA);
  assert.deepEqual([n.total, n.conquistas], [{ vitorias: 20, treinos: 9 }, p.conquistas]);
  Object.assign(n, { totalVitorias: 5, treinos: 1 });
  assert.deepEqual(PD.novasConquistas(n).map((c) => c.nome), ['Lutador', 'Suando a camisa']);
});

test('as vitórias do Memorial valem para as conquistas de quem atualiza', () => {
  const p = PD.migrar({ ...structuredClone(SALVO_1_1), memorias: [{ id: 'solarion', vitorias: 7 }, { id: 'gotim', vitorias: 0 }] });
  assert.equal(p.total.vitorias, 7);
});
