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
  };

  const imagens = {};
  PD.carregarSprites = () => Promise.all(Object.entries(PD.FOLHAS).map(([id, f]) => new Promise((pronto) => {
    imagens[id] = new Image();
    imagens[id].onload = imagens[id].onerror = pronto;
    imagens[id].src = f.src;
  })));

  PD.desenharSprite = (ctx, id, pose, x, y) => {
    const img = imagens[id];
    if (img?.naturalWidth) ctx.drawImage(img, PD.POSES.indexOf(pose) * PD.TAM, 0, PD.TAM, PD.TAM, x, y, PD.TAM, PD.TAM);
  };
})((globalThis.PD ??= {}));
