// A luta em tempo real, sem nada de tela. O mundo anda em passos fixos de 1/60 s: passo(b, comando) move os dois,
// resolve golpes e esquivas e anota em b.avisos o que a tela deve mostrar. As contas de dano estão em engine.js.
(function (PD) {
  const BT = PD.BATALHA, SEG = 60;
  const ARENA = { larg: 240, fundo: 236, achata: 0.7 }; // a tela mostra a profundidade achatada
  const RAIO = [8, 9, 11, 13, 16, 18, 18]; // tamanho do corpo por estágio
  const nivelDe = (id) => Object.keys(PD.ESTAGIOS).indexOf(PD.CRIATURAS[id].estagio);
  const seg = (s) => Math.round(s * SEG);
  const limitar = (v, min, max) => Math.max(min, Math.min(max, v));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const rumo = (a, b) => { const d = dist(a, b) || 1; return { x: (b.x - a.x) / d, z: (b.z - a.z) / d }; };
  const unir = (v) => { const n = Math.hypot(v.x, v.z); return n > 1 ? { x: v.x / n, z: v.z / n } : v; };
  const golpesDe = (q) => PD.ataques(q.id, q.herdados).filter((g) => !g.falta);

  // Põe um lutador na arena, com tudo zerado a partir de agora. A vida e os efeitos ele traz.
  function vestir(b, q, nome, x, z) {
    const golpes = golpesDe(q);
    return Object.assign(q, { lado: nome, x, z, corpo: RAIO[nivelDe(q.id)], olha: nome === 'eu' ? 1 : -1, golpes, pronto: Object.fromEntries(golpes.map((g) => [g.id, b.t + seg(g.inicio)])),
      prontoEsquiva: 0, acao: null, fila: null, presoAte: 0, livreAte: 0, contraAte: 0, queimaEm: 0, bateu: -99, anda: false, vista: undefined });
  }
  function entrar(b, rng = Math.random) {
    Object.assign(b, { t: 0, tiros: [], areas: [], raios: [], avisos: [], registro: [], sorte: rng });
    vestir(b, b.eu, 'eu', 62, 176);
    vestir(b, b.rival, 'rival', 178, 60).ia = novaIa(b.rival, 0);
    return b;
  }
  // O pet em campo sai e outro entra no lugar dele, protegido por um instante.
  function trocar(b, novo) {
    const { x, z } = b.eu;
    b.caiu = false;
    b.eu = vestir(b, novo, 'eu', x, z);
    b.eu.livreAte = b.t + seg(BT.entrada);
    b.trocaEm = b.t + seg(BT.esperaTroca);
    b.avisos.push({ tipo: 'entrou', quem: 'eu' });
  }
  // O próximo do treinador entra quando o da frente cai.
  function chamar(b) {
    b.caidos.push(b.rival);
    b.rival = vestir(b, b.fila.shift(), 'rival', 178, 60);
    b.rival.ia = novaIa(b.rival, b.t);
    b.rival.livreAte = b.t + seg(BT.entrada);
    b.tiros = b.tiros.filter((s) => s.de === 'eu'); b.areas = []; b.raios = [];
    b.avisos.push({ tipo: 'entrou', quem: 'rival' });
  }

  // ---------- o que cada um faz ----------
  const recargaEsquiva = (q) => seg(BT.esquiva.recarga / q.perfil.agilidade);
  function andar(q, dir, vel) {
    q.x = limitar(q.x + dir.x * vel / SEG, q.corpo, ARENA.larg - q.corpo);
    q.z = limitar(q.z + dir.z * vel / SEG, q.corpo, ARENA.fundo - q.corpo / 2);
  }
  // comando: { x, z } é a direção do passo; "golpe" o ataque pedido, "mira" para onde (sem mira, vai no rival); "esquiva".
  function agir(b, q, alvo, c) {
    if (!q.hp) return;
    if (c.golpe) q.fila = { golpe: c.golpe, mira: c.mira, ate: b.t + 15 }; // toque um pouco adiantado também vale
    if (b.t < q.presoAte) { q.acao = null; return; }
    const dir = unir({ x: c.x || 0, z: c.z || 0 }), quer = Math.hypot(dir.x, dir.z) > 0.15;
    q.anda = quer;
    // A esquiva interrompe a preparação de um golpe, que fica gasto.
    if (c.esquiva && b.t >= q.prontoEsquiva && (!q.acao || q.acao.fase === 'prepara')) {
      const fuga = quer ? { x: dir.x / Math.hypot(dir.x, dir.z), z: dir.z / Math.hypot(dir.x, dir.z) } : { x: -rumo(q, alvo).x, z: -rumo(q, alvo).z };
      q.acao = { fase: 'esquiva', dir: fuga, ate: b.t + seg(BT.esquiva.dura) };
      q.livreAte = b.t + seg(BT.esquiva.livre);
      q.prontoEsquiva = b.t + recargaEsquiva(q);
      b.avisos.push({ tipo: 'esquiva', quem: q.lado });
    }
    if (q.acao) return seguir(b, q, alvo, dir);
    andar(q, dir, BT.passo * q.perfil.agilidade);
    if (Math.abs(alvo.x - q.x) > 3) q.olha = Math.sign(alvo.x - q.x);
    if (q.fila && b.t > q.fila.ate) q.fila = null;
    const g = q.fila && q.golpes.find((k) => k.id === q.fila.golpe);
    if (!g || b.t < q.pronto[g.id]) return;
    preparar(b, q, alvo, g, q.fila.mira);
  }
  function preparar(b, q, alvo, g, mira) {
    q.fila = null;
    const dir = mira ? rumo({ x: 0, z: 0 }, mira) : rumo(q, alvo), d = Math.min(g.alcance, mira ? g.alcance * Math.min(1, Math.hypot(mira.x, mira.z)) : dist(q, alvo));
    q.acao = { fase: 'prepara', g, dir, ini: b.t, em: b.t + seg(g.prepara * (q.lado === 'rival' ? BT.avisoRival : 1)), onde: { x: limitar(q.x + dir.x * d, 0, ARENA.larg), z: limitar(q.z + dir.z * d, 0, ARENA.fundo) } };
    q.pronto[g.id] = b.t + seg(g.recarga);
    if (g.forma === 'tiro') for (const o of q.golpes) if (o.forma === 'tiro') q.pronto[o.id] = Math.max(q.pronto[o.id], b.t + seg(BT.entreTiros)); // golpes que voam dividem a espera
    if (Math.abs(dir.x) > 0.05) q.olha = Math.sign(dir.x);
    b.avisos.push({ tipo: 'prepara', quem: q.lado, golpe: g.id });
  }
  function seguir(b, q, alvo, dir) {
    const a = q.acao;
    if (a.fase === 'esquiva') { andar(q, a.dir, BT.esquiva.vel); if (b.t >= a.ate) q.acao = null; return; }
    if (a.fase === 'prepara') {
      if (a.g.forma !== 'raio') andar(q, dir, BT.passo * 0.35); // o golpe final prende no lugar
      if (b.t >= a.em) soltar(b, q, a);
      return;
    }
    if (a.fase === 'investe') {
      andar(q, a.dir, 330);
      if (!a.acertou && dist(q, alvo) < q.corpo + alvo.corpo + 5) { a.acertou = true; acertar(b, q, alvo, a.g); a.fase = 'volta'; a.ate = b.t + 16; }
    }
    if (b.t >= a.ate) q.acao = null;
  }
  function soltar(b, q, a) {
    const { g, dir } = a, de = q.lado;
    a.fase = g.forma === 'investida' ? 'investe' : 'volta';
    a.ate = b.t + { investida: 13, tiro: 18, area: 18, raio: 30 }[g.forma];
    if (g.forma === 'tiro') b.tiros.push({ de, g, x: q.x + dir.x * q.corpo, z: q.z + dir.z * q.corpo, vx: dir.x * g.vel, vz: dir.z * g.vel, raio: g.raio, fim: b.t + seg(3) });
    if (g.forma === 'area') b.areas.push({ de, g, ...a.onde, ini: b.t, em: b.t + seg(g.demora) });
    if (g.forma === 'raio') b.raios.push({ de, g, x: q.x, z: q.z, dir, ini: b.t, fim: b.t + 24, acertou: false });
    b.avisos.push({ tipo: 'solta', quem: de, golpe: g.id });
  }

  // ---------- acertos ----------
  function acertar(b, de, para, g) {
    if (!de.hp || !para.hp) return false; // já acabou
    if (b.t < para.livreAte) { // passou raspando: o próximo golpe sai mais forte
      para.contraAte = b.t + seg(BT.contraDura);
      b.avisos.push({ tipo: 'desviou', quem: para.lado });
      return false;
    }
    const contra = b.t < de.contraAte;
    if (contra) de.contraAte = 0;
    const r = PD.atacar(de, para, g, PD.forcaDoGolpe(de, para, g.id, contra));
    if (b.online) b.registro.push([b.t, de.lado === 'eu' ? 0 : 1, g.id, contra ? 1 : 0]);
    if (para.preso) { para.preso = false; para.presoAte = b.t + seg(BT.paralisa); para.acao = para.fila = null; }
    if (g.efeito === 'queima') para.queimaEm = b.t + SEG;
    para.bateu = b.t;
    const v = rumo(de, para);
    andar(para, v, 5 * SEG);
    b.avisos.push({ tipo: 'dano', quem: para.lado, golpe: g.id, dano: r.dano, contra, vant: r.vant, notas: r.notas });
    enfurecer(b);
    return true;
  }
  function enfurecer(b) {
    const q = b.rival;
    if (!b.chefe || b.furia || !q.hp || q.hp > q.max / 2) return;
    b.furia = true;
    for (const id of Object.keys(q.pronto)) q.pronto[id] = b.t;
    q.ia.pausa *= BT.furia; q.ia.proximo = b.t + 20;
    b.avisos.push({ tipo: 'furia', quem: 'rival' });
  }
  const outro = (b, lado) => (lado === 'eu' ? b.rival : b.eu);
  function voar(b) {
    b.tiros = b.tiros.filter((s) => {
      const alvo = outro(b, s.de);
      if (s.g.segue && !s.desviado) { // vira aos poucos na direção do alvo
        const v = rumo(s, alvo), a = Math.atan2(s.vz, s.vx), falta = Math.atan2(v.z * s.vx - v.x * s.vz, v.x * s.vx + v.z * s.vz), n = a + limitar(falta, -s.g.segue / SEG, s.g.segue / SEG);
        s.vx = Math.cos(n) * s.g.vel; s.vz = Math.sin(n) * s.g.vel;
      }
      if (s.g.cresce) s.raio = Math.min(s.g.cresce, s.raio + 12 / SEG);
      s.x += s.vx / SEG; s.z += s.vz / SEG;
      if (s.x < -10 || s.x > ARENA.larg + 10 || s.z < -10 || s.z > ARENA.fundo + 10 || b.t > s.fim) return false;
      if (s.desviado || dist(s, alvo) > alvo.corpo + s.raio) return true;
      if (acertar(b, outro(b, alvo.lado), alvo, s.g)) return false;
      s.desviado = true; // quem se esquivou passa por dentro
      return true;
    });
    b.areas = b.areas.filter((a) => {
      const alvo = outro(b, a.de);
      if (b.t === a.em && dist(a, alvo) < a.g.raio + alvo.corpo * 0.5) acertar(b, outro(b, alvo.lado), alvo, a.g);
      return b.t < a.em + 18;
    });
    b.raios = b.raios.filter((r) => {
      const alvo = outro(b, r.de), dx = alvo.x - r.x, dz = alvo.z - r.z, frente = dx * r.dir.x + dz * r.dir.z;
      if (!r.acertou && b.t < r.ini + 10 && frente > 0 && Math.abs(dx * r.dir.z - dz * r.dir.x) < r.g.raio + alvo.corpo * 0.7) { r.acertou = true; acertar(b, outro(b, alvo.lado), alvo, r.g); }
      return b.t < r.fim;
    });
  }
  function arder(b, q) {
    if (!q.queima || !b.eu.hp || !b.rival.hp || b.t < q.queimaEm) return;
    q.queimaEm = b.t + SEG;
    const n = PD.queimar(q);
    if (b.online) b.registro.push([b.t, q.lado === 'eu' ? 0 : 1, 'queima', 0]);
    b.avisos.push({ tipo: 'dano', quem: q.lado, golpe: 'queima', dano: n, notas: [] });
    enfurecer(b);
  }

  // Um passo do mundo. Quando b.fim deixa de ser nulo, a luta acabou.
  function passo(b, comando = {}) {
    if (b.fim || b.caiu) return b; // "caiu": a luta espera o jogador dizer quem entra
    b.t++;
    agir(b, b.eu, b.rival, comando);
    agir(b, b.rival, b.eu, pensar(b, b.rival, b.eu, b.sorte));
    const { eu, rival } = b, d = dist(eu, rival), folga = (eu.corpo + rival.corpo) * 0.7;
    if (d < folga) { const v = rumo(rival, eu), n = (folga - d) / 2; andar(eu, v, n * SEG); andar(rival, { x: -v.x, z: -v.z }, n * SEG); } // ninguém fica em cima do outro
    voar(b);
    arder(b, rival);
    arder(b, eu);
    if (!rival.hp) { if (b.fila?.length) chamar(b); else b.fim = 'vitoria'; }
    if (!b.fim && !eu.hp) { if (b.temReserva) { b.caiu = true; b.tiros = []; b.areas = []; b.raios = []; } else b.fim = 'derrota'; }
    if (!b.fim && b.t >= (b.dura ?? BT.dura) * SEG) { b.fim = resto([b.eu, ...Object.values(b.time ?? {}).filter((q) => q !== b.eu)]) > resto([b.rival, ...(b.fila ?? []), ...(b.caidos ?? [])]) ? 'vitoria' : 'derrota'; b.tempo = true; }
    return b;
  }
  const resto = (lista) => lista.reduce((n, q) => n + q.hp / q.max, 0) / lista.length; // parte da vida que sobrou, na média de quem lutou

  // ---------- o rival ----------
  const novaIa = (q, t = 0) => {
    const [pausa, reflexo, erro] = BT.ia[Math.max(0, nivelDe(q.id) - 2)];
    const e = PD.ESTILOS[PD.CRIATURAS[q.id].tipo];
    return { estilo: e, pausa: pausa * e.pausa, reflexo: reflexo * e.reflexo, erro, proximo: t + seg(1.6), muda: 0, salto: t + seg(3), dir: { x: 0, z: 0 }, plano: null, visto: new Set() };
  };
  // Decide o comando de um lado. Só usa o que está na tela: tiros no ar, marcas no chão e golpes sendo preparados.
  function pensar(b, q, alvo, sorte) {
    const ia = q.ia, c = { x: ia.dir.x, z: ia.dir.z };
    if (b.t < q.presoAte || !q.hp) return {};
    const lado = (v) => { // de lado, fugindo da parede mais próxima
      const s = (q.x - ARENA.larg / 2) * -v.z + (q.z - ARENA.fundo / 2) * v.x > 0 ? -1 : 1;
      return { x: -v.z * s, z: v.x * s };
    };
    const reagir = (perigo, fuga) => {
      if (ia.visto.has(perigo)) return;
      ia.visto.add(perigo);
      const n = sorte(), reflexo = Math.min(0.75, ia.reflexo * (b.t - q.bateu < 70 ? BT.alerta : 1));
      if (n < reflexo && b.t >= q.prontoEsquiva) Object.assign(c, fuga, { esquiva: true });
      else if (n < reflexo * 1.6) { ia.dir = fuga; ia.muda = b.t + 24; Object.assign(c, fuga); }
    };
    for (const s of b.tiros) {
      if (s.de === q.lado) continue;
      const v = { x: s.vx / s.g.vel, z: s.vz / s.g.vel }, dx = q.x - s.x, dz = q.z - s.z, frente = dx * v.x + dz * v.z;
      if (frente > 0 && frente / s.g.vel < 0.3 && Math.abs(dx * v.z - dz * v.x) < q.corpo + s.raio + 4) reagir(s, lado(v));
    }
    for (const a of b.areas) if (a.de !== q.lado && a.em > b.t && a.em - b.t < 26 && dist(a, q) < a.g.raio + q.corpo) reagir(a, dist(a, q) > 1 ? rumo(a, q) : { x: 1, z: 0 });
    const vindo = alvo.acao?.fase === 'prepara' && alvo.acao;
    if (vindo && (vindo.g.forma === 'raio' ? vindo.em - b.t < 14 : vindo.g.forma === 'investida' && dist(q, alvo) < 90)) reagir(vindo, lado(vindo.dir));
    if (c.esquiva) return c;

    if (!ia.plano) {
      const prontos = q.golpes.filter((g) => b.t + 30 >= q.pronto[g.id]), peso = (g) => g.peso * (g.forma === 'investida' ? ia.estilo.investida : 1), soma = prontos.reduce((n, g) => n + peso(g), 0);
      let n = sorte() * soma;
      ia.plano = prontos.find((g) => (n -= peso(g)) < 0) ?? null;
    }
    const d = dist(q, alvo), perto = ia.plano?.forma === 'investida';
    if (b.t >= ia.muda) { // de tempos em tempos escolhe outro caminho
      ia.muda = b.t + ia.estilo.muda * (0.7 + sorte());
      const v = rumo(q, alvo), quer = perto && b.t >= ia.proximo - 30 ? 40 : ia.estilo.longe, puxa = limitar((d - quer) / 40, -1, 1), giro = sorte() < 0.5 ? 1 : -1, meio = rumo(q, { x: ARENA.larg / 2, z: ARENA.fundo / 2 });
      const parede = Math.max(Math.abs(q.x - ARENA.larg / 2) / (ARENA.larg / 2), Math.abs(q.z - ARENA.fundo / 2) / (ARENA.fundo / 2)) > 0.72 ? 0.8 : 0;
      ia.dir = unir({ x: v.x * puxa - v.z * giro * 0.8 + meio.x * parede, z: v.z * puxa + v.x * giro * 0.8 + meio.z * parede });
      Object.assign(c, ia.dir);
      if (ia.estilo.salta && q.lado === 'rival' && b.t >= ia.salto) { // o Glitch some de um lado e aparece do outro
        ia.salto = b.t + seg(2.5);
        if (sorte() < ia.estilo.salta) return { ...c, esquiva: true };
      }
    }
    if (ia.plano && !q.acao && b.t >= ia.proximo && b.t >= q.pronto[ia.plano.id]) {
      if (d > ia.plano.alcance + alvo.corpo) { if (perto) Object.assign(c, rumo(q, alvo)); else ia.plano = null; } // chega mais perto, ou muda de ideia
      else {
        const v = rumo(q, alvo), e = (sorte() * 2 - 1) * ia.erro, f = Math.min(1, d / ia.plano.alcance);
        c.golpe = ia.plano.id;
        c.mira = { x: (v.x * Math.cos(e) - v.z * Math.sin(e)) * f, z: (v.x * Math.sin(e) + v.z * Math.cos(e)) * f };
        ia.plano = null;
        ia.proximo = b.t + seg(ia.pausa * (0.7 + sorte() * 0.6));
      }
    }
    return c;
  }

  // O aliado golpeia uma vez, sem errar. O que o golpe cura ou protege vale para o pet.
  function ajudar(b) {
    const { eu, rival, aliado } = b;
    if (!aliado || aliado.usado || b.fim) return false;
    aliado.usado = true; aliado.em = b.t;
    const golpe = PD.golpeAliado(aliado.id), ele = { ...eu, id: aliado.id, poder: eu.poder * PD.AVENTURA.forcaAliado[aliado.nivel - 1], fraco: 0 };
    const r = PD.atacar(ele, rival, golpe, 1);
    eu.hp = ele.hp; eu.escudo = ele.escudo;
    if (rival.preso) { rival.preso = false; rival.presoAte = b.t + seg(BT.paralisa); rival.acao = rival.fila = null; }
    if (golpe.efeito === 'queima') rival.queimaEm = b.t + SEG;
    rival.bateu = b.t;
    b.avisos.push({ tipo: 'dano', quem: 'rival', golpe: golpe.id, aliado: aliado.id, dano: r.dano, notas: r.notas });
    enfurecer(b);
    if (!rival.hp && !b.fila?.length) b.fim = 'vitoria';
    return true;
  }

  Object.assign(PD, { arena: { ...ARENA, entrar, trocar, passo, pensar, novaIa, ajudar, recargaEsquiva, SEG } });
})((globalThis.PD ??= {}));
