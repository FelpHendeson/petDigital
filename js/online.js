// Amigos, batalhas, trocas, torneio e passos. Sem nada de tela, como engine.js e equipe.js.
// Quem decide é o servidor (supabase/migrations): ele guarda os pedidos, escolhe os rivais das lutas e refaz
// as contas do resultado. Tudo o que ele entrega chega pelo correio, em ordem e uma vez só.
(function (PD) {
  // Aumente "versao" e rode "npm run regras" ao mudar qualquer número que vale na batalha: o servidor precisa da mesma tabela.
  PD.ONLINE = {
    versao: 3,
    turnos: 1, // só dimensiona os sorteios que o servidor guarda com a luta. Hoje nenhuma conta depende deles
    prazo: 30, // minutos para terminar uma luta aberta
    premioAmigo: 20, // moedas pela primeira vitória do dia contra cada amigo
    amigos: 50, trocas: 3, // limites por pessoa
  };
  PD.TORNEIO = {
    lutasDia: 3, vitoria: 3, derrota: 1, // pontos
    faixa: 0.35, // o rival de verdade tem poder até 35% acima ou abaixo do seu
    podio: [100, 60, 30], minPodio: 3, // moedas a mais para os três primeiros, se houver gente bastante
    ranques: {
      bronze: { nome: 'Bronze', pontos: 1, moedas: 20, cor: '#b87440' },
      prata: { nome: 'Prata', pontos: 12, moedas: 50, cor: '#a9b4c6' },
      ouro: { nome: 'Ouro', pontos: 24, moedas: 100, cor: '#f2b705' },
      platina: { nome: 'Platina', pontos: 36, moedas: 160, cor: '#4fb8a8' },
      diamante: { nome: 'Diamante', pontos: 48, moedas: 250, ovo: 'raro', cor: '#5a8df0' },
    },
  };
  PD.PASSOS = { porEnergia: 500, guarda: 10 }; // passos que valem 1 de energia; quantas energias cabem na reserva

  const nao = (msg) => ({ ok: false, msg });
  const sim = (msg, extra) => ({ ok: true, msg, ...extra });
  const ESTAGIOS = Object.keys(PD.ESTAGIOS);

  // O que o servidor precisa saber das regras. Vai para a tabela interno.regras.
  PD.regrasOnline = () => ({
    ...PD.ONLINE, torneio: PD.TORNEIO, batalha: PD.BATALHA, herancaMax: PD.REGRAS.herancaMax,
    tetos: ESTAGIOS.map((e) => PD.ESTAGIOS[e].tetoPoder ?? 0),
    criaturas: Object.fromEntries(Object.entries(PD.CRIATURAS).map(([id, c]) => [id, [ESTAGIOS.indexOf(c.estagio), c.elemento, c.tipo, c.base]])),
    elementos: Object.fromEntries(Object.entries(PD.ELEMENTOS).map(([id, e]) => [id, [e.vence, e.efeito ?? '']])),
    tipos: Object.fromEntries(Object.entries(PD.TIPOS).map(([id, t]) => [id, t.vence])),
    // golpe: [recarga em segundos, força, estágio a partir do qual existe, segundos até a primeira vez]
    golpes: Object.fromEntries(PD.ataques('gotim', ['fagulim']).map((a) => [a.de ? 'herdado' : a.id, [a.recarga, a.mult, a.falta ? ESTAGIOS.findIndex((e) => PD.ESTAGIOS[e].nome === a.falta) : 0, a.inicio]])),
    variantes: Object.keys(PD.VARIANTES), ovos: Object.keys(PD.OVOS), itens: Object.keys(PD.ITENS),
  });

  // ---------- batalha ----------
  // O servidor manda os dois lutadores. A luta acontece aqui, em tempo real, e volta para lá a lista do que acertou
  // quem e quando: ele refaz as contas de dano e recusa golpe que não existe ou que saiu antes da recarga.
  function batalhaOnline(p, r, rng = Math.random) {
    p.energia--;
    const lado = (q) => ({ id: q.id, nome: q.nome, variante: PD.tinta(limparRetrato(q)), herdados: q.herdados, poder: q.poder, hp: q.max, max: q.max, queima: 0, escudo: false, fraco: 0, preso: false, perfil: { ...PD.NEUTRO, ...q.perfil } });
    return PD.arena.entrar({ online: r.id, torneio: !r.amigo, quem: r.quem, eu: lado(r.eu), rival: lado(r.rival), aliado: null, fim: null }, rng);
  }
  // Só depois de o servidor confirmar. As moedas vêm pelo correio.
  function fimOnline(p, venceu) {
    p.totalBatalhas++;
    if (venceu) { p.totalVitorias++; p.vitorias++; }
    p.animo = Math.max(0, Math.min(PD.MAX, p.animo + (venceu ? 1 : -1)));
    if (venceu) PD.afeto(p, PD.AMIZADE.vitoria);
    return venceu ? PD.buscarPista(p) : null;
  }

  // ---------- o que vem de outra pessoa ----------
  // Nada que chega de fora é usado como veio: só passam valores que o próprio jogo poderia criar.
  const numero = (v, min, max, padrao = min) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : padrao);
  const tem = (tabela, id) => typeof id === 'string' && Object.hasOwn(tabela, id);
  const texto = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
  const cor = (v) => (Array.isArray(v) && v.length === 12 && v.every((n) => typeof n === 'number' && Number.isFinite(n)) ? v.map((n) => numero(n, -255, 255)) : null);
  const especies = (v) => (Array.isArray(v) ? [...new Set(v.filter((id) => tem(PD.CRIATURAS, id) && id !== 'ovo'))].slice(0, 2) : []);
  const mutacao = (q) => (tem(PD.ESSENCIAS, q.mutacao) && !['ovo', 'bebe'].includes(PD.CRIATURAS[q.id].estagio) && PD.CRIATURAS[q.id].elemento !== q.mutacao ? q.mutacao : '');
  function limparRetrato(q) {
    if (!q || !tem(PD.CRIATURAS, q.id)) return null;
    return { id: q.id, mutacao: mutacao(q), apelido: texto(q.nome, 12), ovo: tem(PD.OVOS, q.ovo) ? q.ovo : 'comum', variante: tem(PD.VARIANTES, q.variante) ? q.variante : 'comum', cor: cor(q.cor), poder: numero(q.poder, 0, 999), geracao: numero(q.geracao, 1, 9999) };
  }
  const TETOS = { energia: () => PD.MAX_ENERGIA, fome: () => PD.MAX, animo: () => PD.MAX, coco: () => PD.MAX, heranca: () => PD.REGRAS.herancaMax, calor: () => PD.REGRAS.calorMax, amizade: () => PD.AMIZADE.max, mimos: () => PD.AMIZADE.mimos, poder: (q) => PD.ESTAGIOS[PD.CRIATURAS[q.id].estagio].tetoPoder ?? 0 };
  function limparPet(q, agora) {
    if (!q || !tem(PD.CRIATURAS, q.id)) return null;
    const limpo = { id: q.id };
    for (const [k, v] of Object.entries(PD.novoPet(agora))) {
      if (PD.DO_JOGADOR.has(k) || k === 'id') continue;
      if (typeof v === 'number') limpo[k] = numero(q[k], 0, TETOS[k]?.(q) ?? 1e6, v);
      else if (typeof v === 'boolean') limpo[k] = q[k] === true;
    }
    limpo.poder = Math.floor(limpo.poder);
    // Pet mandado por versão antiga vem sem estes: "completar" estima, como na atualização do jogo.
    if (typeof q.amizade !== 'number') delete limpo.amizade;
    limpo.atributos = Object.fromEntries(Object.keys(PD.ATRIBUTOS).map((a) => [a, Math.floor(numero(q.atributos?.[a], 0, 999))]));
    return PD.completar(Object.assign(limpo, {
      mutacao: mutacao(q),       ovo: tem(PD.OVOS, q.ovo) ? q.ovo : 'comum', variante: tem(PD.VARIANTES, q.variante) ? q.variante : 'comum',
      bebe: PD.CRIATURAS[q.bebe]?.estagio === 'bebe' ? q.bebe : 'gotim', apelido: texto(q.apelido, 12), cor: cor(q.cor), herdados: especies(q.herdados),
      pais: Array.isArray(q.pais) && q.pais.length === 2 ? q.pais.map((n) => texto(n, 12)) : null, geracao: numero(q.geracao, 1, 9999),
      nascidoEm: numero(q.nascidoEm, 0, agora, agora), descansaAte: numero(q.descansaAte, 0, agora + PD.EQUIPE.descansoFilhote * 3600000),
      ...(q.ovo === 'familia' && !(Array.isArray(q.pais) && q.pais.length === 2) && { pais: ['alguém', 'alguém'] }),
      relogio: agora, visto: agora, acordadoAte: 0, doente: false, sabe: false, minDoente: 0, minFatal: 0,
    }));
  }

  // ---------- trocas ----------
  // Um pacote é { tipo: 'item' | 'ovo', id } ou { tipo: 'pet', pet }.
  function limparPacote(k, agora) {
    if (k?.tipo === 'item' && tem(PD.ITENS, k.id)) return { tipo: 'item', id: k.id };
    if (k?.tipo === 'ovo' && tem(PD.OVOS, k.id)) return { tipo: 'ovo', id: k.id };
    const pet = k?.tipo === 'pet' && limparPet(k.pet, agora);
    return pet ? { tipo: 'pet', pet } : null;
  }
  const contas = (p, g, sinal) => { p.total.vitorias += sinal * g.totalVitorias; p.total.treinos += sinal * g.treinos; };
  // Tira do jogo o que vai ser enviado. "qual" é { tipo, id } ou { tipo: 'pet', i }.
  function embrulhar(p, qual) {
    if (qual.tipo === 'pet') {
      const g = p.equipe[qual.i];
      if (!g) return nao('Esse pet não está no Time.');
      if (g.viagem) return nao(`${PD.nomeDe(g)} está em expedição.`);
      p.equipe.splice(qual.i, 1);
      contas(p, g, 1); // as conquistas são de quem criou: não vão embora com o pet, nem vêm com o dos outros
      return sim('', { pacote: { tipo: 'pet', pet: g } });
    }
    const onde = qual.tipo === 'ovo' ? p.ninho : p.mochila;
    if (!onde[qual.id]) return nao('Você não tem mais isso.');
    if (!--onde[qual.id]) delete onde[qual.id];
    return sim('', { pacote: { tipo: qual.tipo, id: qual.id } });
  }
  // Nunca recusa: com o time cheio, quem chega fica além das vagas, e nada se perde.
  function desembrulhar(p, bruto, agora) {
    const k = limparPacote(bruto, agora);
    if (!k) return null;
    if (k.tipo === 'pet') {
      k.pet.lugar = PD.vagaLivre(p);
      p.equipe.push(k.pet);
      contas(p, k.pet, -1);
      PD.anotarForma({ id: k.pet.id, variante: k.pet.variante, dex: p.dex, dexVariantes: p.dexVariantes });
    } else {
      const onde = k.tipo === 'ovo' ? p.ninho : p.mochila;
      onde[k.id] = (onde[k.id] ?? 0) + 1;
    }
    return k;
  }
  const nomeDoPacote = (k) => (k.tipo === 'pet' ? PD.nomeDe(k.pet) : (k.tipo === 'ovo' ? PD.OVOS : PD.ITENS)[k.id].nome);

  // O que sai do jogo fica anotado em "envios" até o servidor responder: se a internet cair no meio, tenta de novo com o mesmo id.
  function prepararEnvio(p, conta, qual, envio) {
    const r = embrulhar(p, qual);
    if (!r.ok) return r;
    const feito = { ...envio, conta, pacote: r.pacote };
    p.envios.push(feito);
    return sim('', { envio: feito });
  }
  function fimDoEnvio(p, id, aceito, agora) {
    const i = p.envios.findIndex((e) => e.id === id);
    if (i < 0) return;
    const [envio] = p.envios.splice(i, 1);
    if (!aceito) desembrulhar(p, envio.pacote, agora);
  }

  // ---------- correio ----------
  // Aplica o que ainda não foi aplicado neste jogo e conta o que chegou. A marca fica dentro do próprio jogo salvo:
  // voltar a um jogo antigo traz de novo só o que ele não tinha.
  const marca = (p, perfil) => (p.correio.de === perfil ? p.correio.seq : 0);
  function abrirCorreio(p, perfil, cartas, agora) {
    const novas = [];
    for (const { seq, tipo, conteudo: c } of [...cartas].sort((a, b) => a.seq - b.seq)) {
      if (seq <= marca(p, perfil)) continue;
      p.correio = { de: perfil, seq };
      const carta = { tipo, quem: texto(c.quem, 14) };
      const moedas = numero(c.moedas, 0, 1000, 0);
      p.moedas += moedas;
      if (tipo === 'pacote') carta.pacote = desembrulhar(p, c.pacote, agora);
      if (tipo === 'torneio') {
        if (!tem(PD.TORNEIO.ranques, c.ranque)) continue;
        if (tem(PD.OVOS, c.ovo)) p.ninho[c.ovo] = (p.ninho[c.ovo] ?? 0) + 1;
        p.feitos.trofeus++;
        Object.assign(carta, { ranque: c.ranque, lugar: numero(c.lugar, 0, 3), ovo: tem(PD.OVOS, c.ovo) ? c.ovo : '' });
      }
      novas.push({ ...carta, moedas, motivo: texto(c.motivo, 20), venceu: c.venceu === true });
    }
    return novas;
  }

  const ranqueDe = (pontos) => Object.keys(PD.TORNEIO.ranques).filter((id) => pontos >= PD.TORNEIO.ranques[id].pontos).at(-1) ?? '';

  // ---------- passos ----------
  // O aparelho manda o total de cada dia. Só o que passou do já contado entra na reserva, então ler de novo não soma duas vezes.
  function contarPassos(p, dias) {
    const { porEnergia, guarda } = PD.PASSOS, antes = p.passos.saldo;
    for (const [dia, bruto] of Object.entries(dias)) {
      if (!/^\d{4}-\d\d-\d\d$/.test(dia)) continue;
      const total = Math.floor(numero(bruto, 0, 100000)), novos = Math.max(0, total - (p.passos.dias[dia] ?? 0));
      if (!novos) continue;
      p.passos.dias[dia] = total;
      p.passos.total += novos;
      p.passos.saldo = Math.min(porEnergia * guarda, p.passos.saldo + novos);
    }
    for (const velho of Object.keys(p.passos.dias).sort().slice(0, -12)) delete p.passos.dias[velho];
    return p.passos.saldo - antes;
  }
  function usarPassos(p) {
    const { porEnergia } = PD.PASSOS, n = Math.min(Math.floor(p.passos.saldo / porEnergia), PD.MAX_ENERGIA - p.energia);
    if (p.id === 'ovo') return nao('Espere o ovo chocar.');
    if (p.energia >= PD.MAX_ENERGIA) return nao('A energia já está cheia.');
    if (!n) return nao(`Faltam ${porEnergia - p.passos.saldo} passos.`);
    p.energia += n;
    p.passos.saldo -= n * porEnergia;
    return sim(`Energia +${n}! Boa caminhada.`);
  }

  // ---------- servidor ----------
  const chamar = (nome, corpo) => PD.nuvem.funcao(nome, corpo);
  PD.online = {
    estado: (p) => chamar('online_estado', { p_perfil: p.correio.de || null, p_seq: p.correio.seq }),
    perfil: (apelido) => chamar('online_perfil', { p_apelido: apelido }),
    sair: () => chamar('online_sair', {}),
    pedir: (codigo) => chamar('amigo_pedir', { p_codigo: codigo }),
    responder: (codigo, aceita) => chamar('amigo_responder', { p_codigo: codigo, p_aceita: aceita }),
    remover: (codigo) => chamar('amigo_remover', { p_codigo: codigo }),
    abrirLuta: (amigo, igual) => chamar('luta_abrir', { p_versao: PD.ONLINE.versao, p_amigo: amigo ?? null, p_igual: !!igual }),
    fecharLuta: (b) => chamar('luta_fechar', { p_id: b.online, p_jogadas: { t: b.t, golpes: b.registro } }),
    ranking: (qual) => chamar('ranking', { p_qual: qual }),
    enviar: (e) => (e.acao === 'oferecer'
      ? chamar('troca_oferecer', { p_id: e.id, p_amigo: e.amigo, p_da: e.pacote, p_presente: e.presente })
      : chamar('troca_responder', { p_id: e.id, p_volta: e.pacote })),
    aceitarPresente: (id) => chamar('troca_responder', { p_id: id, p_volta: null }),
    fecharTroca: (id, aceita) => chamar('troca_fechar', { p_id: id, p_aceita: aceita }),
  };

  Object.assign(PD, { batalhaOnline, fimOnline, limparRetrato, limparPacote, nomeDoPacote, prepararEnvio, fimDoEnvio, abrirCorreio, ranqueDe, contarPassos, usarPassos });
})((globalThis.PD ??= {}));
