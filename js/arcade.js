// Tela dos mini games. As regras e os prêmios ficam em jogos.js; "app" traz o que é da tela principal.
(function (PD) {
  const T = PD.TAM, { LARG, CHAO, DURA_CHUVA } = PD.CAMPO, ALTURA = 256;
  // Junta iguais: quem aparece em cada nível e a cor da peça.
  const NIVEIS = [['ovo', '#d8d4e6'], ['gotim', '#a8d8f0'], ['musgoto', '#c4e39a'], ['magmoro', '#ffc08a'], ['auralume', '#fff0a8'], ['noturnix', '#c9a8ec'],
    ['trovanor', '#ffd84a'], ['glaciarca', '#7cc4ee'], ['rosargo', '#ff9cc0'], ['fenixal', '#ff8a5c'], ['leviatar', '#5c9cf0'], ['umbralis', '#a06ce0'], ['crepuscor', '#ffe9b0']];
  const SETAS = { ArrowLeft: 'esquerda', ArrowRight: 'direita', ArrowUp: 'cima', ArrowDown: 'baixo' };

  PD.criarArcade = (app) => {
    const { el, p } = app;
    let jogo = null; // { id, tela, limpar[], fim, comecou }

    const conta = (id, n) => { const j = PD.JOGOS[id]; return id === 'junta' ? `nível ${n}` : `${n.toLocaleString('pt-BR')} ${j.unidade}${n === 1 ? '' : 's'}`; };
    const taca = (m) => { const c = app.icone('trofeu', { y: ['#c9bfa4', '#c98350', '#c3ccd8', '#ffc72e'][m] }); c.className = 'icone'; return c; };

    // ---------- lista ----------
    function abrirJogos(recado) {
      const pet = app.pet(), agora = Date.now(), hoje = PD.jogosHoje(pet, agora), doDia = PD.jogoDoDia(agora), { limite, premio, minPremio } = PD.ARCADE;
      if (!pet.opcoes.tutorial.includes('jogos')) { pet.opcoes.tutorial.push('jogos'); app.salvar(false); }
      const itens = Object.entries(PD.JOGOS).map(([id, j]) => {
        const pode = PD.podeJogar(pet, id), r = hoje.recordes[id], fig = r === undefined ? app.icone(j.icone) : taca(PD.medalha(id, r));
        fig.className = 'icone';
        return el('li', {}, fig, el('div', {}, el('b', {}, j.nome),
          el('small', {}, !pode.ok ? pode.msg : r === undefined ? 'Ainda sem medalha.' : `${PD.MEDALHAS[PD.medalha(id, r)]}. Recorde: ${conta(id, r)}.`),
          ...(id === doDia && !hoje.premio ? [el('small', {}, `Jogo do dia: ${PD.MEDALHAS[minPremio].toLowerCase()} rende uma ${PD.ITENS[premio].nome}!`)] : [])),
          app.opcao('Jogar', () => { app.som('toque'); jogar(id); }, { disabled: !pode.ok, ariaLabel: `Jogar ${j.nome}` }));
      });
      app.abrir('Jogos', [p(typeof recado === 'string' ? recado : 'Não gastam energia. Medalha rende moedas e ânimo.'),
        el('ul', { className: 'lista' }, ...itens),
        p(hoje.moedas < limite ? `Moedas de hoje: ${hoje.moedas} de ${limite}.` : `Você já ganhou as ${limite} moedas de hoje. Medalhas e recordes continuam valendo.`),
        app.fechar('Fechar')], 'jogos');
    }

    // ---------- começo e fim ----------
    function jogar(id) {
      const pode = PD.podeJogar(app.pet(), id);
      if (!pode.ok) return abrirJogos(pode.msg);
      document.getElementById('janela').close();
      app.comecar();
      const pet = app.pet(), placar = el('span'), nota = el('small'), arena = el('div', { className: 'arena' });
      const tela = el('section', { id: 'jogo' }, el('div', { className: 'jogo-topo' }, el('b', {}, PD.JOGOS[id].nome), placar, nota), arena,
        el('button', { type: 'button', className: 'grande', onclick: sair }, id === 'junta' ? 'Encerrar partida' : 'Sair do jogo'));
      app.tela.append(tela);
      app.tela.classList.add('jogando');
      scrollTo(0, 0);
      const dorme = PD.dormindo(pet, Date.now());
      jogo = { id, tela, arena, limpar: [], comecou: false, sonho: dorme, faminto: pet.id === 'ovo' || dorme ? Infinity : PD.tempos(pet).fome * 60000 + pet.relogio };
      jogo.placar = (t) => { if (placar.textContent !== t) placar.textContent = t; };
      jogo.notar = () => {
        const t = Date.now() > jogo.faminto ? 'A barriga dele está vazia. Termine e dê comida!' : dorme && PD.JOGOS[id].corpo ? 'Ele está sonhando com isso, sem acordar.' : '';
        if (nota.textContent !== t) nota.textContent = t;
      };
      jogo.notar();
      ouvir(window, 'keydown', (e) => { if (SETAS[e.key] && jogo.tecla) { e.preventDefault(); jogo.tecla(SETAS[e.key]); } });
      ({ chuva: acao, subida: acao, memoria, junta })[id]();
    }
    function ouvir(alvo, tipo, fn, opcoes) {
      alvo.addEventListener(tipo, fn, opcoes);
      jogo.limpar.push(() => alvo.removeEventListener(tipo, fn, opcoes));
    }
    function desmontar() {
      jogo.limpar.forEach((f) => f());
      jogo.tela.remove();
      app.tela.classList.remove('jogando');
      jogo = null;
      app.terminar();
    }
    // Sair no meio não vale medalha, menos no Junta iguais, que não tem hora para acabar.
    function sair() {
      if (!jogo) return;
      app.som('toque');
      if (jogo.id === 'junta' && jogo.comecou) return acabar(jogo.estado.pontos);
      desmontar();
      abrirJogos();
    }
    function acabar(pontos) {
      const { id } = jogo, pet = app.pet(), r = PD.concluirJogo(pet, id, pontos, Date.now()), j = PD.JOGOS[id];
      desmontar();
      app.som(r.medalha ? 'vitoria' : 'derrota');
      const missao = r.medalha ? app.contar('jogo') : '';
      app.salvar();
      app.terminar();
      const proxima = j.medalhas[r.medalha], ganhos = [r.moedas && `+${app.plural(r.moedas, 'moeda')}`, r.animo && '+1 de ânimo', r.amizade && '+1 de amizade'].filter(Boolean);
      app.abrir(r.medalha ? `${PD.MEDALHAS[r.medalha]}!` : 'Fim de jogo', [
        el('div', { className: 'detalhe' }, taca(r.medalha), el('div', {}, el('h2', {}, conta(id, pontos).replace(/^n/, 'N')),
          p(r.recorde ? 'Novo recorde!' : pet.jogos.recordes[id] === undefined ? 'Ainda sem medalha neste jogo.' : `Seu recorde: ${conta(id, pet.jogos.recordes[id])}.`))),
        ...(ganhos.length ? [p(`${ganhos.join(', ')}.`)] : []),
        ...(r.premio ? [p(`Prêmio do jogo do dia: ${PD.ITENS[r.premio].nome}. Está na Mochila.`)] : []),
        ...(missao ? [p(missao)] : []),
        ...(proxima ? [p(`${PD.MEDALHAS[r.medalha + 1]}: ${j.menor ? 'até' : 'a partir de'} ${conta(id, proxima)}.`)] : []),
        app.opcao('Jogar de novo', () => { app.som('toque'); jogar(id); }), app.opcao('Outros jogos', () => abrirJogos()), app.fechar('Voltar para casa')], 'fim-jogo');
    }
    // Cobre a arena com um aviso até a pessoa tocar.
    function cobrir(titulo, texto, aoTocar) {
      const b = el('button', { type: 'button', className: 'cobre' }, el('strong', {}, titulo), texto);
      b.onclick = () => { b.remove(); aoTocar(); };
      jogo.arena.append(b);
      b.focus({ preventScroll: true });
    }

    // ---------- jogos de ação ----------
    function acao() {
      const { id, arena, sonho } = jogo, este = jogo, pet = app.pet(), chuva = id === 'chuva';
      const j = este.estado = chuva ? PD.novaChuva() : PD.novaSubida();
      const tela = el('canvas', { width: LARG, height: ALTURA, ariaLabel: PD.JOGOS[id].nome }), g = tela.getContext('2d'), paisagem = el('canvas', { width: 160, height: 128 });
      const IMG = Object.fromEntries(['carne', 'doce', 'fruta'].map((n) => [n, app.icone(n)])), saltos = []; // saltos: "+3" que sobem e somem
      arena.append(tela);
      const ret = (a, b, w, h, cor) => { g.fillStyle = cor; g.fillRect(Math.round(a), Math.round(b), Math.round(w), Math.round(h)); };
      const item = (n, x, y) => g.drawImage(IMG[n], Math.round(x - 12), Math.round(y - 12), 24, 24);
      const coracao = (x, cheio) => ['.xx.xx.', 'xxxxxxx', 'xxxxxxx', '.xxxxx.', '..xxx..', '...x...'].forEach((l, y) => [...l].forEach((c, k) => c === 'x' && ret(x + k * 2, 8 + y * 2, 2, 2, cheio ? '#e02c62' : '#1d163366')));
      let virado = false, pausado = true, ultimo = 0, pedido = 0;

      function bicho(pose, x, pes, t) {
        if (Math.abs(j.alvo - j.x) > 2) virado = j.alvo > j.x;
        if (j.dolorido && Math.floor(t / 70) % 2) return;
        g.save();
        g.translate(Math.round(x) + (virado ? T / 2 : -T / 2), Math.round(pes) - T + 1);
        if (virado) g.scale(-1, 1);
        PD.desenharSprite(g, pet.id, pose, 0, 0, PD.tinta(pet));
        g.restore();
      }
      function desenhar(t) {
        g.imageSmoothingEnabled = false;
        app.pintarFundo(paisagem, t, sonho ? 'espaco' : pet.cenario);
        const desce = chuva ? 0 : Math.min(150, j.camera * 0.12);
        if (desce) { g.drawImage(paisagem, 20, 0, 120, 1, 0, 0, LARG, desce + 1); }
        g.drawImage(paisagem, 20, 0, 120, 128, 0, Math.round(desce), LARG, ALTURA);
        if (chuva) {
          ret(j.x - 14, CHAO - 1, 28, 4, '#1d163340');
          bicho(j.itens.some((i) => i.tipo !== 'pedra' && i.y > 130 && Math.abs(i.x - j.x) < 40) ? 'aberta' : 'normal', j.x, CHAO, t);
          for (const i of j.itens) {
            if (i.tipo !== 'pedra') { item(i.tipo, i.x, i.y); continue; }
            ret(i.x - 10, i.y - 7, 20, 14, '#1d1633'); ret(i.x - 7, i.y - 10, 14, 20, '#1d1633'); ret(i.x - 8, i.y - 7, 16, 13, '#8d8a9c'); ret(i.x - 6, i.y - 7, 7, 4, '#c4c1d2');
          }
          for (let k = 0; k < 3; k++) coracao(8 + k * 18, k < j.vidas);
          ret(LARG - 88, 10, 80, 8, '#1d1633'); ret(LARG - 87, 11, 78 * Math.max(0, 1 - j.t / DURA_CHUVA), 6, '#ffc72e');
        } else {
          const y = (h) => CHAO - (h - j.camera);
          for (const n of j.nuvens) {
            const a = y(n.y), e = n.x - n.l / 2;
            if (n.l === LARG) { if (a < ALTURA) ret(0, a, LARG, 6, '#6fc142'); continue; }
            ret(e - 2, a - 1, n.l + 4, 9, '#1d1633'); ret(e + n.l * 0.2 - 2, a - 5, n.l * 0.35 + 4, 6, '#1d1633'); ret(e, a, n.l, 7, n.fraca ? '#8f9ab4' : '#ffffff'); ret(e + n.l * 0.2, a - 3, n.l * 0.35, 4, n.fraca ? '#8f9ab4' : '#ffffff'); ret(e + 3, a + 5, n.l - 6, 2, n.fraca ? '#6c7690' : '#c3d6ea');
            if (n.fruta) item('fruta', n.x, a - 15);
          }
          bicho(j.vy > 0 ? 'aberta' : 'normal', j.x, y(j.y), t);
        }
        g.font = '22px Jersey'; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = '#1d1633'; g.fillStyle = '#ffe14a';
        for (const s of saltos) { const y = s.y - (t - s.ini) / 18; g.strokeText(s.texto, s.x, y); g.fillText(s.texto, s.x, y); }
        while (saltos.length && t - saltos[0].ini > 600) saltos.shift();
      }
      const SONS = { pegou: 'pega', fruta: 'feliz', pedra: 'golpe', pulou: 'pulo' };
      function quadro(t) {
        if (jogo !== este) return;
        pedido = requestAnimationFrame(quadro);
        const dt = Math.min(0.05, (t - ultimo) / 1000);
        ultimo = t;
        if (!pausado) {
          // Em dois passos curtos: nada atravessa o outro nem num celular lento.
          const eventos = [1, 2].flatMap(() => (j.fim ? [] : chuva ? PD.passoChuva(j, dt / 2) : PD.passoSubida(j, dt / 2)));
          for (const e of eventos) {
            if (SONS[e]) app.som(SONS[e]);
            if (e === 'pedra') app.vibrar(80);
            if (e === 'fruta' || e === 'pegou') saltos.push({ texto: chuva ? (e === 'fruta' ? '+3' : '+1') : '+10', x: j.x, y: chuva ? CHAO - 48 : CHAO - (j.y - j.camera) - 30, ini: t });
          }
          este.placar(conta(id, j.pontos));
          este.notar();
        }
        desenhar(t);
        if (j.fim) { cancelAnimationFrame(pedido); acabar(j.pontos); }
      }
      const mirar = (e) => { const r = tela.getBoundingClientRect(); j.alvo = Math.max(12, Math.min(LARG - 12, (e.clientX - r.left) / r.width * LARG)); };
      ouvir(arena, 'pointerdown', mirar);
      ouvir(arena, 'pointermove', (e) => { if (e.buttons || e.pointerType === 'mouse') mirar(e); });
      este.tecla = (d) => { j.alvo = d === 'esquerda' ? Math.max(12, j.x - 60) : d === 'direita' ? Math.min(LARG - 12, j.x + 60) : j.alvo; };
      const seguir = () => { pausado = false; este.comecou = true; };
      ouvir(document, 'visibilitychange', () => { if (document.hidden && !pausado) { pausado = true; cobrir('Pausado', 'Toque para continuar.', seguir); } });
      este.limpar.push(() => cancelAnimationFrame(pedido));
      este.placar(conta(id, 0));
      cobrir('Toque para começar', PD.JOGOS[id].como, seguir);
      pedido = requestAnimationFrame((t) => { ultimo = t; quadro(t); });
    }

    // ---------- memória ----------
    function memoria() {
      const este = jogo, j = este.estado = PD.novaMemoria(app.pet());
      let espera = 0;
      const figuras = j.cartas.map((c) => app.retrato(c.id, true, c.cor));
      const cartas = j.cartas.map((c, i) => el('button', { type: 'button', className: 'carta', onclick: () => tocar(i) }));
      function pintar() {
        cartas.forEach((b, i) => {
          const c = j.cartas[i], vista = c.achada || j.abertas.includes(i);
          b.className = `carta${c.achada ? ' achada' : vista ? ' virada' : ''}`;
          if (vista ? b.firstChild !== figuras[i] : b.textContent !== '?') b.replaceChildren(vista ? figuras[i] : '?');
          b.ariaLabel = vista ? `Carta ${i + 1}: ${c.id === 'ovo' ? PD.OVOS[c.cor].nome : PD.CRIATURAS[c.id].nome}` : `Carta ${i + 1}, virada para baixo`;
        });
        este.placar(conta('memoria', j.pontos));
        este.notar();
      }
      function tocar(i) {
        clearTimeout(espera);
        const r = PD.virar(j, i);
        este.comecou = true;
        if (r) { app.som({ virou: 'toque', par: 'feliz', errou: 'nao' }[r]); if (r === 'par') app.vibrar(30); }
        pintar();
        if (j.fim) espera = setTimeout(() => acabar(j.pontos), 700);
        else if (j.abertas.length === 2) espera = setTimeout(() => { j.abertas = []; pintar(); }, 1000);
      }
      este.limpar.push(() => clearTimeout(espera));
      este.arena.append(el('div', { className: 'quadro' }, ...cartas));
      pintar();
      cobrir('Toque para começar', PD.JOGOS.memoria.como, () => {});
    }

    // ---------- junta iguais ----------
    function junta() {
      const este = jogo, pet = app.pet(), j = este.estado = PD.novaJunta(), quadro = el('div', { className: 'quadro' });
      function pintar() {
        quadro.replaceChildren(...j.casas.map((n, i) => {
          if (!n) return el('div', { className: 'peca' });
          const [id, cor] = NIVEIS[Math.min(n, NIVEIS.length) - 1], b = el('div', { className: `peca${i === j.nova || j.juntou.includes(i) ? ' pula' : ''}` }, app.retrato(id, pet.dex.includes(id)), el('small', {}, String(n)));
          b.style.background = cor;
          return b;
        }));
        este.placar(conta('junta', j.pontos));
        este.notar();
      }
      let ini = null, espera = 0;
      este.tecla = (dir) => {
        const antes = j.pontos, r = PD.mover(j, dir);
        if (!r) return;
        este.comecou = true;
        app.som(j.pontos > antes ? 'feliz' : r === 'juntou' ? 'pega' : 'toque');
        if (j.pontos > antes) app.vibrar(30);
        pintar();
        if (j.fim) espera = setTimeout(() => acabar(j.pontos), 900);
      };
      ouvir(este.arena, 'pointerdown', (e) => { ini = [e.clientX, e.clientY]; });
      // Vale assim que o dedo anda o bastante, sem esperar soltar.
      ouvir(window, 'pointermove', (e) => {
        if (!ini) return;
        const dx = e.clientX - ini[0], dy = e.clientY - ini[1];
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 26) return;
        ini = null;
        este.tecla(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'direita' : 'esquerda') : dy > 0 ? 'baixo' : 'cima');
      });
      for (const fim of ['pointerup', 'pointercancel']) ouvir(window, fim, () => { ini = null; });
      este.limpar.push(() => clearTimeout(espera));
      este.arena.append(quadro);
      pintar();
      cobrir('Toque para começar', PD.JOGOS.junta.como, () => {});
    }

    return { abrirJogos, sair };
  };
})((globalThis.PD ??= {}));
