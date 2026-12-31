// Os comandos da luta: direcional à esquerda, golpes e esquiva à direita. Tocar num golpe mira sozinho no rival;
// segurar e arrastar escolhe a direção. No computador: setas ou WASD, números para os golpes e espaço para a esquiva.
(function (PD) {
  const el = (tag, classe, ...filhos) => { const e = document.createElement(tag); e.className = classe; e.append(...filhos); return e; };
  const botao = (classe, ...filhos) => Object.assign(el('button', classe, ...filhos), { type: 'button' });
  const TECLAS = { ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0], ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1] };
  const CURSO = 34, ARRASTO = 16; // quanto o direcional anda; a partir de quantos pontos o arrasto vira mira

  // Monta tudo em "area" para a luta "b". Devolve { comando, mirando, pintar, encerrar }.
  PD.controles = (area, b, vale) => {
    let passo = { x: 0, z: 0 }, pedido = {}, mirando = null;
    const teclas = new Set(), fora = new AbortController(), ouvir = { signal: fora.signal };

    // ---------- direcional: nasce onde o dedo encosta ----------
    const pino = el('b', ''), base = el('i', '', pino), manche = el('div', 'manche', base);
    manche.setAttribute('aria-label', 'Andar'); manche.setAttribute('role', 'application');
    let dedo = null, origem = null;
    const mover = (e) => {
      const dx = e.clientX - origem.x, dy = e.clientY - origem.y, n = Math.max(1, Math.hypot(dx, dy) / CURSO);
      pino.style.transform = `translate(${dx / n}px, ${dy / n}px)`;
      passo = { x: dx / n / CURSO, z: dy / n / CURSO };
    };
    const largar = () => { dedo = null; passo = { x: 0, z: 0 }; base.removeAttribute('style'); pino.removeAttribute('style'); };
    manche.onpointerdown = (e) => {
      if (dedo !== null) return;
      e.preventDefault();
      dedo = e.pointerId; manche.setPointerCapture(dedo);
      const r = manche.getBoundingClientRect();
      origem = { x: e.clientX, y: e.clientY };
      Object.assign(base.style, { left: `${e.clientX - r.left}px`, top: `${e.clientY - r.top}px` });
      mover(e);
    };
    manche.onpointermove = (e) => { if (e.pointerId === dedo) mover(e); };
    manche.onpointerup = manche.onpointercancel = (e) => { if (e.pointerId === dedo) largar(); };

    // ---------- golpes ----------
    const cor = (g) => (g.id === 'rapido' ? '#fff' : PD.ELEMENTOS[PD.CRIATURAS[g.de ?? b.eu.id].elemento].cor);
    const golpes = b.eu.golpes.map((g, i) => {
      const v = g.id === 'rapido' ? PD.vantagemTipo(b.eu.id, b.rival.id) : PD.vantagem(g.de ?? b.eu.id, b.rival.id);
      const nota = v > 1.02 ? 'forte' : v < 0.98 ? 'fraco' : '', falta = el('i', 'recarga');
      const x = botao(`golpe ${g.id === 'final' ? 'final' : ''}`, falta, el('span', '', g.nome), ...(nota ? [el('small', nota, `${nota} x${String(Math.round(v * 100) / 100).replace('.', ',')}`)] : []));
      x.style.setProperty('--cor', cor(g));
      x.setAttribute('aria-keyshortcuts', String(i + 1));
      let ini = null;
      x.onpointerdown = (e) => { e.preventDefault(); x.setPointerCapture(e.pointerId); ini = { x: e.clientX, y: e.clientY }; mirando = { g, v: null }; };
      x.onpointermove = (e) => {
        if (!ini) return;
        const dx = e.clientX - ini.x, dy = (e.clientY - ini.y) / PD.arena.achata, d = Math.hypot(dx, dy);
        mirando = { g, v: d < ARRASTO ? null : { x: dx / Math.max(60, d), z: dy / Math.max(60, d) } };
      };
      x.onpointerup = () => { if (ini) pedido = { ...pedido, golpe: g.id, mira: mirando?.g === g ? mirando.v : null }; ini = mirando = null; };
      x.onpointercancel = () => { ini = mirando = null; };
      x.onclick = (e) => { if (e.detail === 0) pedido = { ...pedido, golpe: g.id, mira: null }; }; // leitor de tela ou Enter
      return { g, x, falta };
    });
    const faltaEsquiva = el('i', 'recarga'), esquiva = botao('golpe esquiva', faltaEsquiva, el('span', '', 'Esquiva'));
    esquiva.onpointerdown = (e) => { e.preventDefault(); pedido = { ...pedido, esquiva: true }; };
    esquiva.onclick = (e) => { if (e.detail === 0) pedido = { ...pedido, esquiva: true }; };
    const lista = el('div', 'golpes', ...golpes.map((k) => k.x), esquiva);
    area.replaceChildren(manche, lista);

    addEventListener('keydown', (e) => {
      if (!vale() || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (TECLAS[k]) teclas.add(k);
      else if (e.repeat) return;
      else if (k === ' ') pedido = { ...pedido, esquiva: true };
      else if (golpes[k - 1]) pedido = { ...pedido, golpe: golpes[k - 1].g.id, mira: null };
      else return;
      e.preventDefault();
    }, ouvir);
    addEventListener('keyup', (e) => teclas.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key), ouvir);
    addEventListener('blur', () => { teclas.clear(); largar(); }, ouvir);

    const encher = (falta, x, resta, total) => { const f = Math.max(0, Math.min(1, resta / total)); falta.style.transform = `scaleY(${f})`; x.classList.toggle('espera', f > 0); };
    return {
      // O que o jogador pede neste passo. Golpe e esquiva saem uma vez por toque.
      comando() {
        const dir = [...teclas].reduce((s, k) => ({ x: s.x + TECLAS[k][0], z: s.z + TECLAS[k][1] }), { ...passo });
        const c = { ...dir, ...pedido };
        pedido = {};
        return c;
      },
      mirando: () => (mirando?.v ? mirando : null),
      pintar() {
        for (const { g, x, falta } of golpes) encher(falta, x, b.eu.pronto[g.id] - b.t, g.recarga * PD.arena.SEG);
        encher(faltaEsquiva, esquiva, b.eu.prontoEsquiva - b.t, PD.arena.recargaEsquiva(b.eu));
        esquiva.classList.toggle('contra', b.t < b.eu.contraAte);
      },
      largar() { largar(); teclas.clear(); pedido = {}; mirando = null; },
      encerrar() { fora.abort(); area.replaceChildren(); },
    };
  };
})((globalThis.PD ??= {}));
