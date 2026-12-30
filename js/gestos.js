// Gestos de tela: cada golpe se executa de um jeito, e todos devolvem uma precisão de 0 a 1.
// A "mira" (barra que vai e volta) fica em app.js, porque o treino também a usa.
(function (PD) {
  const el = (tag, classe, texto = '') => Object.assign(document.createElement(tag), { className: classe, textContent: texto });
  const botao = (classe, texto) => Object.assign(el('button', classe, texto), { type: 'button' });
  const limitar = (v) => Math.max(0, Math.min(1, v));

  // Chama "passo" a cada quadro com o tempo decorrido. Se o app sai da tela, o tempo para e continua na volta.
  function relogio(passo) {
    let ultimo = performance.now(), tempo = 0, vivo = true;
    const quadro = () => {
      if (!vivo) return;
      const t = performance.now(), dt = t - ultimo;
      ultimo = t;
      tempo += dt > 400 ? 0 : dt;
      passo(tempo);
      requestAnimationFrame(quadro);
    };
    requestAnimationFrame(quadro);
    return () => { vivo = false; };
  }

  const GESTOS = {
    // Tocar o mais rápido possível. O tempo só corre depois do primeiro toque.
    toques(area, fim, { toque }) {
      const META = 12, TEMPO = 1900;
      const barra = el('i', 'enche'), trilho = el('div', 'trilho'), b = botao('grande bater', 'Toque rápido!');
      trilho.append(barra); area.append(trilho, b);
      let n = 0, parar = () => {};
      b.onpointerdown = (e) => {
        e.preventDefault();
        if (!n) parar = relogio((t) => { if (t >= TEMPO) fim(limitar(n / META)); });
        n++; toque();
        barra.style.width = `${limitar(n / META) * 100}%`;
        if (n >= META) fim(1);
      };
      b.onkeydown = (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) b.onpointerdown(e); };
      return { info: 'Toque sem parar até encher a barra!', foco: b, parar: () => parar() };
    },

    // Quatro esferas aparecem uma de cada vez. Quanto mais depressa o toque, melhor.
    alvos(area, fim, { toque, cor }) {
      const TOTAL = 4, VIDA = 900, ESPERA = 450, LUGARES = [[14, 28], [50, 70], [84, 30], [30, 74], [68, 24], [86, 76], [40, 26], [14, 72]];
      const pad = el('div', 'pad'); area.append(pad);
      let soma = 0, n = 0, nasceu = 0, agora = 0, alvo = null, lugar = -1;
      const proximo = (ganho) => {
        soma += ganho; alvo?.remove(); alvo = null;
        if (++n >= TOTAL) return fim(limitar(soma / TOTAL));
        nasceu = agora + 140;
      };
      nasceu = ESPERA;
      const parar = relogio((t) => {
        agora = t;
        if (alvo) {
          const f = (t - nasceu) / VIDA;
          alvo.firstChild.style.transform = `scale(${Math.max(0.25, 1 - f * 0.75)})`;
          if (f >= 1) proximo(0);
        } else if (t >= nasceu && n < TOTAL) {
          let i; do i = Math.floor(Math.random() * LUGARES.length); while (i === lugar);
          lugar = i; nasceu = t;
          alvo = botao('esfera', ''); alvo.setAttribute('aria-label', 'Esfera');
          Object.assign(alvo.style, { left: `${LUGARES[i][0]}%`, top: `${LUGARES[i][1]}%` });
          const bola = el('i', ''); bola.style.background = cor; alvo.append(bola);
          const acertar = (e) => { e.preventDefault(); toque(); proximo(1 - 0.7 * limitar((agora - nasceu - 380) / (VIDA - 380))); };
          alvo.onpointerdown = acertar;
          alvo.onkeydown = (e) => { if (e.key === ' ' || e.key === 'Enter') acertar(e); };
          pad.append(alvo); alvo.focus({ preventScroll: true });
        }
      });
      return { info: 'Toque nas esferas antes que sumam!', parar };
    },

    // Segurar para juntar força e soltar na faixa verde. Passou do fim, a força escapa.
    segurar(area, fim) {
      const ALVO = 0.82, LARGURA = 0.14, TEMPO = 1250;
      const trilho = el('div', 'trilho'), faixa = el('i', 'faixa'), barra = el('i', 'enche'), b = botao('grande bater', 'Segure...');
      Object.assign(faixa.style, { left: `${(ALVO - LARGURA / 2) * 100}%`, width: `${LARGURA * 100}%` });
      trilho.append(faixa, barra); area.append(trilho, b);
      let parar = null, f = 0;
      const apertar = (e) => {
        e.preventDefault();
        if (parar) return;
        if (e.pointerId !== undefined) b.setPointerCapture?.(e.pointerId);
        b.textContent = 'Solte no verde!';
        parar = relogio((t) => { f = (t / TEMPO) ** 1.6; barra.style.width = `${Math.min(1, f) * 100}%`; if (f >= 1) fim(0.1); });
      };
      const soltar = () => { if (parar) fim(limitar(1 - Math.max(0, Math.abs(f - ALVO) - 0.02) / 0.35)); };
      b.onpointerdown = apertar; b.onpointerup = b.onpointercancel = soltar;
      b.onkeydown = (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) apertar(e); };
      b.onkeyup = (e) => { if (e.key === ' ' || e.key === 'Enter') soltar(); };
      return { info: 'Segure para juntar força e solte no verde.', foco: b, parar: () => parar?.() };
    },
  };

  // Monta o gesto em "area" e chama aoFim(precisao) uma vez só. Devolve { info, cancelar }.
  PD.gesto = (tipo, area, aoFim, { toque = () => {}, cor = '#ffc72e' } = {}) => {
    area.replaceChildren();
    let vivo = true, g = null;
    const cancelar = () => { vivo = false; g?.parar(); };
    g = GESTOS[tipo](area, (precisao) => {
      if (!vivo) return;
      cancelar();
      for (const b of area.querySelectorAll('button')) b.disabled = true;
      aoFim(precisao);
    }, { toque, cor });
    g.foco?.focus({ preventScroll: true });
    return { info: g.info, cancelar };
  };
})((globalThis.PD ??= {}));
