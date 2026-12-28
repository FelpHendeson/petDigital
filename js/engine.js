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

  // O que é do jogador, não do pet: passa de uma geração para a outra.
  const posses = (p = {}) => ({
    moedas: p.moedas ?? 30,
    mochila: { ...p.mochila },
    cenarios: [...(p.cenarios ?? ['campo'])],
    cenario: p.cenario ?? 'campo',
    missoes: p.missoes ?? { dia: '', lista: [] },
    opcoes: { som: true, vibrar: true, avisos: false, ...p.opcoes },
  });

  // Traz jogos salvos por versões antigas para o formato atual, sem perder o pet.
  function migrar(p) {
    if (!p || !PD.CRIATURAS[p.id] || !(p.versao >= 1)) return null;
    if (p.versao === 1) p.moedas ??= 30 + p.totalVitorias * 10;
    return Object.assign(p, posses(p), { versao: 2, apelido: p.apelido ?? '', amuleto: p.amuleto ?? false });
  }

  const nomeDe = (p) => p.apelido || PD.CRIATURAS[p.id].nome;

  function novoPet(agora, anterior) {
    return {
      ...posses(anterior),
      apelido: '', amuleto: false,
      versao: 2, id: 'ovo', relogio: agora, nascidoEm: agora,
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
    const vida = Math.round((30 + meu) * (p.amuleto ? 1.3 : 1));
    p.amuleto = false;
    const dele = Math.round(PD.CRIATURAS[id].base * (0.9 + Math.min(0.5, p.vitorias * 0.04)) + p.poder * 0.5);
    return sim('', {
      batalha: {
        eu: { id: p.id, poder: meu, hp: vida, max: vida },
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
    let moedas = 0;
    if (!b.rival.hp || !b.eu.hp) {
      b.fim = b.eu.hp ? 'vitoria' : 'derrota';
      p.totalBatalhas++;
      if (b.fim === 'vitoria') {
        p.vitorias++; p.totalVitorias++;
        moedas = PD.PREMIO_VITORIA[forma(p).estagio];
        p.moedas += moedas;
        p.animo = Math.min(MAX, p.animo + 1);
        p.poder = Math.max(p.poder, Math.min(estagio(p).tetoPoder, p.poder + 1));
      } else {
        p.animo = Math.max(0, p.animo - 1);
        if (rng() < 0.2) adoecer(p, eventos);
      }
    }
    return { meu, dele, eventos, moedas };
  }

  // Só um Supremo pode deixar um ovo: a próxima geração nasce mais forte.
  function renascer(p, agora) {
    if (forma(p).estagio !== 'supremo') return null;
    const novo = novoPet(agora, p);
    novo.heranca = Math.min(40, p.heranca + 3 + Math.floor(p.poder / 20));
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

  // ---------- previsão ----------
  function frase(p) {
    if (p.id === 'ovo') return 'Toque para chocar';
    if (dormindo(p)) return 'Dormindo';
    if (p.doente) return 'Doente! Precisa de remédio';
    if (p.fome === 0) return 'Morrendo de fome!';
    if (p.animo === 0) return 'Triste';
    if (p.coco >= 3) return 'Precisa de limpeza';
    if (p.fome === 1) return 'Com fome';
    return 'Tudo bem';
  }

  // Simula o futuro sem ninguém cuidar. Cada item traz como o pet vai estar a partir de "t"
  // e, quando for o caso, o aviso daquele momento. É o que alimenta widgets e notificações.
  function prever(original, agora, maxPassos = Math.min(40000, 7200 * original.velocidade)) {
    const p = structuredClone(original);
    const nome = nomeDe(original);
    const linha = [];
    let antes = '';
    let mostrada = p.id; // a nova forma é surpresa até abrir o jogo
    let brilhou = false;
    const anotar = (t, aviso) => {
      const foto = {
        id: mostrada, nome, fome: p.fome, animo: p.animo, energia: p.energia,
        dorme: dormindo(p), frase: brilhou && !p.doente && p.fome ? 'Algo aconteceu! Abra o jogo' : frase(p),
      };
      const chave = JSON.stringify(foto);
      if (chave === antes && !aviso) return;
      antes = chave;
      linha.push({ t: Math.round(t), ...foto, ...(aviso && { aviso }) });
    };
    p.relogio = Math.min(p.relogio, agora);
    anotar(agora);
    const dt = MINUTO / p.velocidade;
    for (let i = 0; i < maxPassos; i++) {
      const v = { fome: p.fome, animo: p.animo, coco: p.coco, minDoente: p.minDoente };
      const eventos = [];
      p.relogio += dt;
      passo(p, p.relogio, eventos);
      const tem = (tipo) => eventos.some((e) => e.tipo === tipo);
      let aviso = null;
      if (tem('evoluiu')) { brilhou = true; aviso = `${nome} está brilhando! Venha ver.`; }
      else if (tem('partiu')) { linha.push({ t: Math.round(p.relogio), id: 'ovo', nome: 'Ovo', fome: 0, animo: 0, energia: 0, dorme: false, frase: 'Um novo ovo espera por você', aviso: `${nome} partiu e deixou um ovo.` }); break; }
      else if (tem('doente')) aviso = `${nome} ficou doente e precisa de remédio.`;
      else if (p.doente && v.minDoente < 24 * 60 && p.minDoente >= 24 * 60) aviso = `${nome} está doente há muito tempo. Se ninguém cuidar, vai partir.`;
      else if (v.fome > 0 && p.fome === 0) aviso = `${nome} está morrendo de fome!`;
      else if (v.fome > 1 && p.fome === 1) aviso = `${nome} está com fome.`;
      else if (v.animo > 0 && p.animo === 0) aviso = `${nome} está triste e sente sua falta.`;
      else if (v.coco < MAX_COCO && p.coco === MAX_COCO) aviso = `Que sujeira! ${nome} precisa de limpeza.`;
      if (p.relogio > agora) anotar(p.relogio, aviso);
    }
    return linha;
  }

  Object.assign(PD, {
    migrar, nomeDe, comprar, usarItem, missoesDoDia, contar, prever,
    MAX, MAX_ENERGIA, novoPet, avancar, dormindo, noite, poderTotal, acordar, aquecer,
    alimentar, limpar, medicar, podeLutar, treinar, novaBatalha, golpear, renascer, vantagem,
  });
})((globalThis.PD ??= {}));
