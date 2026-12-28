// Regras do pet, sem nada de tela: recebe o estado e o horário, altera o estado e devolve o que aconteceu.
(function (PD) {
  const MINUTO = 60000;
  const MAX = 4;
  const MAX_ENERGIA = 5;
  const MAX_COCO = 4;
  const TOLERANCIA = 20; // minutos com barra zerada até contar como descuido
  const AUSENCIA_MAX = 7 * 24 * 60 * MINUTO;
  const DOENCA_FATAL = 48 * 60; // minutos reais, acordado

  const limitar = (v, a, b) => Math.max(a, Math.min(b, v));
  const forma = (p) => PD.CRIATURAS[p.id];
  const estagio = (p) => PD.ESTAGIOS[forma(p).estagio];

  function novoPet(agora, anterior) {
    return {
      versao: 1, id: 'ovo', relogio: agora, nascidoEm: agora,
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
    p.minDoente = 0;
    eventos.push({ tipo: 'doente' });
  }

  function descuido(p, eventos, motivo) {
    p.erros++;
    eventos.push({ tipo: 'descuido', motivo });
  }

  function evoluir(p, eventos) {
    const regra = PD.EVOLUCAO[p.id];
    if (!regra || p.idade < estagio(p).dura || p.doente) return;
    const para = regra(p);
    if (!para) return;
    const de = p.id;
    p.id = para;
    Object.assign(p, {
      idade: 0, erros: 0, vitorias: 0, carne: 0, doce: 0,
      cFome: 0, cAnimo: 0, cCoco: 0, minFome: 0, minTriste: 0, energia: MAX_ENERGIA,
    });
    if (de !== 'ovo') { p.fome = MAX; p.animo = MAX; }
    if (!p.dex.includes(para)) p.dex.push(para);
    eventos.push({ tipo: 'evoluiu', de, para });
  }

  // Um minuto de jogo.
  function passo(p, t, eventos) {
    p.idade++;
    if (p.id === 'ovo') return evoluir(p, eventos);

    if (++p.cEnergia >= 20) { p.cEnergia = 0; p.energia = Math.min(MAX_ENERGIA, p.energia + 1); }
    if (++p.cDoce >= 60) { p.cDoce = 0; p.docesSeguidos = Math.max(0, p.docesSeguidos - 1); }
    if (dormindo(p, t)) return;

    const e = estagio(p);
    if (++p.cFome >= e.fome) { p.cFome = 0; p.fome = Math.max(0, p.fome - 1); }
    if (++p.cAnimo >= e.animo) { p.cAnimo = 0; p.animo = Math.max(0, p.animo - 1); }
    if (++p.cCoco >= e.coco) { p.cCoco = 0; p.coco = Math.min(MAX_COCO, p.coco + 1); }

    // Cada descuido conta uma vez por episódio, na hora exata em que a tolerância acaba.
    p.minFome = p.fome === 0 ? p.minFome + 1 : 0;
    p.minTriste = p.animo === 0 ? p.minTriste + 1 : 0;
    p.minSujo = p.coco === MAX_COCO ? p.minSujo + 1 : 0;
    if (p.minFome === TOLERANCIA) descuido(p, eventos, 'fome');
    if (p.minTriste === TOLERANCIA) descuido(p, eventos, 'tristeza');
    if (p.minFome === 360 || p.minSujo === 60) adoecer(p, eventos);

    if (p.doente) {
      const antes = p.minDoente;
      p.minDoente += 1 / p.velocidade;
      if (antes < 60 && p.minDoente >= 60) descuido(p, eventos, 'doença');
      if (p.minDoente >= DOENCA_FATAL) { eventos.push({ tipo: 'partiu' }); return; }
    }
    evoluir(p, eventos);
  }

  // Avança o pet até "agora", inclusive o tempo com o jogo fechado.
  function avancar(p, agora) {
    const eventos = [];
    if (agora < p.relogio) p.relogio = agora; // relógio do aparelho voltou
    if (agora - p.relogio > AUSENCIA_MAX) p.relogio = agora - AUSENCIA_MAX;
    const dt = MINUTO / p.velocidade;
    while (agora - p.relogio >= dt) {
      p.relogio += dt;
      passo(p, p.relogio, eventos);
      if (eventos.length && eventos[eventos.length - 1].tipo === 'partiu') break;
    }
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
    if (p.id !== 'ovo') return { eventos: [] };
    p.idade += 0.1;
    const eventos = [];
    if (p.idade >= 0.999) { p.idade = 1; evoluir(p, eventos); }
    return { eventos };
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
    if (p.docesSeguidos >= 6) {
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
    if (!p.doente) return nao('Não precisa de remédio agora.');
    p.doente = false; p.minDoente = 0;
    return sim('Sarou!');
  }

  function podeLutar(p) {
    const est = forma(p).estagio;
    if (est === 'ovo') return nao('Espere o ovo chocar.');
    if (est === 'bebe') return nao('Ainda é um bebê. Volte quando ele evoluir.');
    if (p.doente) return nao('Está doente. Dê remédio primeiro.');
    if (p.fome === 0) return nao('Está com fome demais para isso.');
    if (p.energia === 0) return nao('Sem energia. Deixe descansar um pouco.');
    return sim();
  }

  function treinar(p, acertos) {
    const pode = podeLutar(p);
    if (!pode.ok) return pode;
    p.energia--; p.treinos++;
    const antes = p.poder;
    p.poder = Math.max(antes, Math.min(estagio(p).tetoPoder, antes + acertos));
    if (acertos === 3) p.animo = Math.min(MAX, p.animo + 1);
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
    const dele = Math.round(PD.CRIATURAS[id].base * (0.9 + Math.min(0.5, p.vitorias * 0.04)) + p.poder * 0.5);
    return sim('', {
      batalha: {
        eu: { id: p.id, poder: meu, hp: 30 + meu, max: 30 + meu },
        rival: { id, poder: dele, hp: 30 + dele, max: 30 + dele },
        fim: null,
      },
    });
  }

  function vantagem(a, b) {
    const ea = PD.CRIATURAS[a].elemento, eb = PD.CRIATURAS[b].elemento;
    if (PD.ELEMENTOS[ea].vence === eb) return 1.25;
    if (PD.ELEMENTOS[eb].vence === ea) return 0.8;
    return 1;
  }

  // precisao: 0 (longe do alvo) a 1 (na mosca).
  function golpear(p, b, precisao, rng = Math.random) {
    const dano = (de, para, mult) =>
      Math.max(1, Math.round((8 + de.poder * 0.35) * mult * vantagem(de.id, para.id)));
    const meu = dano(b.eu, b.rival, 0.3 + limitar(precisao, 0, 1) * 1.2);
    b.rival.hp = Math.max(0, b.rival.hp - meu);
    let dele = 0;
    if (b.rival.hp > 0) {
      dele = dano(b.rival, b.eu, 0.5 + rng() * 0.7);
      b.eu.hp = Math.max(0, b.eu.hp - dele);
    }
    const eventos = [];
    if (!b.rival.hp || !b.eu.hp) {
      b.fim = b.eu.hp ? 'vitoria' : 'derrota';
      p.totalBatalhas++;
      if (b.fim === 'vitoria') {
        p.vitorias++; p.totalVitorias++;
        p.animo = Math.min(MAX, p.animo + 1);
        p.poder = Math.max(p.poder, Math.min(estagio(p).tetoPoder, p.poder + 1));
      } else {
        p.animo = Math.max(0, p.animo - 1);
        if (rng() < 0.2) adoecer(p, eventos);
      }
    }
    return { meu, dele, eventos };
  }

  // Só um Supremo pode deixar um ovo: a próxima geração nasce mais forte.
  function renascer(p, agora) {
    if (forma(p).estagio !== 'supremo') return null;
    const novo = novoPet(agora, p);
    novo.heranca = Math.min(40, p.heranca + 3 + Math.floor(p.poder / 20));
    return novo;
  }

  Object.assign(PD, {
    MAX, MAX_ENERGIA, novoPet, avancar, dormindo, noite, poderTotal, acordar, aquecer,
    alimentar, limpar, medicar, podeLutar, treinar, novaBatalha, golpear, renascer, vantagem,
  });
})((globalThis.PD ??= {}));
