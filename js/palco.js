// Desenha a luta: a arena vista de cima, os dois lutadores, marcas de aviso no chão, golpes, números e barras de vida.
// Só lê o estado de arena.js; nada aqui muda a luta.
(function (PD) {
  const L = 240, A = 240, TOPO = 66, K = PD.arena.achata, T = PD.TAM, TINTA = '#1d1633';
  const PERIGO = '#ff3b5c';
  let ctx, tela = { x: 0, y: 0 };
  const ret = (a, b, w, h, cor) => { ctx.fillStyle = cor; ctx.fillRect(Math.round(a), Math.round(b), Math.round(w), Math.round(h)); };
  const Y = (z) => TOPO + z * K;
  const corDe = (id) => PD.ELEMENTOS[PD.CRIATURAS[id].elemento].cor;
  const corGolpe = (q, g) => (g.id === 'rapido' ? '#ffffff' : corDe(g.de ?? q.id));
  function elipse(x, y, r, cor, { cheia, fina = 1.5, ate = 1 } = {}) {
    ctx.beginPath(); ctx.ellipse(x, y, Math.max(0, r), Math.max(0, r * K), 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ate);
    if (cheia) { ctx.fillStyle = cor; ctx.fill(); } else { ctx.strokeStyle = cor; ctx.lineWidth = fina; ctx.stroke(); }
  }
  function faixa(x, z, dir, d, larg, cor) {
    const n = { x: -dir.z * larg, z: dir.x * larg };
    ctx.beginPath(); ctx.fillStyle = cor;
    ctx.moveTo(x + n.x, Y(z + n.z)); ctx.lineTo(x + dir.x * d + n.x, Y(z + dir.z * d + n.z));
    ctx.lineTo(x + dir.x * d - n.x, Y(z + dir.z * d - n.z)); ctx.lineTo(x - n.x, Y(z - n.z)); ctx.fill();
  }
  function escrever(texto, x, y, cor, tam = 20, lado = 'center') {
    ctx.font = `${tam}px Jersey, monospace`; ctx.textAlign = lado; ctx.lineJoin = 'round';
    ctx.lineWidth = 4; ctx.strokeStyle = TINTA; ctx.fillStyle = cor;
    ctx.strokeText(texto, Math.round(x), Math.round(y)); ctx.fillText(texto, Math.round(x), Math.round(y));
  }
  const bola = (a, b, n, cor) => { ret(a - n, b - n + 2, n * 2, n * 2 - 4, cor); ret(a - n + 2, b - n, n * 2 - 4, n * 2, cor); ret(a - n / 2, b - n / 2, n, n, '#fff'); };

  // ---------- chão ----------
  function horizonte(onde, morro, grama) {
    if (onde === 'praia') { ret(0, 44, L, 18, morro); for (let i = 0; i < 9; i++) ret((i * 53) % 230, 47 + (i * 5) % 12, 14, 1, '#ffffff99'); return; }
    if (onde === 'vulcao') { for (let i = 0; i < 38; i++) ret(L / 2 - 16 - i * 1.4, 24 + i, 32 + i * 2.8, 1, morro); ret(L / 2 - 16, 24, 32, 3, '#ff8a2e'); ret(L / 2 - 6, 27, 4, 20, '#f0702f'); ret(L / 2 + 4, 27, 3, 11, '#ffc72e'); return; }
    if (onde === 'serra') { for (const [x, y] of [[40, 30], [200, 34], [120, 20]]) for (let i = 0; i < 62 - y; i++) ret(x - i, y + i, i * 2 + 1, 1, i < 8 ? '#f2f4fa' : morro); return; }
    if (onde === 'templo') { for (let i = 0; i < 6; i++) { const x = 14 + i * 40; ret(x, 34, 12, 28, morro); ret(x - 2, 32, 16, 3, grama); } ret(8, 28, L - 16, 4, morro); return; }
    if (onde === 'bosque') { for (let i = 0; i < 12; i++) { const x = i * 21, h = 16 + (i * 7) % 11; ret(x + 7, 50, 4, 12, '#5a3a2c'); ret(x, 54 - h, 19, h, morro); ret(x + 3, 51 - h, 13, 4, grama); } return; }
    if (onde === 'espaco' || onde === 'vale') for (let i = 0; i < 24; i++) ret((i * 61) % L, (i * 17) % 44, 1, 1, '#fff');
    for (let i = 0; i < L; i += 2) { const m = Math.round(8 * Math.sin(i / 19) + 5 * Math.sin(i / 7 + 2)); ret(i, 48 - m, 2, 16 + m, morro); }
  }
  function pintarChao(cores, onde) {
    const [ceu, ceu2, morro, piso, grama] = cores;
    ret(0, 0, L, 36, ceu); ret(0, 36, L, 26, ceu2);
    horizonte(onde, morro, grama);
    ret(0, 60, L, A - 60, piso);
    ret(0, 60, L, 3, grama);
    for (let i = 0; i < 26; i++) { const x = (i * 67) % 233, y = 70 + (i * 43) % 164; ret(x, y, 3, 1, grama); ret(x + 1, y - 1, 1, 1, grama); }
    ctx.globalAlpha = 0.55;
    const meio = Y(PD.arena.fundo / 2);
    elipse(L / 2, meio, 46, grama, { fina: 3 }); elipse(L / 2, meio, 8, grama, { cheia: true });
    ret(0, meio - 1, L / 2 - 46, 2, grama); ret(L / 2 + 46, meio - 1, L / 2 - 46, 2, grama);
    ctx.globalAlpha = 1;
  }
  // O chão não muda durante a luta: é pintado uma vez e reaproveitado.
  let piso = null, pisoDe = '';
  function chao(cores, onde) {
    const chave = onde + cores;
    if (chave !== pisoDe) {
      piso = Object.assign(document.createElement('canvas'), { width: L, height: A });
      const antes = ctx;
      ctx = piso.getContext('2d'); pintarChao(cores, onde); ctx = antes;
      pisoDe = chave;
    }
    ctx.drawImage(piso, 0, 0);
  }

  // ---------- avisos: o que está para acontecer ----------
  function preparo(b, q) {
    const a = q.acao;
    if (a?.fase !== 'prepara') return;
    const f = Math.min(1, (b.t - a.ini) / (a.em - a.ini)), inimigo = q.lado === 'rival', cor = inimigo ? PERIGO : corGolpe(q, a.g);
    ctx.globalAlpha = 0.25 + f * 0.25;
    if (a.g.forma === 'raio') faixa(q.x, q.z, a.dir, 340, a.g.raio * (0.3 + f * 0.7), cor);
    else if (a.g.forma === 'tiro') faixa(q.x, q.z, a.dir, 110, 3, cor);
    else if (a.g.forma === 'investida') faixa(q.x, q.z, a.dir, a.g.alcance, q.corpo * 0.6, cor);
    else elipse(a.onde.x, Y(a.onde.z), a.g.raio, cor, { cheia: true });
    ctx.globalAlpha = 1;
    elipse(q.x, Y(q.z), q.corpo + 5, cor, { fina: 2, ate: f });
  }
  function marcas(b, mirando) {
    for (const a of b.areas) {
      const inimigo = a.de === 'rival', dono = inimigo ? b.rival : b.eu, cor = inimigo ? PERIGO : corGolpe(dono, a.g), y = Y(a.z);
      if (b.t < a.em) {
        const f = (b.t - a.ini) / (a.em - a.ini);
        ctx.globalAlpha = 0.28; elipse(a.x, y, a.g.raio, cor, { cheia: true });
        ctx.globalAlpha = 0.5; elipse(a.x, y, a.g.raio * f, cor, { cheia: true });
        ctx.globalAlpha = 1; elipse(a.x, y, a.g.raio, cor, { fina: 2 });
      }
    }
    for (const q of [b.rival, b.eu]) preparo(b, q);
    if (mirando) {
      const { g, v } = mirando, n = Math.hypot(v.x, v.z) || 1, dir = { x: v.x / n, z: v.z / n };
      ctx.globalAlpha = 0.4;
      if (g.forma === 'area') elipse(b.eu.x + v.x * g.alcance, Y(b.eu.z + v.z * g.alcance), g.raio, '#fff', { cheia: true });
      else faixa(b.eu.x, b.eu.z, dir, g.forma === 'investida' ? g.alcance : 340, g.forma === 'raio' ? g.raio : 4, '#fff');
      ctx.globalAlpha = 1;
    }
  }

  // ---------- golpes ----------
  function explosao(b, a) {
    if (b.t < a.em) return;
    const f = (b.t - a.em) / 18, cor = corGolpe(a.de === 'eu' ? b.eu : b.rival, a.g), y = Y(a.z);
    ctx.globalAlpha = 1 - f;
    ret(a.x - a.g.raio * 0.5 * (1 - f), y - 60 * (1 - f * 0.3), a.g.raio * (1 - f), 60 * (1 - f * 0.3), cor);
    elipse(a.x, y, a.g.raio * (0.7 + f * 0.5), '#fff', { fina: 4 });
    ctx.globalAlpha = 1;
    for (let i = 0; i < 10; i++) { const g = i * 0.628, d = a.g.raio * (0.4 + f * 0.8); ret(a.x + Math.cos(g) * d - 2, y + Math.sin(g) * d * K - f * 26 * (i % 3) - 2, 5 - f * 3, 5 - f * 3, i % 2 ? '#fff' : cor); }
  }
  function jorro(b, r, t) {
    const f = (b.t - r.ini) / (r.fim - r.ini), cor = corGolpe(r.de === 'eu' ? b.eu : b.rival, r.g), larg = r.g.raio * (f < 0.6 ? 1 + Math.floor(t / 50) % 2 * 0.15 : (1 - f) / 0.4);
    ctx.save(); ctx.translate(0, -10);
    faixa(r.x, r.z, r.dir, 380, larg, cor); faixa(r.x, r.z, r.dir, 380, larg * 0.5, '#fff');
    ctx.restore();
    bola(r.x + r.dir.x * 14, Y(r.z + r.dir.z * 14) - 10, Math.max(3, larg), cor);
  }
  function tiro(b, s) {
    const cor = corGolpe(s.de === 'eu' ? b.eu : b.rival, s.g), y = Y(s.z);
    ctx.globalAlpha = 0.3; elipse(s.x, y, s.raio, TINTA, { cheia: true }); ctx.globalAlpha = 1;
    for (let i = 3; i; i--) ret(s.x - s.vx * i * 0.035 - 3 + i / 2, y - 10 - s.vz * K * i * 0.035 - 3 + i / 2, 7 - i, 7 - i, cor);
    bola(s.x, y - 10, Math.max(4, s.raio * 0.85), cor);
    if (s.de === 'rival') elipse(s.x, y, s.raio + 2, PERIGO, { fina: 1.5 });
  }

  // ---------- lutadores ----------
  let quieto = false;
  const brancas = {}; // guardadas: recolorir a cada quadro pesa no celular
  function silhueta(id, pose) {
    return (brancas[id + pose] ??= (() => {
      const c = Object.assign(document.createElement('canvas'), { width: T, height: T }), g = c.getContext('2d');
      PD.desenharSprite(g, id, pose, 0, 0, 'comum');
      g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, T, T);
      return c;
    })());
  }
  function sprite(id, pose, x, y, olha, variante, branco) {
    ctx.save();
    ctx.translate(Math.round(x) - (olha > 0 ? -T / 2 : T / 2), Math.round(y) - T + 1);
    if (olha > 0) ctx.scale(-1, 1);
    if (branco) ctx.drawImage(silhueta(id, pose), 0, 0); else { PD.desenharAura(ctx, id, pose, 0, 0, variante, performance.now(), quieto); PD.desenharSprite(ctx, id, pose, 0, 0, variante); }
    ctx.restore();
  }
  function lutador(b, q, t, calmo) {
    const y = Y(q.z), a = q.acao, fuga = a?.fase === 'esquiva', preso = b.t < q.presoAte, bateu = b.t - q.bateu;
    if (!q.hp && Math.floor(t / 80) % 2) return;
    ctx.globalAlpha = 0.3; elipse(q.x, y, q.corpo, TINTA, { cheia: true }); ctx.globalAlpha = 1;
    if (q.lado === 'eu') elipse(q.x, y, q.corpo + 1, '#ffffff', { fina: 1.5 });
    if (b.t < q.contraAte) elipse(q.x, y, q.corpo + 4 + Math.floor(t / 120) % 2, '#ffe14a', { fina: 2.5 });
    if (fuga) for (const n of [2, 1]) { ctx.globalAlpha = 0.45 / n; sprite(q.id, 'normal', q.x - a.dir.x * 11 * n, y - a.dir.z * 11 * n * K, q.olha, q.variante, true); }
    ctx.globalAlpha = 1;
    const pulo = q.hp && !preso ? (q.anda ? Math.abs(Math.sin(t / 70)) * 3 : Math.floor(t / 400) % 2) : 0;
    const treme = preso ? (Math.floor(t / 45) % 2 ? 1 : -1) : bateu < 10 ? (bateu % 4 < 2 ? 3 : -3) : 0;
    sprite(q.id, a && !fuga && a.fase !== 'prepara' ? 'aberta' : 'normal', q.x + (calmo ? 0 : treme), y - pulo, q.olha, q.variante, bateu < 5);
    const alto = PD.FOLHAS[q.id].a, topo = y - alto - 9;
    if (q.queima) for (let i = 0; i < 3; i++) { const f = (t / 500 + i / 3) % 1; ret(q.x - 9 + i * 8, y - 8 - f * 24, 4 - f * 3, 5 - f * 3, i % 2 ? '#ffc72e' : '#ff8a2e'); }
    if (preso) for (let i = 0; i < 3; i++) ret(q.x - 14 + ((t / 40 | 0) * 7 + i * 11) % 28, y - 6 - ((t / 55 | 0) * 9 + i * 13) % alto, 3, 3, '#ffe14a');
    if (q.escudo) { ctx.globalAlpha = 0.8; ctx.beginPath(); ctx.ellipse(q.x, y - alto / 2, q.corpo + 9, alto / 2 + 7, 0, 0, 7); ctx.strokeStyle = '#5fc9ea'; ctx.lineWidth = 2.5; ctx.stroke(); ctx.globalAlpha = 1; }
    const chefe = b.chefe && q.lado === 'rival';
    if (chefe) for (const [i, l] of ['x..x..x', 'xx.x.xx', 'xxxxxxx', 'xxxxxxx'].entries()) [...l].forEach((c, j) => c === 'x' && ret(q.x - 7 + j * 2, topo - 10 + i * 2, 2, 2, b.furia ? PERIGO : '#ffc72e'));
    barra(q.x - 15, topo, 30, 5, q);
    if (q.fraco) { ret(q.x + 17, topo, 3, 3, '#b05cff'); ret(q.x + 16, topo + 3, 5, 2, '#b05cff'); }
  }
  function barra(a, y, w, h, q) {
    ret(a, y, w, h, TINTA);
    q.vista = q.vista === undefined ? q.hp : Math.max(q.hp, q.vista - q.max * 0.006); // a parte clara mostra o que acabou de sair
    ret(a + 1, y + 1, (w - 2) * Math.min(1, q.vista / q.max), h - 2, '#ffe9b0');
    ret(a + 1, y + 1, (w - 2) * q.hp / q.max, h - 2, q.lado === 'rival' ? '#ff5f7a' : q.hp / q.max > 0.3 ? '#6fc142' : '#ff8a2e');
  }
  function painel(b, nomes) {
    for (const [q, a, lado, nome] of [[b.eu, 6, 'left', nomes.eu], [b.rival, 128, 'right', nomes.rival]]) {
      barra(a, 20, 106, 9, q);
      escrever(nome, lado === 'left' ? a : a + 106, 16, '#fff', 20, lado);
    }
    // Quantos ainda há de cada lado, contando quem está em campo.
    const pontos = (n, a, s, cor) => { for (let i = 0; i < n; i++) { ret(a + s * i * 9, 32, 7, 7, TINTA); ret(a + s * i * 9 + 1, 33, 5, 5, cor); } };
    if (b.fila?.length || b.caidos?.length) pontos(b.fila.length + (b.rival.hp ? 1 : 0), 227, -1, '#ff5f7a');
    if (nomes.reservas) pontos(nomes.reservas + (b.eu.hp ? 1 : 0), 6, 1, '#6fc142');
    const resta = Math.max(0, Math.ceil((b.dura ?? PD.BATALHA.dura) - b.t / PD.arena.SEG));
    escrever(resta, L / 2, 30, resta <= 10 ? '#ff8a9c' : '#fff', 20);
  }

  // ---------- números e palavras que sobem ----------
  let letras = [], abalo = 0;
  function avisar(b, a) {
    const q = a.quem === 'eu' ? b.eu : b.rival, alto = PD.FOLHAS[q.id].a, x = q.x, y = Y(q.z) - alto * 0.7;
    const por = (texto, cor, tam, dy = 0) => letras.push({ texto, cor, tam, x, y: y + dy, ini: b.t });
    if (a.tipo === 'dano') {
      por(`${a.dano}`, a.quem === 'eu' ? '#ff8a9c' : a.vant > 1.02 || a.contra ? '#ffe14a' : '#fff', a.golpe === 'final' || a.contra ? 30 : 20);
      const palavra = a.notas[0] ?? (a.contra ? 'Contra-ataque!' : '');
      if (palavra) por(palavra, '#fff', 20, -20);
      if (a.golpe === 'final') abalo = b.t + 16; else if (a.quem === 'eu' && a.golpe !== 'queima') abalo = b.t + 6;
      if (a.aliado) tela.aliado = { id: a.aliado, ini: b.t };
    }
    if (a.tipo === 'desviou') por('Desviou!', a.quem === 'eu' ? '#8ee04a' : '#d8d4e6', 20);
    if (a.tipo === 'entrou') por(q.nome || PD.CRIATURAS[q.id].nome, '#fff', 20, -10);
    if (a.tipo === 'furia') por('Fúria!', PERIGO, 30, -10);
  }

  // "cartaz" é a palavra grande do começo e do fim.
  function desenhar(c, b, t, { cores, onde, calmo, mirando, nomes, cartaz }) {
    ctx = c;
    quieto = calmo;
    ctx.save();
    chao(cores, onde);
    if (!calmo && b.t < abalo) ctx.translate(Math.floor(t / 40) % 2 ? 3 : -3, Math.floor(t / 60) % 2 ? 2 : -1);
    marcas(b, mirando);
    const coisas = [
      ...[b.eu, b.rival].map((q) => [q.z, () => lutador(b, q, t, calmo)]),
      ...b.tiros.map((s) => [s.z, () => tiro(b, s)]), ...b.areas.map((a) => [a.z, () => explosao(b, a)]), ...b.raios.map((r) => [r.z + r.dir.z * 40, () => jorro(b, r, t)]),
    ];
    if (tela.aliado && b.t - tela.aliado.ini < 45) { // o aliado salta ao lado do rival para golpear
      const f = (b.t - tela.aliado.ini) / 45, { x, z } = b.rival, s = x > L / 2 ? -1 : 1;
      coisas.push([z + 1, () => { ctx.globalAlpha = f < 0.7 ? 1 : (1 - f) / 0.3; sprite(tela.aliado.id, 'aberta', x + s * (34 - Math.sin(Math.min(1, f * 1.6) * Math.PI) * 16), Y(z), -s, 'comum'); ctx.globalAlpha = 1; }]);
    }
    coisas.sort((a, z) => a[0] - z[0]).forEach(([, f]) => f());
    letras = letras.filter((l) => b.t - l.ini < 55);
    for (const l of letras) { const f = (b.t - l.ini) / 55; ctx.globalAlpha = f < 0.7 ? 1 : (1 - f) / 0.3; const m = l.texto.length * l.tam * 0.2; escrever(l.texto, Math.max(m + 4, Math.min(L - m - 4, l.x)), Math.max(46, l.y - f * 22), l.cor, l.tam); }
    ctx.restore();
    painel(b, nomes);
    if (cartaz) escrever(cartaz, L / 2, 132, '#fff', 40);
  }
  const limpar = () => { letras = []; abalo = 0; tela = {}; };
  PD.palco = { L, A, desenhar, avisar, limpar };
})((globalThis.PD ??= {}));
