// Mini games: catálogo, prêmios e a simulação de cada um. Sem tela; quem desenha é o arcade.js.
// Jogar não gasta energia: é o que há para fazer enquanto ela volta.
(function (PD) {
  // "medalhas": bronze, prata e ouro. "menor" = quanto menos, melhor. "corpo" = quem joga é o pet, então doente não pode.
  PD.JOGOS = {
    chuva: { nome: 'Chuva de comida', icone: 'carne', corpo: true, unidade: 'ponto', medalhas: [20, 35, 50],
      como: 'Arraste para os lados e pegue a comida. Fruta vale 3. Três pedradas e acabou.' },
    subida: { nome: 'Subida', icone: 'nuvem', corpo: true, unidade: 'metro', medalhas: [100, 250, 500],
      como: 'Ele pula sozinho. Arraste para os lados e caia nas nuvens. Fruta vale 10 metros. Nuvem cinza some depois de um pulo.' },
    memoria: { nome: 'Memória', icone: 'cartas', unidade: 'jogada', menor: true, medalhas: [22, 17, 13],
      como: 'Ache os 8 pares virando duas cartas por vez. Quanto menos jogadas, melhor.' },
    junta: { nome: 'Junta iguais', icone: 'junta', unidade: 'nível', medalhas: [7, 8, 9],
      como: 'Deslize para empurrar todas as peças. Duas iguais viram uma do nível seguinte.' },
  };
  PD.ARCADE = {
    moedas: [3, 6, 10], // por medalha
    limite: 50, // moedas por dia, somando todos os jogos
    amizade: 5, // partidas com medalha que rendem amizade, por dia
    premio: 'fruta', minPremio: 2, // item do jogo do dia, a partir desta medalha (1 bronze, 2 prata, 3 ouro)
  };
  PD.MEDALHAS = ['Sem medalha', 'Bronze', 'Prata', 'Ouro'];
  const IDS = Object.keys(PD.JOGOS);
  const limitar = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---------- prêmios ----------
  const diaDe = (t) => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
  const jogoDoDia = (t) => { const d = new Date(t); return IDS[Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000) % IDS.length]; };
  function medalha(id, pontos) {
    const { medalhas, menor } = PD.JOGOS[id];
    return medalhas.filter((m) => (menor ? pontos <= m : pontos >= m)).length;
  }
  // O que já foi ganho hoje; vira a página quando muda o dia.
  function hoje(p, agora) {
    const dia = diaDe(agora);
    if (p.jogos.dia !== dia) Object.assign(p.jogos, { dia, moedas: 0, amizade: 0, premio: false });
    return p.jogos;
  }
  function podeJogar(p, id) {
    if (PD.JOGOS[id].corpo && p.doente) return { ok: false, msg: 'Está doente. Dê remédio primeiro.' };
    if (PD.JOGOS[id].corpo && p.recupera) return { ok: false, msg: 'Está de repouso. Escolha um jogo parado.' };
    return { ok: true, msg: '' };
  }
  function concluirJogo(p, id, pontos, agora) {
    const j = hoje(p, agora), m = medalha(id, pontos), antes = j.recordes[id];
    const recorde = m > 0 && (antes === undefined || (PD.JOGOS[id].menor ? pontos < antes : pontos > antes));
    if (recorde) j.recordes[id] = pontos;
    j.partidas++;
    const moedas = m ? Math.min(PD.ARCADE.moedas[m - 1], PD.ARCADE.limite - j.moedas) : 0;
    j.moedas += moedas;
    p.moedas += moedas;
    const animo = m > 0 && p.id !== 'ovo' && !p.doente && p.animo < PD.MAX;
    if (animo) { p.animo++; p.minTriste = p.cAnimo = 0; }
    const amizade = m > 0 && p.id !== 'ovo' && j.amizade < PD.ARCADE.amizade && !!PD.afeto; // a amizade chega em outra atualização
    if (amizade) { j.amizade++; PD.afeto(p, 1); }
    const premio = !j.premio && m >= PD.ARCADE.minPremio && jogoDoDia(agora) === id ? PD.ARCADE.premio : null;
    if (premio) { j.premio = true; p.mochila[premio] = (p.mochila[premio] ?? 0) + 1; }
    return { medalha: m, recorde, moedas, animo, amizade, premio };
  }

  // Campo dos jogos de ação, em pixels.
  const LARG = 240, CHAO = 224;

  // ---------- chuva de comida ----------
  const novaChuva = () => ({ t: 0, x: LARG / 2, alvo: LARG / 2, vidas: 3, pontos: 0, itens: [], prox: 0.6, dolorido: 0, fim: false });
  const DURA_CHUVA = 45;
  // Anda "dt" segundos e devolve o que aconteceu: 'pegou', 'fruta' ou 'pedra'.
  function passoChuva(j, dt, rng = Math.random) {
    const eventos = [], f = Math.min(1, j.t / DURA_CHUVA);
    j.t += dt;
    j.dolorido = Math.max(0, j.dolorido - dt);
    j.x += limitar(j.alvo - j.x, -330 * dt, 330 * dt);
    if ((j.prox -= dt) <= 0 && j.t < DURA_CHUVA - 1.5) {
      const s = rng(), tipo = s < 0.2 + f * 0.12 ? 'pedra' : s > 0.93 ? 'fruta' : s > 0.62 ? 'doce' : 'carne';
      j.itens.push({ tipo, x: 18 + rng() * (LARG - 36), y: -14, v: (75 + f * 95) * (0.85 + rng() * 0.3) });
      j.prox = 0.85 - f * 0.42;
    }
    for (const i of j.itens) {
      i.y += i.v * dt;
      if (i.y < CHAO - 40 || i.y > CHAO - 6 || Math.abs(i.x - j.x) > (i.tipo === 'pedra' ? 18 : 25)) continue;
      i.pego = true;
      if (i.tipo === 'pedra') { j.vidas--; j.dolorido = 0.6; eventos.push('pedra'); } else { j.pontos += i.tipo === 'fruta' ? 3 : 1; eventos.push(i.tipo === 'fruta' ? 'fruta' : 'pegou'); }
    }
    j.itens = j.itens.filter((i) => !i.pego && i.y < CHAO + 4);
    if (j.vidas <= 0 || (j.t >= DURA_CHUVA && !j.itens.length)) { j.vidas = Math.max(0, j.vidas); j.fim = true; }
    return eventos;
  }

  // ---------- subida ----------
  // "y" cresce para cima e é onde estão os pés. A câmera só sobe, cada vez mais depressa; quem fica para trás cai.
  const IMPULSO = 430, GRAVIDADE = 900; // o pulo sobe uns 100
  const novaSubida = () => ({ t: 0, x: LARG / 2, alvo: LARG / 2, y: 0, vy: IMPULSO, camera: 0, topo: 0, bonus: 0, pontos: 0,
    nuvens: [{ x: LARG / 2, y: 0, l: LARG, v: 0 }], fim: false });
  function passoSubida(j, dt, rng = Math.random) {
    const eventos = [], antes = j.y;
    j.t += dt;
    j.x += limitar(j.alvo - j.x, -330 * dt, 330 * dt);
    j.vy -= GRAVIDADE * dt;
    j.y += j.vy * dt;
    while (j.nuvens.at(-1).y < j.camera + 300) {
      const y = j.nuvens.at(-1).y, f = Math.min(1, y / 3500), s = rng();
      const l = 56 - f * 24;
      j.nuvens.push({ x: l / 2 + rng() * (LARG - l), y: y + 44 + f * 24 + rng() * 14, l, v: s < f * 0.6 ? (30 + f * 50) * (rng() < 0.5 ? -1 : 1) : 0, fraca: s > 1 - f * 0.35, fruta: rng() < 0.15 });
    }
    for (const n of j.nuvens) {
      n.x += n.v * dt;
      if (n.x < n.l / 2 || n.x > LARG - n.l / 2) { n.v = -n.v; n.x = limitar(n.x, n.l / 2, LARG - n.l / 2); }
      if (n.fruta && Math.abs(n.x - j.x) < 24 && j.y < n.y + 24 && j.y + 34 > n.y + 4) { n.fruta = false; j.bonus += 10; eventos.push('fruta'); }
      if (j.vy < 0 && antes >= n.y && j.y <= n.y && Math.abs(n.x - j.x) < n.l / 2 + 9) {
        j.y = n.y; j.vy = IMPULSO;
        n.sumiu = n.fraca;
        eventos.push('pulou');
        break;
      }
    }
    j.topo = Math.max(j.topo, j.y);
    j.camera = Math.max(j.camera + Math.max(0, Math.min(140, (j.t - 10) * 0.8)) * dt, j.topo - 125);
    j.nuvens = j.nuvens.filter((n) => !n.sumiu && n.y > j.camera - 20);
    j.pontos = Math.floor(j.topo / 10) + j.bonus;
    if (j.y < j.camera - 30) { j.fim = true; eventos.push('caiu'); }
    return eventos;
  }

  // ---------- memória ----------
  function embaralhar(lista, rng) {
    const l = [...lista];
    for (let i = l.length - 1; i > 0; i--) { const k = Math.floor(rng() * (i + 1)); [l[i], l[k]] = [l[k], l[i]]; }
    return l;
  }
  // Só mostra criaturas já descobertas, para não estragar surpresa; completa com ovos coloridos.
  function novaMemoria(p, rng = Math.random) {
    const formas = embaralhar(p.dex.filter((id) => id !== 'ovo'), rng).map((id) => ({ id, cor: 'comum' }));
    const ovos = embaralhar(Object.keys(PD.OVOS).filter((o) => PD.OVOS[o].cor || o === 'comum'), rng).map((cor) => ({ id: 'ovo', cor }));
    const pares = [...formas, ...ovos].slice(0, 8);
    return { cartas: embaralhar([...pares, ...pares], rng).map((c) => ({ ...c, achada: false })), abertas: [], pontos: 0, fim: false };
  }
  // Vira uma carta. Devolve 'virou', 'par', 'errou' ou null se não dá.
  function virar(j, i) {
    if (j.abertas.length === 2) j.abertas = [];
    if (j.cartas[i].achada || j.abertas.includes(i)) return null;
    j.abertas.push(i);
    if (j.abertas.length < 2) return 'virou';
    j.pontos++;
    const [a, b] = j.abertas.map((k) => j.cartas[k]);
    if (a.id !== b.id || a.cor !== b.cor) return 'errou';
    a.achada = b.achada = true;
    j.abertas = [];
    j.fim = j.cartas.every((c) => c.achada);
    return 'par';
  }

  // ---------- junta iguais ----------
  const LADO = 4;
  function semear(j, rng) {
    const vazias = j.casas.flatMap((n, i) => (n ? [] : [i]));
    j.nova = vazias[Math.floor(rng() * vazias.length)];
    j.casas[j.nova] = rng() < 0.9 ? 1 : 2;
  }
  function novaJunta(rng = Math.random) {
    const j = { casas: Array(LADO * LADO).fill(0), nova: -1, juntou: [], pontos: 1, fim: false };
    semear(j, rng); semear(j, rng);
    j.pontos = Math.max(...j.casas);
    return j;
  }
  // As quatro filas de casas na ordem em que são empurradas.
  const filas = (dir) => Array.from({ length: LADO }, (_, a) => Array.from({ length: LADO }, (__, b) => {
    const k = dir === 'direita' || dir === 'baixo' ? LADO - 1 - b : b;
    return dir === 'esquerda' || dir === 'direita' ? a * LADO + k : k * LADO + a;
  }));
  function empurrar(casas, dir) {
    const novas = Array(casas.length).fill(0), juntou = [];
    for (const fila of filas(dir)) {
      const pecas = fila.map((i) => casas[i]).filter(Boolean);
      for (let k = 0, n = 0; k < pecas.length; k++, n++) {
        const igual = pecas[k] === pecas[k + 1];
        novas[fila[n]] = pecas[k] + (igual ? 1 : 0);
        if (igual) { juntou.push(fila[n]); k++; }
      }
    }
    return { novas, juntou, mudou: novas.some((n, i) => n !== casas[i]) };
  }
  // Devolve 'juntou', 'moveu' ou null se nada sai do lugar.
  function mover(j, dir, rng = Math.random) {
    const { novas, juntou, mudou } = empurrar(j.casas, dir);
    if (!mudou || j.fim) return null;
    j.casas = novas;
    j.juntou = juntou;
    semear(j, rng);
    j.pontos = Math.max(...j.casas);
    j.fim = !['esquerda', 'direita', 'cima', 'baixo'].some((d) => empurrar(j.casas, d).mudou);
    return juntou.length ? 'juntou' : 'moveu';
  }

  Object.assign(PD, {
    jogoDoDia, medalha, jogosHoje: hoje, podeJogar, concluirJogo, CAMPO: { LARG, CHAO, DURA_CHUVA },
    novaChuva, passoChuva, novaSubida, passoSubida, novaMemoria, virar, novaJunta, mover,
  });
})((globalThis.PD ??= {}));
