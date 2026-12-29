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
  };

  const imagens = {};
  PD.carregarSprites = () => Promise.all(Object.entries(PD.FOLHAS).map(([id, f]) => new Promise((pronto) => {
    imagens[id] = new Image();
    imagens[id].onload = imagens[id].onerror = pronto;
    imagens[id].src = f.src;
  })));

  // Folha recolorida de uma variante ou da casca de um ovo, feita uma vez e guardada.
  const recoloridas = {};
  function folha(id, variante) {
    const img = imagens[id], m = PD.corDe(variante);
    if (!m) return img;
    return (recoloridas[`${id}:${variante}`] ??= (() => {
      const c = document.createElement('canvas');
      c.width = img.naturalWidth; c.height = img.naturalHeight;
      const g = c.getContext('2d');
      g.drawImage(img, 0, 0);
      try {
        const d = g.getImageData(0, 0, c.width, c.height), px = d.data;
        for (let i = 0; i < px.length; i += 4) {
          const [r, v, b] = [px[i], px[i + 1], px[i + 2]];
          if (r + v + b < 130) continue; // o contorno escuro fica como está
          for (let k = 0; k < 3; k++) px[i + k] = m[k * 4] * r + m[k * 4 + 1] * v + m[k * 4 + 2] * b + m[k * 4 + 3];
        }
        g.putImageData(d, 0, 0);
      } catch { /* index.html aberto direto do disco: o navegador não deixa ler os pixels */ }
      return c;
    })());
  }

  PD.desenharSprite = (ctx, id, pose, x, y, variante) => {
    if (imagens[id]?.naturalWidth) ctx.drawImage(folha(id, variante), PD.POSES.indexOf(pose) * PD.TAM, 0, PD.TAM, PD.TAM, x, y, PD.TAM, PD.TAM);
  };
})((globalThis.PD ??= {}));
