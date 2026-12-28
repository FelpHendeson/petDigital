// Sprites 48x48 desenhados por código. Cada criatura é uma lista de formas simples;
// sombra, contorno e poses (normal, dormindo, boca aberta) saem automaticamente.
// Para trocar por um desenho em PNG, veja PD.FOLHAS no fim do arquivo.
(function (PD) {
  const N = 48;
  const TINTA = '#1d1633';
  // [claro, base, escuro]
  const C = {
    creme: ['#fff8e1', '#f6e3b4', '#d3ae78'], branco: ['#ffffff', '#e8ecf6', '#a9b2cf'],
    agua: ['#b9f3ff', '#5fc9ea', '#3389c4'], brasa: ['#ffb066', '#f0702f', '#b83a24'],
    rubro: ['#ff8a6b', '#d93a34', '#8f1d38'], ouro: ['#fff3a0', '#ffc72e', '#d98317'],
    folha: ['#c5f06a', '#6fc142', '#36833f'], musgo: ['#8fd06a', '#468f48', '#235a41'],
    tronco: ['#d6a06a', '#9a6238', '#603726'], rosa: ['#ffd0e0', '#ff87ae', '#cc4a80'],
    anil: ['#8fb4ff', '#4468dd', '#2a3a99'], raio: ['#fffbc2', '#ffe14a', '#e0a11c'],
    lodo: ['#c79be8', '#8a56b8', '#54307f'], breu: ['#6f63a0', '#41376e', '#271f49'],
    aco: ['#dfe9f5', '#93a5c2', '#56658a'], carmim: ['#ff7aa0', '#e02c62', '#8c1448'],
  };

  function desenhar(fn, pose) {
    const g = new Array(N * N).fill(null);
    const pos = (x, y) => y * N + x;
    const dentroDaTela = (x, y) => x >= 0 && y >= 0 && x < N && y < N;

    function forma(dentro, cor, o = {}) {
      const m = (x, y) => dentro(x + 0.5, y + 0.5);
      const k = o.volume ?? 2;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        if (!m(x, y)) continue;
        const borda = !m(x - 1, y) || !m(x + 1, y) || !m(x, y - 1) || !m(x, y + 1);
        let tom = 1;
        if (!m(x + Math.ceil(k / 2), y + k)) tom = 2;
        else if (!m(x - Math.ceil(k / 2), y - k)) tom = 0;
        // A linha interna só aparece onde a forma cobre outra.
        g[pos(x, y)] = o.linha && borda && g[pos(x, y)] ? o.linha : cor[tom];
      }
    }
    const elipse = (cx, cy, rx, ry, cor, o) =>
      forma((x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1, cor, { volume: Math.max(1, Math.round(Math.min(rx, ry) / 3)), ...o });
    const poli = (pts, cor, o) =>
      forma((x, y) => {
        let d = false;
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
          const [xi, yi] = pts[i], [xj, yj] = pts[j];
          if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) d = !d;
        }
        return d;
      }, cor, { volume: 1, ...o });
    const px = (x, y, cor) => { if (dentroDaTela(x, y)) g[pos(x, y)] = cor; };
    const ret = (x, y, w, h, cor) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) px(x + i, y + j, cor); };
    const espelhar = (f) => { f((x) => x); f((x) => N - x); };

    function olho(x, y, w = 3, h = 5, iris = TINTA) {
      if (pose === 'dorme') { ret(x, y + h - 2, w, 1, TINTA); return; }
      ret(x, y, w, h, TINTA);
      if (iris !== TINTA) ret(x, y + 1, w - 1, h - 2, iris);
      px(x, y, '#ffffff'); if (h > 3) px(x, y + 1, '#ffffff');
    }
    function boca(x, y, w = 4) {
      if (pose === 'aberta') { ret(x, y, w, 3, '#7a1230'); ret(x + 1, y + 2, w - 2, 1, '#ff6f91'); }
      else ret(x, y, w, 1, TINTA);
    }
    fn({ elipse, poli, px, ret, espelhar, olho, boca, C });

    const saida = g.slice();
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (g[pos(x, y)]) continue;
      const toca = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => dentroDaTela(x + a, y + b) && g[pos(x + a, y + b)]);
      if (toca) saida[pos(x, y)] = TINTA;
    }
    return saida;
  }

  // Todas olham para a esquerda, com os pés na linha 46.
  const D = {
    ovo({ elipse }) {
      elipse(24, 31, 12, 15, C.creme);
      elipse(18, 27, 3, 3, C.agua); elipse(29, 24, 3.4, 3, C.agua);
      elipse(27, 36, 4, 3.5, C.agua); elipse(17, 38, 2, 2, C.agua);
    },
    gotim({ elipse, poli, olho, boca, ret }) {
      poli([[27, 17], [30, 22], [33, 29], [14, 30], [20, 23]], C.agua, { volume: 2 });
      elipse(24, 36, 12, 10, C.agua, { volume: 3 });
      olho(15, 32, 3, 5); olho(25, 32, 3, 5);
      ret(12, 38, 3, 1, C.rosa[1]); ret(28, 38, 3, 1, C.rosa[1]);
      boca(19, 38, 4);
    },
    brasalto({ elipse, poli, olho, boca, px }) {
      const l = C.brasa[2];
      poli([[30, 37], [38, 38], [43, 31], [44, 37], [40, 44], [30, 45]], C.brasa);
      poli([[36, 36], [37, 31], [40, 35]], C.ouro); poli([[40, 33], [42, 27], [44, 32]], C.ouro);
      elipse(27, 38, 8.5, 7.5, C.brasa);
      elipse(24, 39, 5, 6, C.creme);
      elipse(33, 43, 4.5, 3.5, C.brasa, { linha: l }); elipse(22, 44.5, 4, 2.5, C.brasa, { linha: l });
      poli([[25, 13], [24, 5], [29, 9], [32, 3], [34, 10], [38, 8], [35, 19]], C.ouro);
      elipse(25, 22, 12, 10.5, C.brasa, { linha: l });
      elipse(16, 26, 6, 4.5, C.creme);
      olho(20, 18, 4, 6); px(11, 24, l); px(13, 24, l);
      boca(12, 28, 7);
      elipse(19, 36, 3.5, 2, C.brasa, { linha: l });
    },
    musgoto({ elipse, poli, olho, boca, ret, px }) {
      const l = C.musgo[2];
      elipse(36, 39, 6, 4, C.folha);
      elipse(17, 44, 4, 2.6, C.tronco); elipse(31, 44, 4, 2.6, C.tronco);
      elipse(25, 34, 13, 11, C.folha);
      elipse(22, 38, 8, 6, C.creme);
      poli([[13, 26], [6, 17], [8, 13], [16, 15], [19, 23]], C.musgo, { linha: l });
      poli([[31, 23], [34, 13], [42, 12], [43, 17], [37, 26]], C.musgo, { linha: l });
      poli([[24, 25], [23, 15], [26, 15], [27, 25]], C.tronco);
      elipse(20, 12, 5, 3.4, C.folha, { linha: l }); elipse(29, 11, 5.5, 3.6, C.folha, { linha: l });
      elipse(25, 8, 3, 3, C.rosa); px(25, 8, C.ouro[1]);
      olho(15, 28, 4, 6); olho(26, 28, 4, 6);
      ret(12, 35, 3, 1, C.rosa[1]); ret(30, 35, 3, 1, C.rosa[1]);
      boca(20, 35, 5);
    },
    fornalux({ elipse, poli, olho, boca, ret, px }) {
      const l = C.rubro[2];
      poli([[30, 24], [36, 6], [41, 12], [47, 10], [45, 19], [47, 26], [36, 30]], C.ouro, { volume: 2 });
      poli([[30, 36], [38, 40], [45, 36], [47, 40], [41, 46], [28, 45]], C.rubro);
      elipse(27, 33, 9.5, 10, C.rubro, { volume: 3 });
      poli([[17, 27], [25, 27], [27, 41], [19, 42]], C.creme);
      ret(19, 31, 6, 1, C.creme[2]); ret(19, 35, 7, 1, C.creme[2]); ret(20, 39, 6, 1, C.creme[2]);
      elipse(33, 41, 5.5, 5.5, C.rubro, { linha: l }); elipse(21, 43.5, 4.5, 3, C.rubro, { linha: l });
      ret(16, 45, 2, 1, C.creme[0]); ret(19, 45, 2, 1, C.creme[0]); ret(28, 45, 2, 1, C.creme[0]); ret(31, 45, 2, 1, C.creme[0]);
      poli([[23, 9], [28, 1], [30, 9]], C.creme); poli([[29, 11], [36, 4], [35, 14]], C.creme);
      elipse(24, 16, 10.5, 8.5, C.rubro, { linha: l });
      poli([[17, 13], [6, 18], [6, 23], [19, 24]], C.rubro);
      poli([[7, 22], [19, 22], [19, 26], [10, 26]], C.creme);
      boca(8, 22, 9); px(7, 18, l); px(8, 19, l);
      olho(19, 12, 4, 5, C.ouro[1]); ret(18, 11, 5, 1, l);
      elipse(17, 31, 4.5, 2.5, C.rubro, { linha: l }); ret(12, 31, 1, 2, C.creme[0]); ret(13, 33, 1, 1, C.creme[0]);
    },
    florumbra({ elipse, poli, olho, boca, ret, espelhar }) {
      const l = C.tronco[2];
      espelhar((x) => elipse(x(15), 43, 5.5, 3.5, C.tronco));
      elipse(24, 32, 12, 12, C.tronco, { volume: 3 });
      ret(19, 35, 1, 6, l); ret(28, 34, 1, 7, l); ret(24, 39, 1, 4, l);
      espelhar((x) => {
        elipse(x(8), 27, 6, 6, C.folha, { linha: C.musgo[2] });
        elipse(x(7), 37, 5.5, 6.5, C.tronco, { linha: l });
      });
      elipse(24, 11, 15, 8, C.musgo, { volume: 3 });
      elipse(15, 13, 6, 5, C.folha); elipse(32, 12, 7, 5.5, C.folha); elipse(24, 7, 7, 5, C.folha);
      elipse(13, 8, 3, 3, C.rosa); elipse(35, 6, 3, 3, C.rosa); ret(12, 7, 2, 2, C.ouro[1]); ret(34, 5, 2, 2, C.ouro[1]);
      ret(15, 21, 16, 9, l);
      olho(17, 22, 4, 5, C.raio[1]); olho(25, 22, 4, 5, C.raio[1]);
      boca(19, 29, 7);
    },
    raiozil({ elipse, poli, olho, boca, ret }) {
      const l = C.anil[2];
      poli([[34, 30], [43, 24], [40, 21], [47, 13], [46, 21], [48, 22], [40, 36]], C.raio);
      poli([[33, 32], [40, 34], [39, 41], [41, 46], [36, 46], [32, 39]], C.anil);
      poli([[17, 34], [22, 34], [21, 46], [16, 46]], C.anil);
      elipse(28, 31, 11.5, 7.5, C.anil, { volume: 3 });
      poli([[22, 35], [28, 35], [26, 46], [21, 46]], C.anil, { linha: l });
      poli([[31, 34], [37, 34], [35, 46], [30, 46]], C.anil, { linha: l });
      ret(16, 44, 5, 2, C.raio[1]); ret(21, 44, 5, 2, C.raio[1]); ret(30, 44, 5, 2, C.raio[1]);
      poli([[24, 14], [34, 12], [30, 18], [38, 20], [31, 23], [36, 28], [26, 29], [22, 36], [16, 30]], C.raio, { volume: 2 });
      poli([[17, 13], [15, 2], [23, 10]], C.anil); poli([[22, 12], [27, 1], [29, 14]], C.anil);
      elipse(20, 18, 9, 7.5, C.anil, { linha: l });
      poli([[14, 17], [3, 21], [4, 25], [18, 26]], C.branco);
      ret(3, 20, 3, 2, '#1d1633');
      boca(6, 24, 8);
      olho(16, 14, 4, 5, C.raio[1]); ret(15, 13, 5, 1, l);
      poli([[27, 28], [33, 28], [30, 31], [34, 31], [27, 37], [29, 33], [26, 33]], C.raio);
    },
    lodaco({ elipse, poli, olho, boca, ret }) {
      elipse(24, 42, 20, 4, C.lodo);
      poli([[8, 42], [12, 24], [18, 12], [27, 9], [35, 17], [38, 30], [42, 42]], C.lodo, { volume: 3 });
      elipse(8, 34, 5, 4, C.lodo, { linha: C.lodo[2] }); elipse(41, 31, 4.5, 5, C.lodo, { linha: C.lodo[2] });
      ret(5, 38, 2, 4, C.lodo[1]); ret(41, 35, 2, 6, C.lodo[1]);
      elipse(27, 8, 3, 3, C.folha); elipse(33, 38, 3, 2.5, C.folha); elipse(16, 40, 2, 1.6, C.folha);
      elipse(18, 21, 5, 5, C.branco, { linha: C.lodo[2] }); elipse(30, 20, 4, 4, C.branco, { linha: C.lodo[2] });
      olho(15, 20, 3, 4); olho(27, 19, 3, 4);
      boca(15, 30, 14); ret(17, 31, 2, 2, C.branco[0]); ret(24, 31, 2, 1, C.branco[0]);
    },
    solarion({ elipse, poli, olho, boca, ret, espelhar }) {
      const l = C.rubro[2];
      elipse(24, 14, 14, 13, C.ouro, { volume: 2 }); elipse(24, 14, 11, 10, C.brasa);
      espelhar((x) => poli([[x(18), 22], [x(3), 8], [x(1), 22], [x(5), 25], [x(3), 33], [x(9), 31], [x(11), 38], [x(18), 32]], C.ouro, { volume: 2, linha: C.ouro[2] }));
      espelhar((x) => { poli([[x(16), 34], [x(23), 34], [x(22), 46], [x(13), 46]], C.rubro); ret(Math.min(x(13), x(22)), 43, 9, 3, C.ouro[1]); });
      poli([[14, 22], [34, 22], [31, 38], [17, 38]], C.rubro, { volume: 3, linha: l });
      poli([[17, 23], [31, 23], [28, 33], [20, 33]], C.ouro, { volume: 1, linha: C.ouro[2] });
      elipse(24, 27, 2.6, 2.6, C.agua);
      espelhar((x) => { elipse(x(11), 25, 5, 4, C.ouro, { linha: C.ouro[2] }); poli([[x(8), 28], [x(13), 28], [x(13), 36], [x(8), 36]], C.rubro, { linha: l }); });
      elipse(24, 14, 8, 7.5, C.rubro, { linha: l });
      poli([[19, 9], [24, 1], [29, 9], [24, 12]], C.ouro, { linha: C.ouro[2] });
      espelhar((x) => poli([[x(18), 10], [x(12), 3], [x(16), 14]], C.creme));
      elipse(24, 18, 5, 3.5, C.creme);
      olho(18, 12, 4, 4, C.raio[0]); olho(26, 12, 4, 4, C.raio[0]);
      boca(21, 18, 6);
    },
    silvarca({ elipse, poli, olho, boca, ret, espelhar }) {
      const l = C.tronco[2];
      poli([[37, 32], [46, 28], [44, 38], [37, 40]], C.folha);
      for (const x of [13, 21, 29, 36]) { poli([[x - 3, 32], [x + 3, 32], [x + 2, 46], [x - 2, 46]], C.tronco); ret(x - 2, 44, 4, 2, C.musgo[2]); }
      elipse(26, 32, 14, 7, C.tronco, { volume: 2 });
      elipse(28, 27, 13, 5.5, C.musgo); elipse(22, 26, 4, 3, C.folha); elipse(31, 24, 5, 3.5, C.folha); elipse(38, 28, 3, 3, C.folha);
      elipse(27, 24, 2, 2, C.rosa); elipse(36, 24, 2, 2, C.rosa);
      poli([[12, 34], [10, 20], [20, 18], [23, 32]], C.tronco, { linha: l });
      poli([[14, 14], [8, 9], [2, 9], [2, 2], [5, 6], [9, 6], [9, 0], [13, 6], [18, 13]], C.creme);
      poli([[18, 13], [23, 6], [22, 0], [27, 4], [33, 0], [31, 6], [36, 7], [28, 10], [22, 15]], C.creme);
      elipse(16, 18, 7, 6, C.tronco, { linha: l });
      poli([[13, 16], [3, 21], [4, 26], [16, 26]], C.tronco); ret(3, 21, 3, 2, '#1d1633');
      boca(5, 25, 7);
      poli([[20, 16], [28, 14], [24, 20]], C.folha, { linha: C.musgo[2] });
      olho(12, 15, 4, 5, C.folha[0]);
      poli([[9, 26], [19, 27], [17, 38], [13, 34], [11, 36]], C.folha, { volume: 2, linha: C.musgo[2] });
    },
    trovanor({ elipse, poli, olho, boca, ret, espelhar }) {
      const l = C.anil[2];
      espelhar((x) => poli([[x(16), 24], [x(6), 12], [x(8), 19], [x(1), 16], [x(5), 24], [x(0), 27], [x(8), 32], [x(16), 32]], C.raio, { linha: C.raio[2] }));
      espelhar((x) => { poli([[x(16), 35], [x(23), 35], [x(21), 46], [x(13), 46]], C.anil, { linha: l }); ret(Math.min(x(13), x(21)), 42, 8, 4, C.aco[1]); ret(Math.min(x(13), x(21)), 42, 8, 1, C.aco[0]); });
      poli([[13, 22], [35, 22], [31, 37], [17, 37]], C.aco, { volume: 2, linha: C.aco[2] });
      poli([[25, 23], [19, 30], [23, 30], [21, 36], [29, 28], [25, 28], [28, 23]], C.raio);
      espelhar((x) => { poli([[x(16), 21], [x(5), 21], [x(9), 28], [x(15), 28]], C.aco, { linha: C.aco[2] }); poli([[x(7), 28], [x(13), 28], [x(12), 38], [x(6), 38]], C.anil, { linha: l }); ret(Math.min(x(6), x(12)), 36, 6, 2, C.raio[1]); });
      espelhar((x) => poli([[x(21), 9], [x(14), 1], [x(14), 12]], C.anil));
      elipse(24, 13, 10, 8.5, C.anil, { linha: l });
      poli([[17, 6], [24, 9], [31, 6], [24, 13]], C.raio);
      elipse(24, 18, 6, 4, C.branco); ret(22, 15, 4, 2, '#1d1633');
      olho(16, 11, 4, 4, C.raio[1]); olho(28, 11, 4, 4, C.raio[1]);
      boca(20, 19, 8);
    },
    eclipsor({ elipse, poli, olho, boca, ret, espelhar }) {
      const l = C.breu[2];
      elipse(24, 17, 17, 16, C.carmim, { volume: 1 }); elipse(26, 16, 15, 14.5, C.breu, { volume: 1 });
      poli([[14, 22], [34, 22], [42, 45], [36, 43], [31, 46], [24, 43], [17, 46], [12, 43], [6, 45]], C.breu, { volume: 3, linha: C.carmim[1] });
      poli([[20, 24], [28, 24], [30, 42], [24, 41], [18, 42]], C.lodo, { volume: 2 });
      elipse(24, 30, 3, 3.6, C.carmim, { linha: l });
      espelhar((x) => { poli([[x(16), 21], [x(3), 18], [x(8), 25], [x(5), 27], [x(15), 30]], C.lodo, { linha: C.lodo[2] }); elipse(x(8), 34, 4, 4, C.lodo, { linha: C.lodo[2] }); poli([[x(5), 36], [x(4), 42], [x(8), 38], [x(10), 42], [x(11), 36]], C.branco); });
      espelhar((x) => poli([[x(18), 11], [x(9), 7], [x(12), 1], [x(15), 6], [x(22), 7]], C.creme));
      elipse(24, 14, 9, 8.5, C.breu, { linha: C.lodo[1] });
      olho(17, 12, 5, 4, C.carmim[1]); olho(27, 12, 5, 4, C.carmim[1]);
      boca(20, 18, 8); ret(21, 19, 1, 1, '#fff'); ret(26, 19, 1, 1, '#fff');
    },
  };

  PD.TAM = N;
  PD.POSES = ['normal', 'dorme', 'aberta'];
  PD.pixels = (id, pose) => desenhar(D[id], pose);

  // Desenhos externos: { id: 'assets/sprites/id.png' }. Cada PNG tem as três poses
  // lado a lado, em quadros quadrados e fundo transparente, olhando para a esquerda.
  PD.FOLHAS = {};

  const cache = {};
  function tela(id, pose) {
    const c = document.createElement('canvas');
    c.width = c.height = N;
    const ctx = c.getContext('2d');
    PD.pixels(id, pose).forEach((cor, i) => {
      if (cor) { ctx.fillStyle = cor; ctx.fillRect(i % N, Math.floor(i / N), 1, 1); }
    });
    return c;
  }
  PD.sprite = (id, pose = 'normal') => (cache[`${id}/${pose}`] ??= tela(id, pose));
  PD.carregarFolhas = () => Promise.all(Object.entries(PD.FOLHAS).map(([id, src]) => new Promise((pronto) => {
    const img = new Image();
    img.onload = () => {
      PD.POSES.forEach((pose, i) => {
        const c = document.createElement('canvas');
        c.width = c.height = N;
        const ctx = c.getContext('2d');
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(img, i * img.height, 0, img.height, img.height, 0, 0, N, N);
        cache[`${id}/${pose}`] = c;
      });
      pronto();
    };
    img.onerror = pronto; // sem o arquivo, vale o desenho em código
    img.src = src;
  })));
})((globalThis.PD ??= {}));
