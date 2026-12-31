const test = require('node:test');
const assert = require('node:assert/strict');

// Um servidor de mentira com as mesmas regras do banco: só grava por cima da revisão informada.
let linha = null, rede = true, respostaPerdida = false, validade = 3600;
const guardados = new Map();
globalThis.localStorage = { getItem: (k) => guardados.get(k) ?? null, setItem: (k, v) => guardados.set(k, v), removeItem: (k) => guardados.delete(k) };
const pedidos = [];
globalThis.fetch = async (url, { method, body }) => {
  if (!rede) throw new TypeError('sem rede');
  const u = new URL(url), corpo = body && JSON.parse(body);
  pedidos.push(`${method} ${u.pathname}${u.searchParams.get('grant_type') ?? ''}`);
  const resposta = (status, dados) => ({ ok: status < 300, status, json: async () => dados });
  if (u.pathname.startsWith('/auth/v1/token')) {
    if (corpo.refresh_token === 'revogado') return resposta(400, {});
    return resposta(200, { access_token: 'a', refresh_token: 'r', expires_in: validade, user: { id: corpo.id_token ?? 'ana', email: 'ana@exemplo.com' } });
  }
  if (method === 'GET') return resposta(200, linha ? [structuredClone(linha)] : []);
  if (method === 'POST' && linha) return resposta(409, {});
  if (method === 'PATCH' && `eq.${linha?.revisao}` !== u.searchParams.get('revisao')) return resposta(200, []);
  linha = { pet: corpo.pet, revisao: (linha?.revisao ?? 0) + 1, salvo_em: new Date().toISOString() };
  if (respostaPerdida) throw new TypeError('o app fechou antes da resposta');
  return resposta(method === 'POST' ? 201 : 200, [{ revisao: linha.revisao, salvo_em: linha.salvo_em }]);
};
require('../js/creatures.js');
require('../js/engine.js');
require('../js/nuvem.js');
const PD = globalThis.PD, { nuvem } = PD;
const outroAparelho = (pet) => { linha = { pet, revisao: linha.revisao + 1, salvo_em: new Date().toISOString() }; };
async function comecar(pendente = true) {
  linha = null; rede = true; respostaPerdida = false; validade = 3600; guardados.clear();
  if (nuvem.conta()) await nuvem.sair();
  await nuvem.entrar('ana', 'n', pendente);
}

test('grava, reconhece a própria revisão e zera a pendência', async () => {
  await comecar();
  assert.equal(nuvem.comparar(await nuvem.ler()), 'subir');
  assert.equal(await nuvem.gravar({ versao: 3, id: 'gotim' }), true);
  assert.equal(await nuvem.gravar({ versao: 3, id: 'gotim' }), true);
  assert.deepEqual([linha.revisao, nuvem.conta().revisao, nuvem.conta().pendente], [2, 2, false]);
  assert.equal(nuvem.comparar(await nuvem.ler()), 'igual');
});

test('nunca grava por cima do que outro aparelho salvou', async () => {
  await comecar();
  await nuvem.gravar({ versao: 3, id: 'gotim' });
  outroAparelho({ versao: 3, id: 'marulho' });
  assert.equal(await nuvem.gravar({ versao: 3, id: 'gotim' }), false);
  assert.equal(linha.pet.id, 'marulho');
  assert.equal(nuvem.comparar(await nuvem.ler(), false), 'adotar', 'sem nada novo aqui, segue a nuvem');
  nuvem.jogou();
  assert.equal(nuvem.comparar(await nuvem.ler(), false), 'perguntar', 'jogou nos dois: o jogador escolhe');
  nuvem.aceitar(linha, true);
  assert.equal(await nuvem.gravar({ versao: 3, id: 'gotim' }), true);
  assert.equal(linha.pet.id, 'gotim');
});

test('entrar num aparelho com jogo pergunta; com o primeiro ovo, traz o da nuvem', async () => {
  await comecar();
  await nuvem.gravar({ versao: 3, id: 'solarion' });
  await nuvem.sair();
  assert.equal(nuvem.conta(), null);
  await nuvem.entrar('ana', 'n', true);
  assert.equal(nuvem.comparar(await nuvem.ler(), false), 'perguntar');
  await nuvem.sair();
  await nuvem.entrar('ana', 'n', false);
  assert.equal(nuvem.comparar(await nuvem.ler(), true), 'adotar');
});

test('gravação cuja resposta se perdeu não vira conflito', async () => {
  await comecar();
  await nuvem.gravar({ versao: 3, id: 'gotim' });
  nuvem.jogou();
  respostaPerdida = true;
  await assert.rejects(nuvem.gravar({ versao: 3, id: 'gotim' }), { tipo: 'rede' });
  respostaPerdida = false;
  assert.equal(nuvem.comparar(await nuvem.ler(), false), 'igual');
  assert.equal(await nuvem.gravar({ versao: 3, id: 'gotim' }), true);
});

test('jogo salvo por versão mais nova do app não é tocado', async () => {
  await comecar();
  await nuvem.gravar({ versao: 3, id: 'gotim' });
  outroAparelho({ versao: PD.VERSAO_SALVO + 1, id: 'futuro' });
  assert.equal(nuvem.comparar(await nuvem.ler(), true), 'atualizar');
});

test('sem rede só avisa; acesso revogado pede para entrar de novo sem esquecer a revisão', async () => {
  await comecar();
  await nuvem.gravar({ versao: 3, id: 'gotim' });
  rede = false;
  await assert.rejects(nuvem.ler(), { tipo: 'rede' });
  assert.equal(nuvem.conta().expirou, false);
  rede = true;
  Object.assign(nuvem.conta(), { expira: 0, renovar: 'revogado' });
  await assert.rejects(nuvem.ler(), { tipo: 'sessao' });
  assert.equal(nuvem.conta().expirou, true);
  await nuvem.entrar('ana', 'n', true);
  assert.deepEqual([nuvem.conta().revisao, nuvem.conta().expirou], [1, false]);
  await nuvem.entrar('beto', 'n', true);
  assert.equal(nuvem.conta().revisao, 0, 'outra conta começa do zero');
});

test('acesso vencido é renovado uma vez só, mesmo com pedidos juntos', async () => {
  await comecar();
  nuvem.conta().expira = 0;
  pedidos.length = 0;
  await Promise.all([nuvem.ler(), nuvem.ler()]);
  assert.equal(pedidos.filter((x) => x.includes('refresh_token')).length, 1);
});

test('compara versões do app', () => {
  assert.deepEqual([PD.maisNova('v4.1', '4.0'), PD.maisNova('v4.0', '4.0'), PD.maisNova('v3.9', '4.0'), PD.maisNova('4.10', '4.9'), PD.maisNova('4.0.1', '4.0')], [true, false, false, true, true]);
});

test('recomeçar troca o jogo da nuvem, mesmo que outro aparelho tenha gravado, e o antigo não volta', async () => {
  await comecar();
  await nuvem.gravar({ versao: 3, id: 'gotim' });
  outroAparelho({ versao: 3, id: 'marulho' });
  assert.equal(await nuvem.substituir({ versao: 3, id: 'ovo' }), true);
  assert.equal(linha.pet.id, 'ovo');
  assert.equal(nuvem.comparar(await nuvem.ler(), true), 'igual');
});

test('recomeçar sem rede ou com a nuvem mais nova não muda nada', async () => {
  await comecar();
  await nuvem.gravar({ versao: 3, id: 'gotim' });
  outroAparelho({ versao: 3, id: 'marulho' });
  const original = globalThis.fetch;
  globalThis.fetch = (url, o) => (o.method === 'PATCH' ? Promise.reject(new TypeError('caiu')) : original(url, o));
  await assert.rejects(nuvem.substituir({ versao: 3, id: 'ovo' }), { tipo: 'rede' });
  globalThis.fetch = original;
  assert.equal(await nuvem.gravar({ versao: 3, id: 'gotim' }), false, 'continua sem passar por cima do outro aparelho');
  outroAparelho({ versao: 999, id: 'futuro' });
  assert.equal(await nuvem.substituir({ versao: 3, id: 'ovo' }), false);
  assert.equal(linha.pet.id, 'futuro');
});
