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
    opcoes: { som: true, vibrar: true, avisos: false, tutorial: [], ...p.opcoes },
  });

  const NOVIDADES = { variante: 'comum', calor: 1, recupera: 0, sabe: false, minFatal: 0, treinosFase: 0 };

  const VERSAO_SALVO = 3;
  // Traz jogos salvos por versões antigas para o formato atual, sem perder o pet.
  function migrar(p, agora = Date.now()) {
    if (!p || !PD.CRIATURAS[p.id] || !(p.versao >= 1)) return null;
    if (p.versao === 1) p.moedas ??= 30 + p.totalVitorias * 10;
    // O que a versão 3 criou começa do zero: a ausência antes da atualização não conta como abandono.
    const jaJogava = !p.opcoes?.tutorial;
    Object.assign(p, posses(p), { ...NOVIDADES, bebe: sortearBebe(), apelido: '', amuleto: false, visto: agora, ...p, versao: VERSAO_SALVO });
    if (jaJogava) p.opcoes = { ...p.opcoes, tutorial: ['ovo', 'bebe', 'novato'] }; // quem veio de antes do tutorial não precisa dele
    return p;
  }

  const nomeDe = (p) => p.apelido || PD.CRIATURAS[p.id].nome;

  // O bebê é sorteado quando o ovo aparece e fica guardado nele: fechar e abrir o jogo não muda a sorte.
  const sortearBebe = (rng = Math.random) => PD.ROTAS.ovo[Math.floor(rng() * PD.ROTAS.ovo.length)][0];
  function sortearVariante(geracao, rng) {
    let sorte = rng() / Math.min(2, 1 + (geracao - 1) * 0.1); // gerações avançadas têm mais chance
    for (const [id, v] of Object.entries(PD.VARIANTES)) if ((sorte -= v.chance) < 0) return id;
    return 'comum';
  }
  function anotarForma(p) {
    if (!p.dex.includes(p.id)) p.dex.push(p.id);
    const chave = `${p.id}:${p.variante}`;
    if (p.variante !== 'comum' && !p.dexVariantes.includes(chave)) p.dexVariantes.push(chave);
  }
  PD.trocarVariante = (p, rng = Math.random) => {
    const outras = Object.keys(PD.VARIANTES).filter((v) => v !== p.variante && v !== 'comum');
    p.variante = outras[Math.floor(rng() * outras.length)];
    anotarForma(p);
    return true;
  };

  function novoPet(agora, anterior, rng = Math.random) {
    return {
      ...posses(anterior), ...NOVIDADES,
      variante: sortearVariante(anterior ? anterior.geracao + 1 : 1, rng),
      bebe: sortearBebe(rng),
      apelido: '', amuleto: false,
      versao: VERSAO_SALVO, id: 'ovo', relogio: agora, nascidoEm: agora, visto: agora,
      idade: 0, fome: 2, animo: 2, energia: MAX_ENERGIA, coco: 0,
      doente: false, minDoente: 0, minFome: 0, minTriste: 0, minSujo: 0,
      cFome: 0, cAnimo: 0, cCoco: 0, cEnergia: 0, cDoce: 0, docesSeguidos: 0,
      erros: 0, vitorias: 0, carne: 0, doce: 0,
      poder: 0, treinos: 0, totalVitorias: 0, totalBatalhas: 0,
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
    eventos.push({ tipo: 'descuido', motivo });
  }

  // ---------- evolução ----------
  const TESTES = {
    sorteio: (p, v) => p.bebe === v,
    faminto: (p) => p.fome === 0 || p.animo === 0,
    dieta: (p, v) => (v === 'doce' ? p.doce > p.carne : p.carne > p.doce),
    errosMin: (p, v) => p.erros >= v,
    errosMax: (p, v) => p.erros <= v,
    vitorias: (p, v) => p.vitorias >= v,
    treinos: (p, v) => p.treinosFase >= v,
  };
  const TEXTOS = {
    sorteio: () => `Na sorte, 1 chance em ${PD.ROTAS.ovo.length}`,
    faminto: () => 'Bebê com fome ou ânimo zerado',
    dieta: (v) => (v === 'doce' ? 'Mais doce do que carne' : 'Mais carne do que doce'),
    errosMin: (v) => `${v} ou mais descuidos`,
    errosMax: (v) => (v ? `Até ${v} descuido${v > 1 ? 's' : ''}` : 'Nenhum descuido'),
    vitorias: (v) => `${v} vitórias`,
    treinos: (v) => `${v} treinos`,
  };
  // Condições de uma rota em texto. Com "p", diz também se cada uma já foi cumprida.
  function requisitos([, quando], p) {
    return Object.entries(quando).map(([k, v]) => ({
      texto: TEXTOS[k](v), ok: !!p && TESTES[k](p, v),
      feito: !p ? null : k === 'vitorias' ? Math.min(v, p.vitorias) : k === 'treinos' ? Math.min(v, p.treinosFase) : null,
    }));
  }
  const rotaAtual = (p) => (PD.ROTAS[p.id] ?? []).find(([, q]) => Object.entries(q).every(([k, v]) => TESTES[k](p, v)));

  function evoluir(p, eventos) {
    if (!PD.ROTAS[p.id] || p.idade < estagio(p).dura || p.doente) return;
    const rota = rotaAtual(p);
    if (!rota) return;
    const [para] = rota;
    const de = p.id;
    p.id = para;
    Object.assign(p, {
      idade: 0, erros: 0, vitorias: 0, carne: 0, doce: 0, treinosFase: 0,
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
    return sim('Tudo limpinho.');
  }

  function medicar(p) {
    if (!p.doente && p.recupera) return nao('Já tomou o remédio. Falta só o repouso.');
    if (!p.doente) return nao('Não precisa de remédio agora.');
    p.doente = false; p.minDoente = p.minFatal = 0; p.recupera = R.recuperacao;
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

  function treinar(p, acertos) {
    const pode = podeLutar(p);
    if (!pode.ok) return pode;
    p.energia--; p.treinos++; p.treinosFase++;
    const antes = p.poder;
    p.poder = Math.max(antes, Math.min(estagio(p).tetoPoder, antes + acertos));
    if (acertos === 3) { p.animo = Math.min(MAX, p.animo + 1); p.moedas += 3; }
    const ganho = p.poder - antes;
    if (acertos && !ganho) return sim('Já chegou ao limite deste estágio.', { ganho });
    return sim(ganho ? `Poder +${ganho}!` : 'Errou tudo. Tente de novo.', { ganho });
  }

  function novaBatalha(p, rng = Math.random) {
    const pode = podeLutar(p);
    if (!pode.ok) return pode;
    p.energia--;
    const rivais = Object.keys(PD.CRIATURAS).filter(
      (id) => PD.CRIATURAS[id].estagio === forma(p).estagio);
    const id = rivais[Math.floor(rng() * rivais.length)];
    const meu = poderTotal(p);
    const vida = (poder) => Math.round(50 + poder * 1.5);
    const minha = Math.round(vida(meu) * (p.amuleto ? 1.3 : 1) * (p.variante === 'cristal' ? 1.15 : 1));
    p.amuleto = false;
    const dele = Math.round(PD.CRIATURAS[id].base * (0.9 + Math.min(0.5, p.vitorias * 0.04)) + p.poder * 0.5);
    const lado = (quem, variante, poder, hp) => ({ id: quem, variante, poder, hp, max: hp, carga: 1, queima: 0, escudo: false, fraco: 0, preso: false });
    return sim('', {
      batalha: {
        eu: lado(p.id, p.variante, meu, minha),
        rival: lado(id, sortearVariante(1, rng), dele, vida(dele)),
        fim: null,
      },
    });
  }

  const vence = (tabela, a, b) => (tabela[a].vence === b ? 1 : 0) - (tabela[b].vence === a ? 1 : 0);
  const vantagemElemento = (a, b) => {
    const ea = PD.CRIATURAS[a].elemento, eb = PD.CRIATURAS[b].elemento;
    if (PD.ELEMENTOS[ea].vence === eb) return 1.25; // luz e sombra se ferem mais, dos dois lados
    return PD.ELEMENTOS[eb].vence === ea ? 0.8 : 1;
  };
  const vantagemTipo = (a, b) => [0.87, 1, 1.15][1 + vence(PD.TIPOS, PD.CRIATURAS[a].tipo, PD.CRIATURAS[b].tipo)];
  const vantagem = (a, b) => vantagemElemento(a, b) * vantagemTipo(a, b);

  // Os quatro ataques de uma criatura. "alvo" e "ritmo" são o tamanho e a velocidade da mira.
  function ataques(id) {
    const c = PD.CRIATURAS[id], e = PD.ELEMENTOS[c.elemento];
    const nivel = Object.keys(PD.ESTAGIOS).indexOf(c.estagio);
    return [
      { id: 'rapido', nome: 'Investida', custo: 0, mult: 0.7, alvo: 0.24, ritmo: 860, desc: 'Sem elemento. Rende 1 de carga.' },
      { id: 'especial', nome: c.golpe, custo: 1, mult: 1.1, alvo: 0.16, ritmo: 720, desc: 'O golpe próprio da criatura.' },
      { id: 'tecnica', nome: e.tecnica, custo: 2, mult: 0.8, alvo: 0.16, ritmo: 720, efeito: e.efeito, desc: PD.EFEITOS[e.efeito], falta: nivel < 3 && 'Campeão' },
      { id: 'final', nome: e.final, custo: 3, mult: 2.1, alvo: 0.1, ritmo: 560, desc: 'Muito forte e difícil de mirar.', falta: nivel < 4 && 'Supremo' },
    ];
  }
  const CARGA_MAX = 3;

  function atacar(de, para, ataque, precisao, forca) {
    const notas = [];
    de.carga = Math.min(CARGA_MAX, de.carga - ataque.custo + (ataque.custo ? 0 : 1) + (precisao >= 0.92 ? 1 : 0));
    const vant = ataque.custo ? vantagem(de.id, para.id) : vantagemTipo(de.id, para.id);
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

  // Um turno inteiro. precisao: 0 (longe do alvo) a 1 (na mosca).
  function golpear(p, b, qual, precisao, rng = Math.random) {
    const mira = limitar(precisao, 0, 1);
    const ataque = ataques(b.eu.id).find((a) => a.id === qual);
    const r = { meu: atacar(b.eu, b.rival, ataque, mira, 0.3 + mira * 1.2), dele: null, golpeDele: null, presoRival: false, eventos: [], moedas: 0 };
    r.queimaRival = queimar(b.rival);
    r.meio = { eu: b.eu.hp, rival: b.rival.hp }; // vida no meio do turno, para a tela mostrar por partes
    if (b.rival.hp && b.rival.preso) { b.rival.preso = false; r.presoRival = true; }
    else if (b.rival.hp) {
      const opcoes = ataques(b.rival.id).filter((a) => !a.falta && a.custo <= b.rival.carga);
      const golpe = opcoes[Math.floor(rng() * opcoes.length)];
      r.golpeDele = golpe.nome;
      r.dele = atacar(b.rival, b.eu, golpe, 0, 0.5 + rng() * 0.7);
    }
    if (b.rival.hp) r.queimaEu = queimar(b.eu);
    if (!b.rival.hp || !b.eu.hp) {
      b.fim = b.eu.hp ? 'vitoria' : 'derrota';
      p.totalBatalhas++;
      if (b.fim === 'vitoria') {
        p.vitorias++; p.totalVitorias++;
        r.moedas = Math.round(PD.PREMIO_VITORIA[forma(p).estagio] * (p.variante === 'dourada' ? 1.5 : 1));
        p.moedas += r.moedas;
        p.animo = Math.min(MAX, p.animo + 1);
        p.poder = Math.max(p.poder, Math.min(estagio(p).tetoPoder, p.poder + 1));
      } else {
        p.animo = Math.max(0, p.animo - 1);
        if (rng() < 0.2) adoecer(p, r.eventos);
      }
    }
    return r;
  }

  // ---------- fim de uma vida e começo de outra ----------
  const herancaDe = (p) => {
    const { heranca } = estagio(p);
    return heranca ? Math.min(R.herancaMax, p.heranca + heranca + Math.floor(p.poder / 20)) : p.heranca;
  };

  // causa: 'doença', 'abandono' ou 'despedida'. Só a despedida deixa herança.
  function renascer(p, agora, causa = 'despedida', rng) {
    if (p.id === 'ovo') return null;
    const novo = novoPet(agora, p, rng);
    novo.total = { vitorias: p.total.vitorias + p.totalVitorias, treinos: p.total.treinos + p.treinos };
    novo.heranca = causa === 'despedida' ? herancaDe(p) : 0;
    novo.memorias.unshift({ id: p.id, variante: p.variante, nome: nomeDe(p), geracao: p.geracao, dias: Math.floor((agora - p.nascidoEm) / (1440 * MINUTO)), vitorias: p.totalVitorias, causa, quando: agora });
    novo.memorias.length = Math.min(novo.memorias.length, 30);
    return novo;
  }

  // ---------- loja, mochila e missões ----------
  function comprar(p, tipo, id) {
    const cenario = tipo === 'cenario';
    const { nome, preco } = (cenario ? PD.CENARIOS : PD.ITENS)[id];
    if (cenario && p.cenarios.includes(id)) { p.cenario = id; return sim(`Cenário: ${nome}.`); }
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
        id: mostrada, ...(p.variante !== 'comum' && { cor: PD.VARIANTES[p.variante].cor }), nome, fome: p.fome, animo: p.animo, energia: p.energia,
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
    if (fim === Infinity || linha.at(-1).frase === 'Um novo ovo chegou') return linha;
    // Quem foi deixado para trás avisa antes de partir, mesmo além do trecho simulado.
    for (const dias of R.avisosAbandono) {
      const t = deManha(p.visto + dias * DIA), resta = Math.max(1, Math.round((fim - t) / DIA));
      if (t <= agora) continue;
      const i = linha.findLastIndex((e) => e.t <= t);
      linha.splice(i + 1, 0, { ...linha[i], t, aviso: `${nome} sente sua falta. Se ninguém aparecer, vai embora em ${resta} dia${resta > 1 ? 's' : ''}.` });
    }
    linha.push(partida(fim));
    return linha;
  }

  Object.assign(PD, {
    VERSAO_SALVO, temPresente, pegarPresente, novasConquistas, jogoNovo, poderTotal,
    migrar, nomeDe, tempos, visitar, requisitos, rotaAtual, ataques, herancaDe, vantagemElemento, vantagemTipo, CARGA_MAX, comprar, usarItem, missoesDoDia, contar, prever,
    MAX, MAX_ENERGIA, novoPet, avancar, dormindo, noite, acordar, aquecer,
    alimentar, limpar, medicar, podeLutar, treinar, novaBatalha, golpear, renascer, vantagem,
  });
})((globalThis.PD ??= {}));
