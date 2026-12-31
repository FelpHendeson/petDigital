// Regras do pet, sem nada de tela: recebe o estado e o horário, altera o estado e devolve o que aconteceu.
(function (PD) {
  const MINUTO = 60000;
  const MAX = 4;
  const MAX_ENERGIA = 5;
  const MAX_COCO = 4;
  const R = PD.REGRAS;
  const DIA = 24 * 60 * MINUTO;

  const PREVER_TIME = 3 * 24 * 60; // minutos previstos para quem não está selecionado
  const nao = (msg) => ({ ok: false, msg });
  const sim = (msg, extra) => ({ ok: true, msg, ...extra });
  const limitar = (v, a, b) => Math.max(a, Math.min(b, v));
  const forma = (p) => PD.CRIATURAS[p.id];
  const estagio = (p) => PD.ESTAGIOS[forma(p).estagio];

  // ---------- atributos e amizade ----------
  const ATRIBUTOS = Object.keys(PD.ATRIBUTOS), AM = PD.AMIZADE;
  // Divide "total" pontos inteiros na proporção dos pesos; sem pesos, em partes iguais.
  function distribuir(total, pesos = {}) {
    const soma = ATRIBUTOS.reduce((s, a) => s + (pesos[a] ?? 0), 0);
    const exato = ATRIBUTOS.map((a) => (soma ? total * (pesos[a] ?? 0) / soma : total / ATRIBUTOS.length)), partes = exato.map(Math.floor);
    const ordem = exato.map((v, i) => i).sort((i, j) => exato[j] - partes[j] - (exato[i] - partes[i]));
    for (let k = 0, falta = total - partes.reduce((s, n) => s + n, 0); k < falta; k++) partes[ordem[k]]++;
    return Object.fromEntries(ATRIBUTOS.map((a, i) => [a, partes[i]]));
  }
  const maiorEntre = (p, ids) => ids.reduce((m, a) => (p.atributos[a] > p.atributos[m] ? a : m));
  const maisFraco = (p) => ATRIBUTOS.reduce((m, a) => (p.atributos[a] < p.atributos[m] ? a : m));
  // Único jeito de ganhar poder. No teto do estágio, cada ponto sai do maior dos outros atributos:
  // assim nenhum treino errado fecha um caminho de evolução.
  function ganhar(p, qual, n) {
    const r = { ganho: 0, trocado: 0 };
    for (; n > 0; n--) {
      if (p.poder < (estagio(p).tetoPoder ?? 0)) p.poder++;
      else {
        const de = maiorEntre(p, ATRIBUTOS.filter((a) => a !== qual));
        if (!p.atributos[de]) break;
        p.atributos[de]--;
        r.trocado++;
      }
      p.atributos[qual]++;
      r.ganho++;
    }
    return r;
  }
  const afeto = (p, n) => { if (p.id !== 'ovo') p.amizade = limitar(p.amizade + n, 0, AM.max); };
  const nivelAmizade = (p) => AM.niveis[Math.min(AM.niveis.length - 1, Math.floor(p.amizade / (AM.max / AM.niveis.length)))];
  // O carinho sempre agrada, mas só alguns por vez aumentam a amizade.
  function acariciar(p) {
    if (p.id === 'ovo' || p.doente) return { contou: false };
    const contou = p.mimos > 0;
    if (contou) { p.mimos--; afeto(p, AM.carinho); }
    return { contou };
  }
  // Pet de antes da 9.0: o poder vira atributos iguais, e a amizade é estimada pelo estágio e pelos descuidos.
  const AMIZADE_ANTIGA = { ovo: 0, bebe: 5, novato: 20, campeao: 40, supremo: 60, lendario: 80, fusao: 80 };
  function completar(q) {
    q.atributos = distribuir(q.poder, q.atributos);
    q.amizade ??= Math.max(0, AMIZADE_ANTIGA[forma(q).estagio] - 5 * q.erros);
    q.mimos ??= AM.mimos;
    q.cMimo ??= 0;
    q.meta ??= '';
    q.mutacao ??= '';
    return q;
  }

  // O que é do jogador, não do pet: passa de uma geração para a outra.
  const posses = (p = {}) => ({
    moedas: p.moedas ?? 30,
    mochila: { ...p.mochila },
    cenarios: [...(p.cenarios ?? ['campo'])],
    cenario: p.cenario ?? 'campo',
    memorias: [...(p.memorias ?? [])],
    dexVariantes: [...(p.dexVariantes ?? [])],
    missoes: p.missoes ?? { dia: '', lista: [] },
    presente: p.presente ?? { dia: '', passo: 0 },
    conquistas: [...(p.conquistas ?? [])],
    // Vitórias e treinos das gerações passadas. Antes da 4.0 só as vitórias ficavam anotadas, no Memorial.
    total: p.total ?? { vitorias: (p.memorias ?? []).reduce((s, m) => s + m.vitorias, 0), treinos: 0 },
    aventura: { ...p.aventura }, // região: rivais vencidos na trilha; um a mais que a trilha = chefe vencido
    treinadores: { ...p.treinadores }, // região: quantas vezes o treinador dela já foi vencido
    aliados: { ...p.aliados }, // espécie: nível
    aliado: p.aliado ?? '', // quem acompanha o pet
    ninho: { ...p.ninho }, // ovo guardado: quantos
    equipe: [...(p.equipe ?? [])], // os outros pets do time (equipe.js); o selecionado é o próprio jogo salvo
    feitos: { viagens: 0, fusoes: 0, filhotes: 0, trofeus: 0, ...p.feitos },
    correio: { de: '', seq: 0, ...p.correio }, // última carta do servidor já aplicada neste jogo (online.js)
    envios: [...(p.envios ?? [])], // o que saiu numa troca e o servidor ainda não confirmou
    passos: { saldo: 0, total: 0, ...p.passos, dias: { ...p.passos?.dias } },
    pistas: { ...p.pistas }, // rota rara: quantos requisitos já foram revelados
    contaPista: p.contaPista ?? 0,
    achados: { n: 0, min: 0, ...p.achados }, // esperando no chão, e minutos desde o último
    jogos: { dia: '', moedas: 0, amizade: 0, premio: false, partidas: 0, ...p.jogos, recordes: { ...p.jogos?.recordes } }, // mini games (jogos.js)
    opcoes: { som: true, vibrar: true, avisos: false, tutorial: [], ...p.opcoes },
  });

  const NOVIDADES = { meta: '', // forma que o jogador escolheu como objetivo
    variante: 'comum', ovo: 'comum', calor: 1, recupera: 0, sabe: false, minFatal: 0,
    mutacao: '', // elemento da essência que mudou o corpo dele
    cor: null, // mistura das cores dos pais, no formato das variantes
    herdados: [], // espécies de quem ele herdou o golpe próprio
    pais: null, descansaAte: 0 };

  const VERSAO_SALVO = 8;
  // Traz jogos salvos por versões antigas para o formato atual, sem perder o pet.
  function migrar(p, agora = Date.now()) {
    if (!p || !PD.CRIATURAS[p.id] || !(p.versao >= 1)) return null;
    if (p.versao === 1) p.moedas ??= 30 + p.totalVitorias * 10;
    // O que a versão 3 criou começa do zero: a ausência antes da atualização não conta como abandono.
    const jaJogava = !p.opcoes?.tutorial, antiga = p.versao;
    Object.assign(p, { ...NOVIDADES, bebe: sortearBebe(), apelido: '', amuleto: false, visto: agora, ...p, ...posses(p), versao: VERSAO_SALVO });
    [p, ...p.equipe].forEach(completar);
    // Até a 11.0 os outros pets ficavam guardados, com o tempo parado. Agora vivem juntos, e a contagem começa aqui.
    if (antiga < 8) {
      p.lugar = 0;
      p.equipe.forEach((g, i) => {
        const min = Math.max(0, (agora - (g.guardadoEm ?? agora)) / MINUTO) * p.velocidade;
        Object.assign(g, { lugar: i + 1, relogio: agora, visto: agora, acordadoAte: 0, energia: Math.min(MAX_ENERGIA, g.energia + Math.floor(min / R.energia)), recupera: Math.max(0, g.recupera - Math.floor(min)) });
        delete g.guardadoEm;
      });
    }
    if (jaJogava) p.opcoes = { ...p.opcoes, tutorial: ['ovo', 'bebe', 'novato'] }; // quem veio de antes do tutorial não precisa dele
    return p;
  }

  const nomeDe = (p) => p.apelido || PD.CRIATURAS[p.id].nome;

  // O bebê é sorteado quando o ovo aparece e fica guardado nele: fechar e abrir o jogo não muda a sorte.
  function sortearBebe(rng = Math.random, ovo = 'comum') {
    const bebes = Object.entries(PD.OVOS[ovo].bebes);
    let sorte = rng() * bebes.reduce((s, [, peso]) => s + peso, 0);
    return bebes.find(([, peso]) => (sorte -= peso) < 0)[0];
  }
  const chanceBebe = (ovo, id) => (PD.OVOS[ovo].bebes[id] ?? 0) / Object.values(PD.OVOS[ovo].bebes).reduce((a, b) => a + b, 0);
  function sortearVariante(geracao, rng) {
    let sorte = rng() / Math.min(2, 1 + (geracao - 1) * 0.1); // gerações avançadas têm mais chance
    for (const [id, v] of Object.entries(PD.VARIANTES)) if ((sorte -= v.chance) < 0) return id;
    return 'comum';
  }
  // Só as variantes raras, na mesma proporção entre si.
  function varianteRara(rng) {
    const raras = Object.entries(PD.VARIANTES).filter(([, v]) => v.chance);
    let sorte = rng() * raras.reduce((s, [, v]) => s + v.chance, 0);
    return raras.find(([, v]) => (sorte -= v.chance) < 0)[0];
  }
  // Como o pet é pintado: a cor da casca enquanto é um ovo especial, a da variante depois. Uma mutação vira
  // { mutacao, base }, que sprites.js desenha com os enfeites do elemento.
  const tinta = (p, id = p.id) => {
    const base = p.cor ?? (id === 'ovo' && p.ovo !== 'comum' ? p.ovo : p.variante);
    return p.mutacao && id !== 'ovo' ? { mutacao: p.mutacao, base } : base;
  };
  // A matriz de cores de uma pintura. A mutação puxa tudo para a cor do elemento, mantendo claro e escuro.
  function corDe(qual) {
    if (Array.isArray(qual)) return qual;
    if (!qual?.mutacao) return (PD.VARIANTES[qual] ?? PD.OVOS[qual])?.cor;
    const n = PD.PELE_MUTANTE[qual.mutacao], m = corDe(qual.base);
    if (!m) return n;
    return [0, 1, 2].flatMap((l) => [0, 1, 2, 3].map((c) => Math.round((n[l * 4] * m[c] + n[l * 4 + 1] * m[c + 4] + n[l * 4 + 2] * m[c + 8] + (c === 3 ? n[l * 4 + 3] : 0)) * 100) / 100));
  }
  function anotarForma(p) {
    if (!p.dex.includes(p.id)) p.dex.push(p.id);
    const chave = `${p.id}:${p.variante}`;
    if (p.variante !== 'comum' && !p.dexVariantes.includes(chave)) p.dexVariantes.push(chave);
  }
  PD.trocarVariante = (p, rng = Math.random) => {
    const outras = Object.keys(PD.VARIANTES).filter((v) => v !== p.variante && v !== 'comum');
    p.variante = outras[Math.floor(rng() * outras.length)];
    p.cor = null;
    anotarForma(p);
    return true;
  };

  // Uma essência de outro elemento muda o corpo do pet e dá a ele um golpe desse elemento, no lugar de um herdado se já
  // houver dois. A mutação fica quando ele evolui, e outra essência a substitui.
  function mutar(p, elemento) {
    if (['ovo', 'bebe'].includes(forma(p).estagio) || forma(p).elemento === elemento || p.mutacao === elemento) return false;
    const antigo = PD.ESSENCIAS[p.mutacao]?.golpe, novo = PD.ESSENCIAS[elemento].golpe;
    p.mutacao = elemento;
    p.herdados = [novo, ...p.herdados.filter((h) => h !== antigo && h !== novo)].slice(0, 2);
    return true;
  }
  // "Retalhosso das Chamas Negras": a forma com o título da mutação.
  const nomeDaForma = (p) => [forma(p).nome, p.mutacao && p.id !== 'ovo' && PD.nomeDaMutacao(forma(p).elemento, p.mutacao)].filter(Boolean).join(' ');

  function novoPet(agora, anterior, rng = Math.random, ovo = 'comum') {
    return {
      ...posses(anterior), ...NOVIDADES,
      ovo,
      variante: PD.OVOS[ovo].variante ? varianteRara(rng) : sortearVariante(anterior ? anterior.geracao + 1 : 1, rng),
      bebe: sortearBebe(rng, ovo),
      apelido: '', amuleto: false, lugar: anterior?.lugar ?? 0,
      versao: VERSAO_SALVO, id: 'ovo', relogio: agora, nascidoEm: agora, visto: agora,
      idade: 0, fome: 2, animo: 2, energia: MAX_ENERGIA, coco: 0,
      doente: false, minDoente: 0, minFome: 0, minTriste: 0, minSujo: 0,
      cFome: 0, cAnimo: 0, cCoco: 0, cEnergia: 0, cDoce: 0, docesSeguidos: 0,
      erros: 0, vitorias: 0, carne: 0, doce: 0,
      poder: 0, atributos: distribuir(0), amizade: 0, mimos: AM.mimos, cMimo: 0, treinos: 0, totalVitorias: 0, totalBatalhas: 0,
      acordadoAte: 0,
      geracao: anterior ? anterior.geracao + 1 : 1,
      heranca: anterior ? anterior.heranca : 0,
      velocidade: anterior ? anterior.velocidade : 1,
      dex: anterior ? anterior.dex.slice() : ['ovo'],
    };
  }

  function noite(t) {
    const h = new Date(t).getHours();
    return h >= 22 || h < 7;
  }
  const dormindo = (p, t = p.relogio) => p.id !== 'ovo' && noite(t) && t >= p.acordadoAte;
  const poderTotal = (p) => forma(p).base + p.poder + (p.id === 'ovo' ? 0 : p.heranca);

  function adoecer(p, eventos) {
    if (p.doente) return;
    p.doente = true;
    p.minDoente = p.minFatal = p.recupera = 0;
    p.sabe = false;
    eventos.push({ tipo: 'doente' });
  }

  function descuido(p, eventos, motivo) {
    p.erros++;
    afeto(p, -AM.descuido);
    eventos.push({ tipo: 'descuido', motivo });
  }

  // ---------- evolução ----------
  const TESTES = {
    sorteio: (p, v) => p.bebe === v,
    // O mais treinado entre os atributos que abrem caminhos para esta forma. No empate vale o primeiro caminho, ou o do objetivo.
    maior: (p, v) => (PD.ROTAS[p.id] ?? []).every(([, q]) => !q.maior || p.atributos[v] >= p.atributos[q.maior]),
  };
  // Condições de chegar a um número: { quanto o pet já tem }.
  const CONTAS = {
    vitorias: (p) => p.vitorias, amizade: (p) => p.amizade,
    ...Object.fromEntries(ATRIBUTOS.map((a) => [a, (p) => p.atributos[a]])),
  };
  const cumpre = (p, k, v) => (CONTAS[k] ? CONTAS[k](p) >= v : TESTES[k](p, v));
  const TEXTOS = {
    sorteio: (v) => `Na sorte, do ${PD.OVOS[PD.CRIATURAS[v].elemento].nome}`,
    maior: (v) => `${PD.ATRIBUTOS[v].nome} como atributo mais alto`,
    vitorias: (v) => `${v} vitórias`,
    amizade: (v) => `Amizade ${v}`,
    ...Object.fromEntries(ATRIBUTOS.map((a) => [a, (v) => `${PD.ATRIBUTOS[a].nome} ${v}`])),
  };
  const NOTAS = { maior: (p, v) => `agora ${p.atributos[v]}` };
  // Condições de uma rota em texto. Com "p", diz também como o pet está em cada uma: "feito" de "meta", ou uma nota.
  function requisitos([, quando], p) {
    return Object.entries(quando).map(([k, v]) => ({
      id: k, texto: TEXTOS[k](v), ok: !!p && cumpre(p, k, v),
      ...(p && CONTAS[k] && { feito: CONTAS[k](p), meta: v }), ...(p && NOTAS[k] && { nota: NOTAS[k](p, v) }),
    }));
  }
  const cumprida = (p, [, q]) => Object.entries(q).every(([k, v]) => cumpre(p, k, v));
  const rotaDaMeta = (p) => (p.meta ? PD.ROTAS[p.id]?.find(([para]) => para === p.meta) : undefined);
  // Com um objetivo marcado só ele vale: o pet espera até cumprir. Sem objetivo, vale a primeira rota cumprida.
  const rotaAtual = (p) => { const meta = rotaDaMeta(p); return meta ? [meta].find((r) => cumprida(p, r)) : (PD.ROTAS[p.id] ?? []).find((r) => cumprida(p, r)); };
  function marcarMeta(p, id) {
    if (id && (p.id === 'ovo' || !PD.ROTAS[p.id]?.some(([para]) => para === id))) return nao('Ele não pode virar essa forma agora.');
    p.meta = id;
    return sim(id ? 'Objetivo marcado! Ele vai esperar por essa forma.' : 'Sem objetivo: vale o primeiro caminho cumprido.');
  }

  // ---------- pistas ----------
  // Quantos requisitos de uma rota o jogador já conhece. Forma já descoberta não tem segredo.
  const conhecidos = (p, de, [para, quando, rara]) => (!rara || p.dex.includes(para) ? Object.keys(quando).length : (p.pistas[`${de}>${para}`] ?? 0));
  const temSegredo = (p) => (PD.ROTAS[p.id] ?? []).filter((r) => conhecidos(p, p.id, r) < Object.keys(r[1]).length);
  // Como "requisitos", mas o que ainda é segredo vem só como { oculto: true }. "de" é de onde a rota sai.
  const requisitosVisiveis = (p, de, rota) => requisitos(rota, de === p.id ? p : undefined).map((q, i) => (i < conhecidos(p, de, rota) ? q : { oculto: true, texto: '???', ok: false }));
  // Conta uma vitória ou treino perfeito. Na hora certa revela um requisito e devolve { para, texto }.
  function buscarPista(p) {
    const segredos = temSegredo(p), rota = segredos.find(([para]) => para === p.meta) ?? segredos[0];
    if (!rota || ++p.contaPista < PD.PISTA) return null;
    p.contaPista = 0;
    const n = conhecidos(p, p.id, rota);
    p.pistas[`${p.id}>${rota[0]}`] = n + 1;
    return { para: rota[0], texto: requisitos(rota)[n].texto };
  }

  function evoluir(p, eventos) {
    if (!PD.ROTAS[p.id] || p.idade < estagio(p).dura || p.doente) return;
    const rota = rotaAtual(p);
    if (!rota) return;
    const [para] = rota;
    const de = p.id;
    p.id = para;
    Object.assign(p, {
      meta: '', idade: 0, erros: 0, vitorias: 0, carne: 0, doce: 0,
      cFome: 0, cAnimo: 0, cCoco: 0, minFome: 0, minTriste: 0, energia: MAX_ENERGIA,
    });
    if (de !== 'ovo') { p.fome = MAX; p.animo = MAX; }
    anotarForma(p);
    eventos.push({ tipo: 'evoluiu', de, para });
  }

  // ---------- abandono ----------
  // O pet não envelhece. Ele só parte por doença conhecida e sem remédio, ou se ninguém abrir o jogo por
  // mais de uma semana. Avisos e partida nunca caem na madrugada: esperam a manhã.
  function deManha(t) {
    const d = new Date(t);
    if (!noite(t)) return t;
    if (d.getHours() >= 22) d.setDate(d.getDate() + 1);
    return d.setHours(8, 0, 0, 0);
  }
  const partePorAbandono = (p) => deManha(p.visto + R.abandono * DIA);

  // O jogador está com o jogo aberto. Só a partir daqui uma doença passa a ter prazo.
  function visitar(p, agora) {
    for (const q of [p, ...p.equipe]) {
      q.visto = agora;
      if (q.doente) q.sabe = true;
    }
  }

  const minEnergia = (p) => (p.variante === 'noturna' ? R.energia * 0.75 : R.energia);
  const minAnimo = (p) => estagio(p).animo * (p.variante === 'aurora' ? 1.3 : 1);

  // Quanto falta para cada coisa, em minutos reais. Fome e ânimo só andam com o pet acordado.
  function tempos(p) {
    const real = (min) => Math.max(0, min) / p.velocidade;
    if (p.id === 'ovo') {
      let falta = estagio(p).dura - p.idade, calor = p.calor, min = 0;
      while (falta > 0) { falta -= calor > 0 ? 2 : 1; calor--; min++; }
      return { evolui: real(min) };
    }
    const e = estagio(p);
    return {
      evolui: real(e.dura - p.idade),
      fome: p.fome ? real(e.fome - p.cFome + (p.fome - 1) * e.fome) : 0,
      animo: p.animo ? real(minAnimo(p) - p.cAnimo + (p.animo - 1) * minAnimo(p)) : 0,
      energia: p.energia < MAX_ENERGIA ? real(minEnergia(p) - p.cEnergia) : 0,
      energiaCheia: p.energia < MAX_ENERGIA ? real(minEnergia(p) * (MAX_ENERGIA - p.energia) - p.cEnergia) : 0,
      recupera: real(p.recupera),
      fatal: p.doente ? R.fatal - p.minFatal : 0,
    };
  }

  // ---------- achados ----------
  function procurar(p) {
    const a = p.achados;
    if (a.n >= PD.NO_CHAO.max || (a.min += 1 / p.velocidade) < PD.NO_CHAO.minutos) return;
    a.min = 0;
    a.n++;
  }
  // O que é só se sabe ao pegar.
  function pegarAchado(p, rng = Math.random) {
    if (!p.achados.n) return nao('Não há nada no chão.');
    p.achados.n--;
    const { item, itens, moedas: [de, ate] } = PD.NO_CHAO;
    if (rng() < item) {
      const id = itens[Math.floor(rng() * itens.length)];
      p.mochila[id] = (p.mochila[id] ?? 0) + 1;
      return sim(`${nomeDe(p)} achou: ${PD.ITENS[id].nome}! Está na Mochila.`);
    }
    const n = de + Math.floor(rng() * (ate - de + 1));
    p.moedas += n;
    return sim(`${nomeDe(p)} achou ${n} moedas!`);
  }

  // Um minuto de jogo.
  function passo(p, t, eventos) {
    if (p.id === 'ovo') {
      p.idade += p.calor > 0 ? 2 : 1; // no quentinho o ovo choca duas vezes mais rápido
      p.calor = Math.max(0, p.calor - 1);
      return evoluir(p, eventos);
    }
    p.idade++;
    if (p.recupera && !--p.recupera) eventos.push({ tipo: 'recuperou' });

    if (++p.cEnergia >= minEnergia(p)) { p.cEnergia = 0; p.energia = Math.min(MAX_ENERGIA, p.energia + 1); }
    if (++p.cDoce >= 60) { p.cDoce = 0; p.docesSeguidos = Math.max(0, p.docesSeguidos - 1); }
    if (p.mimos < AM.mimos && ++p.cMimo >= AM.minMimo) { p.cMimo = 0; p.mimos++; }
    if (dormindo(p, t)) return;

    const e = estagio(p);
    if (++p.cFome >= e.fome) { p.cFome = 0; p.fome = Math.max(0, p.fome - 1); }
    if (++p.cAnimo >= minAnimo(p)) { p.cAnimo = 0; p.animo = Math.max(0, p.animo - 1); }
    if (++p.cCoco >= e.coco) { p.cCoco = 0; p.coco = Math.min(MAX_COCO, p.coco + 1); }

    // Cada descuido conta uma vez por episódio, na hora exata em que a tolerância acaba.
    p.minFome = p.fome === 0 ? p.minFome + 1 : 0;
    p.minTriste = p.animo === 0 ? p.minTriste + 1 : 0;
    p.minSujo = p.coco === MAX_COCO ? p.minSujo + 1 : 0;
    if (p.minFome === R.tolerancia) descuido(p, eventos, 'fome');
    if (p.minTriste === R.tolerancia) descuido(p, eventos, 'tristeza');
    if (p.minFome === R.adoeceFome || p.minSujo === R.adoeceSujeira) adoecer(p, eventos);

    if (!p.doente) procurar(p);

    if (p.doente) {
      const antes = p.minDoente;
      p.minDoente += 1 / p.velocidade;
      if (antes < 60 && p.minDoente >= 60) descuido(p, eventos, 'doença');
      if (p.sabe) p.minFatal += 1 / p.velocidade;
      if (p.minFatal >= R.fatal) { eventos.push({ tipo: 'partiu', causa: 'doença' }); return; }
    }
    evoluir(p, eventos);
  }

  // Avança o pet até "agora", inclusive o tempo com o jogo fechado.
  function avancar(p, agora) {
    const eventos = [];
    if (agora < p.relogio) p.relogio = agora; // relógio do aparelho voltou
    p.visto = Math.min(p.visto, agora);
    // O ovo espera o quanto for preciso; os outros, até a hora de partir.
    const parte = p.id === 'ovo' ? Infinity : partePorAbandono(p);
    const ate = Math.min(agora, parte);
    p.relogio = Math.max(p.relogio, ate - 8 * DIA);
    const dt = MINUTO / p.velocidade;
    while (ate - p.relogio >= dt) {
      p.relogio += dt;
      passo(p, p.relogio, eventos);
      if (eventos.length && eventos[eventos.length - 1].tipo === 'partiu') return eventos;
    }
    if (agora >= parte && p.id !== 'ovo') eventos.push({ tipo: 'partiu', causa: 'abandono' });
    return eventos;
  }


  function acordar(p, agora) {
    if (!dormindo(p, agora)) return false;
    p.acordadoAte = agora + 30 * MINUTO;
    p.animo = Math.max(0, p.animo - 1);
    afeto(p, -AM.acordar);
    return true;
  }

  function aquecer(p) {
    if (p.id !== 'ovo') return nao('');
    if (p.calor >= R.calorMax) return nao('Já está bem quentinho. Volte daqui a pouco.');
    p.calor++;
    return sim(p.calor === R.calorMax ? 'Bem quentinho!' : 'Toc, toc... algo se mexeu!');
  }

  function alimentar(p, tipo) {
    if (p.id === 'ovo') return nao('O ovo ainda não come. Toque nele para aquecer.');
    if (p.doente) return nao('Está doente demais para comer. Dê remédio primeiro.');
    if (tipo === 'carne') {
      if (p.fome >= MAX) return nao('Está de barriga cheia.');
      if (p.fome <= 2) afeto(p, AM.comida); // só quando estava mesmo com fome
      p.fome++; p.carne++; p.minFome = 0; p.cFome = 0;
      return sim('Nhac! Que carne boa.');
    }
    if (p.animo >= MAX) return nao('Já está feliz. Doce demais faz mal.');
    p.animo++; p.doce++; p.docesSeguidos++; p.minTriste = 0; p.cAnimo = 0;
    if (p.docesSeguidos >= R.docesSeguidos) {
      p.docesSeguidos = 0;
      const eventos = [];
      adoecer(p, eventos);
      return sim('Doce demais! Ficou com dor de barriga.', { eventos });
    }
    return sim('Adorou o doce!');
  }

  function limpar(p) {
    if (!p.coco) return nao('Já está tudo limpo.');
    p.coco = 0; p.minSujo = 0;
    afeto(p, AM.limpar);
    return sim('Tudo limpinho.');
  }

  function medicar(p) {
    if (!p.doente && p.recupera) return nao('Já tomou o remédio. Falta só o repouso.');
    if (!p.doente) return nao('Não precisa de remédio agora.');
    p.doente = false; p.minDoente = p.minFatal = 0; p.recupera = R.recuperacao;
    afeto(p, AM.remedio);
    return sim('Tomou o remédio! Agora precisa de repouso.');
  }

  function podeLutar(p) {
    const est = forma(p).estagio;
    if (est === 'ovo') return nao('Espere o ovo chocar.');
    if (est === 'bebe') return nao('Ainda é um bebê. Volte quando ele evoluir.');
    if (p.doente) return nao('Está doente. Dê remédio primeiro.');
    if (p.recupera) return nao(`Está de repouso. Falta${p.recupera > 1 ? 'm' : ''} ${Math.ceil(p.recupera / p.velocidade)} min.`);
    if (p.fome === 0) return nao('Está com fome demais para isso.');
    if (p.energia === 0) return nao('Sem energia. Deixe descansar um pouco.');
    return sim();
  }

  // Cada um dos três acertos vale 1 ponto no atributo treinado.
  function treinar(p, qual, acertos) {
    const pode = podeLutar(p);
    if (!pode.ok) return pode;
    p.energia--; p.treinos++;
    const { ganho, trocado } = ganhar(p, qual, acertos), { nome } = PD.ATRIBUTOS[qual];
    let pista = null;
    if (acertos === 3) { p.animo = Math.min(MAX, p.animo + 1); p.moedas += 3; afeto(p, AM.treinoPerfeito); pista = buscarPista(p); }
    if (acertos && !ganho) return sim(`${nome} já está no máximo deste estágio.`, { ganho, pista });
    return sim(ganho ? `${nome} +${ganho}!${trocado ? ' O poder está no limite, então saiu do seu maior outro atributo.' : ''}` : 'Errou tudo. Tente de novo.', { ganho, pista });
  }

  // O que o treino mudou no jeito de lutar, em multiplicadores perto de 1: Força nos golpes comuns, Mente na técnica e
  // no golpe final, Defesa no dano recebido e Agilidade no passo e na esquiva. Mesma conta de interno.retrato.
  const NEUTRO = { ataque: 1, defesa: 1, agilidade: 1, tecnica: 1 };
  function atributosDeLuta(p) {
    const { forca = 0, defesa = 0, agilidade = 0, mente = 0 } = p.atributos ?? {}, media = (forca + defesa + agilidade + mente) / 4;
    const vezes = (v) => Math.round((1 + (PD.BATALHA.perfil * (v - media)) / (estagio(p).tetoPoder || 1)) * 100) / 100;
    return { ataque: vezes(forca), defesa: vezes(defesa), agilidade: vezes(agilidade), tecnica: vezes(mente) };
  }
  const vidaDe = (poder) => Math.round(50 + poder * 1.5);
  const lado = (quem, variante, poder, hp) => ({ id: quem, variante, poder, hp, max: hp, queima: 0, escudo: false, fraco: 0, preso: false, perfil: NEUTRO });
  // O pet como lutador. Entrar na arena gasta 1 de energia e o Amuleto, se ele tiver um.
  function lutadorDe(q) {
    q.energia--;
    const poder = poderTotal(q), vida = Math.round(vidaDe(poder) * (q.amuleto ? 1.3 : 1) * (q.variante === 'cristal' ? 1.15 : 1));
    q.amuleto = false;
    return { ...lado(q.id, tinta(q), poder, vida), herdados: q.herdados, perfil: atributosDeLuta(q), nome: nomeDe(q), lugar: q.lugar };
  }
  const noLugar = (p, lugar) => (p.lugar === lugar ? p : p.equipe.find((g) => g.lugar === lugar));
  // Quem está fora da arena e ainda pode entrar: [{ lugar, pet, hp, max }]. Quem já lutou volta com a vida que tinha.
  function reservas(p, b) {
    if (b.online) return [];
    return [p, ...p.equipe].filter((q) => q.lugar !== b.eu.lugar && !q.viagem).sort((x, y) => x.lugar - y.lugar).flatMap((pet) => {
      const ja = b.time[pet.lugar];
      if (ja ? !ja.hp : !podeLutar({ ...pet, velocidade: p.velocidade }).ok) return [];
      return [{ lugar: pet.lugar, pet, hp: ja?.hp ?? 1, max: ja?.max ?? 1 }];
    });
  }
  function podeTrocar(p, b) {
    if (b.online) return nao('No online só luta o pet que você mandou.');
    if (!reservas(p, b).length) return nao('Ninguém mais do time pode lutar.');
    if (!b.caiu && b.t < b.trocaEm) return nao('Espere um pouco para trocar de novo.');
    return sim();
  }
  function trocarNaLuta(p, b, lugar) {
    const pode = podeTrocar(p, b), r = reservas(p, b).find((x) => x.lugar === lugar);
    if (!pode.ok) return pode;
    if (!r) return nao('Esse não pode entrar.');
    b.time[b.eu.lugar] = b.eu;
    PD.arena.trocar(b, (b.time[lugar] ??= lutadorDe(r.pet)));
    b.temReserva = reservas(p, b).length > 0;
    return sim(`Vai, ${nomeDe(r.pet)}!`);
  }
  function armar(p, rival, extra, rng) {
    const eu = lutadorDe(p), aliado = p.aliados[p.aliado] ? { id: p.aliado, nivel: p.aliados[p.aliado], usado: false } : null;
    const batalha = PD.arena.entrar({ eu, rival, aliado, fim: null, time: { [p.lugar]: eu }, fila: [], caidos: [], caiu: false, trocaEm: 0, ...extra }, rng);
    batalha.temReserva = reservas(p, batalha).length > 0;
    return sim('', { batalha });
  }

  function novaBatalha(p, rng = Math.random) {
    const pode = podeLutar(p);
    if (!pode.ok) return pode;
    const rivais = Object.keys(PD.CRIATURAS).filter(
      (id) => PD.CRIATURAS[id].estagio === forma(p).estagio);
    const id = rivais[Math.floor(rng() * rivais.length)];
    const dele = Math.round(PD.CRIATURAS[id].base * (0.9 + Math.min(0.5, p.vitorias * 0.04)) + p.poder * 0.5);
    return armar(p, lado(id, sortearVariante(1, rng), dele, vidaDe(dele)), {}, rng);
  }

  const vence = (tabela, a, b) => (tabela[a].vence === b ? 1 : 0) - (tabela[b].vence === a ? 1 : 0);
  const vantagemElemento = (a, b) => {
    const ea = PD.CRIATURAS[a].elemento, eb = PD.CRIATURAS[b].elemento;
    if (PD.ELEMENTOS[ea].vence === eb) return 1.25; // luz e sombra se ferem mais, dos dois lados
    return PD.ELEMENTOS[eb].vence === ea ? 0.8 : 1;
  };
  const vantagemTipo = (a, b) => [0.87, 1, 1.15][1 + vence(PD.TIPOS, PD.CRIATURAS[a].tipo, PD.CRIATURAS[b].tipo)];
  const vantagem = (a, b) => vantagemElemento(a, b) * vantagemTipo(a, b);

  // Os quatro ataques de uma criatura, mais os que ela herdou. "forma" é como o golpe acontece na arena:
  // investida (vai com o corpo), tiro (voa do jeito do elemento, em PD.TIROS), area (marca o chão e estoura) e raio (atravessa a arena).
  // Em segundos: "prepara" antes de sair, "recarga" até poder usar de novo, "inicio" até a primeira vez.
  // "peso" é a preferência do rival na hora de escolher.
  const tiroDe = (elemento) => ({ forma: 'tiro', prepara: 0.2, alcance: 230, inicio: 0, ...PD.TIROS[elemento] });
  function ataques(id, herdados = []) {
    const c = PD.CRIATURAS[id], e = PD.ELEMENTOS[c.elemento];
    const nivel = Object.keys(PD.ESTAGIOS).indexOf(c.estagio);
    return [
      { id: 'rapido', nome: 'Investida', mult: 0.7, forma: 'investida', prepara: 0.1, recarga: 1.4, inicio: 0, alcance: 62, peso: 3, desc: 'Avança e bate de perto. Sem elemento.' },
      { id: 'especial', nome: c.golpe, mult: 1.1, ...tiroDe(c.elemento), recarga: 2.2, peso: 4, desc: 'Golpe próprio.' },
      { id: 'tecnica', nome: e.tecnica, mult: 0.8, efeito: e.efeito, forma: 'area', prepara: 0.15, demora: 0.65, raio: 30, alcance: 150, recarga: 7, inicio: 2, peso: 3, desc: PD.EFEITOS[e.efeito], falta: nivel < 3 && 'Campeão' },
      { id: 'final', nome: e.final, mult: 2.1, forma: 'raio', prepara: 0.7, raio: 11, alcance: 400, recarga: 13, inicio: 7, peso: 6, desc: 'Demora a sair, mas atravessa a arena.', falta: nivel < 4 && 'Supremo' },
      ...herdados.filter((h) => h !== id).map((h) => ({ id: `herdado-${h}`, de: h, nome: PD.CRIATURAS[h].golpe, mult: 1, ...tiroDe(PD.CRIATURAS[h].elemento), recarga: 3.5, peso: 3, desc: `Herdado, de ${PD.ELEMENTOS[PD.CRIATURAS[h].elemento].nome}.` })),
    ];
  }
  const BT = PD.BATALHA;

  // Um golpe que acertou. O servidor repete esta conta (interno.atacar).
  function atacar(de, para, ataque, forca) {
    const notas = [], vant = ataque.id !== 'rapido' ? vantagem(ataque.de ?? de.id, para.id) : vantagemTipo(de.id, para.id);
    let dano = (8 + de.poder * 0.35) * ataque.mult * forca * vant;
    if (de.fraco) { dano *= 0.6; de.fraco--; }
    if (para.escudo) { dano *= 0.5; para.escudo = false; notas.push('Escudo!'); }
    dano = Math.max(1, Math.round(dano));
    para.hp = Math.max(0, para.hp - dano);
    const curar = (n) => { de.hp = Math.min(de.max, de.hp + Math.round(n)); };
    if (ataque.efeito === 'queima') { para.queima = 3; notas.push('Em chamas!'); }
    if (ataque.efeito === 'drena') { curar(dano / 2); notas.push('Sugou vida!'); }
    if (ataque.efeito === 'paralisa') { para.preso = true; notas.push('Paralisou!'); }
    if (ataque.efeito === 'escudo') { de.escudo = true; notas.push('Ergueu escudo!'); }
    if (ataque.efeito === 'cura') { curar(de.max * BT.cura); notas.push('Recuperou vida!'); }
    if (ataque.efeito === 'fraqueza') { para.fraco = 2; notas.push('Enfraqueceu!'); }
    return { dano, vant, notas };
  }
  function queimar(quem) {
    if (!quem.queima || !quem.hp) return 0;
    quem.queima--;
    const n = Math.min(quem.hp, Math.max(1, Math.round(quem.max * BT.queima)));
    quem.hp -= n;
    return n;
  }
  const forcaDoGolpe = (de, para, qual, contra) => BT.dano * (contra ? 1 + BT.contra : 1) * (de.lado === 'rival' ? BT.forcaRival : 1) * ((qual === 'tecnica' || qual === 'final' ? de.perfil.tecnica : de.perfil.ataque) / para.perfil.defesa);

  // A arena decidiu quem venceu; aqui sai o que isso rende: { moedas, eventos, pista, ... }.
  const relato = () => ({ eventos: [], moedas: 0 });
  function concluir(p, b, rng = Math.random) {
    const r = relato();
    if (b.online) return r; // energia, vitória e prêmio só com o servidor (online.js)
    p.totalBatalhas++;
    // Todo mundo que entrou na arena ganha ou sente o resultado.
    const lutaram = Object.keys(b.time ?? { [p.lugar]: 1 }).map((l) => noLugar(p, +l)).filter(Boolean);
    if (b.fim === 'vitoria') {
      p.totalVitorias++;
      r.moedas = Math.round((b.onde ? premiar(p, b, r, rng) : PD.PREMIO_VITORIA[forma(p).estagio]) * (p.variante === 'dourada' ? 1.5 : 1));
      p.moedas += r.moedas;
      for (const q of lutaram) {
        if (!b.facil) q.vitorias++;
        q.animo = Math.min(MAX, q.animo + 1);
        if (q.poder < estagio(q).tetoPoder) ganhar(q, maisFraco(q), 1);
        afeto(q, AM.vitoria);
      }
      r.pista = buscarPista(p);
    } else {
      for (const q of lutaram) q.animo = Math.max(0, q.animo - 1);
      if (rng() < 0.2) adoecer(p, r.eventos);
    }
    return r;
  }

  // ---------- aventura ----------
  const AV = PD.AVENTURA;
  const REGIOES = Object.keys(PD.REGIOES);
  // passo: rivais já vencidos na trilha. Com a trilha feita falta o chefe, e depois dele a região está vencida.
  function regiao(p, id) {
    const i = REGIOES.indexOf(id), r = PD.REGIOES[id], passo = p.aventura[id] ?? 0;
    return { ...r, id, passo, total: r.trilha.length, noChefe: passo === r.trilha.length, vencida: passo > r.trilha.length, aberta: i === 0 || (p.aventura[REGIOES[i - 1]] ?? 0) > PD.REGIOES[REGIOES[i - 1]].trilha.length };
  }
  const regioesVencidas = (p) => REGIOES.filter((id) => regiao(p, id).vencida).length;
  const poderNaTrilha = (r, i) => Math.round(r.poder[0] + ((r.poder[1] - r.poder[0]) * i) / (r.trilha.length - 1));
  // Quem vem a seguir na trilha: { id, poder, chefe }.
  function proximoRival(p, id) {
    const r = regiao(p, id);
    return r.passo >= r.total ? { ...r.chefe, chefe: true } : { id: r.trilha[r.passo], poder: poderNaTrilha(r, r.passo), chefe: false };
  }

  // Sem "explorar", enfrenta o próximo da trilha ou o chefe. Explorar é só para região vencida.
  function novaAventura(p, id, explorar = false, rng = Math.random) {
    const r = regiao(p, id);
    if (!r.aberta) return nao('Vença o chefe da região anterior primeiro.');
    if (explorar && !r.vencida) return nao('Vença o chefe para explorar à vontade.');
    const pode = podeLutar(p);
    if (!pode.ok) return pode;
    let alvo = proximoRival(p, id);
    if (explorar) {
      const raro = rng() < AV.raroExplorar, lista = raro ? r.raros : r.trilha, i = Math.floor(rng() * lista.length);
      alvo = { id: lista[i], poder: raro ? r.poder[1] : poderNaTrilha(r, i), chefe: false };
    }
    const vida = Math.round(vidaDe(alvo.poder) * (alvo.chefe ? AV.vidaChefe : 1));
    const rival = lado(alvo.id, alvo.variante ?? sortearVariante(1, rng), alvo.poder, vida);
    return armar(p, rival, { onde: id, chefe: alvo.chefe, explorar, facil: alvo.poder < poderTotal(p) * AV.facil, confianca: 0, paciencia: AV.paciencia, fala: null, conversaEm: 0 }, rng);
  }

  // ---------- treinadores ----------
  // Cada região tem um, com um time que entra um de cada vez.
  function treinador(p, id) {
    const vencido = p.treinadores[id] ?? 0;
    return { ...PD.TREINADORES[id], id, vencido, aberto: regiao(p, id).aberta, moedas: Math.round(PD.REGIOES[id].moedas * (vencido ? AV.moedasDuelo[1] : AV.moedasDuelo[0])) };
  }
  function novoDuelo(p, id, rng = Math.random) {
    const d = treinador(p, id);
    if (!d.aberto) return nao('Vença o chefe da região anterior primeiro.');
    const pode = podeLutar(p);
    if (!pode.ok) return pode;
    const [rival, ...fila] = d.time.map(({ id: quem, poder, mutacao }) => ({ ...lado(quem, mutacao ? { mutacao, base: 'comum' } : 'comum', poder, vidaDe(poder)), herdados: mutacao ? [PD.ESSENCIAS[mutacao].golpe] : [], nome: PD.CRIATURAS[quem].nome }));
    return armar(p, rival, { onde: id, treinador: id, fila, dura: BT.dura + BT.duraPorPet * fila.length }, rng);
  }

  const guardarItem = (p, id) => { p.mochila[id] = (p.mochila[id] ?? 0) + 1; return id; };
  const guardarOvo = (p, ovo) => { p.ninho[ovo] = (p.ninho[ovo] ?? 0) + 1; return ovo; };
  // Anda na trilha e entrega o que foi achado. Devolve o prêmio em moedas.
  function premiar(p, b, r, rng) {
    if (b.treinador) {
      const { moedas, vencido } = treinador(p, b.treinador);
      p.treinadores[b.treinador] = vencido + 1;
      if (!vencido) r.essencia = guardarItem(p, PD.ESSENCIAS[PD.REGIOES[b.treinador].elemento].item);
      return moedas;
    }
    const reg = regiao(p, b.onde), revanche = b.chefe && reg.vencida;
    if (!reg.vencida) p.aventura[b.onde] = reg.passo + 1;
    const { chefe, revanche: denovo, trilha } = PD.MUTACAO;
    if (rng() < (revanche ? denovo : b.chefe ? chefe : trilha)) r.essencia = guardarItem(p, PD.ESSENCIAS[reg.elemento].item);
    if (b.chefe && !revanche) {
      r.conquistou = b.onde;
      r.ovo = guardarOvo(p, reg.elemento);
      if (b.onde === REGIOES.at(-1)) r.ovoExtra = guardarOvo(p, 'raro');
      if (!p.cenarios.includes(reg.cenario)) { p.cenarios.push(reg.cenario); r.cenario = reg.cenario; }
      return reg.moedas * AV.moedasChefe;
    }
    const sorte = rng();
    if (revanche && sorte < AV.raroRevanche) r.ovo = guardarOvo(p, 'raro');
    else if (sorte < (revanche ? AV.raroRevanche + AV.ovoRevanche : AV.ovoTrilha)) r.ovo = guardarOvo(p, reg.elemento);
    return reg.moedas * (revanche ? AV.moedasRevanche : 1);
  }

  // ---------- recrutar ----------
  function podeConversar(p, b) {
    if (!b.onde) return nao('Só na Aventura.');
    if (b.treinador) return nao('Pets de treinador não aceitam conversa.');
    if (b.chefe) return nao('Chefes não aceitam conversa.');
    if ((p.aliados[b.rival.id] ?? 0) >= AV.nivelMax) return nao('Já é aliado no nível máximo.');
    if (!b.paciencia) return nao('Ele não quer mais conversa.');
    if (b.t < b.conversaEm) return nao('Espere um pouco para falar de novo.');
    if (b.rival.hp > b.rival.max * AV.escuta) return nao('Só com metade da vida.');
    return sim();
  }
  // Ele diz algo, e o humor da fala indica a resposta. A luta espera, e a fala fica até ser respondida.
  function puxarConversa(p, b, rng = Math.random) {
    const pode = podeConversar(p, b);
    if (!pode.ok) return pode;
    if (!b.fala) {
      const humor = Object.keys(PD.FALAS)[Math.floor(rng() * Object.keys(PD.FALAS).length)];
      b.fala = { humor, texto: PD.FALAS[humor][Math.floor(rng() * PD.FALAS[humor].length)] };
    }
    return sim(b.fala.texto);
  }
  function confiar(p, b, r, quanto) {
    b.confianca = Math.min(AV.confianca, b.confianca + quanto);
    b.conversaEm = b.t + AV.folego * PD.arena.SEG;
    if (b.confianca < AV.confianca) return r;
    const { id } = b.rival, reg = regiao(p, b.onde);
    b.fim = 'aliado';
    p.totalBatalhas++;
    p.aliados[id] = Math.min(AV.nivelMax, (p.aliados[id] ?? 0) + 1);
    p.aliado ||= id;
    if (!reg.vencida) p.aventura[b.onde] = reg.passo + 1; // quem vira amigo também abre caminho
    r.aliado = { id, nivel: p.aliados[id] };
    return r;
  }
  function responder(p, b, resposta) {
    const r = relato();
    r.certa = resposta === b.fala.humor;
    b.fala = null;
    if (r.certa) return confiar(p, b, r, 1);
    b.paciencia--;
    b.confianca = Math.max(0, b.confianca - 1);
    b.conversaEm = b.t + AV.folego * PD.arena.SEG;
    b.rival.ia.proximo = b.t; // irritado, ataca na hora
    return r;
  }
  // Presente nunca irrita. O preferido do tipo vale por dois.
  function presentear(p, b, item) {
    const pode = podeConversar(p, b);
    if (!pode.ok) return pode;
    if (!p.mochila[item]) return nao('Você não tem esse item.');
    if (!--p.mochila[item]) delete p.mochila[item];
    const adorou = PD.TIPOS[PD.CRIATURAS[b.rival.id].tipo].presente === item;
    return sim('', { adorou, ...confiar(p, b, relato(), adorou ? 2 : 1) });
  }
  const PRESENTEAVEIS = Object.values(PD.TIPOS).map((t) => t.presente);

  // ---------- aliados ----------
  // O golpe mais avançado da espécie: Novato usa o próprio, Campeão a técnica, daí em diante o final.
  const golpeAliado = (id) => ataques(id).filter((a) => !a.falta).at(-1);
  function escolherAliado(p, id) {
    if (id && !p.aliados[id]) return nao('Ele ainda não é seu aliado.');
    p.aliado = id;
    return sim(id ? `${PD.CRIATURAS[id].nome} vai acompanhar ${nomeDe(p)}.` : 'Ninguém vai junto.');
  }

  // ---------- recomeçar do zero ----------
  // Um jogo como o de quem acabou de instalar. Só fica o que não é progresso: som, avisos e ritmo, e as marcas que
  // impedem contar duas vezes o que veio de fora (cartas do servidor, trocas a confirmar e passos já lidos).
  function recomecar(p, agora, rng) {
    const novo = novoPet(agora, undefined, rng), { correio, envios, passos, opcoes } = posses(p);
    return Object.assign(novo, { velocidade: p.velocidade, correio, envios, passos: { ...novo.passos, dias: passos.dias }, opcoes: { ...opcoes, tutorial: [] } });
  }

  // ---------- escolha do ovo ----------
  // O jogador escolhe só o elemento: qual dos três iniciais vem dentro é sorteio.
  const faltaEscolher = (p) => jogoNovo(p) && p.ovo === 'comum';
  // Dá um elemento ao ovo sem elemento que está chocando. Geração, herança e lembranças continuam.
  function escolherOvo(p, ovo, agora, rng) {
    if (p.id !== 'ovo') return nao('Só dá para escolher enquanto é um ovo.');
    if (p.ovo !== 'comum') return nao('Este ovo já tem elemento.');
    if (!PD.OVOS[ovo]?.elemento && !p.ninho[ovo]) return nao('Você não tem esse ovo.');
    const { geracao, heranca, total } = p, novo = novoPet(agora, p, rng, ovo);
    if (!PD.OVOS[ovo].elemento && !--novo.ninho[ovo]) delete novo.ninho[ovo];
    return sim(`${PD.OVOS[ovo].nome} no ninho!`, { pet: Object.assign(novo, { geracao, heranca, total }) });
  }

  // ---------- fim de uma vida e começo de outra ----------
  const herancaDe = (p) => {
    const { heranca } = estagio(p);
    return heranca ? Math.min(R.herancaMax, p.heranca + heranca + Math.floor(p.poder / 20)) : p.heranca;
  };

  // causa: 'doença', 'abandono' ou 'despedida'. Só a despedida deixa herança e deixa escolher o ovo que vem:
  // um de elemento, ou o raro do Ninho. Sem escolha, vem um do elemento de quem partiu.
  function renascer(p, agora, causa = 'despedida', rng, ovo = forma(p).elemento) {
    if (p.id === 'ovo') return null;
    if (!PD.OVOS[ovo]?.elemento && !p.ninho[ovo]) ovo = forma(p).elemento;
    const novo = novoPet(agora, p, rng, ovo);
    if (!PD.OVOS[ovo].elemento && !--novo.ninho[ovo]) delete novo.ninho[ovo];
    novo.total = { vitorias: p.total.vitorias + p.totalVitorias, treinos: p.total.treinos + p.treinos };
    novo.heranca = causa === 'despedida' ? herancaDe(p) : 0;
    lembrar(novo, p, causa, agora);
    return novo;
  }
  // Guarda no Memorial de "dono" a lembrança de quem se foi.
  function lembrar(dono, p, causa, agora) {
    dono.memorias.unshift({ id: p.id, variante: p.variante, ...(p.cor && { cor: p.cor }), nome: nomeDe(p), geracao: p.geracao, dias: Math.floor((agora - p.nascidoEm) / (1440 * MINUTO)), vitorias: p.totalVitorias, causa, quando: agora });
    dono.memorias.length = Math.min(dono.memorias.length, 30);
  }

  // ---------- loja, mochila e missões ----------
  function comprar(p, tipo, id) {
    const cenario = tipo === 'cenario';
    const { nome, preco } = (cenario ? PD.CENARIOS : PD.ITENS)[id];
    if (cenario && p.cenarios.includes(id)) { p.cenario = id; return sim(`Cenário: ${nome}.`); }
    if (!preco) return nao('Este só vencendo o chefe da região, na Aventura.');
    if (p.moedas < preco) return nao(`Faltam ${preco - p.moedas} moedas.`);
    p.moedas -= preco;
    if (cenario) { p.cenarios.push(id); p.cenario = id; } else p.mochila[id] = (p.mochila[id] ?? 0) + 1;
    return sim(`Comprou: ${nome}.`);
  }

  function usarItem(p, id) {
    const { nome, usar } = PD.ITENS[id];
    if (!p.mochila[id]) return nao('Você não tem esse item.');
    if (p.id === 'ovo') return nao('Espere o ovo chocar.');
    if (p.doente) return nao('Está doente. Dê remédio primeiro.');
    if (!usar(p)) return nao('Não faria efeito agora.');
    if (!--p.mochila[id]) delete p.mochila[id];
    return sim(`Usou: ${nome}.`);
  }

  function diaDe(t) {
    const d = new Date(t);
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  }

  function missoesDoDia(p, agora, rng = Math.random) {
    const dia = diaDe(agora);
    if (p.missoes.dia !== dia) {
      const ids = Object.keys(PD.MISSOES), lista = [];
      while (lista.length < 3) lista.push({ id: ids.splice(Math.floor(rng() * ids.length), 1)[0], feito: 0 });
      p.missoes = { dia, lista };
    }
    return p.missoes.lista;
  }

  // Conta uma ação nas missões e devolve os nomes das que terminaram agora.
  function contar(p, id, agora) {
    const m = missoesDoDia(p, agora).find((x) => x.id === id);
    const { meta, nome } = PD.MISSOES[id];
    if (!m || m.feito >= meta || ++m.feito < meta) return [];
    p.moedas += PD.PREMIO_MISSAO;
    if (!p.missoes.completou && p.missoes.lista.every((x) => x.feito >= PD.MISSOES[x.id].meta)) {
      const { moedas, item } = PD.PREMIO_TRES;
      p.missoes.completou = true;
      p.moedas += moedas;
      p.mochila[item] = (p.mochila[item] ?? 0) + 1;
    }
    return [nome];
  }
  // Uma por dia, para quando a missão não combina com o momento do pet.
  function trocarMissao(p, id, agora, rng = Math.random) {
    const lista = missoesDoDia(p, agora), i = lista.findIndex((m) => m.id === id);
    if (p.missoes.trocou) return nao('Só dá para trocar uma missão por dia.');
    if (i < 0 || lista[i].feito >= PD.MISSOES[id].meta) return nao('Essa missão já foi feita.');
    const outras = Object.keys(PD.MISSOES).filter((k) => !lista.some((m) => m.id === k));
    lista[i] = { id: outras[Math.floor(rng() * outras.length)], feito: 0 };
    p.missoes.trocou = true;
    return sim(`Missão nova: ${PD.MISSOES[lista[i].id].nome}.`);
  }

  // ---------- presente do dia e conquistas ----------
  const temPresente = (p, agora) => p.presente.dia !== diaDe(agora);
  function pegarPresente(p, agora) {
    if (!temPresente(p, agora)) return nao('O próximo presente chega amanhã.');
    const { item, moedas } = PD.PRESENTES[p.presente.passo];
    if (item) p.mochila[item] = (p.mochila[item] ?? 0) + 1; else p.moedas += moedas;
    p.presente = { dia: diaDe(agora), passo: (p.presente.passo + 1) % PD.PRESENTES.length };
    return sim(item ? `Ganhou: ${PD.ITENS[item].nome}. Está na Mochila.` : `Ganhou ${moedas} moedas!`);
  }

  // Marca e paga o que acabou de ser alcançado.
  function novasConquistas(p) {
    const novas = Object.entries(PD.CONQUISTAS).filter(([id, c]) => !p.conquistas.includes(id) && c.valor(p) >= c.meta);
    for (const [id, c] of novas) { p.conquistas.push(id); p.moedas += c.moedas; }
    return novas.map(([, c]) => c);
  }

  // Jogo que ainda não tem nada a perder: o primeiro ovo, antes de chocar.
  const jogoNovo = (p) => p.id === 'ovo' && p.geracao === 1 && p.dex.length === 1;

  // ---------- previsão ----------
  function frase(p) {
    if (p.id === 'ovo') return p.calor ? 'Quentinho' : 'Está com frio';
    if (dormindo(p)) return 'Dormindo';
    if (p.doente) return 'Está doente!';
    if (p.fome === 0) return 'Morrendo de fome!';
    if (p.animo === 0) return 'Triste';
    if (p.recupera) return 'De repouso';
    if (p.coco >= 3) return 'Quer limpeza';
    if (p.fome === 1) return 'Com fome';
    return 'Tudo bem';
  }

  // Simula o futuro sem ninguém cuidar. Cada item traz como o pet vai estar a partir de "t"
  // e, quando for o caso, o aviso daquele momento. É o que alimenta widgets e notificações.
  function prever(original, agora, maxPassos = Math.min(40000, 10500 * original.velocidade)) {
    const p = structuredClone(original);
    const nome = nomeDe(original);
    const linha = [];
    let antes = '';
    let mostrada = p.id; // a nova forma é surpresa até abrir o jogo
    let brilhou = false;
    const anotar = (t, aviso) => {
      const foto = {
        id: mostrada, ...(corDe(tinta(p, mostrada)) && { cor: corDe(tinta(p, mostrada)) }), nome, fome: p.fome, animo: p.animo, energia: p.energia,
        dorme: dormindo(p), frase: brilhou && !p.doente && p.fome ? 'Está brilhando!' : frase(p),
      };
      const chave = JSON.stringify(foto);
      if (chave === antes && !aviso) return;
      antes = chave;
      linha.push({ t: Math.round(t), ...foto, ...(aviso && { aviso }) });
    };
    const partida = (t) => ({ t: Math.round(t), id: 'ovo', nome: 'Ovo', fome: 0, animo: 0, energia: 0, dorme: false, frase: 'Um novo ovo chegou', aviso: `${nome} partiu e deixou um ovo.` });
    p.relogio = Math.min(p.relogio, agora);
    const fim = original.id === 'ovo' ? Infinity : partePorAbandono(p);
    anotar(agora);
    const dt = MINUTO / p.velocidade;
    for (let i = 0; i < maxPassos && p.relogio + dt < fim; i++) {
      const v = { fome: p.fome, animo: p.animo, coco: p.coco, minFatal: p.minFatal };
      const eventos = [];
      p.relogio += dt;
      passo(p, p.relogio, eventos);
      const tem = (tipo) => eventos.some((e) => e.tipo === tipo);
      let aviso = null;
      if (tem('evoluiu')) { aviso = brilhou ? null : original.id === 'ovo' ? 'O ovo está rachando! Venha ver.' : `${nome} está brilhando! Venha ver.`; brilhou = true; }
      else if (tem('partiu')) { linha.push(partida(p.relogio)); break; }
      else if (tem('recuperou')) aviso = `${nome} terminou o repouso e quer brincar.`;
      else if (tem('doente')) aviso = `${nome} ficou doente e precisa de remédio.`;
      else if (p.doente && v.minFatal < 24 * 60 && p.minFatal >= 24 * 60) aviso = `${nome} está doente há muito tempo. Se ninguém cuidar, vai partir.`;
      else if (v.fome > 0 && p.fome === 0) aviso = `${nome} está morrendo de fome!`;
      else if (v.fome > 1 && p.fome === 1) aviso = `${nome} está com fome.`;
      else if (v.animo > 0 && p.animo === 0) aviso = `${nome} está triste e sente sua falta.`;
      else if (v.coco < MAX_COCO && p.coco === MAX_COCO) aviso = `Que sujeira! ${nome} precisa de limpeza.`;
      if (p.relogio > agora) anotar(p.relogio, aviso);
    }
    if (fim === Infinity || linha.at(-1).frase === 'Um novo ovo chegou') return avisarTime(linha, original, agora, fim);
    // Quem foi deixado para trás avisa antes de partir, mesmo além do trecho simulado.
    for (const dias of R.avisosAbandono) {
      const t = deManha(p.visto + dias * DIA), resta = Math.max(1, Math.round((fim - t) / DIA));
      if (t <= agora) continue;
      const i = linha.findLastIndex((e) => e.t <= t);
      linha.splice(i + 1, 0, { ...linha[i], t, aviso: `${nome} sente sua falta. Se ninguém aparecer, vai embora em ${resta} dia${resta > 1 ? 's' : ''}.` });
    }
    linha.push(partida(fim));
    return avisarTime(linha, original, agora, fim);
  }
  // Junta à linha do selecionado os avisos importantes dos outros do time. Os que caem quase juntos viram um só.
  const JUNTA = 60 * MINUTO, IMPORTANTE = /morrendo de fome|ficou doente|muito tempo|sujeira|brilhando|rachando/;
  function avisarTime(linha, p, agora, fim) {
    const avisos = p.equipe.filter((g) => !g.viagem).flatMap((g) => prever(PD.comoDono(p, g), agora, PREVER_TIME * p.velocidade).filter((e) => e.aviso && IMPORTANTE.test(e.aviso)).map((e) => ({ t: e.t, aviso: e.aviso, nome: nomeDe(g) })));
    avisos.sort((x, y) => x.t - y.t);
    while (avisos.length) {
      const grupo = avisos.splice(0, avisos.filter((x) => x.t <= avisos[0].t + JUNTA).length), nomes = [...new Set(grupo.map((x) => x.nome))], { t } = grupo.at(-1);
      if (t >= fim) break;
      const i = linha.findLastIndex((e) => e.t <= t);
      if (i >= 0) linha.splice(i + 1, 0, { ...linha[i], t, aviso: nomes.length > 1 ? `${nomes.slice(0, -1).join(', ')} e ${nomes.at(-1)} precisam de você.` : grupo.at(-1).aviso });
    }
    return avisarViagens(linha, p, agora, fim);
  }
  // Quem volta de expedição de madrugada só avisa de manhã, como tudo o mais.
  function avisarViagens(linha, p, agora, fim) {
    for (const g of p.equipe) {
      const t = g.viagem && deManha(g.viagem.volta);
      if (!t || t <= agora || t >= fim) continue;
      const i = linha.findLastIndex((e) => e.t <= t);
      linha.splice(i + 1, 0, { ...linha[i], t: Math.round(t), aviso: `${nomeDe(g)} voltou da expedição. Venha ver o que trouxe!` });
    }
    return linha;
  }

  Object.assign(PD, {
    posses, lembrar, anotarForma, tinta, corDe, chanceBebe, regiao, regioesVencidas, proximoRival, novaAventura, podeConversar, puxarConversa, responder, presentear, PRESENTEAVEIS,
    golpeAliado, escolherAliado, escolherOvo, faltaEscolher, mutar, nomeDaForma, reservas, podeTrocar, trocarNaLuta, noLugar, treinador, novoDuelo,
    VERSAO_SALVO, temPresente, pegarPresente, novasConquistas, jogoNovo, recomecar, poderTotal,
    distribuir, completar, ganhar, atributosDeLuta, afeto, nivelAmizade, acariciar, buscarPista, temSegredo, requisitosVisiveis,
    migrar, nomeDe, tempos, visitar, requisitos, rotaAtual, rotaDaMeta, marcarMeta, pegarAchado, trocarMissao, ataques, herancaDe, vantagemElemento, vantagemTipo, comprar, usarItem, missoesDoDia, contar, prever,
    MAX, MAX_ENERGIA, novoPet, avancar, dormindo, noite, acordar, aquecer,
    alimentar, limpar, medicar, podeLutar, treinar, novaBatalha, atacar, queimar, forcaDoGolpe, concluir, NEUTRO, renascer, vantagem,
  });
})((globalThis.PD ??= {}));
