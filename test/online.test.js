const test = require('node:test');
const assert = require('node:assert/strict');
for (const f of ['creatures', 'engine', 'arena', 'equipe', 'online']) require(`../js/${f}.js`);
const PD = globalThis.PD;
const T = new Date(2026, 0, 10, 9, 0).getTime();
const pet = (id, extra) => PD.completar(Object.assign(PD.novoPet(T), { id, fome: 4, animo: 4, energia: 0, variante: 'comum', dex: ['ovo', id] }, extra));

test('jogo da 6.0 ganha correio, envios e passos sem perder nada', () => {
  const p = pet('raiozil', { versao: 5, moedas: 91, feitos: { viagens: 3, fusoes: 0, filhotes: 0 } });
  for (const k of ['correio', 'envios', 'passos']) delete p[k];
  const m = PD.migrar(structuredClone(p), T);
  assert.deepEqual([m.versao, m.moedas, m.feitos.viagens, m.feitos.trofeus, m.correio.seq, m.envios, m.passos], [PD.VERSAO_SALVO, 91, 3, 0, 0, [], { saldo: 0, total: 0, dias: {} }]);
  assert.deepEqual(PD.renascer({ ...m, passos: { saldo: 700, total: 900, dias: {} } }, T).passos.saldo, 700, 'os passos são do jogador');
});

test('passos: ler de novo não soma duas vezes, e a reserva tem limite', () => {
  const p = pet('raiozil');
  assert.equal(PD.contarPassos(p, { '2026-01-10': 700, lixo: 9, '2026-01-09': 'x', '2026-01-08': -5 }), 700);
  assert.equal(PD.contarPassos(p, { '2026-01-10': 700 }), 0);
  assert.equal(PD.contarPassos(p, { '2026-01-10': 650 }), 0);
  assert.equal(PD.contarPassos(p, { '2026-01-10': 1100, '2026-01-09': 100 }), 500);
  assert.equal(PD.usarPassos(p).ok, true);
  assert.deepEqual([p.energia, p.passos.saldo, p.passos.total], [2, 200, 1200]);
  assert.equal(PD.usarPassos(p).ok, false);
  PD.contarPassos(p, { '2026-01-11': 90000 });
  assert.equal(p.passos.saldo, 5000);
  PD.usarPassos(p);
  assert.deepEqual([p.energia, p.passos.saldo], [5, 3500], 'só gasta o que cabe');
  assert.equal(PD.usarPassos(p).ok, false);
  PD.contarPassos(p, Object.fromEntries(Array.from({ length: 28 }, (_, i) => [`2026-02-${String(i + 1).padStart(2, '0')}`, 10])));
  assert.equal(Object.keys(p.passos.dias).length, 12);
});

test('o que vem de fora é conferido antes de entrar no jogo', () => {
  assert.equal(PD.limparPacote({ tipo: 'pet', pet: { id: 'constructor' } }, T), null);
  assert.equal(PD.limparPacote({ tipo: 'item', id: 'toString' }, T), null);
  assert.equal(PD.limparRetrato({ id: '__proto__' }), null);
  const { pet: g } = PD.limparPacote({ tipo: 'pet', pet: { id: 'raiozil', poder: 9999, heranca: 1e9, energia: -3, fome: 'x', apelido: 'nome comprido demais', cor: [1, 2], herdados: ['falso', 'gotim', 'gotim'], ovo: 'familia', doente: true, moedas: 1e6, viagem: {}, nascidoEm: T * 2, descansaAte: T * 2 } }, T);
  assert.deepEqual([g.poder, g.heranca, g.energia, g.fome, g.apelido.length, g.cor, g.herdados, g.doente, g.nascidoEm], [60, 40, 0, 2, 12, null, ['gotim'], false, T]);
  assert.equal(Object.values(g.atributos).reduce((a, b) => a + b, 0), 60);
  assert.equal(PD.limparPacote({ tipo: 'pet', pet: { id: 'raiozil', poder: 5.5, atributos: { forca: 1e9, defesa: 'x' }, amizade: 900 } }, T).pet.amizade, 100);
  assert.ok(!('moedas' in g) && !('viagem' in g) && g.pais.length === 2 && g.descansaAte <= T + 24 * 3600000);
});

test('um pet do time sai e volta igual', () => {
  const p = pet('solarion', { apelido: 'Sol', poder: 44, totalVitorias: 7, treinos: 5, herdados: ['gotim'], cor: Array(12).fill(0.5), mutacao: 'sombra', moedas: 99 });
  PD.chocarOutro(p, 'agua', T);
  const antes = structuredClone(p), vitorias = PD.CONQUISTAS.vencer25.valor(p);
  const { envio } = PD.prepararEnvio(p, 'ana', { tipo: 'pet', i: 0 }, { id: 'x' });
  assert.equal(p.equipe.length, 0);
  assert.equal(PD.CONQUISTAS.vencer25.valor(p), vitorias, 'as vitórias dele continuam contando para quem o criou');
  assert.deepEqual(p.envios, [envio]);
  PD.fimDoEnvio(p, 'x', false, T);
  assert.deepEqual([p.equipe, p.envios, p.total], [antes.equipe, [], antes.total]);
});

test('correio: em ordem, uma vez só, e carta estranha não trava as outras', () => {
  const p = pet('raiozil', { mochila: {} });
  const cartas = [{ seq: 3, tipo: 'pacote', conteudo: { pacote: { tipo: 'item', id: 'bola' }, motivo: 'presente', quem: 'Bia' } }, { seq: 1, tipo: 'pacote', conteudo: { pacote: { tipo: 'futuro' } } }, { seq: 2, tipo: 'torneio', conteudo: { ranque: 'ouro', lugar: 1, moedas: 200 } }];
  const novas = PD.abrirCorreio(p, 'perfil', cartas, T);
  assert.deepEqual(novas.map((c) => c.tipo), ['pacote', 'torneio', 'pacote']);
  assert.deepEqual([p.mochila.bola, p.moedas, p.feitos.trofeus, p.correio], [1, 230, 1, { de: 'perfil', seq: 3 }]);
  assert.deepEqual(PD.abrirCorreio(p, 'perfil', cartas, T), []);
  assert.equal(PD.abrirCorreio(p, 'outro', [{ seq: 1, tipo: 'premio', conteudo: { moedas: 20 } }], T).length, 1, 'outro perfil conta do começo');
});

test('luta online anota cada acerto e não dá prêmio sozinha', () => {
  const q = (id) => ({ id, nome: '', variante: 'comum', herdados: [], poder: 1, max: 60 });
  const p = pet('raiozil', { energia: 1 }), b = PD.batalhaOnline(p, { id: 'x', amigo: true, eu: q('raiozil'), rival: q('gelurso') });
  while (!b.fim) PD.arena.passo(b);
  const levei = b.registro.filter(([, quem]) => quem === 1);
  assert.ok(b.fim === 'derrota' && levei.length && levei.every(([t, , g]) => t <= b.t && g));
  const r = PD.concluir(p, b);
  assert.deepEqual([r.moedas, p.totalBatalhas, p.energia], [0, 0, 0]);
});

test('recomeçar apaga o progresso, sem repetir cartas nem passos já contados', () => {
  const envio = { id: 'x' }, p = pet('raiozil', { moedas: 900, mochila: { bola: 2 }, aventura: { bosque: 3 }, dex: ['ovo', 'gotim', 'raiozil'], velocidade: 12, correio: { de: 'perfil', seq: 7 }, envios: [envio] });
  Object.assign(p.opcoes, { som: false, avisos: true, tutorial: ['ovo'] });
  PD.contarPassos(p, { '2026-12-30': 4000 });
  const novo = PD.recomecar(p, T), zero = PD.novoPet(T);
  assert.ok(PD.jogoNovo(novo) && PD.faltaEscolher(novo));
  for (const k of ['moedas', 'mochila', 'aventura', 'equipe', 'conquistas', 'memorias', 'feitos', 'total', 'jogos', 'dex', 'heranca']) assert.deepEqual(novo[k], zero[k], k);
  assert.deepEqual([novo.correio, novo.envios, novo.velocidade], [{ de: 'perfil', seq: 7 }, [envio], 12]);
  assert.deepEqual([novo.opcoes.som, novo.opcoes.avisos, novo.opcoes.tutorial], [false, true, []]);
  assert.equal(PD.contarPassos(novo, { '2026-12-30': 4000 }), 0);
  assert.deepEqual(PD.migrar(structuredClone(novo), T).passos, novo.passos);
});
