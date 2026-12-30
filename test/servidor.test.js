// Roda as migrações num Postgres de verdade e confere o servidor. Precisa de PG_TESTE, por exemplo
// PG_TESTE=postgres://postgres@localhost/postgres; sem ela, só a tabela de regras é conferida.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
for (const f of ['creatures', 'engine', 'arena', 'equipe', 'online']) require(`../js/${f}.js`);
const PD = globalThis.PD;
const pasta = path.join(__dirname, '../supabase/migrations');
const migracoes = fs.readdirSync(pasta).sort().map((f) => fs.readFileSync(path.join(pasta, f), 'utf8'));

test('a última tabela de regras do servidor é a do jogo', () => {
  const tabelas = migracoes.flatMap((m) => [...m.matchAll(/\$regras\$(\{.*\})\$regras\$/g)].map((x) => JSON.parse(x[1])));
  assert.deepEqual(tabelas.at(-1), JSON.parse(JSON.stringify(PD.regrasOnline())), 'aumente PD.ONLINE.versao e rode: npm run regras');
});

const URL_PG = process.env.PG_TESTE;
function sql(texto, banco) {
  const alvo = new URL(URL_PG);
  if (banco) alvo.pathname = `/${banco}`;
  const r = spawnSync('psql', [alvo.href, '-XqAt', '-v', 'ON_ERROR_STOP=1', '-f', '-'], { input: texto, encoding: 'utf8', maxBuffer: 1 << 28 });
  if (r.status) throw new Error(r.stderr);
  return r.stdout.trim();
}
const lit = (v) => (v === null || v === undefined ? 'null' : typeof v === 'object' ? `'${JSON.stringify(v).replaceAll("'", "''")}'::jsonb` : typeof v === 'string' ? `'${v.replaceAll("'", "''")}'` : String(v));
const BANCO = 'petdigital_teste';
const admin = (t) => sql(t, BANCO);
const ID = { ana: '00000000-0000-4000-8000-00000000000a', bia: '00000000-0000-4000-8000-00000000000b', caio: '00000000-0000-4000-8000-00000000000c' };
// Chama uma função como o app faria, na conta de alguém.
const rpc = (quem, nome, ...args) => JSON.parse(admin(`set role authenticated; set teste.conta = '${ID[quem]}'; select public.${nome}(${args.map(lit).join(', ')});`));

test('servidor', { skip: !URL_PG && 'sem PG_TESTE' }, async (t) => {
  sql(`drop database if exists ${BANCO};`);
  sql(`create database ${BANCO};`);
  admin(`do $$ begin create role anon; exception when duplicate_object then null; end $$;
    do $$ begin create role authenticated; exception when duplicate_object then null; end $$;
    create schema auth; create schema extensions; create extension pgcrypto schema extensions;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('teste.conta', true), '')::uuid $$;
    grant usage on schema auth to anon, authenticated;
    insert into auth.users values ${Object.values(ID).map((i) => `('${i}')`).join(', ')};`);
  for (const m of migracoes) admin(m);

  const T = Date.now();
  const pet = (id, extra) => PD.completar(Object.assign(PD.novoPet(T), { id, variante: 'comum', dex: ['ovo', id] }, extra));
  const salvar = (quem, p) => admin(`insert into public.salvamentos (conta, pet) values ('${ID[quem]}', ${lit(p)}) on conflict (conta) do update set pet = excluded.pet;`);
  const estado = (quem, p) => rpc(quem, 'online_estado', p?.correio.de || null, p?.correio.seq ?? 0);
  const receber = (quem, p) => { const e = estado(quem, p); return PD.abrirCorreio(p, e.perfil.id, e.correio, T); };
  const codigo = {};

  await t.test('as contas do servidor dão o mesmo resultado, sempre', () => {
    let semente = 7;
    const sorte = () => (semente = (semente * 48271) % 2147483647) / 2147483647;
    const ids = Object.keys(PD.CRIATURAS).filter((id) => !['ovo', 'bebe'].includes(PD.CRIATURAS[id].estagio));
    const um = (l) => l[Math.floor(sorte() * l.length)];
    const casos = [], fins = { vitoria: 0, derrota: 0 };
    for (let n = 0; n < 600; n++) {
      const a = um(ids), perto = ids.filter((id) => PD.CRIATURAS[id].estagio === PD.CRIATURAS[a].estagio), b = um(perto);
      const quase = () => Math.round((0.93 + sorte() * 0.26) * 100) / 100, perfil = () => ({ ataque: quase(), defesa: quase(), agilidade: quase(), tecnica: quase() });
      const lutador = (id) => { const poder = PD.CRIATURAS[id].base + Math.floor(sorte() * 60); return { id, nome: '', variante: 'comum', herdados: sorte() < 0.5 ? [um(ids), um(ids)].filter((x, i, l) => l.indexOf(x) === i) : [], poder, max: Math.round(50 + poder * 1.5), ...(sorte() < 0.7 && { perfil: perfil() }) }; };
      const eu = lutador(a), rival = lutador(b), jeito = { pausa: 0.3 + sorte() * 2, reflexo: sorte() * 0.7, erro: sorte() * 0.3 };
      const p = pet(a), luta = PD.batalhaOnline(p, { id: 'x', eu, rival }, sorte);
      const moedas = p.moedas;
      luta.eu.ia = Object.assign(PD.arena.novaIa(luta.eu), jeito);
      while (!luta.fim) PD.arena.passo(luta, PD.arena.pensar(luta, luta.eu, luta.rival, sorte));
      assert.equal(p.moedas, moedas, 'online, o prêmio é do servidor');
      fins[luta.fim]++;
      casos.push(`(${n}, ${lit(eu)}, ${lit(rival)}, ${lit({ t: luta.t, golpes: luta.registro })}, '${luta.fim}')`);
    }
    assert.ok(fins.vitoria > 100 && fins.derrota > 100, JSON.stringify(fins));
    assert.equal(admin(`select count(*) || ' ' || coalesce(min(n), -1) from (values ${casos.join(',')}) c (n, eu, ele, j, fim) where interno.conferir(eu, ele, j, 90) <> fim;`), '0 -1');
  });

  await t.test('golpe impossível, cedo demais, luta pela metade ou lixo valem derrota', () => {
    const q = { id: 'brasalto', poder: 9999, max: 9999, herdados: ['gotim'] }, fraco = { id: 'musgoto', poder: 1, max: 1, herdados: [] }, duro = { ...fraco, max: 9999 };
    const conferir = (j, ele = fraco, s = 90) => admin(`select interno.conferir(${lit(q)}, ${lit(ele)}, ${j}, ${s});`);
    const um = (...g) => ({ t: 60, golpes: [g] });
    assert.equal(conferir(lit(um(20, 0, 'rapido', 0))), 'vitoria');
    assert.equal(conferir(lit(um(20, 0, 'herdado-gotim', 1))), 'vitoria');
    for (const j of [um(20, 0, 'final', 0), um(20, 0, 'tecnica', 0), um(20, 0, 'herdado-ovo', 0), um(20, 0, 'herdado', 0), um(20, 0, 'herdado-nevim', 0), um(20, 0, 'x', 0), um(20, 1, 'queima', 0), um(80, 0, 'rapido', 0), um(20, 2, 'rapido', 0), um(-1, 0, 'rapido', 0), um(20, 0, 'rapido'), um(20), um(null, 0, null, 0), { t: 60, golpes: [] }, { t: 1e9, golpes: [] }, { t: 60 }, { golpes: [] }, { t: 'a', golpes: [] }, { t: 60, golpes: ['rapido'] }, [], {}]) assert.equal(conferir(lit(j)), 'derrota', JSON.stringify(j));
    assert.equal(conferir('null'), 'derrota');
    assert.equal(conferir(lit({ t: 1200, golpes: [[20, 0, 'rapido', 0]] }), fraco, 5), 'derrota', 'a luta durou mais que o relógio');
    const seguidos = (passo) => conferir(lit({ t: 5400, golpes: [0, 1, 2, 3].map((i) => [i * passo, 0, 'rapido', 0]) }), duro);
    assert.deepEqual([seguidos(60), seguidos(30)], ['vitoria', 'derrota'], 'mais depressa que a recarga não vale');
  });

  await t.test('o app não alcança as tabelas, e sem conta nada responde', () => {
    assert.throws(() => admin('set role authenticated; select * from interno.perfis;'), /permission denied/);
    assert.throws(() => admin('set role authenticated; select interno.enviar(null, null, null);'), /permission denied/);
    assert.throws(() => admin('set role anon; select public.online_estado(null, 0);'), /permission denied/);
    assert.throws(() => rpc('ana', 'ranking', 'semana'), /sem perfil/);
  });

  await t.test('perfil: nome conferido e código próprio', () => {
    assert.equal(estado('ana').perfil, null);
    for (const ruim of ['ab', 'nome comprido demais', '<b>oi</b>', '']) assert.equal(rpc('ana', 'online_perfil', ruim).ok, false);
    for (const q of Object.keys(ID)) assert.ok(rpc(q, 'online_perfil', q === 'ana' ? '  Ana   Lú ' : `${q}1`).ok);
    const e = estado('ana');
    assert.equal(e.perfil.apelido, 'Ana Lú');
    assert.match(e.perfil.codigo, /^[A-Z2-9]{6}$/);
    for (const q of Object.keys(ID)) codigo[q] = estado(q).perfil.codigo;
    assert.equal(new Set(Object.values(codigo)).size, 3);
  });

  await t.test('amizade: pedido, aceite, pedido cruzado e jogo salvo com lixo não derruba ninguém', () => {
    assert.equal(rpc('ana', 'amigo_pedir', 'ZZZZZ1').ok, false);
    assert.equal(rpc('ana', 'amigo_pedir', codigo.ana).ok, false);
    assert.ok(rpc('ana', 'amigo_pedir', ` ${codigo.bia.toLowerCase()} `).ok);
    assert.equal(rpc('ana', 'amigo_pedir', codigo.bia).ok, false);
    assert.equal(estado('bia').pedidos[0].apelido, 'Ana Lú');
    assert.equal(rpc('ana', 'amigo_responder', codigo.bia, true).ok, false, 'quem pediu não aceita por si');
    assert.ok(rpc('bia', 'amigo_responder', codigo.ana, true).ok);
    assert.ok(rpc('ana', 'amigo_pedir', codigo.caio).ok);
    assert.ok(rpc('caio', 'amigo_pedir', codigo.ana).ok, 'os dois pediram: já são amigos');
    assert.equal(estado('ana').amigos.length, 2);
    for (const p of [{}, { id: 5 }, { id: 'raiozil', poder: 'x', heranca: { a: 1 }, dex: 'x', cor: [1], herdados: 'x', geracao: 1e300, variante: ['x'] }, { id: 'raiozil', poder: 1e9, heranca: 1e9, dex: ['raiozil', 'raiozil', 'falso', 3], herdados: ['falso', 'ovo', 'gotim', 'gotim', 'nevim', 'zapim'] }]) {
      salvar('bia', p);
      assert.ok(estado('ana').ok);
    }
    const [bia] = estado('ana').amigos.filter((a) => a.codigo === codigo.bia);
    assert.equal(bia.pet.poder, 47 + 60 + 40, 'o poder para no que a espécie alcança');
    assert.deepEqual([bia.pet.herdados, bia.formas], [['gotim', 'nevim'], 1]);
    assert.deepEqual(bia.pet.perfil, PD.NEUTRO, 'sem atributos, equilibrado');
    const treinado = pet('raiozil', { poder: 60, atributos: { forca: 40, defesa: 0, agilidade: 13, mente: 7 } });
    salvar('bia', treinado);
    assert.deepEqual(estado('ana').amigos.find((a) => a.codigo === codigo.bia).pet.perfil, PD.atributosDeLuta(treinado));
  });

  // "vence" escolhe quem fica parado. O relógio do servidor é adiantado, porque aqui a luta não leva tempo.
  function lutar(quem, p, amigo, vence, igual = false) {
    const r = rpc(quem, 'luta_abrir', PD.ONLINE.versao, amigo ?? null, igual);
    assert.ok(r.ok, r.msg);
    const b = PD.batalhaOnline(p, r);
    if (vence) Object.assign(b.rival, { golpes: [] });
    b.eu.ia = Object.assign(PD.arena.novaIa(b.eu), { pausa: 0.5 });
    while (!b.fim) PD.arena.passo(b, vence ? PD.arena.pensar(b, b.eu, b.rival, Math.random) : {});
    admin(`update interno.lutas set aberta_em = aberta_em - interval '2 minutes' where id = '${r.id}';`);
    return { r, b, luta: { t: b.t, golpes: b.registro }, f: rpc(quem, 'luta_fechar', r.id, { t: b.t, golpes: b.registro }) };
  }

  await t.test('batalha com amigo: prêmio só na primeira vitória do dia, e o amigo fica sabendo', () => {
    const ana = pet('raiozil', { poder: 60, energia: 5 }), bia = pet('raiozil', { apelido: 'Zé', poder: 0 });
    salvar('ana', ana); salvar('bia', bia);
    assert.equal(rpc('ana', 'luta_abrir', 99, codigo.bia, false).ok, false, 'app com outras regras não luta');
    const moedas = ana.moedas, um = lutar('ana', ana, codigo.bia, 1);
    assert.deepEqual([um.b.fim, um.f.fim, um.f.vale, um.r.quem, um.r.rival.nome], ['vitoria', 'vitoria', true, 'bia1', 'Zé']);
    assert.equal(rpc('ana', 'luta_fechar', um.r.id, []).fim, 'vitoria', 'fechar de novo devolve o mesmo');
    const dois = lutar('ana', ana, codigo.bia, 1);
    assert.deepEqual([dois.f.fim, dois.f.vale], ['vitoria', false]);
    receber('ana', ana);
    assert.equal(ana.moedas, moedas + PD.ONLINE.premioAmigo);
    assert.deepEqual(receber('ana', ana), [], 'a mesma carta não vale duas vezes');
    assert.equal(estado('ana').perfil.vitorias, 1);
    assert.equal(estado('ana').amigos.find((a) => a.codigo === codigo.bia).venceuHoje, true);
    assert.deepEqual(receber('bia', bia).map((c) => [c.tipo, c.quem, c.venceu]), [['desafio', 'Ana Lú', false]]);
    const igual = rpc('ana', 'luta_abrir', PD.ONLINE.versao, codigo.bia, true);
    assert.equal(igual.eu.poder, igual.rival.poder);
    admin(`update interno.lutas set aberta_em = now() - interval '1 hour' where id = '${igual.id}';`);
    assert.equal(rpc('ana', 'luta_fechar', igual.id, um.luta).fim, 'derrota', 'fora do prazo');
    assert.equal(rpc('bia', 'luta_fechar', um.r.id, []).ok, false, 'a luta é de quem abriu');
    salvar('caio', pet('ovo'));
    assert.equal(rpc('ana', 'luta_abrir', PD.ONLINE.versao, codigo.caio, false).ok, false, 'ovo não luta');
  });

  await t.test('torneio: três lutas por dia, rival de verdade quando há, prêmio e troféu na virada', () => {
    const ana = pet('raiozil', { poder: 60, energia: 5 }), bia = pet('gelurso', { poder: 50, energia: 5 });
    salvar('ana', ana); salvar('bia', bia);
    receber('ana', ana);
    const um = lutar('ana', ana, null, 1);
    assert.equal(um.r.quem, null, 'sem ninguém inscrito, vem um selvagem');
    assert.equal(PD.CRIATURAS[um.r.rival.id].estagio, 'campeao');
    assert.equal(lutar('bia', bia, null, 0).r.quem, 'Ana Lú');
    assert.equal(lutar('ana', ana, null, 1).r.quem, 'bia1');
    const tres = rpc('ana', 'luta_abrir', PD.ONLINE.versao, null, false); // aberta e abandonada
    assert.equal(tres.quem, null, 'não repete quem acabou de enfrentar');
    assert.equal(estado('ana').torneio.restam, 0);
    assert.equal(rpc('ana', 'luta_abrir', PD.ONLINE.versao, null, false).ok, false);
    assert.deepEqual([estado('ana').torneio.pontos, estado('ana').torneio.lugar, estado('ana').torneio.gente], [6, 1, 2]);
    assert.deepEqual(rpc('caio', 'ranking', 'semana').linhas.map((l) => [l.lugar, l.apelido, l.valor, l.eu, l.pet.id]), [[1, 'Ana Lú', 6, false, 'raiozil'], [2, 'bia1', 1, false, 'gelurso']]);
    assert.ok(rpc('caio', 'ranking', 'vitorias').linhas.length >= 1);
    // Vira a semana, com três pessoas no pódio.
    admin(`insert into interno.torneios (semana, conta, pontos) values (interno.semana(), '${ID.caio}', 50); update interno.torneios set semana = semana - 7, pontos = pontos + 20 where conta = '${ID.ana}'; update interno.torneios set semana = semana - 7 where conta <> '${ID.ana}';`);
    const antes = ana.moedas, [carta] = receber('ana', ana);
    assert.deepEqual([carta.tipo, carta.ranque, carta.lugar, ana.moedas - antes, ana.feitos.trofeus], ['torneio', 'ouro', 2, 100 + 60, 1]);
    assert.deepEqual(receber('ana', ana), []);
    const caio = pet('raiozil');
    assert.deepEqual(receber('caio', caio).map((c) => [c.ranque, c.lugar, c.ovo]), [['diamante', 1, 'raro']]);
    assert.equal(caio.ninho.raro, 1);
    assert.equal(estado('bia').amigos[0].trofeus.length, 1);
    assert.equal(estado('ana').torneio.pontos, 0, 'a semana nova começa do zero');
  });

  await t.test('trocas: vai e volta sem perder nem dobrar nada', () => {
    let n = 0;
    const id = () => `10000000-0000-4000-8000-${String(++n).padStart(12, '0')}`;
    const ana = pet('raiozil', { mochila: { bola: 2 }, ninho: { fogo: 1 } }), bia = pet('gelurso', { mochila: { prisma: 1 }, equipe: [] });
    ana.equipe = [{ ...PD.novoPet(T), id: 'solarion', apelido: 'Sol', totalVitorias: 9, poder: 30, guardadoEm: T }].map((g) => Object.fromEntries(Object.entries(g).filter(([k]) => !PD.DO_JOGADOR.has(k))));
    receber('ana', ana); receber('bia', bia);
    const oferecer = (qual, presente) => { const r = PD.prepararEnvio(ana, ID.ana, qual, { id: id(), acao: 'oferecer', amigo: codigo.bia, presente }); assert.ok(r.ok, r.msg); return r.envio; };
    const mandar = (e) => rpc('ana', 'troca_oferecer', e.id, e.amigo, e.pacote, e.presente);

    // Presente
    const bola = oferecer({ tipo: 'item', id: 'bola' }, true);
    assert.equal(ana.mochila.bola, 1);
    assert.ok(mandar(bola).ok); assert.ok(mandar(bola).ok, 'repetir o envio não cria outra troca');
    PD.fimDoEnvio(ana, bola.id, true, T);
    assert.equal(estado('bia').trocas.length, 1);
    assert.equal(rpc('caio', 'troca_responder', bola.id, null).ok, false);
    assert.ok(rpc('bia', 'troca_responder', bola.id, null).ok); assert.ok(rpc('bia', 'troca_responder', bola.id, null).ok);
    receber('bia', bia);
    assert.equal(bia.mochila.bola, 1);

    // Troca de pet por item
    const sol = oferecer({ tipo: 'pet', i: 0 }, false);
    assert.deepEqual([ana.equipe.length, ana.total.vitorias], [0, 9]);
    assert.ok(mandar(sol).ok); PD.fimDoEnvio(ana, sol.id, true, T);
    assert.equal(rpc('ana', 'troca_fechar', sol.id, true).ok, false, 'falta a resposta');
    const volta = PD.prepararEnvio(bia, ID.bia, { tipo: 'item', id: 'prisma' }, { id: sol.id, acao: 'responder' }).envio;
    assert.ok(rpc('bia', 'troca_responder', sol.id, volta.pacote).ok); assert.ok(rpc('bia', 'troca_responder', sol.id, volta.pacote).ok);
    PD.fimDoEnvio(bia, sol.id, true, T);
    assert.equal(rpc('bia', 'troca_fechar', sol.id, true).ok, false, 'só quem ofereceu fecha');
    assert.ok(rpc('ana', 'troca_fechar', sol.id, true).ok); assert.ok(rpc('ana', 'troca_fechar', sol.id, true).ok);
    assert.equal(rpc('ana', 'troca_fechar', sol.id, false).ok, false);
    receber('ana', ana); receber('bia', bia);
    assert.deepEqual([ana.mochila.prisma, bia.equipe[0].apelido, bia.equipe[0].poder, bia.equipe[0].totalVitorias, bia.total.vitorias, bia.dex.includes('solarion')], [1, 'Sol', 30, 9, -9, true]);

    // Recusa devolve, e desfazer a amizade também
    const ovo = oferecer({ tipo: 'ovo', id: 'fogo' }, false);
    mandar(ovo); PD.fimDoEnvio(ana, ovo.id, true, T);
    assert.ok(rpc('bia', 'troca_fechar', ovo.id, false).ok);
    receber('ana', ana);
    assert.equal(ana.ninho.fogo, 1);
    const outra = oferecer({ tipo: 'item', id: 'prisma' }, false);
    mandar(outra); PD.fimDoEnvio(ana, outra.id, true, T);
    assert.equal(rpc('ana', 'online_sair').ok, false, 'com troca aberta não sai');
    assert.ok(rpc('bia', 'amigo_remover', codigo.ana).ok);
    receber('ana', ana);
    assert.equal(ana.mochila.prisma, 1);

    // Recusado pelo servidor: volta na hora
    const nada = oferecer({ tipo: 'item', id: 'bola' }, true);
    assert.equal(mandar(nada).ok, false);
    PD.fimDoEnvio(ana, nada.id, false, T);
    assert.equal(ana.mochila.bola, 1);
    for (const k of [null, [5], { tipo: 'item', id: 'ouro' }, { tipo: 'pet' }, { tipo: 'pet', pet: { id: 'x' } }, { tipo: 'pet', pet: { id: 'gotim', lixo: 'x'.repeat(9000) } }]) assert.equal(rpc('ana', 'troca_oferecer', id(), codigo.caio, k, true).ok, false);
  });

  await t.test('excluir a conta devolve a troca do outro e apaga o resto', () => {
    const ana = pet('raiozil', { mochila: { elixir: 1 } });
    receber('ana', ana);
    const { envio } = PD.prepararEnvio(ana, ID.ana, { tipo: 'item', id: 'elixir' }, { id: '20000000-0000-4000-8000-000000000001', acao: 'oferecer', amigo: codigo.caio, presente: false });
    assert.ok(rpc('ana', 'troca_oferecer', envio.id, envio.amigo, envio.pacote, false).ok);
    admin(`set role authenticated; set teste.conta = '${ID.caio}'; select public.excluir_conta();`);
    receber('ana', ana);
    assert.equal(ana.mochila.elixir, 1);
    assert.equal(estado('ana').amigos.length, 0);
    assert.equal(admin(`select count(*) from interno.trofeus where conta = '${ID.caio}'`), '0');
    assert.ok(rpc('ana', 'online_sair').ok);
    assert.equal(estado('ana').perfil, null);
    assert.ok(rpc('ana', 'online_perfil', 'Ana').ok, 'refazer o perfil começa outro correio');
    assert.deepEqual(receber('ana', ana), []);
  });
});
