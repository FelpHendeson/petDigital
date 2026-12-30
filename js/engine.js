// Regras do pet, sem nada de tela: recebe o estado e o horário, altera o estado e devolve o que aconteceu.
(function (PD) {
  const MINUTO = 60000;
  const MAX = 4;
  const MAX_ENERGIA = 5;
  const MAX_COCO = 4;
  const R = PD.REGRAS;
  const DIA = 24 * 60 * MINUTO;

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
  // Pet de antes da 8.0: o poder vira atributos iguais, e a amizade é estimada pelo estágio e pelos descuidos.
  const AMIZADE_ANTIGA = { ovo: 0, bebe: 5, novato: 20, campeao: 40, supremo: 60, lendario: 80, fusao: 80 };
  function completar(q) {
    q.atributos = distribuir(q.poder, q.atributos);
    q.amizade ??= Math.max(0, AMIZADE_ANTIGA[forma(q).estagio] - 5 * q.erros);
    q.mimos ??= AM.mimos;
    q.cMimo ??= 0;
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
    aliados: { ...p.aliados }, // espécie: nível
    aliado: p.aliado ?? '', // quem acompanha o pet
    ninho: { ...p.ninho }, // ovo guardado: quantos
    equipe: [...(p.equipe ?? [])], // pets guardados (equipe.js)
    feitos: { viagens: 0, fusoes: 0, filhotes: 0, trofeus: 0, ...p.feitos },
    correio: { de: '', seq: 0, ...p.correio }, // última carta do servidor já aplicada neste jogo (online.js)
    envios: [...(p.envios ?? [])], // o que saiu numa troca e o servidor ainda não confirmou
    passos: { saldo: 0, total: 0, ...p.passos, dias: { ...p.passos?.dias } },
    pistas: { ...p.pistas }, // rota rara: quantos requisitos já foram revelados
    contaPista: p.contaPista ?? 0,
    opcoes: { som: true, vibrar: true, avisos: false, tutorial: [], ...p.opcoes },
  });

  const NOVIDADES = { variante: 'comum', ovo: 'comum', calor: 1, recupera: 0, sabe: false, minFatal: 0,
    cor: null, // mistura das cores dos pais, no formato das variantes
    herdados: [], // espécies de quem ele herdou o golpe próprio
    pais: null, descansaAte: 0 };

  const VERSAO_SALVO = 7;
  // Traz jogos salvos por versões antigas para o formato atual, sem perder o pet.
  function migrar(p, agora = Date.now()) {
    if (!p || !PD.CRIATURAS[p.id] || !(p.versao >= 1)) return null;
    if (p.versao === 1) p.moedas ??= 30 + p.totalVitorias * 10;
    // O que a versão 3 criou começa do zero: a ausência antes da atualização não conta como abandono.
    const jaJogava = !p.opcoes?.tutorial;
    Object.assign(p, { ...NOVIDADES, bebe: sortearBebe(), apelido: '', amuleto: false, visto: agora, ...p, ...posses(p), versao: VERSAO_SALVO });
    [p, ...p.equipe].forEach(completar);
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
  // A cor com que o pet é desenhado: a da casca enquanto é um ovo especial, a da variante depois.
  const tinta = (p, id = p.id) => p.cor ?? (id === 'ovo' && p.ovo !== 'comum' ? p.ovo : p.variante);
  const corDe = (qual) => (Array.isArray(qual) ? qual : (PD.VARIANTES[qual] ?? PD.OVOS[qual])?.cor);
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

  function novoPet(agora, anterior, rng = Math.random, ovo = 'comum') {
    return {
      ...posses(anterior), ...NOVIDADES,
      ovo,
      variante: PD.OVOS[ovo].variante ? varianteRara(rng) : sortearVariante(anterior ? anterior.geracao + 1 : 1, rng),
      bebe: sortearBebe(rng, ovo),
      apelido: '', amuleto: false,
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
    faminto: (p) => p.fome === 0 || p.animo === 0,
    dieta: (p, v) => (v === 'doce' ? p.doce > p.carne : p.carne > p.doce),
    errosMax: (p, v) => p.erros <= v,
  };
  // Condições de chegar a um número: { quanto o pet já tem }.
  const CONTAS = {
    errosMin: (p) => p.erros, vitorias: (p) => p.vitorias, amizade: (p) => p.amizade,
    ...Object.fromEntries(ATRIBUTOS.map((a) => [a, (p) => p.atributos[a]])),
  };
  const cumpre = (p, k, v) => (CONTAS[k] ? CONTAS[k](p) >= v : TESTES[k](p, v));
  const TEXTOS = {
    sorteio: (v) => {
      const ovos = Object.entries(PD.OVOS).filter(([id, o]) => id !== 'raro' && chanceBebe(id, v) > 0.3).map(([, o]) => o.nome);
      return `Na sorte: ${ovos.join(' ou ')}, ou mais raro nos outros`;
    },
    faminto: () => 'Bebê com fome ou ânimo zerado',
    dieta: (v) => (v === 'doce' ? 'Mais doce do que carne' : 'Mais carne do que doce'),
    errosMin: (v) => `${v} ou mais descuidos`,
    errosMax: (v) => (v ? `Até ${v} descuido${v > 1 ? 's' : ''}` : 'Nenhum descuido'),
    vitorias: (v) => `${v} vitórias`,
    amizade: (v) => `Amizade ${v}`,
    ...Object.fromEntries(ATRIBUTOS.map((a) => [a, (v) => `${PD.ATRIBUTOS[a].nome} ${v}`])),
  };
  const NOTAS = { dieta: (p) => `carne ${p.carne}, doce ${p.doce}`, errosMax: (p) => `agora ${p.erros}` };
  // Condições de uma rota em texto. Com "p", diz também como o pet está em cada uma: "feito" de "meta", ou uma nota.
  function requisitos([, quando], p) {
    return Object.entries(quando).map(([k, v]) => ({
      id: k, texto: TEXTOS[k](v), ok: !!p && cumpre(p, k, v),
      ...(p && CONTAS[k] && { feito: CONTAS[k](p), meta: v }), ...(p && NOTAS[k] && { nota: NOTAS[k](p) }),
    }));
  }
  const rotaAtual = (p) => (PD.ROTAS[p.id] ?? []).find(([, q]) => Object.entries(q).every(([k, v]) => cumpre(p, k, v)));

  // ---------- pistas ----------
  // Quantos requisitos de uma rota o jogador já conhece. Forma já descoberta não tem segredo.
  const conhecidos = (p, de, [para, quando, rara]) => (!rara || p.dex.includes(para) ? Object.keys(quando).length : (p.pistas[`${de}>${para}`] ?? 0));
  const temSegredo = (p) => (PD.ROTAS[p.id] ?? []).filter((r) => conhecidos(p, p.id, r) < Object.keys(r[1]).length);
  // Como "requisitos", mas o que ainda é segredo vem só como { oculto: true }. "de" é de onde a rota sai.
  const requisitosVisiveis = (p, de, rota) => requisitos(rota, de === p.id ? p : undefined).map((q, i) => (i < conhecidos(p, de, rota) ? q : { oculto: true, texto: '???', ok: false }));
  // Conta uma vitória ou treino perfeito. Na hora certa revela um requisito e devolve { para, texto }.
  function buscarPista(p) {
    const [rota] = temSegredo(p);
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
      idade: 0, erros: 0, vitorias: 0, carne: 0, doce: 0,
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
    p.visto = agora;
    if (p.doente) p.sabe = true;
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

  const nao = (msg) => ({ ok: false, msg });
  const sim = (msg, extra) => ({ ok: true, msg, ...extra });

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
  // no golpe final, Defesa no dano recebido e Agilidade no tempo para se defender. Mesma conta de interno.retrato.
  const NEUTRO = { ataque: 1, defesa: 1, agilidade: 1, tecnica: 1 };
  function atributosDeLuta(p) {
    const { forca = 0, defesa = 0, agilidade = 0, mente = 0 } = p.atributos ?? {}, media = (forca + defesa + agilidade + mente) / 4;
    const vezes = (v) => Math.round((1 + (PD.BATALHA.perfil * (v - media)) / (estagio(p).tetoPoder || 1)) * 100) / 100;
    return { ataque: vezes(forca), defesa: vezes(defesa), agilidade: vezes(agilidade), tecnica: vezes(mente) };
  }
  const vidaDe = (poder) => Math.round(50 + poder * 1.5);
  const lado = (quem, variante, poder, hp) => ({ id: quem, variante, poder, hp, max: hp, carga: 1, queima: 0, escudo: false, fraco: 0, preso: false, perfil: NEUTRO });
  function armar(p, rival, extra, rng) {
    p.energia--;
    const meu = poderTotal(p);
    const minha = Math.round(vidaDe(meu) * (p.amuleto ? 1.3 : 1) * (p.variante === 'cristal' ? 1.15 : 1));
    p.amuleto = false;
    const aliado = p.aliados[p.aliado] ? { id: p.aliado, nivel: p.aliados[p.aliado], usado: false } : null;
    return sim('', { batalha: preparar({ eu: { ...lado(p.id, tinta(p), meu, minha), herdados: p.herdados, perfil: atributosDeLuta(p) }, rival, aliado, fim: null, ...extra }, rng) });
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

  // Os quatro ataques de uma criatura, mais os que ela herdou. "gesto" é como se executa (gestos.js);
  // "alvo" e "ritmo" são o tamanho e a velocidade da mira.
  function ataques(id, herdados = []) {
    const c = PD.CRIATURAS[id], e = PD.ELEMENTOS[c.elemento];
    const nivel = Object.keys(PD.ESTAGIOS).indexOf(c.estagio);
    return [
      { id: 'rapido', nome: 'Investida', custo: 0, mult: 0.7, gesto: 'toques', desc: 'Sem elemento. Rende 1 de carga.' },
      { id: 'especial', nome: c.golpe, custo: 1, mult: 1.1, gesto: 'mira', alvo: 0.16, ritmo: 720, desc: 'Golpe próprio.' },
      { id: 'tecnica', nome: e.tecnica, custo: 2, mult: 0.8, gesto: 'alvos', efeito: e.efeito, desc: PD.EFEITOS[e.efeito], falta: nivel < 3 && 'Campeão' },
      { id: 'final', nome: e.final, custo: 3, mult: 2.1, gesto: 'segurar', desc: 'Muito forte e difícil de acertar.', falta: nivel < 4 && 'Supremo' },
      ...herdados.filter((h) => h !== id).map((h) => ({ id: `herdado-${h}`, de: h, nome: PD.CRIATURAS[h].golpe, custo: 1, mult: 1, gesto: 'mira', alvo: 0.16, ritmo: 720, desc: `Herdado, de ${PD.ELEMENTOS[PD.CRIATURAS[h].elemento].nome}.` })),
    ];
  }
  const CARGA_MAX = 3;
  const BT = PD.BATALHA;

  function atacar(de, para, ataque, precisao, forca) {
    const notas = [];
    de.carga = Math.min(CARGA_MAX, de.carga - ataque.custo + (ataque.custo ? 0 : 1) + (precisao >= BT.perfeita ? 1 : 0));
    const vant = ataque.custo ? vantagem(ataque.de ?? de.id, para.id) : vantagemTipo(de.id, para.id);
    let dano = (8 + de.poder * 0.35) * ataque.mult * forca * vant;
    if (de.fraco) { dano *= 0.6; de.fraco--; }
    if (para.escudo) { dano *= 0.5; para.escudo = false; notas.push('O escudo segurou metade.'); }
    dano = Math.max(1, Math.round(dano));
    para.hp = Math.max(0, para.hp - dano);
    const curar = (n) => { de.hp = Math.min(de.max, de.hp + Math.round(n)); };
    if (ataque.efeito === 'queima') { para.queima = 3; notas.push('Está em chamas!'); }
    if (ataque.efeito === 'drena') { curar(dano / 2); notas.push('Sugou vida!'); }
    if (ataque.efeito === 'paralisa') { para.preso = true; notas.push('Paralisou!'); }
    if (ataque.efeito === 'escudo') { de.escudo = true; notas.push('Ergueu um escudo!'); }
    if (ataque.efeito === 'cura') { curar(de.max / 5); notas.push('Recuperou vida!'); }
    if (ataque.efeito === 'fraqueza') { para.fraco = 2; notas.push('Enfraqueceu!'); }
    return { dano, notas };
  }
  function queimar(quem) {
    if (!quem.queima || !quem.hp) return 0;
    quem.queima--;
    const n = Math.min(quem.hp, Math.max(1, Math.round(quem.max * 0.06)));
    quem.hp -= n;
    return n;
  }

  // Todo turno devolve o mesmo relato: { meu, dele, golpeDele, presoRival, furia, meio, moedas, eventos, ... }.
  const relato = () => ({ meu: null, dele: null, golpeDele: null, presoRival: false, furia: false, espera: false, eventos: [], moedas: 0 });
  const foto = (b) => ({ eu: b.eu.hp, rival: b.rival.hp });
  // Online, o servidor refaz a luta: a precisão vai arredondada, igual nos dois lados.
  const medir = (b, v) => { const n = limitar(v || 0, 0, 1); return b.online ? Math.round(n * 1000) / 1000 : n; };
  const carregar = (quem) => { quem.carga = Math.min(CARGA_MAX, quem.carga + 1); };

  // O rival escolhe agora o que fará na próxima vez dele, e a tela mostra. Nunca duas guardas seguidas.
  function preparar(b, rng) {
    const { rival } = b, sorte = rng(), opcoes = ataques(rival.id, rival.herdados).filter((a) => !a.falta && a.custo <= rival.carga);
    const guarda = rival.carga < CARGA_MAX && rival.prepara !== 'guarda' ? BT.guardaRival : 0;
    rival.prepara = sorte < guarda ? 'guarda' : opcoes[Math.floor((sorte - guarda) / (1 - guarda) * opcoes.length)].id;
    return b;
  }
  const pesoDoPerfil = (de, para, qual) => (qual === 'tecnica' || qual === 'final' ? de.perfil.tecnica : de.perfil.ataque) / para.perfil.defesa;
  const golpePreparado = (b) => ataques(b.rival.id, b.rival.herdados).find((a) => a.id === b.rival.prepara) ?? null; // null: guarda

  // A nossa metade do turno: "qual" é um ataque ou 'guarda', e a precisão vai de 0 a 1 (na mosca).
  // Se o relato vier com "espera", o golpe do rival está no ar: o turno só acaba com defender().
  function golpear(p, b, qual, precisao, rng = Math.random) {
    const mira = medir(b, precisao), r = relato();
    if (b.online) b.jogadas.push([qual, mira, 0]);
    if (qual === 'guarda') { carregar(b.eu); b.guarda = r.guarda = true; }
    else {
      b.ritmo = !b.ultimo || b.ultimo === qual ? 0 : Math.min(BT.ritmoMax, b.ritmo + 1);
      b.ultimo = qual;
      r.contra = !!b.contra;
      b.contra = false;
      r.bloqueio = b.rival.prepara === 'guarda' && qual !== 'tecnica'; // a técnica passa pela guarda
      r.meu = atacar(b.eu, b.rival, ataques(b.eu.id, b.eu.herdados).find((a) => a.id === qual), mira, (0.3 + mira * 1.2) * (1 + b.ritmo * BT.ritmo) * (r.contra ? 1 + BT.contra : 1) * (r.bloqueio ? BT.guarda : 1) * pesoDoPerfil(b.eu, b.rival, qual));
    }
    r.queimaRival = queimar(b.rival);
    enfurecer(b, r);
    return vezDoRival(p, b, r, rng);
  }

  function vezDoRival(p, b, r, rng) {
    r.meio = foto(b); // vida no meio do turno, para a tela mostrar por partes
    if (b.rival.hp && b.rival.preso) { b.rival.preso = false; r.presoRival = true; }
    else if (b.rival.hp && b.rival.prepara === 'guarda') { carregar(b.rival); r.guardaRival = true; preparar(b, rng); }
    else if (b.rival.hp) { r.espera = true; b.espera = r; return r; }
    return fecharTurno(p, b, r, rng);
  }
  // A outra metade. precisao: 0 (não defendeu) a 1 (no instante exato).
  function defender(p, b, precisao, rng = Math.random) {
    const r = b.espera, defesa = medir(b, precisao), golpe = golpePreparado(b);
    b.espera = null; r.espera = false;
    if (b.online) b.jogadas.at(-1)[2] = defesa;
    r.golpeDele = golpe.nome;
    r.dele = atacar(b.rival, b.eu, golpe, 0, (0.5 + rng() * 0.7) * BT.forcaRival * (1 - BT.defesa * defesa) * (b.guarda ? BT.guarda : 1) * pesoDoPerfil(b.rival, b.eu, golpe.id));
    r.defesa = defesa;
    if (b.guarda) b.contra = true;
    r.perfeita = defesa >= BT.perfeita;
    if (r.perfeita) carregar(b.eu);
    preparar(b, rng);
    return fecharTurno(p, b, r, rng);
  }
  function fecharTurno(p, b, r, rng) {
    if (b.rival.hp) r.queimaEu = queimar(b.eu);
    b.guarda = false;
    return terminar(p, b, r, rng);
  }

  function terminar(p, b, r, rng) {
    if (b.online && b.jogadas.length >= PD.ONLINE.turnos && b.rival.hp) b.eu.hp = 0;
    if (b.rival.hp && b.eu.hp) return r;
    b.fim = b.eu.hp ? 'vitoria' : 'derrota';
    if (b.online) return r; // energia, vitória e prêmio só com o servidor (online.js)
    p.totalBatalhas++;
    if (b.fim === 'vitoria') {
      p.totalVitorias++;
      if (!b.facil) p.vitorias++;
      r.moedas = Math.round((b.onde ? premiar(p, b, r, rng) : PD.PREMIO_VITORIA[forma(p).estagio]) * (p.variante === 'dourada' ? 1.5 : 1));
      p.moedas += r.moedas;
      p.animo = Math.min(MAX, p.animo + 1);
      if (p.poder < estagio(p).tetoPoder) ganhar(p, maisFraco(p), 1);
      afeto(p, AM.vitoria);
      r.pista = buscarPista(p);
    } else {
      p.animo = Math.max(0, p.animo - 1);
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
    if (alvo.chefe) rival.carga = 2;
    return armar(p, rival, { onde: id, chefe: alvo.chefe, explorar, facil: alvo.poder < poderTotal(p) * AV.facil, confianca: 0, paciencia: AV.paciencia, fala: null }, rng);
  }

  // Uma vez por luta, ao cair para metade da vida, o chefe enche a carga.
  function enfurecer(b, r) {
    if (!b.chefe || b.furia || !b.rival.hp || b.rival.hp > b.rival.max / 2) return;
    b.furia = r.furia = true;
    b.rival.carga = CARGA_MAX;
    b.rival.prepara = golpeAliado(b.rival.id).id; // e já anuncia o mais forte que tem
  }

  const guardarOvo = (p, ovo) => { p.ninho[ovo] = (p.ninho[ovo] ?? 0) + 1; return ovo; };
  // Anda na trilha e entrega o que foi achado. Devolve o prêmio em moedas.
  function premiar(p, b, r, rng) {
    const reg = regiao(p, b.onde), revanche = b.chefe && reg.vencida;
    if (!reg.vencida) p.aventura[b.onde] = reg.passo + 1;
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
    if (b.chefe) return nao('Chefes não aceitam conversa.');
    if ((p.aliados[b.rival.id] ?? 0) >= AV.nivelMax) return nao('Já é aliado no nível máximo.');
    if (!b.paciencia) return nao('Ele não quer mais conversa.');
    if (b.rival.hp > b.rival.max * AV.escuta) return nao('Só com metade da vida.');
    return sim();
  }
  // Ele diz algo, e o humor da fala indica a resposta. Não gasta a vez, e a fala fica até ser respondida.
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
    r.meio = foto(b);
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
  function responder(p, b, resposta, rng = Math.random) {
    const r = relato();
    r.certa = resposta === b.fala.humor;
    b.fala = null;
    if (r.certa) return confiar(p, b, r, 1);
    b.paciencia--;
    b.confianca = Math.max(0, b.confianca - 1);
    return vezDoRival(p, b, r, rng);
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
  // Uma vez por luta e sem gastar a vez. O que o golpe cura ou protege vale para o pet.
  function chamarAliado(p, b, rng = Math.random) {
    if (!b.aliado || b.aliado.usado) return nao('Ele já ajudou nesta luta.');
    b.aliado.usado = true;
    const r = relato(), { id, nivel } = b.aliado;
    const ele = { ...b.eu, id, poder: b.eu.poder * AV.forcaAliado[nivel - 1], carga: CARGA_MAX, fraco: 0 };
    r.meu = atacar(ele, b.rival, golpeAliado(id), 0, 1);
    b.eu.hp = ele.hp;
    b.eu.escudo = ele.escudo;
    enfurecer(b, r);
    r.meio = foto(b);
    return sim('', terminar(p, b, r, rng));
  }
  function escolherAliado(p, id) {
    if (id && !p.aliados[id]) return nao('Ele ainda não é seu aliado.');
    p.aliado = id;
    return sim(id ? `${PD.CRIATURAS[id].nome} vai acompanhar ${nomeDe(p)}.` : 'Ninguém vai junto.');
  }

  // Troca o ovo comum que está chocando por um do Ninho. Geração, herança e lembranças continuam.
  function trocarOvo(p, ovo, agora, rng) {
    if (p.id !== 'ovo') return nao('Só dá para trocar enquanto é um ovo.');
    if (p.ovo !== 'comum') return nao('Este já é um ovo especial.');
    if (!p.ninho[ovo]) return nao('Você não tem esse ovo.');
    const { geracao, heranca, total } = p, novo = novoPet(agora, p, rng, ovo);
    if (!--novo.ninho[ovo]) delete novo.ninho[ovo];
    return sim(`${PD.OVOS[ovo].nome} no ninho!`, { pet: Object.assign(novo, { geracao, heranca, total }) });
  }

  // ---------- fim de uma vida e começo de outra ----------
  const herancaDe = (p) => {
    const { heranca } = estagio(p);
    return heranca ? Math.min(R.herancaMax, p.heranca + heranca + Math.floor(p.poder / 20)) : p.heranca;
  };

  // causa: 'doença', 'abandono' ou 'despedida'. Só a despedida deixa herança.
  function renascer(p, agora, causa = 'despedida', rng, ovo = 'comum') {
    if (p.id === 'ovo') return null;
    if (ovo !== 'comum' && !p.ninho[ovo]) ovo = 'comum';
    const novo = novoPet(agora, p, rng, ovo);
    if (ovo !== 'comum' && !--novo.ninho[ovo]) delete novo.ninho[ovo];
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
    return [nome];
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
    if (fim === Infinity || linha.at(-1).frase === 'Um novo ovo chegou') return avisarViagens(linha, original, agora, fim);
    // Quem foi deixado para trás avisa antes de partir, mesmo além do trecho simulado.
    for (const dias of R.avisosAbandono) {
      const t = deManha(p.visto + dias * DIA), resta = Math.max(1, Math.round((fim - t) / DIA));
      if (t <= agora) continue;
      const i = linha.findLastIndex((e) => e.t <= t);
      linha.splice(i + 1, 0, { ...linha[i], t, aviso: `${nome} sente sua falta. Se ninguém aparecer, vai embora em ${resta} dia${resta > 1 ? 's' : ''}.` });
    }
    linha.push(partida(fim));
    return avisarViagens(linha, original, agora, fim);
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
    golpeAliado, chamarAliado, escolherAliado, trocarOvo,
    VERSAO_SALVO, temPresente, pegarPresente, novasConquistas, jogoNovo, poderTotal,
    distribuir, completar, ganhar, atributosDeLuta, afeto, nivelAmizade, acariciar, buscarPista, temSegredo, requisitosVisiveis,
    migrar, nomeDe, tempos, visitar, requisitos, rotaAtual, ataques, herancaDe, vantagemElemento, vantagemTipo, CARGA_MAX, comprar, usarItem, missoesDoDia, contar, prever,
    MAX, MAX_ENERGIA, novoPet, avancar, dormindo, noite, acordar, aquecer,
    alimentar, limpar, medicar, podeLutar, treinar, novaBatalha, preparar, golpePreparado, golpear, defender, NEUTRO, renascer, vantagem,
  });
})((globalThis.PD ??= {}));
