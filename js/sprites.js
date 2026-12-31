// Sprites em PNG: três poses lado a lado, em quadros de 64x64, olhando para a esquerda
// e com os pés na última linha. "l" e "a" são a largura e a altura do desenho no quadro.
(function (PD) {
  PD.TAM = 64;
  PD.POSES = ['normal', 'dorme', 'aberta'];
  PD.FOLHAS = {
    ovo: { src: 'assets/sprites/ovo.png', l: 22, a: 26 },
    gotim: { src: 'assets/sprites/gotim.png', l: 24, a: 28 },
    brasalto: { src: 'assets/sprites/brasalto.png', l: 27, a: 31 },
    musgoto: { src: 'assets/sprites/musgoto.png', l: 29, a: 30 },
    fornalux: { src: 'assets/sprites/fornalux.png', l: 34, a: 36 },
    florumbra: { src: 'assets/sprites/florumbra.png', l: 40, a: 38 },
    raiozil: { src: 'assets/sprites/raiozil.png', l: 41, a: 34 },
    lodaco: { src: 'assets/sprites/lodaco.png', l: 35, a: 32 },
    solarion: { src: 'assets/sprites/solarion.png', l: 45, a: 57 },
    silvarca: { src: 'assets/sprites/silvarca.png', l: 55, a: 54 },
    trovanor: { src: 'assets/sprites/trovanor.png', l: 47, a: 53 },
    eclipsor: { src: 'assets/sprites/eclipsor.png', l: 58, a: 62 },
    fagulim: { src: 'assets/sprites/fagulim.png', l: 26, a: 35 },
    nevim: { src: 'assets/sprites/nevim.png', l: 29, a: 34 },
    brotim: { src: 'assets/sprites/brotim.png', l: 24, a: 30 },
    zapim: { src: 'assets/sprites/zapim.png', l: 27, a: 31 },
    sombrim: { src: 'assets/sprites/sombrim.png', l: 29, a: 27 },
    faisquito: { src: 'assets/sprites/faisquito.png', l: 31, a: 32 },
    marulho: { src: 'assets/sprites/marulho.png', l: 33, a: 32 },
    lumico: { src: 'assets/sprites/lumico.png', l: 30, a: 34 },
    breuzim: { src: 'assets/sprites/breuzim.png', l: 30, a: 32 },
    magmoro: { src: 'assets/sprites/magmoro.png', l: 46, a: 44 },
    espinhaco: { src: 'assets/sprites/espinhaco.png', l: 46, a: 41 },
    marejao: { src: 'assets/sprites/marejao.png', l: 46, a: 42 },
    gelurso: { src: 'assets/sprites/gelurso.png', l: 46, a: 43 },
    auralume: { src: 'assets/sprites/auralume.png', l: 43, a: 46 },
    penumbro: { src: 'assets/sprites/penumbro.png', l: 48, a: 44 },
    vulcanor: { src: 'assets/sprites/vulcanor.png', l: 52, a: 53 },
    rosargo: { src: 'assets/sprites/rosargo.png', l: 54, a: 50 },
    abissaur: { src: 'assets/sprites/abissaur.png', l: 60, a: 53 },
    glaciarca: { src: 'assets/sprites/glaciarca.png', l: 60, a: 51 },
    alvorel: { src: 'assets/sprites/alvorel.png', l: 62, a: 60 },
    noturnix: { src: 'assets/sprites/noturnix.png', l: 62, a: 53 },
    fenixal: { src: 'assets/sprites/fenixal.png', l: 60, a: 62 },
    astravolt: { src: 'assets/sprites/astravolt.png', l: 62, a: 58 },
    arborion: { src: 'assets/sprites/arborion.png', l: 61, a: 62 },
    leviatar: { src: 'assets/sprites/leviatar.png', l: 59, a: 62 },
    celestiel: { src: 'assets/sprites/celestiel.png', l: 62, a: 59 },
    umbralis: { src: 'assets/sprites/umbralis.png', l: 56, a: 62 },
    geiserion: { src: 'assets/sprites/geiserion.png', l: 62, a: 60 },
    queimandra: { src: 'assets/sprites/queimandra.png', l: 62, a: 47 },
    crepuscor: { src: 'assets/sprites/crepuscor.png', l: 60, a: 62 },
    umbravo: { src: 'assets/sprites/umbravo.png', l: 62, a: 55 },
    tempestral: { src: 'assets/sprites/tempestral.png', l: 62, a: 55 },
    florastrio: { src: 'assets/sprites/florastrio.png', l: 54, a: 62 },
    cranim: { src: 'assets/sprites/cranim.png', l: 27, a: 28 },
    ossito: { src: 'assets/sprites/ossito.png', l: 27, a: 35 },
    duelosso: { src: 'assets/sprites/duelosso.png', l: 42, a: 45 },
    escudosso: { src: 'assets/sprites/escudosso.png', l: 42, a: 45 },
    cajadosso: { src: 'assets/sprites/cajadosso.png', l: 43, a: 45 },
    retalhosso: { src: 'assets/sprites/retalhosso.png', l: 54, a: 54 },
    baluosso: { src: 'assets/sprites/baluosso.png', l: 48, a: 54 },
    necrosso: { src: 'assets/sprites/necrosso.png', l: 53, a: 54 },
    ossoberano: { src: 'assets/sprites/ossoberano.png', l: 59, a: 63 },
    catacumbro: { src: 'assets/sprites/catacumbro.png', l: 52, a: 63 },
    lichtar: { src: 'assets/sprites/lichtar.png', l: 55, a: 63 },
    morcim: { src: 'assets/sprites/morcim.png', l: 31, a: 28 },
    morcegui: { src: 'assets/sprites/morcegui.png', l: 28, a: 35 },
    presanoite: { src: 'assets/sprites/presanoite.png', l: 46, a: 45 },
    gargulito: { src: 'assets/sprites/gargulito.png', l: 45, a: 45 },
    hipnoite: { src: 'assets/sprites/hipnoite.png', l: 49, a: 45 },
    vampirro: { src: 'assets/sprites/vampirro.png', l: 52, a: 54 },
    gargulorde: { src: 'assets/sprites/gargulorde.png', l: 49, a: 54 },
    condenoite: { src: 'assets/sprites/condenoite.png', l: 51, a: 54 },
    draculor: { src: 'assets/sprites/draculor.png', l: 53, a: 63 },
    catedragor: { src: 'assets/sprites/catedragor.png', l: 52, a: 63 },
    nosferion: { src: 'assets/sprites/nosferion.png', l: 50, a: 63 },
    lobrim: { src: 'assets/sprites/lobrim.png', l: 34, a: 28 },
    lobrasa: { src: 'assets/sprites/lobrasa.png', l: 40, a: 35 },
    presardente: { src: 'assets/sprites/presardente.png', l: 57, a: 45 },
    lobarmado: { src: 'assets/sprites/lobarmado.png', l: 55, a: 45 },
    correbrasa: { src: 'assets/sprites/correbrasa.png', l: 63, a: 40 },
    fenrubro: { src: 'assets/sprites/fenrubro.png', l: 52, a: 54 },
    lobastiao: { src: 'assets/sprites/lobastiao.png', l: 63, a: 48 },
    rastrofogo: { src: 'assets/sprites/rastrofogo.png', l: 63, a: 45 },
    fenragnar: { src: 'assets/sprites/fenragnar.png', l: 58, a: 63 },
    cerberor: { src: 'assets/sprites/cerberor.png', l: 60, a: 63 },
    cometor: { src: 'assets/sprites/cometor.png', l: 61, a: 63 },
    dracim: { src: 'assets/sprites/dracim.png', l: 30, a: 28 },
    dracito: { src: 'assets/sprites/dracito.png', l: 39, a: 35 },
    dracorte: { src: 'assets/sprites/dracorte.png', l: 47, a: 45 },
    dracasco: { src: 'assets/sprites/dracasco.png', l: 49, a: 45 },
    dracinza: { src: 'assets/sprites/dracinza.png', l: 48, a: 45 },
    dragoflama: { src: 'assets/sprites/dragoflama.png', l: 61, a: 54 },
    dracouraca: { src: 'assets/sprites/dracouraca.png', l: 60, a: 54 },
    dracomago: { src: 'assets/sprites/dracomago.png', l: 60, a: 54 },
    dragomante: { src: 'assets/sprites/dragomante.png', l: 63, a: 63 },
    dracastelo: { src: 'assets/sprites/dracastelo.png', l: 63, a: 61 },
    pirodraco: { src: 'assets/sprites/pirodraco.png', l: 58, a: 63 },
    tubim: { src: 'assets/sprites/tubim.png', l: 33, a: 28 },
    tubarito: { src: 'assets/sprites/tubarito.png', l: 32, a: 35 },
    tubacerra: { src: 'assets/sprites/tubacerra.png', l: 52, a: 45 },
    tubancora: { src: 'assets/sprites/tubancora.png', l: 52, a: 45 },
    tubajato: { src: 'assets/sprites/tubajato.png', l: 55, a: 45 },
    serratuba: { src: 'assets/sprites/serratuba.png', l: 56, a: 54 },
    ancorao: { src: 'assets/sprites/ancorao.png', l: 63, a: 54 },
    torpedao: { src: 'assets/sprites/torpedao.png', l: 62, a: 54 },
    megalodor: { src: 'assets/sprites/megalodor.png', l: 50, a: 63 },
    abissancora: { src: 'assets/sprites/abissancora.png', l: 54, a: 63 },
    tsunarao: { src: 'assets/sprites/tsunarao.png', l: 54, a: 63 },
    polvim: { src: 'assets/sprites/polvim.png', l: 28, a: 28 },
    polvito: { src: 'assets/sprites/polvito.png', l: 32, a: 35 },
    polvoxe: { src: 'assets/sprites/polvoxe.png', l: 51, a: 45 },
    polvelmo: { src: 'assets/sprites/polvelmo.png', l: 45, a: 45 },
    polvomago: { src: 'assets/sprites/polvomago.png', l: 45, a: 45 },
    octopunho: { src: 'assets/sprites/octopunho.png', l: 62, a: 54 },
    polvoraca: { src: 'assets/sprites/polvoraca.png', l: 54, a: 54 },
    tintomante: { src: 'assets/sprites/tintomante.png', l: 59, a: 54 },
    krakenor: { src: 'assets/sprites/krakenor.png', l: 57, a: 63 },
    coralossus: { src: 'assets/sprites/coralossus.png', l: 55, a: 63 },
    abissabio: { src: 'assets/sprites/abissabio.png', l: 62, a: 63 },
    cogum: { src: 'assets/sprites/cogum.png', l: 31, a: 28 },
    cogumito: { src: 'assets/sprites/cogumito.png', l: 35, a: 35 },
    cogusoco: { src: 'assets/sprites/cogusoco.png', l: 46, a: 45 },
    cogutronco: { src: 'assets/sprites/cogutronco.png', l: 45, a: 45 },
    esporim: { src: 'assets/sprites/esporim.png', l: 47, a: 45 },
    cogumestre: { src: 'assets/sprites/cogumestre.png', l: 57, a: 54 },
    cogufortim: { src: 'assets/sprites/cogufortim.png', l: 55, a: 54 },
    esporomante: { src: 'assets/sprites/esporomante.png', l: 56, a: 54 },
    imperogum: { src: 'assets/sprites/imperogum.png', l: 61, a: 63 },
    micelion: { src: 'assets/sprites/micelion.png', l: 61, a: 63 },
    oraculogum: { src: 'assets/sprites/oraculogum.png', l: 59, a: 63 },
    gatim: { src: 'assets/sprites/gatim.png', l: 33, a: 28 },
    faisgato: { src: 'assets/sprites/faisgato.png', l: 37, a: 35 },
    garrovolt: { src: 'assets/sprites/garrovolt.png', l: 44, a: 45 },
    gatarmado: { src: 'assets/sprites/gatarmado.png', l: 45, a: 45 },
    gatuzap: { src: 'assets/sprites/gatuzap.png', l: 51, a: 45 },
    tigravolt: { src: 'assets/sprites/tigravolt.png', l: 53, a: 54 },
    leotrovao: { src: 'assets/sprites/leotrovao.png', l: 52, a: 54 },
    ninjarraio: { src: 'assets/sprites/ninjarraio.png', l: 63, a: 54 },
    raijaguar: { src: 'assets/sprites/raijaguar.png', l: 59, a: 63 },
    leonimbus: { src: 'assets/sprites/leonimbus.png', l: 56, a: 63 },
    relampardo: { src: 'assets/sprites/relampardo.png', l: 59, a: 63 },
    plugim: { src: 'assets/sprites/plugim.png', l: 32, a: 28 },
    robotim: { src: 'assets/sprites/robotim.png', l: 30, a: 35 },
    britabot: { src: 'assets/sprites/britabot.png', l: 44, a: 45 },
    blindabot: { src: 'assets/sprites/blindabot.png', l: 44, a: 45 },
    antenabot: { src: 'assets/sprites/antenabot.png', l: 42, a: 45 },
    brocatron: { src: 'assets/sprites/brocatron.png', l: 52, a: 54 },
    tanquetron: { src: 'assets/sprites/tanquetron.png', l: 50, a: 54 },
    cerebrotron: { src: 'assets/sprites/cerebrotron.png', l: 50, a: 54 },
    titanvolt: { src: 'assets/sprites/titanvolt.png', l: 59, a: 63 },
    fortaletron: { src: 'assets/sprites/fortaletron.png', l: 52, a: 63 },
    omnitron: { src: 'assets/sprites/omnitron.png', l: 62, a: 63 },
    mantim: { src: 'assets/sprites/mantim.png', l: 28, a: 28 },
    mantito: { src: 'assets/sprites/mantito.png', l: 34, a: 35 },
    foicim: { src: 'assets/sprites/foicim.png', l: 38, a: 45 },
    cascafolha: { src: 'assets/sprites/cascafolha.png', l: 46, a: 45 },
    saltafolha: { src: 'assets/sprites/saltafolha.png', l: 52, a: 45 },
    ceifolha: { src: 'assets/sprites/ceifolha.png', l: 50, a: 54 },
    folharmada: { src: 'assets/sprites/folharmada.png', l: 59, a: 54 },
    ventolamina: { src: 'assets/sprites/ventolamina.png', l: 61, a: 54 },
    mantishogum: { src: 'assets/sprites/mantishogum.png', l: 51, a: 63 },
    jequitibug: { src: 'assets/sprites/jequitibug.png', l: 55, a: 63 },
    zefirantis: { src: 'assets/sprites/zefirantis.png', l: 54, a: 63 },
    coelim: { src: 'assets/sprites/coelim.png', l: 22, a: 28 },
    coelito: { src: 'assets/sprites/coelito.png', l: 23, a: 35 },
    lancoelho: { src: 'assets/sprites/lancoelho.png', l: 37, a: 45 },
    escudoelho: { src: 'assets/sprites/escudoelho.png', l: 34, a: 45 },
    saltaluz: { src: 'assets/sprites/saltaluz.png', l: 43, a: 45 },
    cavacoelho: { src: 'assets/sprites/cavacoelho.png', l: 52, a: 54 },
    paladoelho: { src: 'assets/sprites/paladoelho.png', l: 57, a: 54 },
    luacrobata: { src: 'assets/sprites/luacrobata.png', l: 51, a: 54 },
    lunarthur: { src: 'assets/sprites/lunarthur.png', l: 52, a: 63 },
    egidelho: { src: 'assets/sprites/egidelho.png', l: 53, a: 63 },
    lebrestela: { src: 'assets/sprites/lebrestela.png', l: 49, a: 63 },
    potrim: { src: 'assets/sprites/potrim.png', l: 29, a: 28 },
    potrilux: { src: 'assets/sprites/potrilux.png', l: 33, a: 35 },
    unicorte: { src: 'assets/sprites/unicorte.png', l: 41, a: 45 },
    potrarmado: { src: 'assets/sprites/potrarmado.png', l: 42, a: 45 },
    potromante: { src: 'assets/sprites/potromante.png', l: 42, a: 45 },
    unilanca: { src: 'assets/sprites/unilanca.png', l: 56, a: 54 },
    corcelmo: { src: 'assets/sprites/corcelmo.png', l: 54, a: 54 },
    auricorno: { src: 'assets/sprites/auricorno.png', l: 55, a: 54 },
    excalicorno: { src: 'assets/sprites/excalicorno.png', l: 59, a: 63 },
    corcelestial: { src: 'assets/sprites/corcelestial.png', l: 59, a: 63 },
    pegasolar: { src: 'assets/sprites/pegasolar.png', l: 59, a: 63 },
  };

  const imagens = {};
  PD.carregarSprites = () => Promise.all(Object.entries(PD.FOLHAS).map(([id, f]) => new Promise((pronto) => {
    imagens[id] = new Image();
    imagens[id].onload = imagens[id].onerror = pronto;
    imagens[id].src = f.src;
  })));

  // ---------- pinturas ----------
  // "variante" é o que PD.tinta devolve: o nome de uma variante ou casca, uma matriz de cor (filhotes) ou { mutacao, base }.
  // Cada pintura é feita uma vez e guardada.
  const prontas = {};
  const chave = (id, v) => `${id}:${v?.mutacao ? `${v.mutacao}+${v.base}` : v}`;
  const novaTela = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  function recolorir(img, trocar) {
    const c = novaTela(img.naturalWidth || img.width, img.naturalHeight || img.height), g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0);
    try {
      const d = g.getImageData(0, 0, c.width, c.height), px = d.data;
      for (let i = 0; i < px.length; i += 4) {
        const [r, v, b] = [px[i], px[i + 1], px[i + 2]];
        if (px[i + 3] && r + v + b >= 130) [px[i], px[i + 1], px[i + 2]] = trocar(r, v, b); // o contorno escuro fica como está
      }
      g.putImageData(d, 0, 0);
    } catch { return img; } // index.html aberto direto do disco: o navegador não deixa ler os pixels
    return c;
  }
  function folha(id, variante) {
    const img = imagens[id], m = PD.corDe(variante);
    if (!m) return img;
    return (prontas[chave(id, variante)] ??= recolorir(img, (r, v, b) => [0, 1, 2].map((k) => m[k * 4] * r + m[k * 4 + 1] * v + m[k * 4 + 2] * b + m[k * 4 + 3])));
  }

  // ---------- mutações ----------
  // As partes coloridas do corpo passam para a escala do elemento, do escuro ao claro; osso, aço e pelo cinza ficam como
  // são. Depois crescem enfeites a partir do contorno: chamas, cristais, folhas, raios, auréola ou chifres.
  const ESCALA = {
    fogo: ['#4a0f1c', '#b3261e', '#f2641c', '#ffb52e', '#fff3a8'], agua: ['#0d2450', '#1b62b4', '#38b0e6', '#a3e8f8', '#ffffff'],
    planta: ['#12331d', '#2d7430', '#68bd3a', '#b6ea5c', '#f3ffc4'], raio: ['#40300a', '#b87c00', '#ffcf1e', '#fff07a', '#ffffff'],
    luz: ['#6e5420', '#d9a83a', '#ffe58a', '#fff8d2', '#ffffff'], sombra: ['#170a2a', '#431b7a', '#7d33d6', '#bd7dff', '#efd9ff'],
  };
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const PASSOS = Object.fromEntries(Object.entries(ESCALA).map(([e, cores]) => [e, cores.map(rgb)]));
  const MARGEM = 12, CONTORNO = '#1d1633'; // espaço em volta do quadro para os enfeites
  function corpoMutante(id, { mutacao, base }) {
    const passos = PASSOS[mutacao];
    return recolorir(folha(id, base), (r, v, b) => {
      const alto = Math.max(r, v, b), viva = Math.max(0, Math.min(1, ((alto - Math.min(r, v, b)) / alto - 0.16) / 0.3));
      if (!viva) return [r, v, b];
      const n = Math.min(3.999, (0.3 * r + 0.59 * v + 0.11 * b) / 255 * 4.6), i = Math.floor(n), f = n - i;
      return [r, v, b].map((c, k) => c * (1 - viva) + (passos[i][k] * (1 - f) + passos[i + 1][k] * f) * viva);
    });
  }
  // Para cada coluna do quadro, a primeira linha com desenho (ou -1).
  function telhado(dados) {
    return Array.from({ length: PD.TAM }, (_, x) => { for (let y = 0; y < PD.TAM; y++) if (dados[(y * PD.TAM + x) * 4 + 3]) return y; return -1; });
  }
  // Sorteio fixo por criatura: o enfeite é sempre o mesmo nela.
  function sorteioDe(id) { let n = [...id].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 7); return () => { n = (n * 1103515245 + 12345) >>> 0; return (n >>> 8) % 1000 / 1000; }; }
  const ENFEITES = {
    // "p(x, y, cor)" pinta um ponto; "topo" é o telhado; "col" são as colunas ocupadas, da cabeça (esquerda) para as costas.
    fogo(p, topo, col, r, c) {
      const n = Math.max(4, Math.round(col.length / 7));
      for (let k = 0; k < n; k++) {
        const x = col[Math.floor((k + 0.6) / n * (col.length - 1))], alto = 5 + Math.floor(r() * 5) + Math.round(k / n * 3);
        for (let i = -3; i < alto; i++) { const f = i / alto, l = Math.max(0, Math.round((1 - f) * 2)), dx = Math.round(Math.max(0, f) ** 2 * 4); for (let u = -l; u <= l; u++) p(x + u + dx, topo[x] - i, f > 0.6 ? c[1] : Math.abs(u) === l && l ? c[2] : c[3]); }
      }
    },
    agua(p, topo, col, r, c) {
      for (let k = 0; k < 5; k++) {
        const x = col[Math.floor((0.35 + k * 0.15) * (col.length - 1))], alto = 5 + Math.floor(r() * 4), lado = k % 2 ? 1 : 0;
        for (let i = -4; i < alto; i++) { const l = i > alto - 3 ? 0 : 1; for (let u = -l; u <= l; u++) p(x + u + (lado ? Math.floor(Math.max(0, i) / 3) : 0), topo[x] - i, u < 0 ? c[4] : u ? c[1] : c[3]); }
      }
    },
    planta(p, topo, col, r, c) {
      for (let k = 0; k < 6; k++) {
        const x = col[Math.floor((0.12 + k * 0.16) * (col.length - 1))], s = k % 2 ? 1 : -1;
        for (let i = -3; i < 3; i++) p(x, topo[x] - i, c[1]);
        for (let i = 0; i < 6; i++) { const l = [1, 2, 2, 2, 1, 0][i]; for (let u = -l; u <= l; u++) p(x + s * i + (s > 0 ? 1 : -1), topo[x] - 3 - Math.floor(i / 2) + u, u === 0 ? c[1] : u < 0 ? c[3] : c[2]); }
        if (k % 3 === 1) for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) p(x + s * 2 + u, topo[x] - 8 + v, '#ff8a5c');
      }
    },
    raio(p, topo, col, r, c) {
      for (let k = 0; k < 5; k++) {
        const x = col[Math.floor((0.15 + k * 0.18) * (col.length - 1))], s = k < 2 ? -1 : 1;
        let a = x;
        for (let i = -2; i < 10; i++) { if (i % 3 === 2) a += s * 2; else if (i > 0) a -= i % 6 > 3 ? s : 0; p(a, topo[x] - i, i > 6 ? c[4] : c[3]); p(a + 1, topo[x] - i, c[2]); }
      }
    },
    luz(p, topo, col, r, c) {
      const testa = col.slice(0, Math.ceil(col.length * 0.5)), x = testa.reduce((m, a) => (topo[a] < topo[m] ? a : m)), y = topo[x] - 6;
      for (let a = 0; a < 40; a++) { const g = a / 40 * Math.PI * 2, u = Math.round(Math.cos(g) * 9), v = Math.round(Math.sin(g) * 3); p(x + 2 + u, y + v, v < 0 ? c[1] : c[2]); p(x + 2 + u, y + v - 1, c[4]); }
      for (let k = 0; k < 4; k++) { const a = col[Math.floor((0.55 + k * 0.14) * (col.length - 1))], b = topo[a] - 4 - Math.floor(r() * 5); for (let i = -2; i <= 2; i++) { p(a + i, b, c[4]); p(a, b + i, c[4]); } p(a, b, c[2]); }
    },
    sombra(p, topo, col, r, c) {
      const testa = col.slice(0, Math.ceil(col.length * 0.5)), x = testa.reduce((m, a) => (topo[a] < topo[m] ? a : m));
      for (const [b, s] of [[x - 4, -1], [x + 5, 1]]) { const y = (topo[b] ?? -1) >= 0 ? topo[b] : topo[x]; for (let i = -3; i < 9; i++) { const l = i > 6 ? 0 : i > 3 ? 1 : 2, dx = s * Math.round(Math.sin(Math.max(0, i) / 9 * Math.PI) * 4); for (let u = 0; u <= l; u++) p(b + dx + (s < 0 ? -u : u), y - i, i > 5 ? c[3] : u ? c[1] : c[2]); } }
      for (let k = 0; k < 4; k++) { const a = col[Math.floor((0.5 + k * 0.15) * (col.length - 1))], alto = 6 + Math.floor(r() * 5); for (let i = -3; i < alto; i++) { const f = i / alto, l = f > 0.7 ? 0 : 1, dx = Math.round(Math.sin(i / 2 + k) * 1.5 + Math.max(0, f) * 3); for (let u = -l; u <= l; u++) p(a + dx + u, topo[a] - i, f > 0.6 ? c[1] : u ? c[1] : c[2]); } }
    },
  };
  function quadroMutante(id, pose, v) {
    return (prontas[`${chave(id, v)}/${pose}`] ??= (() => {
      const T = PD.TAM, lado = T + MARGEM * 2, corpo = novaTela(T, T), g = corpo.getContext('2d', { willReadFrequently: true });
      g.drawImage(prontas[chave(id, v)] ??= corpoMutante(id, v), PD.POSES.indexOf(pose) * T, 0, T, T, 0, 0, T, T);
      const c = novaTela(lado, lado), s = c.getContext('2d');
      try {
        const topo = telhado(g.getImageData(0, 0, T, T).data), col = topo.flatMap((y, x) => (y < 0 ? [] : [x])), pontos = new Map();
        ENFEITES[v.mutacao]((x, y, cor) => pontos.set(`${Math.round(x)},${Math.round(y)}`, cor), topo, col, sorteioDe(id), ESCALA[v.mutacao]);
        const todos = [...pontos].map(([k, cor]) => [...k.split(',').map(Number), cor]);
        s.fillStyle = CONTORNO;
        for (const [x, y] of todos) { s.fillRect(x + MARGEM - 1, y + MARGEM, 3, 1); s.fillRect(x + MARGEM, y + MARGEM - 1, 1, 3); }
        for (const [x, y, cor] of todos) { s.fillStyle = cor; s.fillRect(x + MARGEM, y + MARGEM, 1, 1); }
      } catch { /* sem ler os pixels, só o corpo */ }
      s.drawImage(corpo, MARGEM, MARGEM);
      return c;
    })());
  }

  PD.desenharSprite = (ctx, id, pose, x, y, variante) => {
    if (!imagens[id]?.naturalWidth) return;
    if (variante?.mutacao) return ctx.drawImage(quadroMutante(id, pose, variante), x - MARGEM, y - MARGEM);
    ctx.drawImage(folha(id, variante), PD.POSES.indexOf(pose) * PD.TAM, 0, PD.TAM, PD.TAM, x, y, PD.TAM, PD.TAM);
  };

  // ---------- aura ----------
  // Contorno que pulsa atrás de Supremos, Lendários e Fusões, na cor do elemento. "x" e "y" são os do sprite.
  const NIVEL_AURA = { supremo: 1, lendario: 2, fusao: 2 };
  function silhueta(id, pose, variante, cor) {
    return (prontas[`aura:${chave(id, variante)}/${pose}/${cor}`] ??= (() => {
      const lado = PD.TAM + MARGEM * 2, c = novaTela(lado, lado), g = c.getContext('2d');
      PD.desenharSprite(g, id, pose, MARGEM, MARGEM, variante);
      g.globalCompositeOperation = 'source-in'; g.fillStyle = cor; g.fillRect(0, 0, lado, lado);
      return c;
    })());
  }
  PD.desenharAura = (ctx, id, pose, x, y, variante, t, calmo) => {
    const c = PD.CRIATURAS[id], nivel = NIVEL_AURA[c.estagio];
    if (!nivel || pose === 'dorme' || !imagens[id]?.naturalWidth) return;
    const cor = PD.ELEMENTOS[c.elemento].cor, outra = variante?.mutacao ? PD.ELEMENTOS[variante.mutacao].cor : cor, pulsa = calmo ? 0.5 : 0.5 + Math.sin(t / 320) * 0.5;
    const antes = ctx.globalAlpha;
    for (let n = nivel; n; n--) {
      ctx.globalAlpha = antes * (n === 1 ? 0.55 + pulsa * 0.35 : 0.2 + pulsa * 0.25);
      const s = silhueta(id, pose, variante, n === 1 ? cor : outra), d = n + (n === nivel && pulsa > 0.6 ? 1 : 0);
      for (const [a, b] of [[d, 0], [-d, 0], [0, d], [0, -d], [d - 1, d - 1], [1 - d, d - 1], [d - 1, 1 - d], [1 - d, 1 - d]]) ctx.drawImage(s, x - MARGEM + a, y - MARGEM + b);
    }
    ctx.globalAlpha = antes;
    if (nivel < 2 || calmo) return;
    const { l } = PD.FOLHAS[id];
    for (let i = 0; i < 7; i++) { // faíscas subindo em volta
      const f = (t / 1700 + i * 0.37) % 1, px = x + PD.TAM / 2 + (((i * 41) % 17) / 16 - 0.5) * (l + 10) + Math.sin(t / 300 + i) * 2, py = y + PD.TAM - 4 - f * (PD.TAM - 6), n = f > 0.6 ? 1 : 2;
      ctx.globalAlpha = antes * (1 - f); ctx.fillStyle = i % 3 ? (i % 2 ? cor : outra) : '#ffffff'; ctx.fillRect(Math.round(px), Math.round(py), n, n);
    }
    ctx.globalAlpha = antes;
  };
})((globalThis.PD ??= {}));
