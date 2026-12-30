// Efeitos sonoros gerados na hora, no estilo dos bichinhos de bolso. Cada nota: [frequência, duração em s].
(function (PD) {
  const SONS = {
    toque: [[660, 0.04]],
    comer: [[330, 0.05], [0, 0.05], [330, 0.05], [0, 0.05], [440, 0.07]],
    feliz: [[660, 0.07], [880, 0.1]],
    nao: [[220, 0.09], [165, 0.14]],
    moeda: [[988, 0.06], [1319, 0.16]],
    golpe: [[180, 0.04], [120, 0.05], [80, 0.06]],
    acerto: [[240, 0.03], [170, 0.04]],
    tiro: [[600, 0.03], [450, 0.04]],
    esquiva: [[420, 0.03], [640, 0.04]],
    defesa: [[520, 0.04], [780, 0.07]],
    perfeito: [[784, 0.05], [1175, 0.05], [1568, 0.12]],
    final: [[110, 0.06], [90, 0.06], [70, 0.07], [55, 0.12]],
    vitoria: [[523, 0.09], [659, 0.09], [784, 0.09], [1047, 0.22]],
    derrota: [[392, 0.12], [330, 0.12], [262, 0.24]],
    doente: [[294, 0.14], [277, 0.14], [262, 0.22]],
    evoluir: [[262, 0.12], [330, 0.12], [392, 0.12], [523, 0.12], [659, 0.12], [784, 0.12], [1047, 0.4]],
    pulo: [[440, 0.03], [620, 0.05]],
    pega: [[880, 0.05]],
  };
  let audio = null;

  PD.tocar = (nome) => {
    try {
      audio ??= new AudioContext();
      if (audio.state === 'suspended') audio.resume();
      let t = audio.currentTime + 0.01;
      for (const [f, d] of SONS[nome]) {
        if (f) {
          const o = audio.createOscillator(), g = audio.createGain();
          o.type = 'square';
          o.frequency.value = f;
          g.gain.setValueAtTime(0.05, t);
          g.gain.exponentialRampToValueAtTime(0.001, t + d);
          o.connect(g).connect(audio.destination);
          o.start(t);
          o.stop(t + d);
        }
        t += d;
      }
    } catch { /* aparelho sem áudio: o jogo segue mudo */ }
  };
})((globalThis.PD ??= {}));
