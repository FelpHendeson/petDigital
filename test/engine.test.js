const test = require('node:test');
const assert = require('node:assert/strict');
require('../js/creatures.js');
require('../js/engine.js');
require('../js/arena.js');
require('../js/equipe.js');
const PD = globalThis.PD;
// Deixa os dois parados frente a frente, com o rival sem reagir, e solta um golpe até ele acontecer.
const encostar = (b) => { Object.assign(b.eu, { x: 90, z: 120 }); Object.assign(b.rival, { x: 130, z: 120 }); b.rival.ia.proximo = Infinity; b.rival.ia.reflexo = 0; };
const golpe = (b, id, passos = 60) => { b.eu.pronto[id] = 0; b.eu.acao = null; encostar(b); const antes = b.rival.hp; PD.arena.passo(b, { golpe: id }); for (let i = 0; i < passos && !b.fim; i++) { b.rival.ia.muda = Infinity; b.rival.ia.dir = { x: 0, z: 0 }; PD.arena.passo(b); } return antes - b.rival.hp; };

const MIN = 60000;
const DIA = new Date(2026, 0, 10, 9, 0).getTime(); // 9h da manhã
const pet = (id, extra) => PD.completar(Object.assign(PD.novoPet(DIA), { id, fome: 4, animo: 4, variante: 'comum' }, extra));

test('o jogador escolhe o elemento, o inicial é sorteado e o calor só muda o tempo do ovo', () => {
  assert.deepEqual(PD.ELEMENTOS_DE_OVO.map((e) => PD.iniciais(e).length), [3, 3, 3, 3, 3, 3]);
  const chocar = (cuidar, sorte = 0, ovo = 'sombra') => {
    const novo = PD.novoPet(DIA);
    assert.ok(PD.faltaEscolher(novo));
    const { ok, pet: p } = PD.escolherOvo(novo, ovo, DIA, () => sorte);
    assert.ok(ok && !PD.faltaEscolher(p));
    let min = 0;
    while (p.id === 'ovo') { cuidar(p, min); PD.avancar(p, DIA + ++min * MIN); }
    return [p.id, min];
  };
  const [a, b, c] = PD.iniciais('sombra');
  assert.deepEqual(chocar((p) => { while (PD.aquecer(p).ok); }), [a, 5]);
  assert.deepEqual(chocar((p, min) => { if (!min) while (PD.aquecer(p).ok); }), [a, 6]);
  assert.deepEqual(chocar(() => {}), [a, 9]);
  assert.deepEqual([0.1, 0.5, 0.99].map((x) => chocar(() => {}, x)[0]), [a, b, c]);
  assert.equal(PD.CRIATURAS[chocar(() => {}, 0.5, 'fogo')[0]].elemento, 'fogo');
});

test('ovo salvo na versão 3.0 ganha um bebê, e o sorteio não muda depois', () => {
  const { bebe, ...velho } = PD.novoPet(DIA);
  const p = PD.migrar({ ...velho, somaCalor: 9, minOvo: 3 }), sorteado = p.bebe;
  assert.ok(PD.ROTAS.ovo.some(([id]) => id === sorteado));
  for (let i = 0; i < 20; i++) assert.equal(PD.migrar(structuredClone(p)).bebe, sorteado);
  PD.avancar(p, DIA + 10 * MIN);
  assert.equal(p.id, sorteado);
});

const atrib = (x) => ({ ...PD.distribuir(0), ...x });
const somaDe = (p) => Object.values(p.atributos).reduce((a, b) => a + b, 0);

test('o atributo mais treinado decide o caminho', () => {
  const evo = (atributos) => PD.rotaAtual(pet('ossito', { atributos: atrib(atributos), poder: somaDe({ atributos: atrib(atributos) }) }))?.[0];
  assert.equal(evo({}), 'duelosso', 'no empate, o primeiro caminho');
  assert.equal(evo({ forca: 5, defesa: 9 }), 'escudosso');
  assert.equal(evo({ forca: 5, mente: 9 }), 'cajadosso');
  assert.equal(evo({ forca: 5, mente: 4, agilidade: 9 }), 'duelosso', 'um atributo sem caminho na família não trava');
});

test('toda criatura é alcançável, e cada rota pode mesmo acontecer', () => {
  const ordem = Object.keys(PD.ESTAGIOS), ids = Object.keys(PD.ATRIBUTOS), vistos = new Set(['ovo', ...Object.keys(PD.FUSOES)]);
  for (const o of Object.values(PD.OVOS)) for (const b of Object.keys(o.bebes)) vistos.add(b);
  for (const [de, rotas] of Object.entries(PD.ROTAS)) {
    if (de === 'ovo') continue;
    for (const [para, quando] of rotas) {
      vistos.add(para);
      assert.equal(ordem.indexOf(PD.CRIATURAS[para].estagio), ordem.indexOf(PD.CRIATURAS[de].estagio) + 1, `${de} > ${para}`);
      assert.equal(PD.CRIATURAS[para].elemento, PD.CRIATURAS[de].elemento, `${de} > ${para} segue no elemento`);
      const atributos = atrib(Object.fromEntries(ids.filter((a) => quando[a]).map((a) => [a, quando[a]])));
      if (quando.maior) atributos[quando.maior] = 5;
      const poder = somaDe({ atributos });
      assert.ok(poder <= (PD.ESTAGIOS[PD.CRIATURAS[de].estagio].tetoPoder ?? 0), `${de} > ${para} cabe no teto`);
      assert.equal(PD.rotaAtual(pet(de, { vitorias: quando.vitorias ?? 0, atributos, poder, amizade: quando.amizade ?? 0 }))?.[0], para, `${de} > ${para}`);
    }
  }
  assert.deepEqual(Object.keys(PD.CRIATURAS).filter((id) => !vistos.has(id)), []);
});

test('toda criatura tem desenho, e toda família chega a Lendário', () => {
  const fs = require('node:fs'), folhas = fs.readFileSync(`${__dirname}/../js/sprites.js`, 'utf8');
  for (const id of Object.keys(PD.CRIATURAS)) assert.ok(folhas.includes(`'assets/sprites/${id}.png'`) && fs.existsSync(`${__dirname}/../assets/sprites/${id}.png`), id);
  for (const [b, linha] of Object.entries(PD.LINHAS)) assert.ok(linha.some((id) => PD.CRIATURAS[id].estagio === 'lendario'), b);
});

test('essência muda a forma, segue na evolução e só vale com outro elemento', () => {
  const p = pet('duelosso', { mochila: { chama: 2, essencia: 1 }, idade: 9999, vitorias: 5, amizade: 90 });
  assert.equal(PD.usarItem(p, 'essencia').ok, false, 'sombra em quem já é de sombra');
  assert.ok(PD.usarItem(p, 'chama').ok);
  assert.deepEqual([p.mutacao, p.mochila], ['fogo', { chama: 1, essencia: 1 }]);
  assert.match(PD.nomeDaForma(p), /Chamas Negras/);
  assert.ok(PD.ataques(p.id, p.herdados).some((a) => a.id === 'herdado-fenixal'));
  assert.equal(PD.usarItem(p, 'chama').ok, false, 'a mesma mutação não gasta outra');
  assert.equal(p.mochila.chama, 1);
  PD.ganhar(p, 'forca', 15);
  PD.avancar(p, DIA + MIN);
  assert.deepEqual([p.id, p.mutacao, PD.tinta(p).mutacao], ['retalhosso', 'fogo', 'fogo']);
  assert.equal(PD.usarItem(pet('cranim', { mochila: { chama: 1 } }), 'chama').ok, false, 'bebê ainda não');
});

test('campeão espera até cumprir os requisitos', () => {
  const p = pet('fornalux', { idade: 9999 });
  PD.avancar(p, DIA + MIN);
  assert.equal(p.id, 'fornalux');
  p.vitorias = 5;
  PD.avancar(p, DIA + 2 * MIN);
  assert.equal(p.id, 'fornalux', 'falta a defesa e a amizade');
  PD.ganhar(p, 'defesa', 15);
  PD.afeto(p, 40);
  PD.avancar(p, DIA + 3 * MIN);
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
  const p = pet('brasalto', { poder: 24, atributos: { forca: 20, defesa: 4, agilidade: 0, mente: 0 } });
  assert.equal(PD.treinar(p, 'mente', 2).ganho, 2);
  assert.deepEqual([p.poder, p.atributos], [25, { forca: 19, defesa: 4, agilidade: 0, mente: 2 }], 'no teto, o ponto sai do maior dos outros');
  for (let i = 0; i < 20; i++) { p.energia = 5; PD.treinar(p, 'mente', 3); }
  assert.deepEqual([p.poder, p.atributos], [25, atrib({ mente: 25 })], 'treinar o errado nunca fecha um caminho');
  p.energia = 5;
  assert.equal(PD.treinar(p, 'mente', 3).ganho, 0);
  p.energia = 0;
  assert.equal(PD.treinar(p, 'forca', 3).ok, false);
});

test('o poder é sempre a soma dos atributos', () => {
  const p = pet('brasalto', { poder: 7 });
  assert.equal(somaDe(p), 7);
  const { batalha: b } = PD.novaBatalha(p);
  b.rival.hp = 1;
  golpe(b, 'rapido'); PD.concluir(p, b);
  assert.deepEqual([b.fim, p.poder, somaDe(p)], ['vitoria', 8, 8]);
  for (const [total, pesos] of [[0, {}], [10, {}], [110, { forca: 90, defesa: 60 }], [44, { forca: 44 }], [5, { forca: 1, defesa: 1, agilidade: 1 }]]) assert.equal(somaDe({ atributos: PD.distribuir(total, pesos) }), total);
  const exatos = { forca: 13, defesa: 7, agilidade: 1, mente: 29 };
  assert.deepEqual(PD.distribuir(50, exatos), exatos);
});

test('na batalha, os atributos pesam pouco e o pet equilibrado fica em 1', () => {
  assert.deepEqual(PD.atributosDeLuta(pet('fenixal', { poder: 180 })), { ataque: 1, defesa: 1, agilidade: 1, tecnica: 1 });
  const m = PD.atributosDeLuta(pet('fenixal', { poder: 180, atributos: atrib({ forca: 180 }) }));
  assert.deepEqual([m.ataque, m.defesa], [1.19, 0.94]);
});

test('amizade: carinho conta até acabar o mimo, e descuido e acordar custam', () => {
  const p = pet('brasalto');
  const conta = [1, 2, 3, 4, 5, 6, 7].map(() => PD.acariciar(p).contou);
  assert.deepEqual([conta.filter(Boolean).length, p.amizade], [5, 5]);
  PD.avancar(p, DIA + 24 * MIN);
  assert.equal(p.mimos, 2);
  Object.assign(p, { amizade: 50, fome: 0, coco: 1 });
  PD.alimentar(p, 'carne'); PD.limpar(p);
  assert.equal(p.amizade, 52);
  p.fome = 3; PD.alimentar(p, 'carne');
  assert.equal(p.amizade, 52, 'carne sem fome não conta');
  Object.assign(p, { fome: 0, minFome: 0 });
  PD.avancar(p, DIA + 50 * MIN);
  assert.equal(p.amizade, 46);
  PD.afeto(p, -999);
  assert.equal(p.amizade, 0);
  assert.equal(PD.nivelAmizade({ amizade: 100 }), 'Melhor amigo');
  assert.equal(PD.acariciar(pet('brasalto', { doente: true })).contou, false);
});

test('forma rara começa em segredo e as pistas revelam um requisito por vez', () => {
  const p = pet('solarion', { dex: ['ovo', 'solarion'] }), [rara] = PD.ROTAS.solarion;
  const ocultos = () => PD.requisitosVisiveis(p, 'solarion', rara).filter((q) => q.oculto).length;
  assert.equal(ocultos(), 3);
  assert.ok(!PD.requisitosVisiveis(p, 'fornalux', PD.ROTAS.fornalux[0]).some((q) => q.oculto));
  assert.deepEqual([PD.buscarPista(p), PD.buscarPista(p)], [null, null]);
  assert.deepEqual(PD.buscarPista(p), { para: 'fenixal', texto: '10 vitórias' });
  assert.equal(ocultos(), 2);
  for (let i = 0; i < 6; i++) PD.buscarPista(p);
  assert.equal(ocultos(), 0);
  assert.equal(PD.buscarPista(p), null);
  assert.equal(p.contaPista, 0, 'sem segredo a conta não anda');
  assert.deepEqual(PD.renascer(p, DIA).pistas, p.pistas, 'as pistas são do jogador');
  const outro = pet('silvarca', { dex: ['ovo', PD.ROTAS.silvarca[0][0]] });
  assert.ok(!PD.requisitosVisiveis(outro, 'silvarca', PD.ROTAS.silvarca[0]).some((q) => q.oculto), 'forma já descoberta não tem segredo');
});

test('jogo da 7.0 ganha atributos e amizade, também na Equipe', () => {
  const velho = pet('solarion', { versao: 6, poder: 101, erros: 1 });
  for (const k of ['atributos', 'amizade', 'mimos', 'cMimo', 'pistas', 'contaPista']) delete velho[k];
  velho.equipe = [{ ...structuredClone(velho), id: 'brasalto', poder: 10, erros: 9 }];
  const p = PD.migrar(structuredClone(velho), DIA), [g] = p.equipe;
  assert.deepEqual([p.versao, p.poder, somaDe(p), p.amizade, p.mimos], [PD.VERSAO_SALVO, 101, 101, 55, 5]);
  assert.deepEqual([g.poder, somaDe(g), g.amizade], [10, 10, 0]);
  assert.deepEqual(PD.migrar(structuredClone(p), DIA), p, 'migrar de novo não muda nada');
});

test('quem joga bem vence mais, e ninguém trava', () => {
  let semente = 11;
  const sorte = () => (semente = (semente * 48271) % 2147483647) / 2147483647;
  const taxa = (poder, jogador) => {
    let v = 0;
    for (let i = 0; i < 60; i++) {
      const { batalha: b } = PD.novaAventura(pet('raiozil', { poder, aventura: { bosque: 6, costa: 5 } }), 'costa', false, sorte);
      b.eu.ia = Object.assign(PD.arena.novaIa(b.eu), jogador);
      while (!b.fim) PD.arena.passo(b, PD.arena.pensar(b, b.eu, b.rival, sorte));
      assert.ok(b.t <= PD.BATALHA.dura * 60);
      for (const q of [b.eu, b.rival]) assert.ok(q.x >= 0 && q.x <= PD.arena.larg && q.z >= 0 && q.z <= PD.arena.fundo && Number.isFinite(q.hp));
      if (b.fim === 'vitoria') v++;
    }
    return v / 60;
  };
  assert.ok(taxa(3, { pausa: 1, reflexo: 0.5, erro: 0.08 }) > 0.8);
  assert.ok(taxa(3, { pausa: 3, reflexo: 0, erro: 0.5 }) < 0.3);
});

test('efeitos dos ataques', () => {
  const luta = (id) => { const { batalha: b } = PD.novaBatalha(pet(id, { poder: 20 }), () => 0.99); b.eu.hp = 50; b.rival.hp = b.rival.max = 5000; return b; };
  let b = luta('raiozil');
  golpe(b, 'tecnica', 60);
  assert.ok(b.rival.presoAte > b.t && !b.rival.preso);
  const { x, z } = b.rival;
  PD.arena.passo(b);
  assert.deepEqual([b.rival.x, b.rival.z], [x, z], 'paralisado não anda');
  b = luta('auralume'); golpe(b, 'tecnica');
  assert.ok(b.eu.hp > 50);
  b = luta('fornalux'); const antes = golpe(b, 'tecnica', 52);
  for (let i = 0; i < 200; i++) PD.arena.passo(b);
  assert.equal(b.rival.queima, 0);
  assert.equal(5000 - b.rival.hp, antes + 3 * 5000 * PD.BATALHA.queima, 'três segundos de fogo');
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
  assert.deepEqual([p.versao, p.variante, p.memorias], [PD.VERSAO_SALVO, 'comum', []]);
  assert.equal(partida(PD.avancar(p, agora)), undefined);
  assert.deepEqual([p.id, p.apelido], ['trovanor', 'Zeus']);
  PD.visitar(p, agora);
  assert.equal(partida(PD.avancar(p, agora + 24 * 60 * MIN)), undefined);
});

test('jogo da versão 1.1 continua igual, com as novidades', () => {
  const p = PD.migrar(structuredClone(SALVO_1_1));
  for (const [k, v] of Object.entries(SALVO_1_1)) if (k !== 'versao') assert.deepEqual(p[k], v, k);
  assert.equal(p.versao, PD.VERSAO_SALVO);
  assert.deepEqual([p.ovo, p.aventura, p.aliados, p.aliado, p.ninho], ['comum', {}, {}, '', {}]);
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
  const antes = p.amizade;
  assert.ok(PD.usarItem(p, 'elixir').ok);
  assert.equal(p.amizade, antes + 8);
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

// ---------- aventura ----------
const vencer = (p, b) => { b.rival.hp = 1; golpe(b, 'rapido'); return PD.concluir(p, b, () => 0.5); };
const entrar = (p, id, explorar, rng) => { p.energia = 5; return PD.novaAventura(p, id, explorar, rng); };

test('a trilha leva ao chefe, e o chefe abre a próxima região', () => {
  const p = pet('fornalux', { moedas: 0 });
  assert.equal(entrar(p, 'costa').ok, false);
  assert.equal(entrar(p, 'bosque', true).ok, false);
  const { trilha, chefe, moedas } = PD.REGIOES.bosque;
  for (const id of trilha) {
    const { batalha: b } = entrar(p, 'bosque');
    assert.equal(b.rival.id, id);
    assert.equal(vencer(p, b).moedas, moedas);
  }
  const { batalha: b } = entrar(p, 'bosque');
  assert.deepEqual([b.rival.id, b.chefe], [chefe.id, true]);
  const r = vencer(p, b);
  assert.deepEqual([r.conquistou, r.ovo, r.cenario], ['bosque', 'planta', 'bosque']);
  assert.deepEqual([p.ninho, p.moedas], [{ planta: 1 }, moedas * 10]);
  assert.ok(entrar(p, 'costa').ok);
  assert.equal(entrar(p, 'serra').ok, false);
  const { batalha: revanche } = entrar(p, 'bosque');
  assert.ok(revanche.chefe);
  assert.equal(vencer(p, revanche).conquistou, undefined);
  assert.equal(PD.regioesVencidas(p), 1);
});

test('perder não faz voltar atrás, e rival fraco demais não conta para evoluir', () => {
  const p = pet('fornalux', { aventura: { bosque: 3 } });
  let { batalha: b } = entrar(p, 'bosque');
  b.eu.hp = 1; b.rival.max = b.rival.hp = 9999;
  while (!b.fim) PD.arena.passo(b);
  PD.concluir(p, b, () => 0.5);
  assert.deepEqual([b.fim, p.aventura.bosque], ['derrota', 3]);
  const forte = pet('fenixal');
  ({ batalha: b } = entrar(forte, 'bosque'));
  vencer(forte, b);
  assert.deepEqual([forte.vitorias, forte.totalVitorias, forte.aventura.bosque], [0, 1, 1]);
});

test('o último chefe dá também um ovo raro', () => {
  const p = pet('fenixal', { aventura: Object.fromEntries(Object.keys(PD.REGIOES).map((id) => [id, id === 'vale' ? 5 : 6])) });
  vencer(p, entrar(p, 'vale').batalha);
  assert.deepEqual(p.ninho, { sombra: 1, raro: 1 });
  assert.equal(PD.regioesVencidas(p), 6);
});

test('recrutar: só ferido, resposta certa acalma, errada irrita', () => {
  const p = pet('fornalux', { mochila: { fruta: 1 } }), folego = () => { b.t += PD.AVENTURA.folego * 60; };
  const { batalha: b } = entrar(p, 'bosque'); 
  const rival = b.rival.id, presente = Object.keys(PD.ITENS).find((i) => PD.TIPOS[PD.CRIATURAS[rival].tipo].presente === i) ?? 'fruta';
  p.mochila = { [presente]: 1 };
  assert.equal(PD.puxarConversa(p, b).ok, false);
  b.rival.hp = Math.floor(b.rival.max / 2);
  const fala = PD.puxarConversa(p, b).msg;
  assert.equal(PD.puxarConversa(p, b).msg, fala, 'a fala fica até ser respondida');
  assert.equal(PD.responder(p, b, Object.keys(PD.RESPOSTAS).find((k) => k !== b.fala.humor)).certa, false);
  assert.deepEqual([b.paciencia, b.rival.ia.proximo], [1, b.t], 'ataca na hora');
  assert.equal(PD.puxarConversa(p, b).ok, false, 'é preciso lutar um pouco antes de falar de novo');
  folego(); PD.puxarConversa(p, b);
  assert.ok(PD.responder(p, b, b.fala.humor).certa);
  folego();
  const r = PD.presentear(p, b, presente);
  assert.ok(r.adorou);
  assert.deepEqual([b.fim, p.aliados, p.aliado, p.mochila, p.aventura.bosque, p.vitorias], ['aliado', { [rival]: 1 }, rival, {}, 1, 0]);
  const { batalha: chefe } = entrar(Object.assign(p, { aventura: { bosque: 5 } }), 'bosque');
  chefe.rival.hp = 1;
  assert.equal(PD.puxarConversa(p, chefe).ok, false);
});

test('na segunda resposta errada a conversa acaba', () => {
  const p = pet('fenixal'), { batalha: b } = entrar(p, 'bosque');
  b.rival.hp = 5;
  for (let i = 0; i < 2; i++) { PD.puxarConversa(p, b); PD.responder(p, b, Object.keys(PD.RESPOSTAS).find((k) => k !== b.fala.humor)); b.t += 999; }
  assert.equal(PD.puxarConversa(p, b).ok, false);
});

test('o aliado ataca uma vez por luta', () => {
  const p = pet('fornalux', { aliados: { marejao: 1 }, aliado: 'marejao' }), { batalha: b } = PD.novaBatalha(p);
  b.rival.hp = b.rival.max = 999;
  assert.ok(PD.arena.ajudar(b) && b.rival.hp < 999);
  assert.ok(b.eu.escudo, 'o escudo da técnica de Água protege o pet');
  assert.equal(PD.arena.ajudar(b), false);
  const outra = PD.novaBatalha(p).batalha;
  outra.rival.hp = 1;
  PD.arena.ajudar(outra);
  assert.equal(outra.fim, 'vitoria');
});

test('o chefe se enfurece uma vez, com metade da vida', () => {
  const { batalha: b } = entrar(pet('fornalux', { aventura: { bosque: 5 } }), 'bosque'), { pausa } = b.rival.ia;
  b.rival.hp = b.rival.max = 5000; b.rival.hp = 2501;
  golpe(b, 'rapido'); golpe(b, 'rapido');
  assert.equal(b.avisos.filter((a) => a.tipo === 'furia').length, 1);
  assert.equal(b.rival.ia.pausa, pausa * PD.BATALHA.furia);
});

test('cada ovo tem o próprio sorteio, e o raro sempre traz variante', () => {
  const nasce = (ovo, sorte) => PD.novoPet(DIA, undefined, () => sorte, ovo);
  for (const [ovo, o] of Object.entries(PD.OVOS)) {
    const achados = {};
    for (let i = 0; i < 1000; i++) { const { bebe } = nasce(ovo, (i + 0.5) / 1000); achados[bebe] = (achados[bebe] ?? 0) + 1; }
    assert.deepEqual(Object.keys(achados).sort(), Object.keys(o.bebes).sort(), ovo);
    for (const [id, n] of Object.entries(achados)) assert.ok(Math.abs(n / 1000 - PD.chanceBebe(ovo, id)) < 0.01, `${ovo}: ${id}`);
  }
  for (let i = 0; i < 100; i++) assert.notEqual(nasce('raro', i / 100).variante, 'comum');
});

test('a despedida deixa escolher o elemento e mantém aliados e regiões', () => {
  const p = pet('solarion', { poder: 60, ninho: { planta: 1, raro: 2 }, aliados: { musgoto: 2 }, aliado: 'musgoto', aventura: { bosque: 6 } });
  const n = PD.renascer(p, DIA, 'despedida', undefined, 'planta');
  assert.deepEqual([n.ovo, n.ninho, n.aliados, n.aliado, n.aventura, n.heranca], ['planta', { planta: 1, raro: 2 }, { musgoto: 2 }, 'musgoto', { bosque: 6 }, 6]);
  assert.deepEqual(PD.renascer(p, DIA, 'despedida', undefined, 'agua').ninho, { planta: 1, raro: 2 }, 'na despedida, qualquer elemento sai de graça');
  assert.equal(PD.renascer(p, DIA).ovo, 'fogo', 'sem escolha, o elemento de quem partiu');
  assert.deepEqual(PD.renascer(p, DIA, 'despedida', undefined, 'raro').ninho, { planta: 1, raro: 1 });
});

test('cenário da Aventura não se compra', () => {
  const p = pet('brasalto', { moedas: 9999 });
  assert.equal(PD.comprar(p, 'cenario', 'bosque').ok, false);
  assert.equal(p.moedas, 9999);
});

test('regiões: criaturas existem, o poder só sobe e todo rival da trilha pode ser recrutado', () => {
  let antes = 0;
  for (const r of Object.values(PD.REGIOES)) {
    for (const id of [...r.trilha, ...r.raros, r.chefe.id]) assert.ok(PD.CRIATURAS[id] && PD.FALAS, id);
    assert.ok(r.poder[0] >= antes && r.poder[1] > r.poder[0] && r.chefe.poder > r.poder[1]);
    antes = r.poder[1];
    assert.ok(PD.CENARIOS[r.cenario] && PD.OVOS[r.elemento]);
  }
});

test('na arena: recarga, esquiva na hora certa, contra-ataque e fim do tempo', () => {
  const luta = () => { const { batalha: b } = PD.novaBatalha(pet('raiozil', { poder: 20, herdados: ['gotim'] }), () => 0.5); b.rival.hp = b.rival.max = b.eu.hp = b.eu.max = 9999; encostar(b); return b; };
  let b = luta();
  PD.arena.passo(b, { golpe: 'especial' });
  assert.equal(b.eu.pronto.especial, 1 + 2.2 * 60);
  assert.equal(b.eu.pronto['herdado-gotim'], 1 + PD.BATALHA.entreTiros * 60, 'os golpes que voam dividem a espera');
  assert.equal(b.eu.pronto.rapido, 0);
  for (let i = 0; i < 40; i++) PD.arena.passo(b, { golpe: 'especial' });
  assert.equal(b.avisos.filter((a) => a.tipo === 'solta' && a.quem === 'eu').length, 1, 'insistir não passa por cima da recarga');

  const normal = golpe(luta(), 'rapido');
  b = luta();
  const g = b.rival.golpes[0];
  b.tiros.push({ de: 'rival', g: { ...g, raio: 7, vel: 175 }, x: 100, z: 120, vx: -175, vz: 0, fim: 999 });
  PD.arena.passo(b, { esquiva: true, z: 1 });
  assert.equal(b.eu.hp, 9999);
  assert.ok(b.avisos.some((a) => a.tipo === 'desviou' && a.quem === 'eu') && b.eu.contraAte > b.t);
  for (let i = 0; i < 20; i++) PD.arena.passo(b);
  assert.ok(golpe(b, 'rapido') >= Math.floor(normal * 1.4), 'contra-ataque');
  assert.ok(Math.abs(golpe(b, 'rapido') - normal) <= 1, 'só um');

  b = luta(); b.t = PD.BATALHA.dura * 60 - 1; b.eu.hp = 9000;
  PD.arena.passo(b);
  assert.deepEqual([b.fim, b.tempo], ['derrota', true], 'no fim do tempo vale a parte da vida');
});

// ---------- time na luta ----------
const comTime = (...ids) => { const [p, ...resto] = ids.map((id, lugar) => pet(id, { lugar, poder: 40 })); p.equipe = resto; return p; };

test('trocar no meio da luta: guarda a vida, gasta energia e muda os golpes', () => {
  const p = comTime('fornalux', 'duelosso', 'gotim'), { batalha: b } = PD.novaBatalha(p, () => 0.5);
  assert.deepEqual(PD.reservas(p, b).map((r) => r.lugar), [1], 'bebê não luta');
  b.eu.hp = 7; b.rival.hp = b.rival.max = 9999;
  assert.ok(PD.trocarNaLuta(p, b, 1).ok);
  assert.deepEqual([b.eu.id, p.equipe[0].energia], ['duelosso', 4]);
  assert.equal(PD.trocarNaLuta(p, b, 0).ok, false, 'é preciso esperar um pouco');
  b.t += PD.BATALHA.esperaTroca * 60 + 1;
  assert.ok(PD.trocarNaLuta(p, b, 0).ok);
  assert.deepEqual([b.eu.id, b.eu.hp, p.energia], ['fornalux', 7, 4], 'volta com a vida que tinha, sem gastar de novo');
  b.rival.hp = 1; golpe(b, 'rapido');
  PD.concluir(p, b);
  assert.deepEqual([b.fim, p.vitorias, p.equipe[0].vitorias], ['vitoria', 1, 1], 'todos os que entraram ganham');
});

test('quem cai dá lugar a outro, e a luta só acaba sem ninguém', () => {
  const p = comTime('fornalux', 'duelosso'), { batalha: b } = PD.novaBatalha(p, () => 0.5);
  const derrubar = () => { b.eu.hp = 1; b.rival.hp = b.rival.max = 99999; for (let i = 0; i < 6000 && !b.fim && !b.caiu; i++) PD.arena.passo(b); };
  derrubar();
  assert.ok(b.caiu && !b.fim);
  assert.ok(PD.trocarNaLuta(p, b, 1).ok);
  assert.equal(b.caiu, false);
  derrubar();
  assert.equal(b.fim, 'derrota');
});

test('treinador: o time entra um a um, e a primeira vitória dá a essência', () => {
  const p = pet('fenixal', { poder: 180 }), { ok, batalha: b } = PD.novoDuelo(p, 'bosque');
  assert.ok(ok);
  const { time } = PD.TREINADORES.bosque, vistos = [];
  for (let n = 0; n < time.length; n++) { vistos.push(b.rival.id); b.rival.hp = 1; golpe(b, 'rapido', 90); }
  assert.deepEqual([vistos, b.fim], [time.map((q) => q.id), 'vitoria']);
  const r = PD.concluir(p, b);
  assert.equal(r.essencia, PD.ESSENCIAS[PD.REGIOES.bosque.elemento].item);
  assert.equal(p.mochila[r.essencia], 1);
  assert.equal(PD.treinador(p, 'bosque').vencido, 1);
  assert.equal(PD.novoDuelo(p, 'costa').ok, false, 'região fechada');
});
