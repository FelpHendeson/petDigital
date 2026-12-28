// Tela, animação e gravação. As regras ficam em engine.js.
(function (PD) {
  const $ = (id) => document.getElementById(id);
  const CHAVE = 'petdigital';
  const L = 160, A = 128, CHAO = 112, T = PD.TAM;
  const ctx = $('cena').getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let pet = carregar();
  let modo = 'casa'; // casa | treino | batalha | evolucao | nuvem (buscando o jogo salvo)
  const MEIO = (L - T) / 2;
  let x = MEIO, destino = MEIO, virado = false;
  let anim = null; // { tipo, ini, dur, ... }
  let luta = null, treino = null, fila = [];
  let falaAte = 0, coracao = -9999;

  // ---------- gravação ----------
  function carregar() {
    try {
      const p = PD.migrar(JSON.parse(localStorage.getItem(CHAVE)));
      if (p) return p;
    } catch { /* sem jogo salvo legível: começa um novo */ }
    return PD.novoPet(Date.now());
  }
  // "jogou" é falso quando só o tempo passou, sem o jogador fazer nada.
  function salvar(jogou = true) {
    if (jogou) PD.nuvem.jogou();
    try { localStorage.setItem(CHAVE, JSON.stringify(pet)); } catch { /* armazenamento bloqueado */ }
    aSincronizar = true;
  }
  let aSincronizar = true;
  PD.sincronizar = () => {
    if (!aSincronizar) return;
    aSincronizar = false;
    PD.aparelho.sincronizar(pet);
  };
  const som = (nome) => { if (pet.opcoes.som) PD.tocar(nome); };
  const vibrar = (ms) => { if (pet.opcoes.vibrar) PD.aparelho.vibrar(ms); };
  const nome = () => PD.nomeDe(pet);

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
    loja: '............|.kkkkkkkkkk.|krwrwrwrwrwk|krwrwrwrwrwk|krwrwrwrwrwk|.kkkkkkkkkk.|.kyyyyyyyyk.|.kycckyykyk.|.kycckyykyk.|.kyyyyyykyk.|.kkkkkkkkkk.|............',
    mochila: '....kkkk....|...k....k...|..kkkkkkkk..|.knnnnnnnnk.|.knnnnnnnnk.|knkkkkkkkknk|knknnyynnknk|knknnyynnknk|knkkkkkkkknk|knnnnnnnnnnk|knnnnnnnnnnk|.kkkkkkkkkk.',
    missoes: '.k..........|.kkkkkkk....|.krrrrrrkkk.|.krrwwrrrrk.|.krwwwwrrrk.|.krrwwrrrrk.|.krrrrrrrrk.|.kkkrrrrrrk.|.k..kkkkkkk.|.k..........|.k..........|.k..........',
    ajustes: '....kkkk....|..kkksskkk..|.kssksskssk.|.kssssssssk.|kkssskkssskk|kssskwwksssk|kssskwwksssk|kkssskkssskk|.kssssssssk.|.kssksskssk.|..kkksskkk..|....kkkk....',
    fruta: '......kk....|.....kgk....|....kgkkk...|...kkkyyykk.|..kyyyyyyyyk|..kyyykyyyyk|.kyyykkyyyyk|.kyykkkkyyok|.kyyyykkyyok|..kyyykyyok.|..kkyyyook..|....kkkkk...',
    bola: '....kkkk....|..kkbbbbkk..|.kbbwbbbbbk.|.kbwwbbbbbk.|kbbwbbbbbbbk|kyyyyyyyyyyk|kwwwwwwwwwsk|kwwwwwwwwwsk|.kwwwwwwwsk.|.kwwwwwwssk.|..kkwwsskk..|....kkkk....',
    banquete: '.....kk.....|....kyyk....|...kkkkkk...|..kwwssssk..|.kwwsssssRk.|.kwsssssssk.|kwsssssssssk|kwsssssssssk|kkkkkkkkkkkk|kyyyyyyyyyyk|.kkkkkkkkkk.|............',
    amuleto: '..k......k..|.k........k.|.k........k.|..k......k..|...kk..kk...|....kyyk....|...kyrryk...|..kyrwrryk..|..kyrrrRyk..|...kyrRyk...|....kyyk....|.....kk.....',
    prisma: '.....kk.....|....kwwk....|....kwck....|...kwwcck...|...kwpcbk...|..kwwpcbbk..|..kwppcbbk..|.kwwpycgbbk.|.kwppycggbk.|kwwppycggbbk|kkkkkkkkkkkk|............',
    elixir: '....kkkk....|....knnk....|....kwwk....|....kwwk....|...kwwwwk...|..kwwwwwwk..|.kppppppppk.|.kpwpppppRk.|.kpppppppRk.|.kppppppRRk.|..kpppRRRk..|...kkkkkk...',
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
    ['limpar', 'Limpar', () => agir(PD.limpar(pet), 'feliz', 'limpar')], ['remedio', 'Remédio', () => agir(PD.medicar(pet), 'feliz')],
    ['treino', 'Treinar', iniciarTreino], ['batalha', 'Batalhar', iniciarBatalha],
    ['missoes', 'Missões', () => abrirMissoes()], ['loja', 'Loja', abrirLoja],
    ['mochila', 'Mochila', abrirMochila], ['album', 'Evoluções', () => abrirMapa()],
    ['ficha', 'Ficha', abrirFicha], ['ajustes', 'Ajustes', abrirAjustes],
  ];
  const CUIDADOS = ['carne', 'doce', 'limpar', 'remedio', 'treino', 'batalha']; // estes acordam o pet
  $('guia').onclick = () => { if (modo === 'casa' && !anim) { som('toque'); abrirGuia(); } };
  const botoes = {};
  for (const [id, rotulo, fn] of ACOES) {
    const b = document.createElement('button');
    b.type = 'button';
    b.append(icone(id), rotulo);
    b.onclick = () => {
      if (modo !== 'casa' || anim) return;
      som('toque');
      if (CUIDADOS.includes(id) && PD.acordar(pet, Date.now())) { salvar(); return falar('Você o acordou. Ele ficou um pouco rabugento.'); }
      fn();
    };
    botoes[id] = b;
    $('acoes').append(b);
  }

  function falar(msg, ms = 3500) { $('fala').textContent = msg; falaAte = Date.now() + ms; }

  function humor() {
    if (pet.id === 'ovo') return pet.calor ? 'Toque no ovo para mantê-lo quentinho.' : 'O ovo esfriou. Toque no ovo para aquecer.';
    if (PD.dormindo(pet, Date.now())) return 'Dormindo... Ele acorda às 7h.';
    if (pet.doente) return 'Está doente! Precisa de remédio.';
    if (pet.recupera) return 'Tomou o remédio e está de repouso.';
    if (pet.fome === 0) return 'Está morrendo de fome!';
    if (pet.animo === 0) return 'Está triste. Um doce ou uma vitória ajudam.';
    if (pet.coco >= 3) return 'Que sujeira! Hora de limpar.';
    if (pet.fome === 1) return 'A barriga está roncando.';
    if (pet.energia === 0) return 'Cansado. Precisa descansar um pouco.';
    if (pet.animo === PD.MAX && pet.fome === PD.MAX) return 'Está feliz da vida!';
    return 'Tudo bem por aqui.';
  }

  // Linha fixa com o que o jogador mais quer saber: quanto falta para a próxima coisa.
  function relogios() {
    const t = PD.tempos(pet);
    if (pet.id === 'ovo') return `Choca em ${duracao(t.evolui)}`;
    if (pet.doente) return `Sem remédio, parte em ${duracao(t.fatal)} acordado`;
    if (pet.recupera) return `Repouso: ${duracao(t.recupera)}`;
    const partes = [];
    if (PD.ROTAS[pet.id]) partes.push(t.evolui ? `Evolui em ${duracao(t.evolui)}` : 'Evolui ao cumprir os requisitos');
    if (t.energia) partes.push(`Energia +1 em ${duracao(t.energia)}`);
    return partes.join(' · ');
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
    $('nome').textContent = nome();
    $('moedas').textContent = pet.moedas;
    $('moedas').setAttribute('aria-label', `${pet.moedas} moedas`);
    $('ficha').textContent = (pet.apelido || pet.id === 'ovo' ? c.nome : PD.ESTAGIOS[c.estagio].nome) + (pet.id === 'ovo' ? '' : ` · poder ${PD.poderTotal(pet)}`);
    medidor('m-calor', pet.calor, PD.REGRAS.calorMax);
    for (const m of ['calor', 'fome', 'animo', 'energia']) $(`m-${m}`).parentElement.hidden = (m === 'calor') !== (pet.id === 'ovo');
    $('tempo').hidden = modo !== 'casa';
    $('tempo').textContent = relogios();
    medidor('m-fome', pet.fome, PD.MAX);
    medidor('m-animo', pet.animo, PD.MAX);
    medidor('m-energia', pet.energia, PD.MAX_ENERGIA);
    const vivo = pet.id !== 'ovo';
    botoes.carne.classList.toggle('pede', vivo && pet.fome === 0 && !pet.doente);
    botoes.doce.classList.toggle('pede', vivo && pet.animo === 0 && !pet.doente);
    botoes.limpar.classList.toggle('pede', pet.coco >= 3);
    botoes.remedio.classList.toggle('pede', pet.doente);
    botoes.missoes.classList.toggle('pede', PD.temPresente(pet, Date.now()));
    botoes.ajustes.classList.toggle('pede', !!versaoNova || !!PD.nuvem.conta()?.expirou);
    if (modo === 'casa' && Date.now() > falaAte) {
      const h = humor();
      if ($('fala').textContent !== h) $('fala').textContent = h;
    }
  }

  // ---------- ações ----------
  function agir(r, efeito = 'feliz', missao) {
    falar(r.msg);
    som(r.ok ? efeito : 'nao');
    if (r.ok && missao) contar(missao);
    if (r.eventos) tratar(r.eventos);
    salvar(); pintarPainel();
    return r.ok;
  }
  function contar(...ids) {
    const feitas = ids.flatMap((id) => PD.contar(pet, id, Date.now()));
    if (!feitas.length) return;
    falar(`Missão cumprida: ${feitas.join(', ')}. +${PD.PREMIO_MISSAO * feitas.length} moedas!`, 6000);
    setTimeout(som, 350, 'moeda');
    vibrar(60);
  }
  function comer(tipo) {
    const r = PD.alimentar(pet, tipo);
    if (r.ok) anim = { tipo: 'comer', item: tipo, ini: performance.now(), dur: 1500 };
    agir(r, 'comer', tipo === 'carne' ? 'carne' : undefined);
  }

  function tratar(eventos) {
    for (const e of eventos) {
      if (e.tipo === 'evoluiu') fila.push(e);
      if (e.tipo === 'doente') { falar(`${nome()} ficou doente!`); som('doente'); vibrar(200); }
      if (e.tipo === 'recuperou') falar(`${nome()} está novo em folha!`, 5000);
      if (e.tipo === 'descuido') falar(`Descuido: ficou tempo demais com ${e.motivo}.`, 5000);
      if (e.tipo === 'partiu') return partir(e.causa);
    }
  }
  function proximaEvolucao() {
    if (modo !== 'casa' || anim || !fila.length || $('janela').open) return;
    const e = fila.shift();
    modo = 'evolucao';
    anim = {
      tipo: 'evoluir', ...e, ini: performance.now(), dur: calmo ? 800 : 3600,
      fim() {
        modo = 'casa';
        vibrar(300);
        falar(e.de === 'ovo' ? `O ovo chocou! É um ${PD.CRIATURAS[e.para].nome}!` : `Evoluiu para ${PD.CRIATURAS[e.para].nome}!`, 6000);
        if (e.de === 'ovo') batizar(`Seu ${PD.CRIATURAS[e.para].nome} nasceu!`);
      },
    };
    falar('Algo está acontecendo...', 9000);
    som('evoluir');
  }

  function partir(causa) {
    const quem = nome();
    pet = PD.renascer(pet, Date.now(), causa);
    fila = [];
    encerrarMira();
    salvar(false);
    som('derrota');
    abrir(`${quem} partiu`, [
      p(causa === 'abandono'
        ? `Ninguém apareceu por mais de uma semana. ${quem} cansou de esperar, voltou para o mundo digital e deixou um ovo, sem herança.`
        : `A doença ficou sem remédio por dois dias. ${quem} voltou para o mundo digital e deixou um ovo, sem herança.`),
      p('A lembrança está guardada no Memorial, em Evoluções.'), fechar('Cuidar do ovo')]);
  }

  // ---------- barra de mira ----------
  let mira = null;
  function abrirMira(texto, botao, alvo, largura, periodo, aoBater) {
    $('painel').hidden = $('ataques').hidden = true; $('mira').hidden = false;
    $('mira-info').textContent = texto; $('bater').textContent = botao;
    Object.assign($('alvo').style, { left: `${(alvo - largura / 2) * 100}%`, width: `${largura * 100}%` });
    mira = { ini: performance.now(), periodo, alvo, largura, aoBater };
    $('bater').disabled = false;
    $('bater').focus({ preventScroll: true });
  }
  function encerrarMira() {
    mira = null; luta = null; treino = null; modo = 'casa';
    $('painel').hidden = false; $('mira').hidden = $('ataques').hidden = true;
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
      som(acertou ? 'golpe' : 'nao');
      if (acertou) vibrar(40);
      anim = {
        tipo: 'soco', acertou, ini: performance.now(), dur: 700, fim() {
          if (++treino.rodada < 3) return rodadaTreino();
          const { acertos } = treino;
          encerrarMira();
          const r = PD.treinar(pet, acertos);
          if (acertos === 3) r.msg += ' Treino perfeito: +3 moedas.';
          agir(r, 'feliz');
          contar('treino', ...(acertos === 3 ? ['mosca'] : []));
          salvar();
        },
      };
    });
  }

  function iniciarBatalha() {
    const r = PD.novaBatalha(pet);
    if (!r.ok) return agir(r);
    salvar();
    modo = 'batalha'; luta = r.batalha;
    const rival = PD.CRIATURAS[luta.rival.id], v = luta.rival.variante;
    falar(`${rival.nome} selvagem${v === 'comum' ? '' : ` da variante ${PD.VARIANTES[v].nome}`} quer lutar!`, 9000);
    escolherAtaque();
  }
  const sinal = (v) => (v > 1 ? 'vantagem' : v < 1 ? 'desvantagem' : 'neutro');
  function escolherAtaque() {
    const { eu, rival } = luta, c = PD.CRIATURAS[rival.id];
    $('painel').hidden = $('mira').hidden = true; $('ataques').hidden = false;
    $('ataques-info').textContent = `Rival: ${PD.ELEMENTOS[c.elemento].nome} (${sinal(PD.vantagemElemento(eu.id, rival.id))}), ${PD.TIPOS[c.tipo].nome} (${sinal(PD.vantagemTipo(eu.id, rival.id))}). Sua carga: ${eu.carga} de ${PD.CARGA_MAX}.`;
    $('ataques-lista').replaceChildren(...PD.ataques(eu.id).map((a) => {
      const b = opcao('', () => { som('toque'); mirarAtaque(a); }, { disabled: !!a.falta || a.custo > eu.carga });
      b.append(el('b', {}, a.nome), el('small', {}, a.falta ? `Aprende como ${a.falta}` : `${a.custo ? `Gasta ${a.custo}. ` : ''}${a.desc}`));
      return b;
    }));
  }
  function mirarAtaque(ataque) {
    abrirMira('Quanto mais perto do centro, mais forte.', ataque.nome, 0.5, ataque.alvo, ataque.ritmo, (erro, largura) => {
      const b = luta, antes = { eu: b.eu.hp, rival: b.rival.hp };
      // Alvos estreitos perdoam menos: o erro é medido em relação ao tamanho do alvo.
      const r = PD.golpear(pet, b, ataque.id, 1 - (erro * 2 * 0.16) / largura);
      som('golpe');
      salvar();
      falar([`${ataque.nome}: ${r.meu.dano} de dano!`, ...r.meu.notas, ...(r.queimaRival ? [`O fogo tirou mais ${r.queimaRival}.`] : [])].join(' '), 9000);
      anim = {
        tipo: 'tiro', quem: 'eu', antes, depois: r.meio, ini: performance.now(), dur: 1100, fim() {
          const depois = { eu: b.eu.hp, rival: b.rival.hp };
          if (!r.dele) {
            if (b.fim) return acabou(b, r);
            if (r.presoRival) falar(`${PD.CRIATURAS[b.rival.id].nome} está paralisado e perdeu a vez.`, 9000);
            return escolherAtaque();
          }
          som('golpe');
          vibrar(50);
          falar([`${r.golpeDele}: levou ${r.dele.dano} de dano.`, ...r.dele.notas, ...(r.queimaEu ? [`O fogo tirou mais ${r.queimaEu}.`] : [])].join(' '), 9000);
          anim = { tipo: 'tiro', quem: 'rival', antes: r.meio, depois, ini: performance.now(), dur: 1100, fim: () => (b.fim ? acabou(b, r) : escolherAtaque()) };
        },
      };
    });
  }
  function acabou(b, r) {
    encerrarMira();
    const venceu = b.fim === 'vitoria';
    falar(venceu ? `Vitória contra ${PD.CRIATURAS[b.rival.id].nome}! +${r.moedas} moedas.` : 'Perdeu desta vez. Treine e tente de novo.', 5000);
    som(venceu ? 'vitoria' : 'derrota');
    contar('batalha', ...(venceu ? ['vitoria'] : []));
    tratar(r.eventos);
    salvar(); pintarPainel();
  }

  // ---------- janelas ----------
  const el = (tag, props, ...filhos) => { const e = Object.assign(document.createElement(tag), props); e.append(...filhos); return e; };
  const p = (t) => el('p', {}, t);
  const fechar = (t) => el('button', { type: 'button', className: 'grande', onclick: () => $('janela').close() }, t);
  let janela = '';
  function abrir(titulo, conteudo, tipo = '') {
    const mesma = janela === tipo && tipo && $('janela').open, altura = $('janela').scrollTop;
    janela = tipo;
    $('janela-corpo').replaceChildren(el('h2', { id: 'janela-titulo' }, titulo), ...conteudo);
    $('janela').setAttribute('aria-labelledby', 'janela-titulo');
    if (!$('janela').open) $('janela').showModal();
    $('janela').scrollTop = mesma ? altura : 0; // comprar ou ajustar não pula para o topo
  }

  function retrato(id, visto, variante) {
    const c = document.createElement('canvas');
    c.width = c.height = PD.TAM;
    c.className = visto ? 'retrato' : 'retrato oculto';
    PD.desenharSprite(c.getContext('2d'), id, 'normal', 0, 0, variante);
    return c;
  }
  const conhecido = (id) => (pet.dex.includes(id) ? PD.CRIATURAS[id].nome : `??? de ${PD.ELEMENTOS[PD.CRIATURAS[id].elemento].nome}`);
  const condicoes = (rota) => PD.requisitos(rota).map((q) => q.texto).join(', ') || 'Caminho padrão';

  // Constelação: um estágio por fileira, uma linha para cada rota.
  const LARG = 66, ALT = 100;
  function desenharMapa(sel) {
    const estagios = Object.keys(PD.ESTAGIOS), pos = {};
    const fileiras = estagios.map((e) => Object.keys(PD.CRIATURAS).filter((id) => PD.CRIATURAS[id].estagio === e));
    const largura = Math.max(...fileiras.map((f) => f.length)) * LARG;
    fileiras.forEach((f, y) => f.forEach((id, i) => { pos[id] = [largura * (i + 0.5) / f.length, y * ALT + 52]; }));
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('width', largura); svg.setAttribute('height', ALT * estagios.length);
    svg.setAttribute('aria-hidden', 'true');
    const linhas = Object.entries(PD.ROTAS).flatMap(([de, rotas]) => rotas.map(([para]) => [de, para]));
    const peso = ([de, para]) => (de === sel ? 2 : para === sel ? 1 : 0);
    for (const l of linhas.sort((a, b) => peso(a) - peso(b))) {
      const n = document.createElementNS(NS, 'line'), [[x1, y1], [x2, y2]] = l.map((id) => pos[id]);
      Object.entries({ x1, y1: y1 + 42, x2, y2: y2 - 30, class: ['', 'vem', 'vai'][peso(l)] }).forEach(([k, v]) => n.setAttribute(k, v));
      svg.append(n);
    }
    const nos = Object.entries(pos).map(([id, [cx, cy]]) => {
      const b = el('button', { type: 'button', className: 'no', onclick: () => abrirMapa(id) }, retrato(id, pet.dex.includes(id)));
      b.append(el('small', {}, pet.dex.includes(id) ? PD.CRIATURAS[id].nome : '???'));
      b.ariaLabel = conhecido(id);
      b.setAttribute('aria-pressed', id === sel);
      if (id === pet.id) b.classList.add('atual');
      b.style.left = `${cx - LARG / 2}px`; b.style.top = `${cy - 32}px`;
      return b;
    });
    const ceu = el('div', { className: 'ceu' }, svg, ...nos);
    ceu.style.cssText = `width:${largura}px;height:${ALT * estagios.length}px`;
    const rolo = el('div', { className: 'mapa' }, ceu);
    rolo.dataset.x = pos[sel][0];
    return rolo;
  }
  function abrirMapa(id = pet.id) {
    const c = PD.CRIATURAS[id], visto = pet.dex.includes(id), rolagem = document.querySelector('.mapa')?.scrollLeft;
    const vem = Object.entries(PD.ROTAS).flatMap(([de, rotas]) => rotas.filter(([para]) => para === id).map((rota) => [de, rota]));
    const lista = (itens) => el('ul', { className: 'rotas' }, ...itens.map(([quem, rota]) => el('li', {}, el('b', {}, conhecido(quem)), condicoes(rota))));
    const cores = Object.keys(PD.VARIANTES).filter((v) => v !== 'comum' && pet.dexVariantes.includes(`${id}:${v}`));
    const partes = [
      p('Toque em uma criatura para ver os caminhos. Brancas chegam até ela, amarelas saem dela.'),
      desenharMapa(id),
      el('div', { className: 'detalhe' }, retrato(id, visto), el('div', {}, el('h2', {}, conhecido(id)),
        p([PD.ESTAGIOS[c.estagio].nome, ...(id === 'ovo' ? [] : [PD.ELEMENTOS[c.elemento].nome, PD.TIPOS[c.tipo].nome])].join(' · ')))),
    ];
    if (cores.length) partes.push(el('div', { className: 'cores' }, ...cores.map((v) => el('div', {}, retrato(id, true, v), el('small', {}, PD.VARIANTES[v].nome)))));
    if (vem.length) partes.push(el('h3', {}, 'Como chegar'), lista(vem));
    if (PD.ROTAS[id]) partes.push(el('h3', {}, 'Evolui para'), lista(PD.ROTAS[id].map((rota) => [rota[0], rota])));
    partes.push(opcao(`Memorial (${pet.memorias.length})`, abrirMemorial), fechar('Fechar'));
    abrir(`Evoluções: ${pet.dex.length} de ${Object.keys(PD.CRIATURAS).length}`, partes, 'mapa');
    const rolo = document.querySelector('.mapa');
    rolo.scrollLeft = rolagem ?? rolo.dataset.x - rolo.clientWidth / 2;
  }

  function abrirMemorial() {
    const CAUSAS = { despedida: 'despediu-se', 'doença': 'adoeceu', abandono: 'cansou de esperar' };
    const itens = pet.memorias.map((m) => el('li', {}, retrato(m.id, true, m.variante), el('div', {}, el('b', {}, m.nome),
      el('small', {}, `${PD.CRIATURAS[m.id].nome}, geração ${m.geracao}. Viveu ${plural(m.dias, 'dia')}, ${plural(m.vitorias, 'vitória')} e ${CAUSAS[m.causa]}.`))));
    abrir('Memorial', [p(itens.length ? 'Quem já passou por aqui:' : 'Ninguém partiu ainda. Quando acontecer, a lembrança fica aqui.'),
      el('ul', { className: 'lista' }, ...itens), opcao('Voltar às evoluções', () => abrirMapa()), fechar('Fechar')]);
  }
  const plural = (n, palavra) => `${n} ${palavra}${n === 1 ? '' : 's'}`;

  function duracao(min) {
    if (min < 1) return 'menos de 1 min';
    if (min < 60) return `${Math.floor(min)} min`;
    if (min < 1440) return `${Math.floor(min / 60)} h`;
    return `${Math.floor(min / 1440)} d ${Math.floor((min % 1440) / 60)} h`;
  }
  const fatos = (pares) => el('dl', { className: 'fatos' }, ...pares.flatMap(([k, v]) => [el('dt', {}, k), el('dd', {}, String(v))]));
  function abrirFicha() {
    const c = PD.CRIATURAS[pet.id], t = PD.tempos(pet), ovo = pet.id === 'ovo', partes = [];
    if (ovo) {
      partes.push(fatos([['Choca em', duracao(t.evolui)], ['Calor agora', `${pet.calor} de ${PD.REGRAS.calorMax}`],
        ['Variante', PD.VARIANTES[pet.variante].nome], ['Geração', pet.geracao], ...(pet.heranca ? [['Herança', `poder +${pet.heranca}`]] : [])]));
    } else {
      partes.push(el('h3', {}, 'Agora'), fatos([
        ...(pet.doente ? [['Sem remédio, parte em', duracao(t.fatal)]] : []),
        ...(pet.recupera ? [['Repouso', duracao(t.recupera)]] : []),
        ['Fica com fome em', t.fome ? duracao(t.fome) : 'já está'], ['Fica triste em', t.animo ? duracao(t.animo) : 'já está'],
        ['Energia cheia em', t.energiaCheia ? duracao(t.energiaCheia) : 'já está'],
        ['Descuidos neste estágio', pet.erros],
      ]));
      if (PD.ROTAS[pet.id]) {
        const rota = PD.rotaAtual(pet);
        partes.push(el('h3', {}, 'Próxima evolução'),
          p(t.evolui ? `Pode evoluir em ${duracao(t.evolui)}. ${rota ? 'Vale o primeiro caminho com tudo cumprido.' : 'Cumpra um dos caminhos.'}` : 'Já tem idade. Evolui assim que cumprir um dos caminhos.'),
          el('ul', { className: 'rotas' }, ...PD.ROTAS[pet.id].map((r) => el('li', { className: r === rota ? 'certa' : '' }, el('b', {}, conhecido(r[0])),
            ...(Object.keys(r[1]).length ? PD.requisitos(r, pet).map((q) => el('span', { className: q.ok ? 'ok' : 'falta' }, q.texto + (q.feito === null ? '' : ` (${q.feito})`))) : ['Caminho padrão'])))));
      } else partes.push(p('Está na forma final.'));
      partes.push(el('h3', {}, 'Quem é'), fatos([
        ['Espécie', c.nome], ['Elemento', PD.ELEMENTOS[c.elemento].nome], ['Tipo', PD.TIPOS[c.tipo].nome], ['Variante', PD.VARIANTES[pet.variante].nome],
        ['Geração', pet.geracao], ['Idade', duracao((Date.now() - pet.nascidoEm) / 60000)],
        ['Batalhas', `${pet.totalVitorias} de ${pet.totalBatalhas} vencidas`], ['Treinos', pet.treinos],
        ...(pet.heranca ? [['Herança', `poder +${pet.heranca}`]] : []),
      ]));
      partes.push(opcao('Mudar o nome', () => batizar(`Como ${nome()} vai se chamar?`)), opcao('Começar outro ovo', confirmarOvo));
    }
    abrir(nome(), [...partes, fechar('Fechar')]);
  }
  function confirmarOvo() {
    const quem = nome(), heranca = PD.herancaDe(pet);
    abrir(`Despedir-se de ${quem}?`, [
      p(`${quem} vai embora de vez e deixa um ovo ${heranca ? `que herda poder +${heranca}` : 'sem herança: ela só vem a partir do estágio Campeão'}. Não dá para desfazer.`),
      p('Moedas, itens, cenários e evoluções descobertas ficam com você.'),
      opcao('Receber o ovo', () => { pet = PD.renascer(pet, Date.now()); fila = []; salvar(); $('janela').close(); falar(`${quem} deixou um ovo.`); }),
      fechar(`Ficar com ${quem}`),
    ]);
  }

  // ---------- guia ----------
  function abrirGuia() {
    const R = PD.REGRAS, E = PD.ESTAGIOS, d = duracao;
    const tempo = (id) => (E[id].dura === Infinity ? 'forma final' : d(E[id].dura));
    const cadeia = (tab, ids) => ids.map((id) => `${tab[id].nome} vence ${tab[tab[id].vence].nome}`).join(', ');
    const topico = (titulo, ...linhas) => el('details', { name: 'guia' }, el('summary', {}, titulo), el('ul', {}, ...linhas.map((l) => el('li', {}, l))));
    const partes = [
      p('Tempos no ritmo Clássico. No Rápido tudo corre 12 vezes mais, menos o prazo da doença.'),
      topico('O ovo',
        `Choca em ${d(E.ovo.dura / 2)} se ficar quentinho, ou em ${d(E.ovo.dura)} se esfriar.`,
        `Cada toque dá 1 de calor, até ${R.calorMax}. Ele perde 1 por minuto.`,
        'O bebê é surpresa: nasce Fagulim, Gotim ou Nevim, com a mesma chance. O calor só apressa o ovo.',
        'O ovo não morre, então pode esperar.'),
      topico('Cuidados do dia a dia',
        'Carne enche a fome, doce ou vitória enche o ânimo.',
        `Barra zerada por ${R.tolerancia} minutos conta como descuido. Doença sem remédio por 1 h também.`,
        `A energia volta 1 a cada ${R.energia} minutos, até ${PD.MAX_ENERGIA}. Treinar e batalhar gastam 1 cada.`,
        'Das 22h às 7h ele dorme: a fome para e a energia continua voltando. Acordar custa ânimo.'),
      topico('Doença e recuperação',
        `Adoece com ${d(R.adoeceFome)} de fome zerada, ${d(R.adoeceSujeira)} de sujeira no limite, ${R.docesSeguidos} doces seguidos ou, às vezes, ao perder uma batalha.`,
        `O remédio cura na hora, mas pede ${R.recuperacao} minutos de repouso sem treino nem batalha.`,
        `Depois que você abre o jogo e vê a doença, tem ${R.fatal / 60} horas de pet acordado para dar o remédio.`),
      topico('Tempo de vida e morte',
        'Bem cuidado, ele é imortal: não envelhece, e perder batalha não mata.',
        `Só há dois jeitos de ele partir. Um é a doença que você já viu e deixou ${R.fatal / 60} horas sem remédio.`,
        `O outro é o abandono: mais de ${R.abandono} dias sem abrir o jogo. Basta abrir para a contagem voltar ao zero.`,
        'Se ele adoecer enquanto você está fora, a doença espera você voltar. Vale só o prazo do abandono.',
        'Com os avisos ligados, ele chama antes de ir embora. Nos dois casos a herança se perde.',
        'Quem parte fica no Memorial, em Evoluções.'),
      topico('Começar outro',
        'Abra a Ficha e toque em Começar outro ovo. É uma despedida, e só ela deixa herança.', 'Se ele partir por doença ou abandono, também fica um ovo.',
        `Herança para o novo ovo: Campeão +${E.campeao.heranca}, Supremo +${E.supremo.heranca}, Lendário +${E.lendario.heranca}, mais 1 a cada 20 de poder treinado. O total vai até ${R.herancaMax}.`,
        'Moedas, itens, cenários e evoluções descobertas continuam seus.'),
      topico('Evoluções',
        `Idade mínima: Bebê ${tempo('bebe')}, Novato ${tempo('novato')}, Campeão ${tempo('campeao')}, Supremo ${tempo('supremo')}. Lendário é a forma final.`,
        'Bebê e Novato sempre evoluem. Campeão e Supremo esperam até cumprir um caminho.',
        'Dieta, vitórias, treinos e descuidos escolhem o caminho e recomeçam do zero a cada estágio.',
        'A Ficha mostra o que falta. Evoluções mostra o mapa inteiro.'),
      topico('Batalha e ataques',
        ...PD.ataques('solarion').map((a) => `${['Investida', 'Golpe próprio', 'Técnica do elemento', 'Golpe final'][['rapido', 'especial', 'tecnica', 'final'].indexOf(a.id)]}: ${a.custo ? `gasta ${a.custo} de carga` : 'grátis, rende 1 de carga'}${{ tecnica: ', a partir de Campeão', final: ', a partir de Supremo' }[a.id] ?? ''}. ${a.id === 'tecnica' ? 'Cada elemento tem um efeito.' : a.id === 'rapido' ? 'Não usa o elemento.' : a.desc}`),
        'Acertar bem no centro rende 1 de carga extra.',
        ...Object.values(PD.ELEMENTOS).filter((e) => e.tecnica).map((e) => `${e.nome}, ${e.tecnica}: ${PD.EFEITOS[e.efeito]}`)),
      topico('Elementos e tipos',
        `${cadeia(PD.ELEMENTOS, ['fogo', 'planta', 'raio', 'agua'])}. Luz e Sombra se ferem mais, uma à outra.`,
        `${cadeia(PD.TIPOS, ['guardiao', 'glitch', 'fera'])}.`,
        'Vantagem de elemento bate 25% mais forte, de tipo 15%. As duas se somam.'),
      topico('Variantes',
        'Alguns ovos já nascem com cores raras, que ficam por toda a vida. A cada geração a chance aumenta.',
        ...Object.values(PD.VARIANTES).filter((v) => v.chance).map((v) => `${v.nome} (${Math.round(v.chance * 100)}%): ${v.efeito}`),
        'O Prisma, na Loja, muda a variante.'),
      topico('Moedas e prêmios', 'Vêm de vitórias, das três missões do dia, de treinos perfeitos, do presente do dia e das conquistas. Na Loja viram itens e cenários.',
        'O presente fica em Missões, um por dia, e melhora a cada um até o sétimo. Faltar um dia não perde o lugar.'),
      topico('Conta e nuvem', 'A conta é opcional e fica em Ajustes. Com ela, o jogo é salvo na nuvem enquanto você joga e ao sair.',
        'Em outro celular, entre com a mesma conta para continuar com o mesmo pet. Se os dois tiverem jogos diferentes, você escolhe qual fica.'),
    ];
    abrir('Guia', [...partes, fechar('Fechar')], 'guia');
  }

  const opcao = (texto, onclick, props) => el('button', { type: 'button', className: 'opcao', onclick, ...props }, texto);
  const figurinha = (id) => { const c = icone(id); c.className = 'icone'; return c; };
  const ficou = (r, reabrir) => { agir(r, 'moeda'); reabrir(r.msg); };

  function batizar(titulo) {
    const campo = el('input', { maxLength: 12, value: pet.apelido, placeholder: PD.CRIATURAS[pet.id].nome, autocomplete: 'off', enterKeyHint: 'done' });
    campo.setAttribute('aria-label', 'Nome do pet');
    const form = el('form', { onsubmit(e) {
      e.preventDefault();
      pet.apelido = campo.value.trim();
      salvar(); pintarPainel(); som('feliz');
      $('janela').close();
      if (PD.aparelho.existe && !pet.opcoes.avisos && !pet.opcoes.perguntou) oferecerAvisos();
    } }, el('button', { type: 'submit', className: 'grande' }, 'Pronto'));
    form.prepend(campo);
    form.style.cssText = 'display:grid;gap:14px';
    abrir(titulo, [p('Dê um nome de até 12 letras, ou deixe em branco para usar o da espécie.'), form]);
  }

  function oferecerAvisos() {
    pet.opcoes.perguntou = true;
    salvar();
    abrir('Novidades no celular', [
      p(`${nome()} pode avisar quando estiver com fome, triste, doente ou prestes a evoluir. De madrugada ele dorme e não chama.`),
      opcao('Ativar avisos', () => { ligarAvisos(true); $('janela').close(); }),
      ...(PD.aparelho.podeFixarWidget() ? [p('Ele também pode morar na sua tela inicial.'), ...botoesWidget()] : []),
      fechar('Agora não'),
    ]);
  }
  const botoesWidget = () => [el('div', { className: 'linha' },
    opcao('Widget do pet', () => PD.aparelho.fixarWidget('pet')), opcao('Widget com barras', () => PD.aparelho.fixarWidget('barras')))];

  function ligarAvisos(sim) {
    pet.opcoes.avisos = sim;
    if (sim && !PD.aparelho.avisosPermitidos()) PD.aparelho.pedirAvisos();
    salvar(); PD.sincronizar();
  }
  // Chamado pelo Android quando a pessoa responde ao pedido de permissão.
  PD.avisosMudaram = () => {
    if (!PD.aparelho.avisosPermitidos()) pet.opcoes.avisos = false;
    falar(pet.opcoes.avisos ? 'Avisos ligados.' : 'O Android não liberou os avisos.');
    salvar(); PD.sincronizar();
    if ($('janela').open && janela === 'ajustes') abrirAjustes();
  };

  function escolha(itens, atual, aoEscolher) {
    return el('div', { className: 'linha' }, ...itens.map(([v, t]) => {
      const b = opcao(t, () => aoEscolher(v));
      b.setAttribute('aria-pressed', v === atual);
      return b;
    }));
  }
  // ---------- conta e nuvem ----------
  let versaoNova = null, escolhendo = false, chegou = null, subindo = false, ultimaSubida = 0, nuvemParada = false;
  const ERROS = { rede: 'Sem internet agora. Tente de novo daqui a pouco.', sessao: 'O acesso venceu. Entre de novo na conta.', servidor: 'O servidor não respondeu direito. Tente mais tarde.' };
  const quando = (t) => (Date.now() - t < 60000 ? 'agora há pouco' : `há ${duracao((Date.now() - t) / 60000)}`);

  function abrirConta(recado) {
    const c = PD.nuvem.conta(), partes = [];
    if (typeof recado === 'string') partes.push(p(recado));
    if (c && !c.expirou) {
      partes.push(p(`Você entrou como ${c.email}.`),
        p(nuvemParada ? 'O jogo da nuvem é de uma versão mais nova. Atualize o app para voltar a salvar.' : c.salvoEm ? `Salvo na nuvem ${quando(c.salvoEm)}.` : 'Ainda não salvou na nuvem.'),
        el('div', { className: 'linha' }, opcao('Salvar agora', async () => { const erro = await subir(true); if (janela === 'conta') abrirConta(erro ? ERROS[erro] : undefined); }), opcao('Sair', confirmarSaida)),
        opcao('Excluir conta', confirmarExclusao));
    } else {
      partes.push(p(c ? 'O acesso venceu. Entre de novo para continuar salvando na nuvem.' : 'Com uma conta, o pet fica salvo na nuvem. Se você perder ou trocar o celular, é só entrar de novo.'),
        p('A conta é opcional: sem ela o jogo funciona igual, só neste aparelho.'));
      partes.push(PD.aparelho.temGoogle ? opcao('Entrar com Google', entrarGoogle) : p('O login está disponível no app Android.'));
    }
    abrir('Conta', [...partes, fechar('Fechar')], 'conta');
  }
  function entrarGoogle() {
    abrir('Conta', [p('Abrindo o Google...'), fechar('Fechar')], 'conta');
    PD.aparelho.entrarGoogle();
  }
  // Chamados pelo Android com a resposta do Google.
  PD.googleEntrou = async (token, nonce) => {
    abrir('Conta', [p('Entrando...')], 'conta');
    try {
      await PD.nuvem.entrar(token, nonce, !PD.jogoNovo(pet));
      nuvemParada = false;
      receber(await PD.nuvem.ler());
      if (chegou) return $('janela').close(); // o relógio mostra o que veio
      const erro = await subir(true);
      abrirConta(erro ? ERROS[erro] : 'Pronto! Seu pet está na nuvem.');
    } catch (e) { abrirConta(ERROS[e.tipo] ?? ERROS.servidor); }
  };
  PD.googleFalhou = (motivo) => {
    if (motivo === 'cancelou') return $('janela').close();
    abrirConta(motivo === 'semconta' ? 'Nenhuma conta Google neste aparelho. Adicione uma nas configurações do Android.' : 'O Google não respondeu. Tente de novo.');
  };
  function confirmarSaida() {
    abrir('Sair da conta?', [p('O pet continua neste celular, mas deixa de ser salvo na nuvem. O que já foi salvo fica guardado na sua conta.'),
      opcao('Sair', async () => { await subir(true); await PD.nuvem.sair(); nuvemParada = false; abrirConta(); }), fechar('Continuar na conta')], 'conta');
  }
  function confirmarExclusao() {
    abrir('Excluir a conta?', [p('A conta e o jogo salvo na nuvem são apagados de vez. O pet que está neste celular continua aqui.'),
      opcao('Excluir de vez', async () => {
        try { await PD.nuvem.excluir(); abrirConta('Conta excluída.'); } catch (e) { abrirConta(ERROS[e.tipo]); }
      }), fechar('Não excluir')], 'conta');
  }

  // Decide o que fazer com o jogo que está na nuvem. O que precisa trocar o pet espera em "chegou" até a tela ficar livre.
  function receber(linha) {
    const acao = PD.nuvem.comparar(linha, PD.jogoNovo(pet));
    nuvemParada = acao === 'atualizar';
    chegou = acao === 'adotar' || acao === 'perguntar' ? { linha, acao } : null;
  }
  // Devolve o tipo do erro, se houver.
  async function subir(ja) {
    const c = PD.nuvem.conta();
    if (!c || c.expirou || subindo || chegou || nuvemParada || modo === 'nuvem' || (!ja && Date.now() - ultimaSubida < 120000)) return c?.expirou ? 'sessao' : undefined;
    subindo = true;
    ultimaSubida = Date.now();
    try {
      if (!await PD.nuvem.gravar(pet, ja)) receber(await PD.nuvem.ler());
    } catch (e) { return e.tipo ?? 'servidor'; } finally { subindo = false; }
  }
  // Ao abrir ou voltar ao jogo, confere a nuvem antes de deixar o tempo correr: outro aparelho pode ter continuado.
  async function buscar() {
    const c = PD.nuvem.conta();
    if (!c || c.expirou || modo !== 'casa' || anim || subindo || $('janela').open) return;
    modo = 'nuvem';
    falar('Procurando seu pet na nuvem...', 9000);
    const demora = new Promise((_, erro) => setTimeout(erro, 4000, { tipo: 'rede' }));
    try { receber(await Promise.race([PD.nuvem.ler(), demora])); } catch { /* sem nuvem agora: segue com o que está no aparelho */ }
    modo = 'casa';
    falaAte = 0;
  }
  function adotar({ pet: veio, ...linha }) {
    const { gravacao, ...salvo } = veio;
    const novo = PD.migrar(salvo);
    if (!novo) { chegou = null; nuvemParada = true; return; } // ilegível: não troca nem apaga
    pet = novo;
    fila = [];
    PD.nuvem.aceitar(linha);
    chegou = null;
    salvar(false);
    falar(`${nome()} voltou da nuvem!`, 6000);
    som('feliz');
  }
  function perguntarQual({ linha }) {
    escolhendo = true;
    const cartao = (q) => el('div', { className: 'detalhe' }, retrato(q.id, true, q.variante), el('div', {}, el('h2', {}, PD.nomeDe(q)),
      p(`${PD.ESTAGIOS[PD.CRIATURAS[q.id].estagio].nome}, geração ${q.geracao}, ${q.moedas} moedas`)));
    const daNuvem = PD.migrar(structuredClone(linha.pet));
    if (!daNuvem) { escolhendo = false; chegou = null; nuvemParada = true; return; }
    const escolher = (fazer) => () => { escolhendo = false; fazer(); $('janela').close(); };
    abrir('Qual jogo continuar?', [
      p('Este celular e a nuvem têm jogos diferentes. O que você não escolher é apagado de vez.'),
      el('h3', {}, 'Neste celular'), cartao(pet), opcao(`Ficar com ${nome()} deste celular`, escolher(() => {
        PD.nuvem.aceitar(linha, true); chegou = null; subir(true);
      })),
      el('h3', {}, `Na nuvem, salvo ${quando(Date.parse(linha.salvo_em))}`), cartao(daNuvem), opcao(`Ficar com ${PD.nomeDe(daNuvem)} da nuvem`, escolher(() => adotar(linha))),
    ], 'escolha');
  }
  $('janela').addEventListener('cancel', (e) => { if (escolhendo) e.preventDefault(); });
  $('janela').addEventListener('close', () => { escolhendo = false; }); // se o navegador fechar mesmo assim, o relógio pergunta de novo

  async function procurarVersao() {
    versaoNova = await PD.procurarVersao(PD.aparelho.versao) ?? versaoNova;
    if (versaoNova && modo === 'casa') falar(`Saiu a versão ${versaoNova.versao}! Baixe em Ajustes.`, 6000);
  }

  // ---------- tutorial ----------
  const TUTORIAL = {
    ovo: () => ['Bem-vindo!', [p('Este ovo é seu. Toque nele de vez em quando para mantê-lo quentinho: em uns 5 minutos ele choca, e o bebê é surpresa.'),
      p('O tempo passa mesmo com o jogo fechado.'), fechar('Vamos lá'), ...(PD.aparelho.temGoogle && !PD.nuvem.conta() ? [opcao('Já tenho uma conta', entrarGoogle)] : [])]],
    bebe: () => [`Cuide de ${nome()}`, [p('Carne enche a fome e doce melhora o ânimo. Limpe a sujeira quando ela juntar. Barra vazia por muito tempo conta como descuido e muda a evolução.'),
      p('Como bebê ele tem fome depressa, mas em 10 minutos já evolui. O que ele mais comer ajuda a escolher a próxima forma.'), p('Todo dia tem um presente e três missões em Missões. O botão "?" explica o resto.'), fechar('Entendi')]],
    novato: () => ['Hora de treinar e lutar', [p('Agora ele pode treinar, para ganhar poder, e batalhar, para ganhar moedas. Cada um gasta 1 de energia, que volta com o tempo.'),
      p('Na batalha, golpes gastam carga e o elemento faz diferença. Em Ficha você vê o que falta para cada evolução.'), fechar('Entendi')]],
  };
  function mostrarTutorial() {
    const { estagio } = PD.CRIATURAS[pet.id], passo = TUTORIAL[estagio] ? estagio : 'novato', vistos = pet.opcoes.tutorial;
    if (vistos.includes(passo)) return;
    vistos.push(passo);
    salvar(false);
    abrir(...TUTORIAL[passo]());
  }

  function abrirAjustes() {
    const o = pet.opcoes, c = PD.nuvem.conta(), simNao = [[true, 'Ligado'], [false, 'Desligado']];
    const linha = (titulo, ...resto) => el('div', { style: 'display:grid;gap:8px' }, el('b', {}, titulo), ...resto);
    const trocar = (k) => (v) => { o[k] = v; salvar(); if (v) { som('feliz'); vibrar(60); } abrirAjustes(); };
    const partes = [
      ...(versaoNova ? [opcao(`Baixar a versão ${versaoNova.versao}`, () => PD.aparelho.baixar(versaoNova.link))] : []),
      opcao(c ? (c.expirou ? 'Conta: entrar de novo' : 'Conta e nuvem') : 'Conta: salvar na nuvem', () => abrirConta()),
      linha('Som', escolha(simNao, o.som, trocar('som'))),
      linha('Vibração', escolha(simNao, o.vibrar, trocar('vibrar'))),
    ];
    if (PD.aparelho.existe) partes.push(linha('Avisos no celular', escolha(simNao, o.avisos && PD.aparelho.avisosPermitidos(), (v) => { ligarAvisos(v); abrirAjustes(); })));
    if (PD.aparelho.podeFixarWidget()) partes.push(linha('Tela inicial', ...botoesWidget()));
    partes.push(linha('Ritmo do tempo', p('No Clássico a criação leva dias. No Rápido o tempo corre 12 vezes mais, e a fome também.'),
      escolha([[1, 'Clássico'], [12, 'Rápido']], pet.velocidade, (v) => { pet.velocidade = v; pet.relogio = Date.now(); salvar(); abrirAjustes(); })));
    if (PD.aparelho.versao) partes.push(p(`Versão ${PD.aparelho.versao}`));
    abrir('Ajustes', [...partes, fechar('Fechar')], 'ajustes');
  }

  const descrever = ({ item, moedas }) => (item ? PD.ITENS[item].nome : `${moedas} moedas`);
  function abrirMissoes(recado) {
    const lista = PD.missoesDoDia(pet, Date.now()).map((m) => {
      const { nome: titulo, meta } = PD.MISSOES[m.id], feita = m.feito >= meta;
      return el('li', { className: feita ? 'sem-icone feita' : 'sem-icone' }, el('b', {}, titulo), el('span', {}, feita ? 'Feita!' : `${m.feito} de ${meta}`));
    });
    salvar(false);
    const tem = PD.temPresente(pet, Date.now()), brinde = PD.PRESENTES[pet.presente.passo];
    abrir('Missões de hoje', [
      el('h3', {}, 'Presente do dia'),
      ...(typeof recado === 'string' ? [p(recado)] : []),
      tem ? opcao(`Abrir o presente: ${descrever(brinde)}`, () => ficou(PD.pegarPresente(pet, Date.now()), abrirMissoes)) : p(`Amanhã tem ${descrever(brinde)}.`),
      el('h3', {}, 'Missões'), p(`Cada uma vale ${PD.PREMIO_MISSAO} moedas. Amanhã chegam outras três.`), el('ul', { className: 'lista' }, ...lista),
      opcao(`Conquistas: ${pet.conquistas.length} de ${Object.keys(PD.CONQUISTAS).length}`, abrirConquistas), fechar('Fechar')], 'missoes');
  }
  function abrirConquistas() {
    const itens = Object.entries(PD.CONQUISTAS).map(([id, c]) => {
      const feita = pet.conquistas.includes(id);
      return el('li', { className: feita ? 'sem-icone feita' : 'sem-icone' }, el('div', {}, el('b', {}, c.nome), el('small', {}, `${c.desc}. Vale ${c.moedas} moedas.`)),
        el('span', {}, feita ? 'Feita!' : `${Math.min(c.valor(pet), c.meta)} de ${c.meta}`));
    });
    abrir('Conquistas', [p('Contam todas as gerações e pagam na hora.'), el('ul', { className: 'lista' }, ...itens), opcao('Voltar às missões', () => abrirMissoes()), fechar('Fechar')]);
  }
  function conferirConquistas() {
    const novas = PD.novasConquistas(pet);
    if (!novas.length) return;
    const premio = novas.reduce((s, c) => s + c.moedas, 0);
    falar(`${novas.length === 1 ? `Conquista: ${novas[0].nome}!` : `${novas.length} conquistas de uma vez!`} +${premio} moedas.`, 6000);
    som('moeda'); vibrar(60);
    salvar(false);
  }

  function abrirLoja(recado) {
    const itens = Object.entries(PD.ITENS).map(([id, i]) => el('li', {}, figurinha(id),
      el('div', {}, el('b', {}, i.nome), el('small', {}, i.efeito + (pet.mochila[id] ? ` · tem ${pet.mochila[id]}` : ''))),
      opcao(`${i.preco}`, () => ficou(PD.comprar(pet, 'item', id), abrirLoja), { disabled: pet.moedas < i.preco, ariaLabel: `Comprar ${i.nome} por ${i.preco} moedas` })));
    const cenarios = Object.entries(PD.CENARIOS).map(([id, c]) => {
      const tem = pet.cenarios.includes(id), usa = pet.cenario === id;
      const b = opcao(usa ? 'Em uso' : tem ? 'Usar' : `${c.preco}`, () => ficou(PD.comprar(pet, 'cenario', id), abrirLoja), { disabled: usa || (!tem && pet.moedas < c.preco) });
      if (!tem) b.ariaLabel = `Comprar ${c.nome} por ${c.preco} moedas`;
      return el('li', { className: 'sem-icone' }, el('b', {}, c.nome), b);
    });
    abrir(`Loja: ${pet.moedas} moedas`, [
      p(typeof recado === 'string' ? recado : 'Ganhe moedas em batalhas, missões e treinos perfeitos.'),
      el('ul', { className: 'lista' }, ...itens), el('h2', {}, 'Cenários'), el('ul', { className: 'lista' }, ...cenarios), fechar('Fechar'),
    ], 'loja');
  }

  function abrirMochila(recado) {
    const itens = Object.entries(pet.mochila).map(([id, n]) => el('li', {}, figurinha(id),
      el('div', {}, el('b', {}, `${PD.ITENS[id].nome} ×${n}`), el('small', {}, PD.ITENS[id].efeito)),
      opcao('Usar', () => { const r = PD.usarItem(pet, id); agir(r); abrirMochila(r.msg); })));
    const texto = typeof recado === 'string' ? recado : itens.length ? 'O que vamos usar?' : 'Está vazia. Compre itens na Loja.';
    abrir('Mochila', [p(texto), el('ul', { className: 'lista' }, ...itens), fechar('Fechar')], 'mochila');
  }

  // Botão voltar do Android: devolve true se havia algo para fechar.
  PD.voltar = () => {
    if (!$('janela').open || escolhendo) return false; // na escolha do jogo, voltar sai do app
    $('janela').close();
    return true;
  };

  // ---------- cena ----------
  const ret = (a, b, w, h, cor) => { ctx.fillStyle = cor; ctx.fillRect(Math.round(a), Math.round(b), w, h); };
  // [céu, céu baixo, morro, chão, grama], de dia, à tarde e à noite.
  const CORES = {
    campo: [['#8edbf2', '#c3f0f2', '#7fc4a8', '#77c25d', '#9bdc72'], ['#f7a072', '#fcc98b', '#9a7fa8', '#6fa869', '#8fc777'], ['#1f2352', '#2f3570', '#2b4a63', '#2a6158', '#357768']],
    praia: [['#7fd3f5', '#c9f1f7', '#3aa0cf', '#f3dca2', '#fff0c4'], ['#f58f6c', '#fdc58a', '#5a6fae', '#e0b883', '#f3d3a0'], ['#1a2350', '#2b3b78', '#1f4a7d', '#8b7f86', '#a59a9b']],
    vulcao: [['#e8a07c', '#f6cda0', '#6d3f4e', '#5a4450', '#7a5a60'], ['#b4483f', '#ee8a52', '#4d2838', '#46323f', '#664650'], ['#2a1430', '#5a2238', '#33182a', '#2f2233', '#4a3442']],
    espaco: [['#120f2e', '#221a4d', '#3a2f73', '#8f8bb0', '#b3b0cc'], ['#120f2e', '#221a4d', '#3a2f73', '#8f8bb0', '#b3b0cc'], ['#0b0920', '#17113a', '#2b2259', '#6d6a90', '#8d8aac']],
  };
  function fundo(t) {
    const h = new Date().getHours();
    const n = PD.noite(Date.now()), tarde = h >= 17 && !n;
    const onde = pet.cenario, espaco = onde === 'espaco';
    const [ceu, ceu2, morro, chao, grama] = CORES[onde][n ? 2 : tarde ? 1 : 0];
    ret(0, 0, L, A, ceu); ret(0, 46, L, 44, ceu2);
    if (n || espaco) for (const [a, b] of [[14, 12], [40, 28], [71, 9], [98, 24], [146, 38], [60, 38], [22, 52], [110, 56]]) ret(a, b, 1, 1, '#fff');
    if (espaco) { ret(122, 10, 18, 18, '#5fc9ea'); ret(120, 13, 22, 12, '#5fc9ea'); ret(125, 13, 7, 5, '#6fc142'); ret(131, 20, 6, 4, '#6fc142'); }
    else if (n) { ret(124, 12, 14, 14, '#fff3c4'); ret(122, 15, 18, 8, '#fff3c4'); ret(128, 15, 3, 3, '#e3cf94'); }
    else {
      ret(124, tarde ? 34 : 10, 14, 14, '#fff3a0'); ret(122, tarde ? 37 : 13, 18, 8, '#fff3a0');
      const nuvem = Math.floor(t / 400) % 200 - 30;
      ret(nuvem, 24, 26, 6, '#ffffffcc'); ret(nuvem + 6, 19, 12, 5, '#ffffffcc');
    }
    if (onde === 'praia') {
      ret(0, 68, L, 24, morro);
      for (let i = 0; i < 7; i++) ret((i * 27 + Math.floor(t / 300)) % 176 - 14, 71 + (i * 5) % 16, 12, 1, '#ffffff99');
    } else if (onde === 'vulcao') {
      for (let i = 0; i < 44; i++) ret(80 - 14 - i, 46 + i, 28 + i * 2, 1, morro);
      ret(68, 46, 24, 3, '#ff8a2e');
      const lava = Math.floor(t / 500) % 4;
      ret(76, 49, 4, 16 + lava, '#f0702f'); ret(84, 49, 3, 9 + lava, '#ffc72e');
      for (let i = 0; i < 3; i++) { const f = ((t / 2600 + i / 3) % 1); ret(76 + Math.sin(i * 9 + f * 4) * 8, 44 - f * 34, 3, 3, '#ffb066'); }
    } else for (let i = 0; i < L; i += 2) { const m = Math.round(9 * Math.sin(i / 17) + 6 * Math.sin(i / 7 + 2)); ret(i, 74 - m, 2, 30 + m, morro); }
    ret(0, 90, L, A - 90, chao); ret(0, 90, L, 2, grama);
    for (const [a, b] of [[10, 98], [34, 120], [77, 101], [118, 121], [142, 100], [92, 118]]) {
      if (onde === 'campo') { ret(a, b, 1, 3, grama); ret(a + 2, b - 1, 1, 4, grama); } else ret(a, b, 5, 2, grama);
    }
  }
  function figura(id, pose, px, py, vira, branco, variante = pet.variante) {
    ctx.save();
    ctx.translate(Math.round(px) + (vira ? T : 0), Math.round(py));
    if (vira) ctx.scale(-1, 1);
    if (branco) ctx.filter = 'brightness(0) invert(1)';
    PD.desenharSprite(ctx, id, pose, 0, 0, variante);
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

  function cenaBatalha(t) {
    const pulo = Math.floor(t / 400) % 2;
    let hp = { eu: luta.eu.hp, rival: luta.rival.hp }, tremeEu = 0, tremeRival = 0, tiro = null;
    let poseEu = 'normal', poseRival = 'normal';
    if (anim?.tipo === 'tiro') {
      const f = (t - anim.ini) / anim.dur, eu = anim.quem === 'eu';
      hp = f < 0.5 ? anim.antes : anim.depois; // a barra só muda quando o golpe chega
      const abalo = f < 0.5 || f > 0.85 ? 0 : Math.floor(t / 50) % 2 ? 3 : -3;
      if (eu) { poseEu = 'aberta'; tremeRival = abalo; } else { poseRival = 'aberta'; tremeEu = abalo; }
      if (f < 0.5) tiro = { a: eu ? 98 - f / 0.5 * 60 : 50 + f / 0.5 * 60, cor: PD.ELEMENTOS[PD.CRIATURAS[eu ? luta.eu.id : luta.rival.id].elemento].cor };
    }
    const hpEu = hp.eu, hpRival = hp.rival;
    vida(luta.rival, 8, hpRival); vida(luta.eu, 90, hpEu);
    for (const [quem, a] of [[luta.rival, 8], [luta.eu, 90]]) {
      for (let i = 0; i < PD.CARGA_MAX; i++) { ret(a + i * 8, 18, 7, 5, '#1d1633'); if (i < quem.carga) ret(a + 1 + i * 8, 19, 5, 3, '#ffc72e'); }
      [[quem.queima, '#ff8a2e'], [quem.escudo, '#5fc9ea'], [quem.fraco, '#b05cff'], [quem.preso, '#ffe14a']].filter(([tem]) => tem).forEach(([, cor], i) => { ret(a + 55 - i * 8, 18, 7, 5, '#1d1633'); ret(a + 56 - i * 8, 19, 5, 3, cor); });
    }
    sombra(luta.rival.id, 1); sombra(luta.eu.id, 95);
    if (hpRival || Math.floor(t / 80) % 2) figura(luta.rival.id, poseRival, 1 + tremeRival, CHAO - T + 1 - pulo, true, false, luta.rival.variante);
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
    if (ovo) { pulo = 0; x = destino = MEIO; if (pet.idade >= PD.ESTAGIOS.ovo.dura / 2) pose = 'aberta'; dx = anim?.tipo === 'balanco' ? Math.round(Math.sin(t / 30) * 2) : 0; }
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
    const ic = t - coracao;
    if (ic < 900) { const cy = by - ic / 90; for (const [i, l] of ['.xx.xx.', 'xxxxxxx', 'xxxxxxx', '.xxxxx.', '..xxx..', '...x...'].entries()) [...l].forEach((ch, j) => ch === 'x' && ret(bx + j, cy + i, 1, 1, '#e02c62')); }
    else if (dorme) { const z = Math.floor(t / 600) % 3; for (let i = 0; i <= z; i++) letraZ(bx + i * 6, by + 6 - i * 9, 3 + i); }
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
      falar(PD.aquecer(pet).msg);
      som('toque'); vibrar(20);
      salvar(); pintarPainel();
    } else if (!PD.dormindo(pet, Date.now())) {
      falar(pet.doente ? `${nome()} geme baixinho.` : `${nome()} gostou do carinho!`);
      if (!pet.doente) { som('feliz'); vibrar(30); coracao = performance.now(); contar('carinho'); salvar(); pintarPainel(); }
    }
  };

  let parado = false;
  function relogio() {
    if (parado || escolhendo) return;
    const livre = modo === 'casa' && !anim && !$('janela').open;
    if (chegou && livre) { if (chegou.acao === 'adotar') adotar(chegou.linha); else return perguntarQual(chegou); }
    // Durante uma luta ou treino o tempo espera: é compensado na volta.
    if (modo === 'casa' && !anim) {
      const fora = Date.now() - pet.relogio > 10 * 60000;
      const eventos = PD.avancar(pet, Date.now());
      if (eventos.at(-1)?.tipo !== 'partiu') PD.visitar(pet, Date.now());
      tratar(eventos);
      if (fora && eventos.some((e) => e.tipo === 'descuido')) falar('Ele sentiu sua falta e passou aperto.', 6000);
      if (eventos.length) salvar(false);
      proximaEvolucao();
      if (livre && modo === 'casa' && !fila.length && !$('janela').open) {
        if (Date.now() > falaAte) conferirConquistas();
        mostrarTutorial();
      }
    }
    pintarPainel();
  }
  // Fora da tela o jogo para e vale a previsão entregue ao Android. Se ele seguisse rodando,
  // refaria a previsão a cada instante e engoliria os avisos. A ausência é compensada na volta.
  let saiuEm = 0;
  PD.pausar = () => { if (parado) return; salvar(false); PD.sincronizar(); subir(true); parado = true; saiuEm = Date.now(); };
  PD.retomar = async () => {
    const volta = parado;
    parado = false;
    if (volta && Date.now() - saiuEm > 60000) {
      await buscar();
      if (parado) return; // saiu de novo enquanto procurava
      if (Date.now() - saiuEm > 6 * 3600000) procurarVersao();
    }
    relogio();
  };
  document.addEventListener('visibilitychange', () => (document.hidden ? PD.pausar() : PD.retomar()));
  setInterval(() => parado || salvar(false), 15000);
  setInterval(() => parado || subir(), 10000);
  setInterval(relogio, 500);
  setInterval(() => parado || PD.sincronizar(), 5000);
  PD.carregarSprites().then(async () => {
    requestAnimationFrame(quadro);
    pintarPainel();
    await buscar();
    relogio(); salvar(false); PD.sincronizar();
    procurarVersao();
    // Quem atualizou com o pet já nascido também recebe a oferta de avisos.
    if (PD.aparelho.existe && pet.id !== 'ovo' && !pet.opcoes.avisos && !pet.opcoes.perguntou && !$('janela').open) oferecerAvisos();
  });
})((globalThis.PD ??= {}));
