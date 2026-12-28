// Tela, animação e gravação. As regras ficam em engine.js.
(function (PD) {
  const $ = (id) => document.getElementById(id);
  const CHAVE = 'petdigital';
  const L = 160, A = 128, CHAO = 112, T = PD.TAM;
  const ctx = $('cena').getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let pet = carregar();
  let modo = 'casa'; // casa | treino | batalha | evolucao
  const MEIO = (L - T) / 2;
  let x = MEIO, destino = MEIO, virado = false;
  let anim = null; // { tipo, ini, dur, ... }
  let luta = null, treino = null, fila = [];
  let falaAte = 0;

  // ---------- gravação ----------
  function carregar() {
    try {
      const p = JSON.parse(localStorage.getItem(CHAVE));
      if (p && p.versao === 1 && PD.CRIATURAS[p.id]) return p;
    } catch { /* sem jogo salvo legível: começa um novo */ }
    return PD.novoPet(Date.now());
  }
  function salvar() {
    try { localStorage.setItem(CHAVE, JSON.stringify(pet)); } catch { /* armazenamento bloqueado */ }
  }

  // ---------- ícones 12x12 ----------
  const COR = { k: '#1d1633', r: '#d93a34', R: '#8f1d38', w: '#ffffff', y: '#ffc72e', o: '#f0702f', p: '#ff87ae', b: '#4468dd', c: '#5fc9ea', g: '#6fc142', n: '#9a6238', s: '#93a5c2' };
  const ICONES = {
    carne: '....kkkk....|..kkrrrrkk..|.krrrrrrrrk.|.krrwwrrrrk.|krrwwwwrrrRk|krrwwwwrrrRk|krrrwwrrrRRk|.krrrrrrRRk.|.kRRRRRRRk..|..kkkkkkwwk.|........kwwk|.........kk.',
    doce: '....kkkk....|..kkppppkk..|.kppwwwwppk.|.kpwppppwpk.|kpwppwwppwpk|kpwpwppwpwpk|.kpwppwppwk.|.kppwwwpppk.|..kkppppkk..|....kkkk....|.....kn.....|.....kn.....',
    treino: '............|............|.kk......kk.|kssk....kssk|kssk....kssk|ksskkkkkkssk|kssswwwwsssk|ksskkkkkkssk|kssk....kssk|kssk....kssk|.kk......kk.|............',
    batalha: 'kk........kk|kwk......kwk|kswk....kwsk|.kswk..kwsk.|..kswkkwsk..|...kswwsk...|....kwsk....|.k.kwssk.k.|.kykskkskyk.|..kyk..kyk..|.knkyk.kyknk|.kk.k...k.kk',
    limpar: '.........kk.|........knnk|.......knnk.|......knnk..|.....knnk...|..kkknnk....|.kyyykk.....|kyyyyyk.....|kyoyyyk.....|kyoyoyk.....|.koyoyk.....|..kkkk......',
    remedio: '...kkkkkk...|...kssssk...|....kwwk....|..kkkwwkkk..|.kwwwwwwwwk.|.kwwwrrwwwk.|.kwrrrrrrwk.|.kwrrrrrrwk.|.kwwwrrwwwk.|.kwwwwwwwwk.|.kwwwwwwwwk.|..kkkkkkkk..',
    album: '.kkkkkkkkkk.|kbbbbbbbbbbk|kbwwwwwwwwbk|kbwggggggwbk|kbwgggwggwbk|kbwggggggwbk|kbwggggggwbk|kbwwwwwwwwbk|kbbbbbbbbbbk|kwwwwwwwwwwk|kbbbbbbbbbbk|.kkkkkkkkkk.',
    ficha: '..kkkkkkkk..|.kwwwwwwwwk.|.kwkkkkkwwk.|.kwwwwwwwwk.|.kwkkkwkkwk.|.kwwwwwwwwk.|.kwkkkkkkwk.|.kwwwwwwwwk.|.kwkkkkwwwk.|.kwwwwwwwwk.|.kwwwwwwwwk.|..kkkkkkkk..',
  };
  function icone(nome) {
    const c = document.createElement('canvas');
    c.width = c.height = 12;
    const g = c.getContext('2d');
    ICONES[nome].split('|').forEach((l, y) => [...l].forEach((ch, i) => {
      if (COR[ch]) { g.fillStyle = COR[ch]; g.fillRect(i, y, 1, 1); }
    }));
    return c;
  }
  const IMG = Object.fromEntries(Object.keys(ICONES).map((n) => [n, icone(n)]));

  // ---------- painel ----------
  const ACOES = [
    ['carne', 'Carne', () => comer('carne')], ['doce', 'Doce', () => comer('doce')],
    ['treino', 'Treinar', iniciarTreino], ['batalha', 'Batalhar', iniciarBatalha],
    ['limpar', 'Limpar', () => agir(PD.limpar(pet))], ['remedio', 'Remédio', () => agir(PD.medicar(pet))],
    ['album', 'Álbum', abrirAlbum], ['ficha', 'Ficha', abrirFicha],
  ];
  const botoes = {};
  for (const [id, rotulo, fn] of ACOES) {
    const b = document.createElement('button');
    b.type = 'button';
    b.append(icone(id), rotulo);
    b.onclick = () => {
      if (modo !== 'casa' || anim) return;
      const consulta = id === 'album' || id === 'ficha';
      if (!consulta && PD.acordar(pet, Date.now())) { salvar(); return falar('Você o acordou. Ele ficou um pouco rabugento.'); }
      fn();
    };
    botoes[id] = b;
    $('acoes').append(b);
  }

  function falar(msg, ms = 3500) { $('fala').textContent = msg; falaAte = Date.now() + ms; }

  function humor() {
    if (pet.id === 'ovo') return 'Toque no ovo para aquecer e chocar.';
    if (PD.dormindo(pet, Date.now())) return 'Dormindo... Ele acorda às 7h.';
    if (pet.doente) return 'Está doente! Precisa de remédio.';
    if (pet.fome === 0) return 'Está morrendo de fome!';
    if (pet.animo === 0) return 'Está triste. Um doce ou uma vitória ajudam.';
    if (pet.coco >= 3) return 'Que sujeira! Hora de limpar.';
    if (pet.fome === 1) return 'A barriga está roncando.';
    if (pet.energia === 0) return 'Cansado. Precisa descansar um pouco.';
    if (pet.animo === PD.MAX && pet.fome === PD.MAX) return 'Está feliz da vida!';
    return 'Tudo bem por aqui.';
  }

  function medidor(id, v, max) {
    const el = $(id);
    if (el.dataset.v === String(v)) return;
    el.dataset.v = v;
    el.replaceChildren(...Array.from({ length: max }, (_, i) => {
      const s = document.createElement('i');
      if (i < v) s.className = 'cheio';
      return s;
    }));
    el.setAttribute('aria-label', `${v} de ${max}`);
    el.parentElement.classList.toggle('vazio', v === 0);
  }

  function pintarPainel() {
    const c = PD.CRIATURAS[pet.id];
    $('nome').textContent = c.nome;
    $('ficha').textContent = `${PD.ESTAGIOS[c.estagio].nome} · geração ${pet.geracao}` + (pet.id === 'ovo' ? '' : ` · poder ${PD.poderTotal(pet)}`);
    medidor('m-fome', pet.fome, PD.MAX);
    medidor('m-animo', pet.animo, PD.MAX);
    medidor('m-energia', pet.energia, PD.MAX_ENERGIA);
    const vivo = pet.id !== 'ovo';
    botoes.carne.classList.toggle('pede', vivo && pet.fome === 0 && !pet.doente);
    botoes.doce.classList.toggle('pede', vivo && pet.animo === 0 && !pet.doente);
    botoes.limpar.classList.toggle('pede', pet.coco >= 3);
    botoes.remedio.classList.toggle('pede', pet.doente);
    if (modo === 'casa' && Date.now() > falaAte) {
      const h = humor();
      if ($('fala').textContent !== h) $('fala').textContent = h;
    }
  }

  // ---------- ações ----------
  function agir(r) {
    falar(r.msg);
    if (r.eventos) tratar(r.eventos);
    salvar(); pintarPainel();
    return r.ok;
  }
  function comer(tipo) {
    const r = PD.alimentar(pet, tipo);
    if (r.ok) anim = { tipo: 'comer', item: tipo, ini: performance.now(), dur: 1500 };
    agir(r);
  }

  function tratar(eventos) {
    for (const e of eventos) {
      if (e.tipo === 'evoluiu') fila.push(e);
      if (e.tipo === 'doente') falar('Ele ficou doente!');
      if (e.tipo === 'descuido') falar(`Descuido: ficou tempo demais com ${e.motivo}.`, 5000);
      if (e.tipo === 'partiu') return partir();
    }
  }
  function proximaEvolucao() {
    if (modo !== 'casa' || anim || !fila.length || $('janela').open) return;
    const e = fila.shift();
    modo = 'evolucao';
    anim = {
      tipo: 'evoluir', ...e, ini: performance.now(), dur: calmo ? 800 : 3600,
      fim() { modo = 'casa'; falar(e.de === 'ovo' ? 'O ovo chocou! É um Gotim!' : `Evoluiu para ${PD.CRIATURAS[e.para].nome}!`, 6000); },
    };
    falar('Algo está acontecendo...', 9000);
  }

  function partir() {
    const nome = PD.CRIATURAS[pet.id].nome;
    const novo = PD.novoPet(Date.now(), pet);
    novo.heranca = 0;
    pet = novo;
    fila = [];
    encerrarMira();
    salvar();
    abrir(`${nome} partiu`, [p(`A doença ficou sem remédio por dois dias. ${nome} voltou para o mundo digital e deixou um ovo para você tentar de novo.`), fechar('Cuidar do ovo')]);
  }

  // ---------- barra de mira ----------
  let mira = null;
  function abrirMira(texto, botao, alvo, largura, periodo, aoBater) {
    $('painel').hidden = true; $('mira').hidden = false;
    $('mira-info').textContent = texto; $('bater').textContent = botao;
    Object.assign($('alvo').style, { left: `${(alvo - largura / 2) * 100}%`, width: `${largura * 100}%` });
    mira = { ini: performance.now(), periodo, alvo, largura, aoBater };
    $('bater').disabled = false;
    $('bater').focus({ preventScroll: true });
  }
  function encerrarMira() {
    mira = null; luta = null; treino = null; modo = 'casa';
    $('painel').hidden = false; $('mira').hidden = true;
  }
  const posicao = (t) => { const f = ((t - mira.ini) / mira.periodo) % 2; return f < 1 ? f : 2 - f; };
  $('bater').onclick = () => {
    if (!mira || anim) return;
    const m = mira, pos = posicao(performance.now());
    $('cursor').style.left = `${pos * 100}%`;
    mira = null; $('bater').disabled = true;
    m.aoBater(Math.abs(pos - m.alvo), m.largura);
  };

  function iniciarTreino() {
    const pode = PD.podeLutar(pet);
    if (!pode.ok) return agir(pode);
    modo = 'treino'; treino = { rodada: 0, acertos: 0 };
    rodadaTreino();
  }
  function rodadaTreino() {
    const n = treino.rodada;
    abrirMira(`Treino: golpe ${n + 1} de 3. Pare no verde.`, 'Golpear!', 0.2 + Math.random() * 0.6, 0.24 - n * 0.04, 950 - n * 170, (erro, larg) => {
      const acertou = erro <= larg / 2 + 0.01;
      if (acertou) treino.acertos++;
      falar(acertou ? 'Acertou em cheio!' : 'Passou longe!');
      anim = {
        tipo: 'soco', acertou, ini: performance.now(), dur: 700, fim() {
          if (++treino.rodada < 3) return rodadaTreino();
          const { acertos } = treino;
          encerrarMira();
          agir(PD.treinar(pet, acertos));
        },
      };
    });
  }

  function iniciarBatalha() {
    const r = PD.novaBatalha(pet);
    if (!r.ok) return agir(r);
    salvar();
    modo = 'batalha'; luta = r.batalha;
    falar(`${PD.CRIATURAS[luta.rival.id].nome} selvagem quer lutar!`, 9000);
    rodadaBatalha();
  }
  function rodadaBatalha() {
    const v = PD.vantagem(luta.eu.id, luta.rival.id);
    const extra = v > 1 ? ' Seu elemento leva vantagem.' : v < 1 ? ' Cuidado: desvantagem de elemento.' : '';
    abrirMira(`Quanto mais perto do centro, mais forte.${extra}`, PD.CRIATURAS[pet.id].golpe, 0.5, 0.16, 720, (erro) => {
      const antes = { eu: luta.eu.hp, rival: luta.rival.hp };
      const r = PD.golpear(pet, luta, 1 - erro * 2);
      salvar();
      const b = luta;
      falar(`${PD.CRIATURAS[b.eu.id].golpe}: ${r.meu} de dano!`, 9000);
      anim = {
        tipo: 'tiro', quem: 'eu', antes, ini: performance.now(), dur: 900, fim() {
          if (!r.dele) return acabou(b, r);
          falar(`${PD.CRIATURAS[b.rival.id].golpe}: levou ${r.dele} de dano.`, 9000);
          anim = { tipo: 'tiro', quem: 'rival', antes: { eu: antes.eu, rival: b.rival.hp }, ini: performance.now(), dur: 900, fim: () => (b.fim ? acabou(b, r) : rodadaBatalha()) };
        },
      };
    });
  }
  function acabou(b, r) {
    encerrarMira();
    falar(b.fim === 'vitoria' ? `Vitória contra ${PD.CRIATURAS[b.rival.id].nome}!` : 'Perdeu desta vez. Treine e tente de novo.', 5000);
    tratar(r.eventos);
    pintarPainel();
  }

  // ---------- janelas ----------
  const el = (tag, props, ...filhos) => { const e = Object.assign(document.createElement(tag), props); e.append(...filhos); return e; };
  const p = (t) => el('p', {}, t);
  const fechar = (t) => el('button', { type: 'button', className: 'grande', onclick: () => $('janela').close() }, t);
  function abrir(titulo, conteudo) {
    $('janela-corpo').replaceChildren(el('h2', { id: 'janela-titulo' }, titulo), ...conteudo);
    $('janela').setAttribute('aria-labelledby', 'janela-titulo');
    if (!$('janela').open) $('janela').showModal();
    $('janela').scrollTop = 0;
  }

  function abrirAlbum() {
    const ids = Object.keys(PD.CRIATURAS);
    const lista = el('ul', { className: 'dex' }, ...ids.map((id) => {
      const c = PD.CRIATURAS[id], visto = pet.dex.includes(id);
      const img = document.createElement('canvas');
      img.width = img.height = T;
      PD.desenharSprite(img.getContext('2d'), id, 'normal', 0, 0);
      return el('li', { className: visto ? '' : 'oculto' }, img, el('div', {},
        el('b', {}, visto ? c.nome : '???'),
        p(PD.ESTAGIOS[c.estagio].nome + (visto && id !== 'ovo' ? ` · ${PD.ELEMENTOS[c.elemento].nome}` : '')), p(c.dica)));
    }));
    abrir(`Álbum: ${pet.dex.length} de ${ids.length}`, [lista, fechar('Fechar')]);
  }

  function duracao(min) {
    if (min < 1) return 'menos de 1 min';
    if (min < 60) return `${Math.floor(min)} min`;
    if (min < 1440) return `${Math.floor(min / 60)} h`;
    return `${Math.floor(min / 1440)} d ${Math.floor((min % 1440) / 60)} h`;
  }
  function abrirFicha() {
    const c = PD.CRIATURAS[pet.id], e = PD.ESTAGIOS[c.estagio];
    const falta = (e.dura - pet.idade) / pet.velocidade;
    const proxima = c.estagio === 'supremo' ? 'Forma final' : falta > 0 ? `em ${duracao(falta)}` : 'faltam requisitos';
    const fatos = [
      ['Elemento', PD.ELEMENTOS[c.elemento].nome], ['Próxima evolução', proxima],
      ['Vitórias neste estágio', pet.vitorias], ['Descuidos neste estágio', pet.erros],
      ['Batalhas', `${pet.totalVitorias} de ${pet.totalBatalhas} vencidas`], ['Treinos', pet.treinos],
      ['Idade', duracao((Date.now() - pet.nascidoEm) / 60000)],
    ];
    if (pet.heranca) fatos.push(['Herança', `poder +${pet.heranca}`]);
    const ritmo = el('div', { className: 'linha' }, ...[[1, 'Clássico'], [12, 'Rápido']].map(([v, t]) => {
      const b = el('button', { type: 'button', className: 'opcao', onclick() { pet.velocidade = v; pet.relogio = Date.now(); salvar(); abrirFicha(); } }, t);
      b.setAttribute('aria-pressed', pet.velocidade === v);
      return b;
    }));
    const partes = [
      el('dl', { className: 'fatos' }, ...fatos.flatMap(([k, v]) => [el('dt', {}, k), el('dd', {}, String(v))])),
      el('div', {}, el('b', {}, 'Ritmo do tempo'), p('No Clássico a criação leva dias. No Rápido o tempo corre 12 vezes mais, e a fome também.')), ritmo,
    ];
    if (c.estagio === 'supremo') {
      partes.push(p(`${c.nome} pode deixar um ovo. A próxima geração herda parte do poder, e o álbum continua.`),
        el('button', { type: 'button', className: 'opcao', onclick: confirmarOvo }, 'Recomeçar com um ovo'));
    }
    abrir(c.nome, [...partes, fechar('Fechar')]);
  }
  function confirmarOvo() {
    const nome = PD.CRIATURAS[pet.id].nome;
    abrir(`Despedir-se de ${nome}?`, [
      p(`${nome} vai embora e deixa um ovo mais forte. Não dá para desfazer.`),
      el('button', { type: 'button', className: 'opcao', onclick() { pet = PD.renascer(pet, Date.now()); salvar(); $('janela').close(); falar(`${nome} deixou um ovo.`); } }, 'Receber o ovo'),
      fechar(`Ficar com ${nome}`),
    ]);
  }

  // Botão voltar do Android: devolve true se havia algo para fechar.
  PD.voltar = () => {
    if (!$('janela').open) return false;
    $('janela').close();
    return true;
  };

  // ---------- cena ----------
  const ret = (a, b, w, h, cor) => { ctx.fillStyle = cor; ctx.fillRect(Math.round(a), Math.round(b), w, h); };
  function fundo(t) {
    const h = new Date().getHours();
    const n = PD.noite(Date.now()), tarde = h >= 17 && !n;
    const [ceu, ceu2, morro, chao, grama] = n ? ['#1f2352', '#2f3570', '#2b4a63', '#2a6158', '#357768']
      : tarde ? ['#f7a072', '#fcc98b', '#9a7fa8', '#6fa869', '#8fc777'] : ['#8edbf2', '#c3f0f2', '#7fc4a8', '#77c25d', '#9bdc72'];
    ret(0, 0, L, A, ceu); ret(0, 46, L, 40, ceu2);
    if (n) { for (const [a, b] of [[14, 12], [40, 28], [71, 9], [98, 24], [146, 38], [60, 38]]) ret(a, b, 1, 1, '#fff'); ret(124, 12, 14, 14, '#fff3c4'); ret(122, 15, 18, 8, '#fff3c4'); ret(128, 15, 3, 3, '#e3cf94'); }
    else {
      ret(124, tarde ? 34 : 10, 14, 14, '#fff3a0'); ret(122, tarde ? 37 : 13, 18, 8, '#fff3a0');
      const nuvem = Math.floor(t / 400) % 200 - 30;
      ret(nuvem, 24, 26, 6, '#ffffffcc'); ret(nuvem + 6, 19, 12, 5, '#ffffffcc');
    }
    for (let i = 0; i < L; i += 2) { const m = Math.round(9 * Math.sin(i / 17) + 6 * Math.sin(i / 7 + 2)); ret(i, 74 - m, 2, 30 + m, morro); }
    ret(0, 90, L, A - 90, chao); ret(0, 90, L, 2, grama);
    for (const [a, b] of [[10, 98], [34, 120], [77, 101], [118, 121], [142, 100], [92, 118]]) { ret(a, b, 1, 3, grama); ret(a + 2, b - 1, 1, 4, grama); }
  }
  function figura(id, pose, px, py, vira, branco) {
    ctx.save();
    ctx.translate(Math.round(px) + (vira ? T : 0), Math.round(py));
    if (vira) ctx.scale(-1, 1);
    if (branco) ctx.filter = 'brightness(0) invert(1)';
    PD.desenharSprite(ctx, id, pose, 0, 0);
    ctx.restore();
  }
  const sombra = (id, px) => { const { l } = PD.FOLHAS[id]; ret(px + (T - l) / 2 + 2, CHAO - 1, l - 4, 3, '#1d163340'); };
  function cocos() {
    for (let i = 0; i < pet.coco; i++) {
      const a = [8, 140, 26, 122][i], b = CHAO + 1;
      ret(a + 3, b, 4, 3, '#603726'); ret(a + 1, b + 3, 8, 3, '#7a4a2a'); ret(a, b + 6, 10, 3, '#603726');
    }
  }
  function vida(quem, a, hp) {
    ret(a, 8, 62, 8, '#1d1633');
    ret(a + 1, 9, Math.round(60 * hp / quem.max), 6, hp / quem.max > 0.3 ? '#6fc142' : '#e02c62');
  }

  const CORES_GOLPE = { neutro: '#5fc9ea', fogo: '#ff8a2e', planta: '#8ee04a', raio: '#ffe14a', sombra: '#b05cff' };
  function cenaBatalha(t) {
    const pulo = Math.floor(t / 400) % 2;
    let hpEu = luta.eu.hp, hpRival = luta.rival.hp, tremeEu = 0, tremeRival = 0, tiro = null;
    let poseEu = 'normal', poseRival = 'normal';
    if (anim?.tipo === 'tiro') {
      const f = (t - anim.ini) / anim.dur, eu = anim.quem === 'eu';
      // Até o golpe chegar, a barra mostra a vida anterior.
      if (f < 0.6) { hpEu = anim.antes.eu; hpRival = anim.antes.rival; }
      else {
        if (eu) hpEu = anim.antes.eu;
        const abalo = Math.floor(t / 50) % 2 ? 3 : -3;
        if (eu) tremeRival = abalo; else tremeEu = abalo;
      }
      if (eu) poseEu = 'aberta'; else poseRival = 'aberta';
      if (f < 0.6) tiro = { a: eu ? 98 - f / 0.6 * 60 : 50 + f / 0.6 * 60, cor: CORES_GOLPE[PD.CRIATURAS[eu ? luta.eu.id : luta.rival.id].elemento] };
    }
    vida(luta.rival, 8, hpRival); vida(luta.eu, 90, hpEu);
    sombra(luta.rival.id, 1); sombra(luta.eu.id, 95);
    if (hpRival || Math.floor(t / 80) % 2) figura(luta.rival.id, poseRival, 1 + tremeRival, CHAO - T + 1 - pulo, true);
    if (hpEu || Math.floor(t / 80) % 2) figura(luta.eu.id, poseEu, 95 + tremeEu, CHAO - T + 1 - (1 - pulo), false);
    if (tiro) { ret(tiro.a - 1, 82, 12, 8, tiro.cor); ret(tiro.a + 1, 80, 8, 12, tiro.cor); ret(tiro.a + 2, 83, 6, 6, '#fff'); }
  }
  function cenaTreino(t) {
    const f = anim?.tipo === 'soco' ? (t - anim.ini) / anim.dur : 0;
    const avanco = f ? Math.sin(Math.min(1, f) * Math.PI) * 24 : 0;
    const balanca = f > 0.4 && anim.acertou ? Math.round(Math.sin(t / 40) * 3) : 0;
    ret(38, 66, 4, 46, '#603726'); ret(28 + balanca, 60, 24, 32, '#1d1633'); ret(29 + balanca, 61, 22, 30, '#d6a06a');
    ret(33 + balanca, 68, 14, 14, '#d93a34'); ret(36 + balanca, 71, 8, 8, '#fff'); ret(38 + balanca, 73, 4, 4, '#d93a34');
    sombra(pet.id, 78 - avanco);
    figura(pet.id, f ? 'aberta' : 'normal', 78 - avanco, CHAO - T + 1 - (Math.floor(t / 400) % 2), false);
  }
  function cenaCasa(t) {
    cocos();
    if (anim?.tipo === 'evoluir') {
      const f = (t - anim.ini) / anim.dur;
      const id = f > 0.75 ? anim.para : f > 0.25 && Math.floor(f * f * 30) % 2 ? anim.para : anim.de;
      sombra(id, MEIO);
      figura(id, 'normal', MEIO, CHAO - T + 1, false, !calmo && f > 0.2 && f < 0.75);
      return;
    }
    const dorme = PD.dormindo(pet, Date.now());
    const ovo = pet.id === 'ovo';
    const { l: larg, a: alt } = PD.FOLHAS[pet.id];
    let pose = dorme || (Math.floor(t / 180) % 23 === 0 && !ovo) ? 'dorme' : 'normal';
    let pulo = Math.floor(t / 500) % 2;
    let dx = 0;
    if (ovo) { pulo = 0; x = destino = MEIO; if (pet.idade >= 0.5) pose = 'aberta'; dx = anim?.tipo === 'balanco' ? Math.round(Math.sin(t / 30) * 2) : 0; }
    if (anim?.tipo === 'comer') {
      const f = (t - anim.ini) / anim.dur;
      pose = Math.floor(t / 180) % 2 ? 'aberta' : 'normal';
      virado = false; x = destino = Math.max(14, x); pulo = 0;
      const corte = Math.floor(f * 4) * 3;
      ctx.drawImage(IMG[anim.item], 0, 0, 12, Math.max(0, 12 - corte), Math.round(x + (T - larg) / 2) - 10, CHAO - 8 - Math.round(alt * 0.4) + corte, 12, Math.max(0, 12 - corte));
    } else if (!dorme && !ovo && !pet.doente && !calmo) {
      if (Math.abs(destino - x) < 1) { if (Math.random() < 0.012) destino = Math.random() * (L - T); }
      else { virado = destino > x; x += Math.sign(destino - x) * 0.7; pulo = Math.floor(t / 160) % 2 * 2; }
    }
    if (dorme) pulo = 0;
    sombra(pet.id, x + dx);
    const bx = x + (T + larg) / 2 - 6, by = Math.max(4, CHAO - alt - 12); // balão ao lado da cabeça
    figura(pet.id, pose, x + dx, CHAO - T + 1 - pulo, virado);
    if (dorme) { const z = Math.floor(t / 600) % 3; for (let i = 0; i <= z; i++) letraZ(bx + i * 6, by + 6 - i * 9, 3 + i); }
    else if (pet.doente) { ret(bx, by, 11, 11, '#fff'); ret(bx + 4, by + 2, 3, 7, '#d93a34'); ret(bx + 2, by + 4, 7, 3, '#d93a34'); }
    else if (!ovo && (pet.fome === 0 || pet.animo === 0) && Math.floor(t / 400) % 2) { ret(bx + 3, by - 2, 4, 8, '#e02c62'); ret(bx + 3, by + 8, 4, 3, '#e02c62'); }
  }
  function letraZ(a, b, n) { ret(a, b, n + 1, 1, '#fff'); ret(a, b + n, n + 1, 1, '#fff'); for (let i = 0; i < n; i++) ret(a + n - i, b + i, 1, 1, '#fff'); }

  let ultimo = 0;
  function quadro(t) {
    requestAnimationFrame(quadro);
    if (mira) $('cursor').style.left = `${posicao(t) * 100}%`;
    if (t - ultimo < 32) return;
    ultimo = t;
    if (anim && t - anim.ini >= anim.dur) { const f = anim.fim; anim = null; f?.(); }
    fundo(t);
    if (modo === 'batalha') cenaBatalha(t);
    else if (modo === 'treino') cenaTreino(t);
    else cenaCasa(t);
  }

  $('cena').onclick = () => {
    if (modo !== 'casa' || anim) return;
    if (pet.id === 'ovo') {
      anim = { tipo: 'balanco', ini: performance.now(), dur: 200 };
      tratar(PD.aquecer(pet).eventos);
      falar('Toc, toc... algo se mexeu!');
      salvar(); pintarPainel();
    } else if (!PD.dormindo(pet, Date.now())) {
      falar(pet.doente ? 'Ele geme baixinho.' : 'Ele gostou do carinho!');
    }
  };

  function relogio() {
    // Durante uma luta ou treino o tempo espera: é compensado na volta.
    if (modo === 'casa' && !anim) {
      const fora = Date.now() - pet.relogio > 10 * 60000;
      const eventos = PD.avancar(pet, Date.now());
      tratar(eventos);
      if (fora && eventos.some((e) => e.tipo === 'descuido')) falar('Ele sentiu sua falta e passou aperto.', 6000);
      if (eventos.length) salvar();
      proximaEvolucao();
    }
    pintarPainel();
  }
  document.addEventListener('visibilitychange', () => (document.hidden ? salvar() : relogio()));
  setInterval(salvar, 15000);
  setInterval(relogio, 500);
  PD.carregarSprites().then(() => { relogio(); requestAnimationFrame(quadro); });
})((globalThis.PD ??= {}));
