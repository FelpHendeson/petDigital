const test = require('node:test');
const assert = require('node:assert/strict');
for (const f of ['creatures', 'engine', 'arena', 'equipe', 'jogos', 'online', 'rumo']) require(`../js/${f}.js`);
const PD = globalThis.PD;
const MIN = 60000, HORA = 60 * MIN;
const DIA = new Date(2026, 0, 10, 9, 0).getTime();
const pet = (id, extra) => PD.completar(Object.assign(PD.novoPet(DIA), { id, fome: 4, animo: 4, variante: 'comum' }, extra));
const atrib = (x) => ({ ...PD.distribuir(0), ...x });
const ids = (p, t = DIA) => PD.sugestoes(p, t).map((s) => s.id);

test('com objetivo o pet espera por ele, mesmo com idade e outro caminho cumprido', () => {
  const novato = (x) => pet('ossito', { idade: PD.ESTAGIOS.novato.dura - 1, poder: 12, atributos: atrib({ forca: 12 }), ...x });
  const livre = novato(), preso = novato();
  assert.ok(PD.marcarMeta(preso, 'escudosso').ok);
  for (const p of [livre, preso]) PD.avancar(p, DIA + 2 * MIN);
  assert.equal(livre.id, 'duelosso');
  assert.equal(preso.id, 'ossito');
  preso.atributos.defesa = 13;
  PD.avancar(preso, DIA + 4 * MIN);
  assert.equal(preso.id, 'escudosso', 'cumpriu, evolui para o objetivo');
  assert.equal(preso.meta, '', 'o objetivo é só daquele estágio');
});

test('objetivo só aceita forma possível e pode ser tirado', () => {
  const p = pet('ossito', { atributos: atrib({ forca: 12, defesa: 12 }), poder: 24 });
  assert.ok(!PD.marcarMeta(p, 'retalhosso').ok);
  assert.ok(!PD.marcarMeta(pet('ovo'), 'gotim').ok);
  PD.marcarMeta(p, 'escudosso');
  assert.equal(PD.rotaAtual(p)[0], 'escudosso', 'no empate, o objetivo desempata');
  PD.marcarMeta(p, '');
  assert.equal(PD.rotaAtual(p)[0], 'duelosso');
  p.meta = 'naoexiste';
  assert.equal(PD.rotaAtual(p)[0], 'duelosso', 'objetivo inválido é ignorado');
});

test('as pistas revelam a forma rara que é o objetivo', () => {
  const p = pet('retalhosso', { contaPista: PD.PISTA - 1 });
  PD.marcarMeta(p, 'ossoberano');
  assert.equal(PD.buscarPista(p).para, 'ossoberano');
});

test('jogo salvo sem os campos novos continua, e guardado e fusão ficam sem objetivo', () => {
  const p = pet('raiozil'), g = pet('brasalto');
  for (const q of [p, g]) delete q.meta;
  delete p.achados;
  p.equipe = [g];
  const m = PD.migrar(p, DIA);
  assert.deepEqual([m.meta, m.equipe[0].meta, m.achados], ['', '', { n: 0, min: 0 }]);
  const a = pet('solarion', { meta: 'fenixal' });
  a.equipe = [pet('trovanor')];
  assert.equal(PD.fundir(a, 0, DIA).pet.meta, '');
});

test('acha coisas acordado, até o limite, em tempo real em qualquer ritmo', () => {
  for (const velocidade of [1, 12]) {
    const p = pet('fenixal', { velocidade });
    PD.avancar(p, DIA + (PD.NO_CHAO.minutos + 1) * MIN);
    assert.equal(p.achados.n, 1, `ritmo ${velocidade}`);
  }
  const p = pet('fenixal');
  PD.avancar(p, DIA + 10 * HORA);
  assert.equal(p.achados.n, PD.NO_CHAO.max);
  const antes = p.moedas;
  assert.ok(PD.pegarAchado(p, () => 0.99).ok);
  assert.equal(p.moedas, antes + PD.NO_CHAO.moedas[1]);
  PD.pegarAchado(p, () => 0);
  assert.equal(p.mochila.fruta, 1);
  PD.pegarAchado(p);
  assert.ok(!PD.pegarAchado(p).ok);
  const noite = pet('fenixal', { relogio: DIA + 14 * HORA });
  PD.avancar(noite, DIA + 20 * HORA);
  assert.equal(noite.achados.n, 0, 'dormindo não procura');
});

test('missões: trocar uma por dia e bônus pelas três', () => {
  const p = pet('brasalto'), lista = PD.missoesDoDia(p, DIA, () => 0), [a, b] = lista.map((m) => m.id);
  assert.ok(PD.trocarMissao(p, a, DIA, () => 0).ok);
  assert.equal(new Set(p.missoes.lista.map((m) => m.id)).size, 3);
  assert.ok(!PD.trocarMissao(p, b, DIA).ok);
  const antes = p.moedas;
  for (const { id } of [...p.missoes.lista]) for (let i = 0; i < PD.MISSOES[id].meta + 2; i++) PD.contar(p, id, DIA);
  assert.equal(p.moedas - antes, 3 * PD.PREMIO_MISSAO + PD.PREMIO_TRES.moedas);
  assert.equal(p.mochila[PD.PREMIO_TRES.item], 1);
  PD.missoesDoDia(p, DIA + 24 * HORA);
  assert.ok(!p.missoes.trocou && !p.missoes.completou);
});

test('sugestões: o urgente primeiro, e só o que dá para fazer', () => {
  const p = pet('raiozil', { presente: { dia: '2026-1-10', passo: 0 } });
  assert.equal(ids(p)[0], 'objetivo');
  PD.marcarMeta(p, 'trovanor');
  assert.equal(ids(p)[0], 'aventura');
  p.vitorias = 5;
  assert.deepEqual([PD.sugestoes(p, DIA)[0].id, PD.sugestoes(p, DIA)[0].qual], ['treino', 'agilidade']);
  p.energia = 0;
  assert.ok(!ids(p).some((id) => ['treino', 'aventura'].includes(id)));
  assert.ok(ids(p).includes('jogos'));
  p.fome = 0;
  assert.equal(ids(p)[0], 'carne');
  assert.equal(ids(Object.assign(p, { doente: true }))[0], 'remedio');
  assert.deepEqual(ids(pet('ovo')), ['escolher']);
  assert.equal(ids(pet('ovo', { calor: 0, ovo: 'fogo' }))[0], 'aquecer');
});

test('sugestões: existe sempre uma, sem repetir, e nenhuma acorda o pet', () => {
  for (const id of Object.keys(PD.CRIATURAS)) for (const energia of [0, 5]) for (const t of [DIA, DIA + 14 * HORA]) {
    const s = ids(pet(id, { energia, relogio: t }), t);
    assert.ok(s.length && new Set(s).size === s.length, id);
    if (t !== DIA && id !== 'ovo') assert.ok(!s.some((x) => ['carne', 'doce', 'treino', 'aventura', 'carinho', 'limpar'].includes(x)), id);
  }
});

test('resumo da ausência conta o que aconteceu, e cala quando não houve nada', () => {
  const p = pet('fenixal', { energia: 1 }), antes = PD.fotoDaAusencia(p, DIA), fim = DIA + 12 * HORA;
  const r = PD.resumoDaAusencia(antes, p, PD.avancar(p, fim), fim);
  assert.ok(r.some((l) => /3 coisas/.test(l)) && r.some((l) => /energia de Fenixal subiu de 1 para 5/.test(l)), r.join(' '));
  const q = pet('fenixal');
  assert.deepEqual(PD.resumoDaAusencia(PD.fotoDaAusencia(q, DIA), q, [], DIA), []);
});
