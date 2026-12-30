// Equipe: pets guardados, fusão, filhotes e expedições. Sem nada de tela, como engine.js.
// O pet ativo continua sendo o próprio jogo salvo; os outros esperam em "equipe", só com o que é deles.
(function (PD) {
  const HORA = 3600000, E = PD.EQUIPE;
  const DO_JOGADOR = new Set([...Object.keys(PD.posses()), 'dex', 'velocidade', 'versao']);
  const separar = (p, doJogador) => Object.fromEntries(Object.entries(p).filter(([k]) => DO_JOGADOR.has(k) === doJogador));
  const nao = (msg) => ({ ok: false, msg });
  const sim = (msg, extra) => ({ ok: true, msg, ...extra });
  const forma = (p) => PD.CRIATURAS[p.id];
  const ESTAGIOS = Object.keys(PD.ESTAGIOS);
  const chegouA = (p, estagio) => ESTAGIOS.indexOf(forma(p).estagio) >= ESTAGIOS.indexOf(estagio);
  const espera = (g) => (g.viagem ? nao(`${PD.nomeDe(g)} está em expedição.`) : sim());

  // ---------- guardar e trocar ----------
  // Guardado, o tempo não passa: não sente fome, não adoece, não evolui e não vai embora. Só descansa.
  const guardar = (p, agora) => ({ ...separar(p, false), guardadoEm: agora });
  function voltar(dono, g, agora) {
    const { guardadoEm, viagem, ...bicho } = g;
    const min = Math.max(0, (agora - guardadoEm) / 60000) * dono.velocidade;
    return {
      ...separar(dono, true), ...bicho,
      energia: Math.min(PD.MAX_ENERGIA, bicho.energia + Math.floor(min / PD.REGRAS.energia)),
      recupera: Math.max(0, bicho.recupera - Math.floor(min)),
      docesSeguidos: Math.max(0, bicho.docesSeguidos - Math.floor(min / 60)),
      acordadoAte: 0, relogio: agora, visto: agora,
    };
  }
  // Doente não pode ser guardado: a doença ficaria parada no tempo.
  const podeGuardar = (p) => (p.doente ? nao(`${PD.nomeDe(p)} está doente. Dê remédio primeiro.`) : sim());

  function trocarPet(p, i, agora) {
    const g = p.equipe[i];
    for (const pode of [podeGuardar(p), espera(g)]) if (!pode.ok) return pode;
    const pet = voltar(p, g, agora);
    pet.equipe = p.equipe.map((q, k) => (k === i ? guardar(p, agora) : q));
    return sim(g.id === 'ovo' ? 'O ovo está com você.' : `${PD.nomeDe(g)} está com você!`, { pet });
  }

  const temVaga = (p) => p.equipe.length < E.vagas;
  function podeAbrirOvo(p) {
    if (p.id === 'ovo') return nao('Já tem um ovo chocando.');
    if (!temVaga(p)) return nao('A equipe está cheia.');
    return podeGuardar(p);
  }
  // Guarda o pet ativo e começa outro ovo. É uma família nova: geração 1 e sem herança.
  function chocarOutro(p, ovo, agora, rng) {
    const pode = podeAbrirOvo(p);
    if (!pode.ok) return pode;
    if (ovo !== 'comum' && !p.ninho[ovo]) return nao('Você não tem esse ovo.');
    const pet = PD.novoPet(agora, { ...p, geracao: 0, heranca: 0 }, rng, ovo);
    if (ovo !== 'comum' && !--pet.ninho[ovo]) delete pet.ninho[ovo];
    pet.equipe.push(guardar(p, agora));
    return sim(`${PD.nomeDe(p)} foi descansar. Um ovo novo chegou!`, { pet });
  }

  // ---------- fusão ----------
  const formaDaFusao = (a, b) => Object.keys(PD.FUSOES).find((id) => PD.FUSOES[id].some((par) => par.includes(forma(a).elemento) && par.includes(forma(b).elemento) && forma(a).elemento !== forma(b).elemento));
  const fundivel = (p) => ['supremo', 'lendario'].includes(forma(p).estagio);
  function podeFundir(p, g) {
    for (const q of [p, g]) if (!fundivel(q)) return nao(`${PD.nomeDe(q)} precisa ser Supremo ou Lendário.`);
    if (!formaDaFusao(p, g)) return nao('Precisam ser de elementos diferentes.');
    return p.doente ? podeGuardar(p) : espera(g);
  }
  // A variante mais rara das duas prevalece.
  const maisRara = (...variantes) => variantes.filter((v) => v !== 'comum').sort((a, b) => PD.VARIANTES[a].chance - PD.VARIANTES[b].chance)[0] ?? 'comum';
  const poderDaFusao = (p, g) => Math.min(PD.ESTAGIOS.fusao.tetoPoder, Math.max(p.poder, g.poder) + Math.floor(Math.min(p.poder, g.poder) / 3));

  function fundir(p, i, agora) {
    const g = p.equipe[i], pode = podeFundir(p, g);
    if (!pode.ok) return pode;
    const id = formaDaFusao(p, g), pet = structuredClone(p), somar = (k) => p[k] + g[k];
    pet.equipe.splice(i, 1);
    for (const q of [g, p]) PD.lembrar(pet, q, 'fusão', agora);
    Object.assign(pet, {
      id, variante: maisRara(p.variante, g.variante), cor: null, herdados: [p.id, g.id], pais: [PD.nomeDe(p), PD.nomeDe(g)], apelido: '', meta: '',
      poder: poderDaFusao(p, g), atributos: PD.distribuir(poderDaFusao(p, g), Object.fromEntries(Object.keys(PD.ATRIBUTOS).map((a) => [a, p.atributos[a] + g.atributos[a]]))), amizade: Math.max(p.amizade, g.amizade),
      heranca: Math.max(p.heranca, g.heranca), geracao: Math.max(p.geracao, g.geracao),
      totalVitorias: somar('totalVitorias'), totalBatalhas: somar('totalBatalhas'), treinos: somar('treinos'), nascidoEm: agora,
      idade: 0, erros: 0, vitorias: 0, carne: 0, doce: 0, recupera: 0, descansaAte: 0,
      fome: PD.MAX, animo: PD.MAX, energia: PD.MAX_ENERGIA, cFome: 0, cAnimo: 0, minFome: 0, minTriste: 0,
    });
    pet.feitos.fusoes++;
    PD.anotarForma(pet);
    return sim(`${PD.nomeDe(p)} e ${PD.nomeDe(g)} viraram ${PD.CRIATURAS[id].nome}!`, { pet });
  }

  // ---------- filhotes ----------
  const IDENTIDADE = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
  // Pinta com a cor do elemento, mantendo claro e escuro.
  function tintaDoElemento(elemento) {
    const hex = PD.ELEMENTOS[elemento].cor;
    return [1, 3, 5].flatMap((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return [0.5 * c, 0.3 * c, 0.5 * c, 0]; });
  }
  // A cor que cada um passa adiante: a que herdou, a da variante ou a do elemento.
  const corDoPai = (p) => p.cor ?? (p.variante === 'comum' ? tintaDoElemento(forma(p).elemento) : PD.corDe(p.variante));
  function misturarCores(a, b) {
    const [x, y] = [corDoPai(a), corDoPai(b)];
    // As partes quentes do desenho puxam a cor de um e as frias, a do outro.
    const deX = [1, 0.5, 0, 0.5];
    const m = IDENTIDADE.map((v, k) => v * 0.3 + (x[k] * deX[k % 4] + y[k] * (1 - deX[k % 4])) * 0.8);
    // Misturar apaga as cores, então elas são reavivadas em volta do cinza de cada coluna. Os limites
    // impedem que clareiem ou se acumulem a cada geração.
    const cinza = [0, 1, 2, 3].map((c) => 0.3 * m[c] + 0.59 * m[c + 4] + 0.11 * m[c + 8]);
    const luz = Math.min(1, 1 / (cinza[0] + cinza[1] + cinza[2]));
    const vivo = Math.min(1.8, 0.95 / Math.max(...m.map((v, k) => (k % 4 < 3 ? Math.abs(v - cinza[k % 4]) : 0))));
    return m.map((v, k) => Math.round((cinza[k % 4] + (v - cinza[k % 4]) * vivo) * luz * 100) / 100);
  }
  const bebeDo = (elemento) => Object.keys(PD.CRIATURAS).find((id) => PD.CRIATURAS[id].estagio === 'bebe' && PD.CRIATURAS[id].elemento === elemento);

  function podeTerFilhote(p, g, agora) {
    if (!temVaga(p)) return nao('A equipe está cheia: o ovo precisa de um lugar.');
    for (const q of [p, g]) {
      if (!chegouA(q, 'campeao')) return nao(`${PD.nomeDe(q)} precisa ser Campeão ou mais.`);
      if (q.descansaAte > agora) return nao(`${PD.nomeDe(q)} teve um filhote há pouco e está de descanso.`);
    }
    return p.doente ? podeGuardar(p) : espera(g);
  }
  const herancaDoFilhote = (a, b) => Math.floor((PD.herancaDe(a) + PD.herancaDe(b)) / 4);

  // Os pais ficam. O ovo vai para a equipe e só começa a chocar quando for o ativo.
  function terFilhote(p, i, agora, rng = Math.random) {
    const g = p.equipe[i], pode = podeTerFilhote(p, g, agora);
    if (!pode.ok) return pode;
    const ovo = PD.novoPet(agora, { ...p, geracao: Math.max(p.geracao, g.geracao) }, rng, 'familia'); // a geração sobe 1
    const raras = [p, g].map((q) => q.variante).filter((v) => v !== 'comum');
    if (raras.length && rng() < E.passaVariante) ovo.variante = raras[Math.floor(rng() * raras.length)];
    const sorte = rng();
    if (sorte < E.puxaBebe * 2) ovo.bebe = bebeDo(forma(sorte < E.puxaBebe ? p : g).elemento);
    const golpe = (q) => (q.herdados.length && rng() < E.passaHerdado ? q.herdados[Math.floor(rng() * q.herdados.length)] : q.id);
    Object.assign(ovo, { cor: misturarCores(p, g), herdados: [...new Set([golpe(p), golpe(g)])], pais: [PD.nomeDe(p), PD.nomeDe(g)], heranca: herancaDoFilhote(p, g) });
    p.descansaAte = g.descansaAte = agora + E.descansoFilhote * HORA / p.velocidade;
    p.equipe.push(guardar(ovo, agora));
    p.feitos.filhotes++;
    return sim(`${PD.nomeDe(p)} e ${PD.nomeDe(g)} têm um ovo!`);
  }

  // ---------- expedições ----------
  const viajando = (p) => p.equipe.filter((g) => g.viagem).length;
  function podeViajar(p, g) {
    if (!chegouA(g, 'novato')) return nao('Só a partir de Novato.');
    if (g.viagem) return espera(g);
    if (viajando(p) >= E.viagens) return nao(`Só ${E.viagens} expedições por vez.`);
    return sim();
  }
  // Os destinos são as regiões abertas na Aventura, desde que o pet aguente o primeiro rival de lá.
  function podeIrPara(p, g, regiao) {
    const r = PD.regiao(p, regiao);
    if (!r.aberta) return nao('Região ainda fechada na Aventura.');
    if (PD.poderTotal(g) < r.poder[0]) return nao(`Pede poder ${r.poder[0]}.`);
    return sim();
  }
  const temBonus = (g, regiao) => PD.ELEMENTOS[forma(g).elemento].vence === PD.REGIOES[regiao].elemento;
  const moedasDaViagem = (g, regiao, duracao) => Math.round(PD.REGIOES[regiao].moedas * PD.EXPEDICOES[duracao].moedas * (temBonus(g, regiao) ? E.bonusElemento : 1));

  function enviar(p, i, regiao, duracao, agora) {
    const g = p.equipe[i];
    for (const pode of [podeViajar(p, g), podeIrPara(p, g, regiao)]) if (!pode.ok) return pode;
    g.viagem = { regiao, duracao, volta: agora + PD.EXPEDICOES[duracao].horas * HORA / p.velocidade };
    return sim(`${PD.nomeDe(g)} partiu em expedição!`);
  }
  const jaVoltou = (g, agora) => !!g.viagem && g.viagem.volta <= agora;
  function recolher(p, i, agora, rng = Math.random) {
    const g = p.equipe[i];
    if (!jaVoltou(g, agora)) return nao('Ainda está na expedição.');
    const { regiao, duracao } = g.viagem, d = PD.EXPEDICOES[duracao], moedas = moedasDaViagem(g, regiao, duracao), itens = [];
    for (let n = Math.floor(d.itens) + (rng() < d.itens % 1 ? 1 : 0); n > 0; n--) itens.push(PD.ACHADOS[Math.floor(rng() * PD.ACHADOS.length)]);
    const ovo = rng() < d.ovo ? PD.REGIOES[regiao].elemento : null;
    p.moedas += moedas;
    for (const id of itens) p.mochila[id] = (p.mochila[id] ?? 0) + 1;
    if (ovo) p.ninho[ovo] = (p.ninho[ovo] ?? 0) + 1;
    p.feitos.viagens++;
    delete g.viagem;
    return sim(`${PD.nomeDe(g)} voltou com ${[`${moedas} moedas`, ...itens.map((id) => PD.ITENS[id].nome), ...(ovo ? [`um ${PD.OVOS[ovo].nome}`] : [])].join(', ')}!`, { moedas, itens, ovo });
  }
  function chamarDeVolta(p, i) {
    delete p.equipe[i].viagem;
    return sim(`${PD.nomeDe(p.equipe[i])} voltou de mãos vazias.`);
  }

  Object.assign(PD, {
    DO_JOGADOR, trocarPet, podeAbrirOvo, chocarOutro, temVaga, formaDaFusao, podeFundir, poderDaFusao, fundir, podeTerFilhote, terFilhote, herancaDoFilhote, misturarCores,
    podeViajar, podeIrPara, temBonus, moedasDaViagem, enviar, jaVoltou, recolher, chamarDeVolta, viajando,
  });
})((globalThis.PD ??= {}));
