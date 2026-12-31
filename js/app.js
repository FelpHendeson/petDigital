// Tela, animação e gravação. As regras ficam em engine.js.
(function (PD) {
  const $ = (id) => document.getElementById(id);
  const CHAVE = 'petdigital';
  const L = 160, A = 128, CHAO = 112, T = PD.TAM;
  let ctx = $('cena').getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let pet = carregar();
  let modo = 'casa'; // casa | treino | batalha | jogo (arcade.js) | evolucao | nuvem (buscando o jogo salvo)
  const MEIO = (L - T) / 2;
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
    aventura: '.kkk....kkk.|kwwwkkkkwwwk|kwggwwwwggwk|kwggwrwwbbwk|kwwwwwrwbbwk|kwyywwwrwwwk|kwyywwrwwwwk|kwwwwrwwwwwk|kwwwwwrkwkwk|kwwwwwwwkwwk|kwwkkkkkwkwk|.kkk....kkk.',
    limpar: '.........kk.|........knnk|.......knnk.|......knnk..|.....knnk...|..kkknnk....|.kyyykk.....|kyyyyyk.....|kyoyyyk.....|kyoyoyk.....|.koyoyk.....|..kkkk......',
    remedio: '...kkkkkk...|...kssssk...|....kwwk....|..kkkwwkkk..|.kwwwwwwwwk.|.kwwwrrwwwk.|.kwrrrrrrwk.|.kwrrrrrrwk.|.kwwwrrwwwk.|.kwwwwwwwwk.|.kwwwwwwwwk.|..kkkkkkkk..',
    album: '.kkkkkkkkkk.|kbbbbbbbbbbk|kbwwwwwwwwbk|kbwggggggwbk|kbwgggwggwbk|kbwggggggwbk|kbwggggggwbk|kbwwwwwwwwbk|kbbbbbbbbbbk|kwwwwwwwwwwk|kbbbbbbbbbbk|.kkkkkkkkkk.',
    ficha: '..kkkkkkkk..|.kwwwwwwwwk.|.kwkkkkkwwk.|.kwwwwwwwwk.|.kwkkkwkkwk.|.kwwwwwwwwk.|.kwkkkkkkwk.|.kwwwwwwwwk.|.kwkkkkwwwk.|.kwwwwwwwwk.|.kwwwwwwwwk.|..kkkkkkkk..',
    loja: '............|.kkkkkkkkkk.|krwrwrwrwrwk|krwrwrwrwrwk|krwrwrwrwrwk|.kkkkkkkkkk.|.kyyyyyyyyk.|.kycckyykyk.|.kycckyykyk.|.kyyyyyykyk.|.kkkkkkkkkk.|............',
    mochila: '....kkkk....|...k....k...|..kkkkkkkk..|.knnnnnnnnk.|.knnnnnnnnk.|knkkkkkkkknk|knknnyynnknk|knknnyynnknk|knkkkkkkkknk|knnnnnnnnnnk|knnnnnnnnnnk|.kkkkkkkkkk.',
    missoes: '.k..........|.kkkkkkk....|.krrrrrrkkk.|.krrwwrrrrk.|.krwwwwrrrk.|.krrwwrrrrk.|.krrrrrrrrk.|.kkkrrrrrrk.|.k..kkkkkkk.|.k..........|.k..........|.k..........',
    trocar: '............|......kk....|......kyk...|.kkkkkkyyk..|.kyyyyyyyyk.|.kkkkkkyyk..|..kkk.kyk...|.kcck..k....|kccckkkkkk..|kcccccccck..|.kccckkkkk..|..kkk.......',
    gema: '............|.....kk.....|....kwck....|...kwcck....|..kwccdk.kk.|..kwcccdkck.|.kwwcccccck.|.kwccwcccdk.|.kcccwwccdk.|..kccccccdk.|...kddddk...|....kkkk....',
    equipe: '............|..kk.kk.....|.kpk.kpk.kk.|.kppkppkkgk.|.kpppppkkggk|kpkppkppkggk|kpppppppkgkg|kppkkpppkggk|.kpppppkkggk|.kpkkkpkgkgk|.kkk.kkkkkkk|............',
    ajustes: '....kkkk....|..kkksskkk..|.kssksskssk.|.kssssssssk.|kkssskkssskk|kssskwwksssk|kssskwwksssk|kkssskkssskk|.kssssssssk.|.kssksskssk.|..kkksskkk..|....kkkk....',
    fruta: '......kk....|.....kgk....|....kgkkk...|...kkkyyykk.|..kyyyyyyyyk|..kyyykyyyyk|.kyyykkyyyyk|.kyykkkkyyok|.kyyyykkyyok|..kyyykyyok.|..kkyyyook..|....kkkkk...',
    bola: '....kkkk....|..kkbbbbkk..|.kbbwbbbbbk.|.kbwwbbbbbk.|kbbwbbbbbbbk|kyyyyyyyyyyk|kwwwwwwwwwsk|kwwwwwwwwwsk|.kwwwwwwwsk.|.kwwwwwwssk.|..kkwwsskk..|....kkkk....',
    banquete: '.....kk.....|....kyyk....|...kkkkkk...|..kwwssssk..|.kwwsssssRk.|.kwsssssssk.|kwsssssssssk|kwsssssssssk|kkkkkkkkkkkk|kyyyyyyyyyyk|.kkkkkkkkkk.|............',
    amuleto: '..k......k..|.k........k.|.k........k.|..k......k..|...kk..kk...|....kyyk....|...kyrryk...|..kyrwrryk..|..kyrrrRyk..|...kyrRyk...|....kyyk....|.....kk.....',
    prisma: '.....kk.....|....kwwk....|....kwck....|...kwwcck...|...kwpcbk...|..kwwpcbbk..|..kwppcbbk..|.kwwpycgbbk.|.kwppycggbk.|kwwppycggbbk|kkkkkkkkkkkk|............',
    trofeu: '..kkkkkkkk..|.kkyyyyyykk.|k.kywyyyyk.k|k.kywyyyyk.k|.kkywyyyykk.|...kyyyyk...|....kyyk....|.....kk.....|.....kk.....|....kyyk....|...kyyyyk...|...kkkkkk...',
    online: '....kkkk....|..kkccggkk..|.kccccgggck.|.kccgggggck.|kccgggggccck|kcccggggccck|kccccgggccck|kcccccggccgk|.kcccccccgk.|.kccccccggk.|..kkcccckk..|....kkkk....',
    passos: '............|....kkkk....|....kbbbk...|....kbbbbk..|....kbbbbk..|...kkbbbbk..|.kkbbbwbwbk.|kbbbbwbwbbbk|kbbbbbbbbbbk|kwwwwwwwwwwk|.kkkkkkkkkk.|............',
    jogos: '............|............|..kkk..kkk..|.kbbbkkbbbk.|kbbwbbbbrbbk|kbwwwbbybgbk|kbbwbbbbcbbk|kbbbbbbbbbbk|kbbbkkkkbbbk|.kbk....kbk.|..k......k..|............',
    nuvem: '.....kk.....|....kggk....|....kyyk....|.....kk.....|............|....kkkk....|..kkwwwwkk..|.kwwwwwwwwk.|kwwwwwwwwwwk|kwwwwwwwwwwk|.kssssssssk.|..kkkkkkkk..',
    cartas: '............|.kkkkkk.....|kwwwwwwk....|kwrwrwwk....|kwrrrwwkkkk.|kwwrwwwkbbbk|kwwwwwwkbbbk|kwwwwwwkbbbk|.kkkkkkkbbbk|....kbbbbbbk|....kbbbbbbk|.....kkkkkk.',
    junta: 'kkkkk..kkkkk|kyyyk..kyyyk|kyyyk..kyyyk|kyyyk..kyyyk|kkkkk..kkkkk|............|.....kk.....|..kkkkkkkk..|..kooooook..|..kooooook..|..kooooook..|..kkkkkkkk..',
    elixir: '....kkkk....|....knnk....|....kwwk....|....kwwk....|...kwwwwk...|..kwwwwwwk..|.kppppppppk.|.kpwpppppRk.|.kpppppppRk.|.kppppppRRk.|..kpppRRRk..|...kkkkkk...',
  };
  function icone(nome, troca) {
    const cores = { ...COR, ...troca };
    const c = document.createElement('canvas');
    c.width = c.height = 12;
    const g = c.getContext('2d');
    ICONES[nome].split('|').forEach((l, y) => [...l].forEach((ch, i) => {
      if (cores[ch]) { g.fillStyle = cores[ch]; g.fillRect(i, y, 1, 1); }
    }));
    return c;
  }
  const IMG = Object.fromEntries(Object.keys(ICONES).map((n) => [n, icone(n)]));

  // ---------- painel ----------
  const ACOES = [
    ['carne', 'Carne', () => comer('carne')], ['doce', 'Doce', () => comer('doce')],
    ['limpar', 'Limpar', () => agir(PD.limpar(pet), 'feliz', 'limpar')], ['remedio', 'Remédio', () => agir(PD.medicar(pet), 'feliz')],
    ['treino', 'Treinar', abrirTreino], ['aventura', 'Aventura', () => abrirAventura()],
    ['missoes', 'Missões', () => abrirMissoes()], ['loja', 'Loja', abrirLoja],
    ['mochila', 'Mochila', abrirMochila], ['album', 'Evoluções', () => abrirProximas()],
    ['ficha', 'Ficha', abrirFicha], ['equipe', 'Time', () => abrirEquipe()],
    ['jogos', 'Jogos', () => arcade.abrirJogos()], ['online', 'Online', () => abrirOnline()], ...(PD.aparelho.temPassos ? [['passos', 'Passos', () => abrirPassos()]] : []),
  ];
  const CUIDADOS = ['carne', 'doce', 'limpar', 'remedio', 'treino']; // estes acordam o pet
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
    $(['jogos', 'online', 'passos'].includes(id) ? 'extras' : 'acoes').append(b);
  }

  botoes.ajustes = $('ajustes');
  $('ajustes').append(icone('ajustes'));
  $('ajustes').onclick = () => { if (modo === 'casa' && !anim) { som('toque'); abrirAjustes(); } };

  function falar(msg, ms = 3500) { $('fala').textContent = msg; falaAte = Date.now() + ms; }

  function humor() {
    if (PD.faltaEscolher(pet)) return 'Toque no ovo para escolher o elemento dele.';
    if (pet.id === 'ovo') return pet.calor ? 'Toque no ovo para mantê-lo quentinho.' : 'O ovo esfriou. Toque no ovo para aquecer.';
    if (PD.dormindo(pet, Date.now())) return 'Dormindo... Ele acorda às 7h.';
    if (pet.doente) return 'Está doente! Precisa de remédio.';
    if (pet.recupera) return 'Tomou o remédio e está de repouso.';
    if (pet.fome === 0) return 'Está morrendo de fome!';
    if (pet.animo === 0) return 'Está triste. Um doce ou uma vitória ajudam.';
    if (pet.coco >= 3) return 'Que sujeira! Hora de limpar.';
    if (pet.fome === 1) return 'A barriga está roncando.';
    if (pet.energia === 0) return 'Cansado. Enquanto a energia volta, que tal um jogo?';
    if (pet.animo === PD.MAX && pet.fome === PD.MAX) return 'Está feliz da vida!';
    return 'Tudo bem por aqui.';
  }

  // Linha fixa com o que o jogador mais quer saber: quanto falta para a próxima coisa.
  function relogios() {
    const t = PD.tempos(pet);
    if (PD.faltaEscolher(pet)) return 'Esperando você';
    if (pet.id === 'ovo') return `Choca em ${duracao(t.evolui)}`;
    if (pet.doente) return `Sem remédio, parte em ${duracao(t.fatal)} acordado`;
    if (pet.recupera) return `Repouso: ${duracao(t.recupera)}`;
    const partes = [];
    if (PD.ROTAS[pet.id]) partes.push(t.evolui ? `Evolui em ${duracao(t.evolui)}` : PD.rotaDaMeta(pet) ? `Espera virar ${conhecido(pet.meta)}` : 'Evolui ao cumprir os requisitos');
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
    const surpresa = anim?.tipo === 'evoluiu'; // a forma nova só aparece no fim da animação
    $('nome').textContent = surpresa ? pet.apelido || PD.CRIATURAS[anim.de].nome : nome();
    $('moedas').textContent = pet.moedas;
    $('moedas').setAttribute('aria-label', `${pet.moedas} moedas`);
    $('ficha').textContent = surpresa ? '...' : (pet.id === 'ovo' ? (pet.ovo === 'comum' ? c.nome : PD.OVOS[pet.ovo].nome) : pet.mutacao ? PD.nomeDaForma(pet).slice(c.nome.length + 1).replace(/^d\S+ /, '') : pet.apelido ? c.nome : PD.ESTAGIOS[c.estagio].nome) + (pet.id === 'ovo' ? '' : ` · poder ${PD.poderTotal(pet)}`);
    medidor('m-calor', pet.calor, PD.REGRAS.calorMax);
    for (const m of ['calor', 'fome', 'animo', 'energia', 'amizade']) $(`m-${m}`).parentElement.hidden = (m === 'calor') !== (pet.id === 'ovo');
    $('tempo').hidden = modo !== 'casa';
    $('tempo').textContent = relogios();
    pintarAgora();
    medidor('m-fome', pet.fome, PD.MAX);
    medidor('m-animo', pet.animo, PD.MAX);
    medidor('m-energia', pet.energia, PD.MAX_ENERGIA);
    medidor('m-amizade', Math.floor(pet.amizade / 20), 5);
    $('m-amizade').setAttribute('aria-label', `${pet.amizade} de ${PD.AMIZADE.max}`);
    const vivo = pet.id !== 'ovo';
    botoes.carne.classList.toggle('pede', vivo && pet.fome === 0 && !pet.doente);
    botoes.doce.classList.toggle('pede', vivo && pet.animo === 0 && !pet.doente);
    botoes.limpar.classList.toggle('pede', pet.coco >= 3);
    botoes.remedio.classList.toggle('pede', pet.doente);
    botoes.missoes.classList.toggle('pede', PD.temPresente(pet, Date.now()));
    botoes.aventura.classList.toggle('pede', !pet.opcoes.tutorial.includes('aventura') && !['ovo', 'bebe'].includes(c.estagio));
    botoes.equipe.classList.toggle('pede', pet.equipe.some((g) => PD.jaVoltou(g, Date.now())) || (!pet.opcoes.tutorial.includes('equipe') && !['ovo', 'bebe'].includes(c.estagio)));
    botoes.album.classList.toggle('pede', !pet.opcoes.tutorial.includes('proximas') && !!PD.ROTAS[pet.id] && vivo);
    botoes.online.classList.toggle('pede', pedeOnline());
    botoes.jogos.classList.toggle('pede', !pet.opcoes.tutorial.includes('jogos') && pet.energia === 0);
    botoes.passos?.classList.toggle('pede', vivo && pet.energia <= 1 && pet.passos.saldo >= PD.PASSOS.porEnergia);
    botoes.ajustes.classList.toggle('pede', !!versaoNova || !!PD.nuvem.conta()?.expirou);
    if (modo === 'casa' && Date.now() > falaAte) {
      const h = humor();
      if ($('fala').textContent !== h) $('fala').textContent = h;
    }
  }

  // ---------- o que fazer agora ----------
  const IR = {
    escolher: () => abrirEscolha(), cuidar: (s) => selecionar(s.i),
    aquecer: tocarNoPet, carinho: tocarNoPet, achado: pegarAchado, objetivo: () => abrirProximas(),
    treino: (s) => (s.qual ? iniciarTreino(s.qual) : abrirTreino()),
    receber: (s) => receberViagem(s.i), expedicao: (s) => abrirViagem(s.i),
  };
  let sugeridas = [], qualSugestao = 0;
  function pintarAgora() {
    $('agora').hidden = modo !== 'casa';
    const antes = sugeridas[qualSugestao]?.id;
    sugeridas = PD.sugestoes(pet, Date.now());
    // Quem passou para outra sugestão continua nela enquanto ela existir.
    qualSugestao = qualSugestao ? Math.max(0, sugeridas.findIndex((s) => s.id === antes)) : 0;
    const { texto } = sugeridas[qualSugestao];
    if ($('agora-ir').textContent !== texto) $('agora-ir').textContent = texto;
    $('agora-outra').hidden = sugeridas.length < 2;
  }
  $('agora-ir').onclick = () => {
    if (modo !== 'casa' || anim) return;
    const s = PD.sugestoes(pet, Date.now()).find((x) => x.id === sugeridas[qualSugestao]?.id);
    qualSugestao = 0;
    if (!s) return pintarAgora();
    if (IR[s.id]) { som('toque'); IR[s.id](s); } else botoes[s.id].click();
    pintarPainel();
  };
  $('agora-outra').onclick = () => { som('toque'); qualSugestao = (qualSugestao + 1) % sugeridas.length; pintarAgora(); };

  function pegarAchado() {
    const r = PD.pegarAchado(pet);
    agir(r, 'moeda');
    if (r.ok) vibrar(30);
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
    const antes = pet.missoes.completou, feitas = ids.flatMap((id) => PD.contar(pet, id, Date.now())), { moedas, item } = PD.PREMIO_TRES;
    if (!feitas.length) return '';
    const texto = `Missão cumprida: ${feitas.join(', ')}. +${PD.PREMIO_MISSAO * feitas.length} moedas!${pet.missoes.completou && !antes ? ` As três do dia: +${moedas} moedas e uma ${PD.ITENS[item].nome}!` : ''}`;
    falar(texto, 6000);
    setTimeout(som, 350, 'moeda');
    vibrar(60);
    return texto;
  }
  function comer(tipo) {
    const r = PD.alimentar(pet, tipo);
    if (r.ok) anim = { tipo: 'comer', item: tipo, ini: performance.now(), dur: 1500 };
    agir(r, 'comer', tipo === 'carne' ? 'carne' : undefined);
  }

  // Cada acontecimento vem com o lugar de quem o viveu.
  function tratar(eventos) {
    const partiram = eventos.filter((e) => e.tipo === 'partiu');
    if (partiram.length) return partir(partiram);
    for (const e of eventos) {
      const quem = PD.noLugar(pet, e.lugar ?? pet.lugar);
      if (!quem) continue;
      const nomeDele = PD.nomeDe(quem);
      if (e.tipo === 'evoluiu') fila.push(e);
      if (e.tipo === 'doente') { falar(`${nomeDele} ficou doente!`); som('doente'); vibrar(200); }
      if (e.tipo === 'recuperou') falar(`${nomeDele} está novo em folha!`, 5000);
      if (e.tipo === 'descuido') falar(`Descuido: ${nomeDele} ficou tempo demais com ${e.motivo}.`, 5000);
    }
  }
  // Põe quem está em "lugar" como o selecionado.
  function trazer(lugar) {
    const i = pet.equipe.findIndex((g) => g.lugar === lugar);
    return i < 0 || PD.selecionar(pet, i).ok;
  }
  function selecionar(i) {
    const r = PD.selecionar(pet, i);
    if (!r.ok) { agir(r); return; }
    qualSugestao = 0;
    falar(humor(), 2500);
    som('toque'); vibrar(20);
    salvar(); pintarPainel();
  }
  function proximaEvolucao() {
    if (modo !== 'casa' || anim || !fila.length || $('janela').open) return;
    const e = fila.shift();
    if (e.lugar !== undefined && !trazer(e.lugar)) return;
    modo = 'evolucao';
    const cor = PD.tinta(pet, e.para);
    anim = {
      corDe: PD.tinta(pet, e.de), corPara: cor, ...e, ini: performance.now(), dur: calmo ? 800 : 3600,
      fim() {
        modo = 'casa';
        vibrar(300);
        falar(e.mutou ? `Agora ele é ${PD.nomeDaForma(pet)}!` : e.fusao ? `A fusão deu certo! Nasceu ${PD.CRIATURAS[e.para].nome}!` : e.de === 'ovo' ? `O ovo chocou! É um ${PD.CRIATURAS[e.para].nome}!` : `Evoluiu para ${PD.CRIATURAS[e.para].nome}!`, 6000);
        if (e.de === 'ovo' || e.fusao) batizar(`Seu ${PD.CRIATURAS[e.para].nome} nasceu!`);
      },
    };
    falar('Algo está acontecendo...', 9000);
    som('evoluir');
  }

  function partir(eventos) {
    const linhas = eventos.map(({ causa, lugar }) => {
      if (!trazer(lugar)) return '';
      const quem = nome();
      pet = PD.renascer(pet, Date.now(), causa);
      return causa === 'abandono'
        ? `Ninguém apareceu por mais de uma semana. ${quem} cansou de esperar, voltou para o mundo digital e deixou um ovo, sem herança.`
        : `A doença ficou sem remédio por dois dias. ${quem} voltou para o mundo digital e deixou um ovo, sem herança.`;
    }).filter(Boolean);
    fila = [];
    encerrarMira();
    salvar(false);
    som('derrota');
    abrir(linhas.length > 1 ? 'Eles partiram' : 'Uma despedida', [...linhas.map(p), p('A lembrança está guardada no Memorial, em Evoluções.'), fechar('Cuidar do ovo')]);
  }

  // ---------- barra de mira ----------
  let mira = null;
  function abrirMira(texto, botao, alvo, largura, periodo, aoBater) {
    $('painel').hidden = $('reflexo').hidden = true; $('mira').hidden = false;
    $('mira-info').textContent = texto; $('bater').textContent = botao;
    Object.assign($('alvo').style, { left: `${(alvo - largura / 2) * 100}%`, width: `${largura * 100}%` });
    mira = { ini: performance.now(), periodo, alvo, largura, aoBater };
    $('bater').disabled = false;
    $('bater').focus({ preventScroll: true });
  }
  function encerrarMira() {
    if (arena) {
      arena.comandos.encerrar(); arena = null;
      document.body.classList.remove('lutando');
      $('luta').hidden = true;
    }
    mira = null; luta = null; treino = null; modo = 'casa';
    $('painel').hidden = false; $('mira').hidden = $('reflexo').hidden = true;
  }
  const posicao = (t) => { const f = ((t - mira.ini) / mira.periodo) % 2; return f < 1 ? f : 2 - f; };
  $('bater').onclick = () => {
    if (!mira || anim) return;
    const m = mira, pos = posicao(performance.now());
    $('cursor').style.left = `${pos * 100}%`;
    mira = null; $('bater').disabled = true;
    m.aoBater(Math.abs(pos - m.alvo), m.largura);
  };

  // ---------- treinos ----------
  // Um por atributo, todos de três rodadas. Cada rodada termina em fimRodada, dizendo se acertou.
  const TREINOS = { forca: rodadaForca, defesa: rodadaDefesa, agilidade: rodadaAgilidade, mente: rodadaMente };
  function abrirTreino() {
    const pode = PD.podeLutar(pet);
    if (!pode.ok) return agir(pode);
    const teto = PD.ESTAGIOS[PD.CRIATURAS[pet.id].estagio].tetoPoder, cheio = pet.poder >= teto;
    abrir('Treinar', [
      p(`Cada treino gasta 1 de energia (tem ${pet.energia}) e vale até 3 pontos.`),
      p(cheio ? `O poder treinado chegou ao limite deste estágio: ${teto}. Treinar agora troca pontos: sobe um atributo e tira do maior dos outros.` : `Poder treinado: ${pet.poder} de ${teto} neste estágio.`),
      ...Object.entries(PD.ATRIBUTOS).map(([id, a]) => acao(`${a.nome} ${pet.atributos[id]}: ${a.treino}`, pode, [a.como, ...pedidosDe(id)].join(' '), () => { $('janela').close(); iniciarTreino(id); })),
      fechar('Agora não')], 'treino');
  }
  // Que evoluções ainda pedem mais deste atributo, entre os requisitos já conhecidos.
  const pedidosDe = (id) => (PD.ROTAS[pet.id] ?? []).flatMap((rota) => PD.requisitosVisiveis(pet, pet.id, rota).filter((q) => q.id === id && !q.ok).map((q) => `${conhecido(rota[0])} pede ${q.meta}.`));

  function iniciarTreino(tipo) {
    tela(L, A);
    modo = 'treino'; treino = { tipo, rodada: 0, acertos: 0 };
    TREINOS[tipo]();
  }
  const rodadaDe = () => `${PD.ATRIBUTOS[treino.tipo].treino}: ${treino.rodada + 1} de 3.`;
  function fimRodada(acertou, bom, ruim) {
    if (acertou) treino.acertos++;
    falar(acertou ? bom : ruim);
    som(acertou ? 'golpe' : 'nao');
    if (acertou) vibrar(40);
  }
  function seguirTreino() {
    if (++treino.rodada < 3) return TREINOS[treino.tipo]();
    const { acertos, tipo } = treino;
    encerrarMira();
    const r = PD.treinar(pet, tipo, acertos);
    if (acertos === 3) r.msg += ' Treino perfeito: +3 moedas.';
    if (r.pista) r.msg += ` ${textoPista(r.pista)}`;
    agir(r, 'feliz');
    const missao = contar('treino', ...(acertos === 3 ? ['mosca'] : []));
    if (r.pista || missao) falar(`${r.msg} ${missao}`, 7000);
    salvar();
  }
  const textoPista = ({ para, texto }) => `Pista: ${conhecido(para)} pede "${texto}".`;
  const pausa = (dur, fim) => { anim = { tipo: 'pausa', ini: performance.now(), dur, fim }; };
  // Botões que respondem no toque, sem esperar soltar o dedo.
  function mostrarReflexo(info, lista) {
    $('painel').hidden = $('mira').hidden = true; $('reflexo').hidden = false;
    $('reflexo-info').textContent = info;
    $('reflexo-botoes').replaceChildren(...lista.map(([conteudo, aoTocar, rotulo]) => {
      const b = el('button', { type: 'button', className: 'grande' }, conteudo);
      if (rotulo) b.ariaLabel = rotulo;
      b.onpointerdown = (e) => { e.preventDefault(); aoTocar(); };
      b.onclick = (e) => { if (!e.detail) aoTocar(); }; // teclado e leitor de tela
      return b;
    }));
  }

  function rodadaForca() {
    const n = treino.rodada;
    abrirMira(`${rodadaDe()} Pare no verde.`, 'Golpear!', 0.2 + Math.random() * 0.6, 0.24 - n * 0.04, 950 - n * 170, (erro, larg) => {
      const acertou = erro <= larg / 2 + 0.01;
      fimRodada(acertou, 'Acertou em cheio!', 'Passou longe!');
      anim = { tipo: 'soco', acertou, ini: performance.now(), dur: 700, fim: seguirTreino };
    });
  }

  // A bola vem em uma de três alturas. Vale a primeira escolha.
  function rodadaDefesa() {
    const altura = Math.floor(Math.random() * 3), a = { tipo: 'bola', altura, escudo: -1, ini: performance.now() + 500 + Math.random() * 700, dur: 1250 - treino.rodada * 230 };
    mostrarReflexo(`${rodadaDe()} De que altura ela vem?`, ['Alto', 'Meio', 'Baixo'].map((t, i) => [t, () => {
      if (anim !== a || a.escudo >= 0 || performance.now() < a.ini) return; // antes de a bola aparecer não vale
      a.escudo = i;
      som('toque');
    }]));
    a.fim = () => { fimRodada(a.escudo === altura, 'Bloqueou!', a.escudo < 0 ? 'Não deu tempo!' : 'Altura errada!'); pausa(650, seguirTreino); };
    anim = a;
  }

  // O obstáculo corre até o pet. Um pulo por rodada, que precisa estar no ar quando ele passa.
  const PULO = 620;
  function rodadaAgilidade() {
    const a = { tipo: 'corrida', pulou: 0, ini: performance.now() + 500 + Math.random() * 900, dur: 1700 - treino.rodada * 300 };
    mostrarReflexo(`${rodadaDe()} Pule na hora certa.`, [['Pular!', () => {
      if (anim !== a || a.pulou || performance.now() < a.ini) return;
      a.pulou = performance.now();
      som('toque');
    }]]);
    a.fim = () => {
      const passa = a.ini + a.dur * ENCONTRO, acertou = !!a.pulou && Math.abs(a.pulou + PULO / 2 - passa) < PULO * 0.36;
      fimRodada(acertou, 'Que salto!', a.pulou ? 'Tropeçou!' : 'Nem saiu do chão!');
      pausa(650, seguirTreino);
    };
    anim = a;
  }

  const FIGURAS = ['carne', 'bola', 'fruta', 'amuleto'], NOMES_FIGURAS = ['Carne', 'Bola', 'Fruta', 'Amuleto'], TEMPO_FIGURA = 750;
  function rodadaMente() {
    const ordem = Array.from({ length: 3 + treino.rodada }, () => Math.floor(Math.random() * FIGURAS.length));
    let feitas = 0, vez = false;
    mostrarReflexo(`${rodadaDe()} Guarde a ordem.`, FIGURAS.map((f, i) => [figurinha(f), () => {
      if (!vez) return;
      const certa = ordem[feitas] === i;
      feitas++;
      if (certa && feitas < ordem.length) { som('toque'); $('reflexo-info').textContent = `${rodadaDe()} Repita: ${feitas} de ${ordem.length}.`; return; }
      vez = false;
      fimRodada(certa, 'Memória de elefante!', `Errou. Era ${ordem.map((n) => NOMES_FIGURAS[n].toLowerCase()).join(', ')}.`);
      pausa(certa ? 650 : 1900, seguirTreino);
    }, NOMES_FIGURAS[i]]));
    $('reflexo-botoes').classList.add('apagado');
    anim = { tipo: 'ordem', ordem, ini: performance.now() + 500, dur: ordem.length * TEMPO_FIGURA, fim() {
      vez = true;
      $('reflexo-botoes').classList.remove('apagado');
      $('reflexo-info').textContent = `${rodadaDe()} Agora repita.`;
    } };
  }

  // "criar" monta a luta: livre ou da Aventura. "recusou" mostra por que não deu.
  function lutar(criar, recusou) {
    if (PD.acordar(pet, Date.now())) { salvar(); $('janela').close(); return falar('Você o acordou. Ele ficou um pouco rabugento.'); }
    const r = criar();
    if (!r.ok) { som('nao'); return recusou(r.msg); }
    $('janela').close();
    salvar();
    const rival = PD.CRIATURAS[r.batalha.rival.id], v = r.batalha.rival.variante, cor = v === 'comum' || !PD.VARIANTES[v] || r.batalha.chefe ? '' : ` da variante ${PD.VARIANTES[v].nome}`;
    comecarLuta(r.batalha, r.batalha.treinador ? `${PD.TREINADORES[r.batalha.treinador].nome}: “${PD.TREINADORES[r.batalha.treinador].fala}”` : r.batalha.chefe ? `${rival.nome}, chefe da região, bloqueia o caminho!` : `${rival.nome} selvagem${cor} quer lutar!`);
  }

  // A luta corre em passos fixos (arena.js), seja qual for a tela do celular. "folga" é a contagem antes de começar ou de voltar.
  let arena = null; // { comandos, ultimo, resto, folga, fim }
  const PASSO = 1000 / PD.arena.SEG;
  const nomeRival = (b) => b.rival.nome || PD.CRIATURAS[b.rival.id].nome;
  function comecarLuta(b, texto) {
    modo = 'batalha'; luta = b; anim = null;
    document.body.classList.add('lutando');
    $('painel').hidden = true; $('luta').hidden = false;
    tela(PD.palco.L, PD.palco.A);
    PD.palco.limpar();
    arena = { comandos: PD.controles($('comandos'), b, () => modo === 'batalha' && !$('janela').open), ultimo: 0, resto: 0, folga: 1500, fim: 0, impacto: 0 };
    const botoes = [];
    const extra = (titulo, onclick) => { const x = opcao(titulo, onclick); botoes.push(x); return x; };
    arena.pausa = extra('Pausa', () => pausarLuta());
    if (b.temReserva) arena.troca = extra('Trocar', () => trocarLutador());
    if (b.onde && !b.chefe && !b.treinador) arena.conversa = extra('Conversar', () => conversar());
    if (b.aliado) arena.aliado = extra(`Chamar ${PD.CRIATURAS[b.aliado.id].nome}`, () => { if (PD.arena.ajudar(b)) { vibrar(40); arena.aliado.disabled = true; } });
    $('luta-extra').replaceChildren(...botoes);
    $('luta-info').textContent = texto;
    pintarLuta();
    if (pet.opcoes.tutorial.includes('arena')) return;
    pet.opcoes.tutorial.push('arena');
    salvar(false);
    abrir('Como lutar', [
      p('A luta é em tempo real. Ponha o polegar no círculo da esquerda e arraste para andar.'),
      p('Toque num golpe para mirar sozinho no rival. Para escolher a direção, segure o golpe, arraste e solte. Depois de usar, cada um leva um tempo para voltar.'),
      p('O que aparece em vermelho no chão é onde ele vai acertar: saia de lá, ou toque em Esquiva. Esquivar na hora exata deixa o seu próximo golpe mais forte.'),
      ...(b.temReserva ? [p('A luta é um contra um, mas o time inteiro pode ajudar: em Trocar, você põe outro pet no lugar. Cada um que entra gasta 1 de energia.')] : []), fechar('Vamos lá')]);
  }
  function pintarLuta() {
    arena.comandos.pintar();
    if (arena.troca) arena.troca.disabled = !PD.podeTrocar(pet, luta).ok || !!luta.fim;
    if (!arena.conversa) return;
    const pode = PD.podeConversar(pet, luta);
    arena.conversa.disabled = !pode.ok || !!luta.fim;
    arena.conversa.classList.toggle('pede', pode.ok);
  }
  const novosComandos = () => { arena.comandos?.encerrar(); arena.comandos = PD.controles($('comandos'), luta, () => modo === 'batalha' && !$('janela').open); };
  // Quem entra no lugar do que está lutando. Se ele caiu, é preciso escolher alguém ou desistir.
  function trocarLutador() {
    if (!luta || luta.fim) return;
    const b = luta;
    arena.comandos.largar();
    abrir(b.caiu ? `${b.eu.nome} caiu! Quem entra?` : 'Quem entra?', [
      ...PD.reservas(pet, b).map(({ lugar, pet: q, hp, max }) => {
        const v = PD.vantagem(q.id, b.rival.id), nota = v > 1.02 ? 'forte contra este rival' : v < 0.98 ? 'fraco contra este rival' : '';
        return el('div', { className: 'reserva' }, retrato(q.id, true, PD.tinta(q)), acao(PD.nomeDe(q), { ok: true }, [`${elementoDe(q)}, poder ${PD.poderTotal(q)}`, b.time[lugar] ? `vida ${Math.round(hp / max * 100)}%` : `energia ${q.energia}`, nota].filter(Boolean).join(', '), () => {
          const r = PD.trocarNaLuta(pet, b, lugar);
          $('janela').close();
          $('luta-info').textContent = r.msg;
          if (r.ok) { novosComandos(); som('feliz'); vibrar(40); salvar(false); pintarLuta(); }
        }));
      }),
      b.caiu ? opcao('Desistir da luta', () => { b.caiu = false; b.fim = 'derrota'; $('janela').close(); }) : fechar('Continuar com este')], 'troca');
  }
  const AVISOS = {
    entrou(a) { if (a.quem === 'rival') { novosComandos(); som('tiro'); $('luta-info').textContent = `${PD.TREINADORES[luta.treinador].nome} mandou ${nomeRival(luta)}!`; } },
    dano(a) {
      som(a.golpe === 'final' ? 'final' : a.quem === 'eu' ? 'golpe' : 'acerto');
      if (a.quem === 'eu') vibrar(a.golpe === 'final' ? 120 : a.golpe === 'queima' ? 15 : 45);
    },
    desviou(a) { if (a.quem === 'eu') { som('perfeito'); vibrar(20); } },
    esquiva(a) { if (a.quem === 'eu') som('esquiva'); },
    solta(a) { if (a.golpe !== 'rapido') som('tiro'); },
    prepara() {},
    furia() { som('final'); vibrar(80); $('luta-info').textContent = 'O chefe se enfureceu! Os golpes vêm mais depressa.'; },
  };
  function andarLuta(t) {
    const b = luta, real = arena.ultimo ? t - arena.ultimo : 0;
    let dt = real;
    arena.ultimo = t;
    if (arena.impacto > 0 && !calmo) dt = 0; // o golpe forte congela a cena por um instante
    arena.impacto -= real;
    if ($('janela').open) { arena.folga = Math.max(arena.folga, 700); arena.comandos.largar(); return; } // conversa, pausa ou tutorial
    if (real > 400) return pausarLuta(); // o app saiu da tela
    if (b.caiu) { arena.folga = 700; if (!arena.caiuEm) arena.caiuEm = t; if (t - arena.caiuEm > 700) { arena.caiuEm = 0; return trocarLutador(); } }
    else if (arena.fim) { if (t >= arena.fim) return acabou(b); }
    else if (arena.folga > 0) arena.folga -= dt;
    else {
      for (arena.resto = Math.min(arena.resto + dt, PASSO * 8); arena.resto >= PASSO && !b.fim && !b.caiu; arena.resto -= PASSO) PD.arena.passo(b, arena.comandos.comando());
      pintarLuta();
    }
    if (b.fim && !arena.fim) { arena.fim = t + 1500; arena.pausa.disabled = true; pintarLuta(); }
    for (const a of b.avisos.splice(0)) { PD.palco.avisar(b, a); AVISOS[a.tipo](a); if (a.tipo === 'dano' && (a.golpe === 'final' || a.contra)) arena.impacto = 90; }
  }
  function cenaBatalha(t) {
    andarLuta(t);
    if (!luta) return;
    const h = new Date().getHours(), n = PD.noite(Date.now()), onde = luta.onde ? PD.REGIOES[luta.onde].cenario : luta.torneio ? 'templo' : pet.cenario;
    const cartaz = arena.fim ? (luta.tempo ? 'Tempo!' : luta.fim === 'vitoria' ? 'Vitória!' : 'Fim!') : arena.folga > 0 ? (arena.folga > 500 ? 'Prontos?' : 'Já!') : '';
    PD.palco.desenhar(ctx, luta, t, { cores: CORES[onde][n ? 2 : h >= 17 ? 1 : 0], onde, calmo, mirando: arena.comandos.mirando(), nomes: { eu: luta.eu.nome || nome(), rival: nomeRival(luta), reservas: luta.temReserva ? PD.reservas(pet, luta).length : 0 }, cartaz });
  }
  function pausarLuta() {
    if (!luta || luta.fim || luta.caiu || $('janela').open) return;
    arena.comandos.largar();
    abrir('Pausa', [p('A luta espera por você.'), fechar('Continuar')]);
  }

  // A conversa para a luta. Só quem está com metade da vida escuta.
  const confianca = () => `Confiança: ${luta.confianca} de ${PD.AVENTURA.confianca}`;
  function conversar() {
    const r = PD.puxarConversa(pet, luta);
    if (!r.ok) return;
    const presentes = PD.PRESENTEAVEIS.reduce((n, id) => n + (pet.mochila[id] ?? 0), 0);
    abrir(`${nomeRival(luta)} diz:`, [el('p', { className: 'dito' }, `“${r.msg}”`), p(`${confianca()}. O que responder?`),
      ...Object.entries(PD.RESPOSTAS).map(([id, texto]) => opcao(texto, () => reagir(PD.responder(pet, luta, id), 'Ele gostou da resposta!'))),
      el('div', { className: 'linha' }, opcao(presentes ? 'Dar presente' : 'Sem presentes', escolherPresente, { disabled: !presentes }), opcao('Voltar', () => $('janela').close()))]);
  }
  function escolherPresente() {
    abrir('Dar presente', [p(`${confianca()}. O preferido vale por dois.`),
      ...PD.PRESENTEAVEIS.map((id) => opcao(`${PD.ITENS[id].nome} (${pet.mochila[id] ?? 0})`, () => {
        const r = PD.presentear(pet, luta, id);
        reagir(r, r.adorou ? 'Era o presente preferido dele!' : 'Ele aceitou o presente.');
      }, { disabled: !pet.mochila[id] })), opcao('Voltar', conversar)]);
  }
  function reagir(r, texto) {
    $('janela').close();
    salvar();
    const errou = r.certa === false;
    som(errou ? 'nao' : 'feliz'); vibrar(40);
    $('luta-info').textContent = errou ? 'Ele não gostou da resposta e vai atacar!' : `${texto} ${confianca()}.`;
    if (luta.fim) acabou(luta, r); else pintarLuta();
  }

  function acabou(b, r = PD.concluir(pet, b)) {
    encerrarMira();
    if (b.online) return conferirLuta(b);
    const venceu = b.fim === 'vitoria', amigo = b.fim === 'aliado', rival = b.treinador ? PD.TREINADORES[b.treinador].nome : PD.CRIATURAS[b.rival.id].nome;
    som(venceu || amigo ? 'vitoria' : 'derrota');
    falar(venceu ? `Vitória contra ${rival}! +${r.moedas} moedas.${r.pista ? ` ${textoPista(r.pista)}` : ''}` : amigo ? `${rival} virou seu aliado!` : 'Perdeu desta vez. Treine e tente de novo.', 5000);
    const missao = contar('batalha', ...(venceu ? ['vitoria'] : []), ...(b.onde && (venceu || amigo) ? ['aventura'] : []));
    tratar(r.eventos);
    salvar(); pintarPainel();
    if (b.onde) mostrarResultado(b, r, missao);
  }
  function mostrarResultado(b, r, missao) {
    const { id } = b.rival, reg = PD.regiao(pet, b.onde), partes = [], rival = b.treinador ? PD.TREINADORES[b.treinador].nome : PD.CRIATURAS[id].nome;
    if (b.fim === 'aliado') {
      partes.push(el('div', { className: 'detalhe' }, retrato(id, true, b.rival.variante), p(r.aliado.nivel > 1 ? `${rival} subiu para o nível ${r.aliado.nivel} e vai bater mais forte.` : `${rival} agora é seu aliado. ${pet.aliado === id ? 'Já vai junto na próxima luta.' : 'Escolha quem vai junto em Aliados.'}`)));
    } else if (b.fim === 'vitoria') {
      partes.push(p(`Venceu ${rival}. +${r.moedas} moedas.`));
      if (r.conquistou) {
        const ids = Object.keys(PD.REGIOES), prox = ids[ids.indexOf(b.onde) + 1];
        partes.push(p(prox ? `${reg.nome} é sua! O caminho para ${PD.REGIOES[prox].nome} está aberto.` : 'Todas as regiões são suas! Você venceu a Aventura.'));
        if (r.cenario) partes.push(p(`Cenário novo na Loja, de graça: ${PD.CENARIOS[r.cenario].nome}.`));
      }
      if (r.essencia) partes.push(el('div', { className: 'detalhe' }, figurinha(r.essencia), p(`Ganhou: ${PD.ITENS[r.essencia].nome}! Dada a um pet de outro elemento, muda o corpo dele. Está na Mochila.`)));
      for (const ovo of [r.ovo, r.ovoExtra]) if (ovo) partes.push(el('div', { className: 'detalhe' }, retrato('ovo', true, ovo), p(`Achou um ${PD.OVOS[ovo].nome}! Ele espera no Ninho.`)));
      if (b.facil) partes.push(p('O rival era fraco demais para você: esta vitória não conta para evoluir.'));
    } else {
      partes.push(p(`${rival} venceu desta vez. O que você já avançou continua seu.`));
      if (pet.doente) partes.push(p(`${nome()} ficou doente e precisa de remédio.`));
      else partes.push(p('Treinar, trocar de pet na hora certa, usar um amuleto ou levar um aliado ajuda.'));
    }
    if (r.pista) partes.push(p(textoPista(r.pista)));
    if (missao) partes.push(p(missao));
    if (b.treinador) { if (pet.energia && !pet.doente) partes.push(opcao(`Desafiar de novo (energia ${pet.energia})`, () => lutar(() => PD.novoDuelo(pet, b.treinador), (msg) => abrirRegiao(b.onde, msg)))); }
    else if (pet.energia && !pet.doente) partes.push(opcao(`${b.explorar || reg.vencida ? 'Explorar' : b.fim === 'derrota' ? 'Tentar de novo' : reg.noChefe ? 'Enfrentar o chefe' : 'Próximo rival'} (energia ${pet.energia})`, () => lutar(() => PD.novaAventura(pet, b.onde, reg.vencida), (msg) => abrirRegiao(b.onde, msg))));
    partes.push(opcao('Ver a região', () => abrirRegiao(b.onde)), fechar('Voltar para casa'));
    abrir(b.fim === 'aliado' ? 'Novo aliado!' : b.fim === 'vitoria' ? (r.conquistou ? 'Chefe vencido!' : 'Vitória!') : 'Não foi desta vez', partes, 'resultado');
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
    const folga = variante?.mutacao ? 12 : 0; // a mutação passa um pouco do quadro
    c.width = c.height = PD.TAM + folga;
    c.className = visto ? 'retrato' : 'retrato oculto';
    PD.desenharSprite(c.getContext('2d'), id, 'normal', folga / 2, folga, variante);
    return c;
  }
  const conhecido = (id) => (pet.dex.includes(id) ? PD.CRIATURAS[id].nome : `??? de ${PD.ELEMENTOS[PD.CRIATURAS[id].elemento].nome}`);
  const condicoes = (de, rota) => PD.requisitosVisiveis(pet, de, rota).map((q) => q.texto).join(', ') || 'Só precisa de tempo';

  // Árvore de uma família: um estágio por fileira, uma linha para cada rota.
  const LARG = 104, ALT = 104;
  function desenharMapa(sel, ids) {
    const pos = {}, fileiras = Object.keys(PD.ESTAGIOS).flatMap((e) => { const f = ids.filter((id) => PD.CRIATURAS[id].estagio === e); return f.length > 4 ? [f.slice(0, 3), f.slice(3)] : f.length ? [f] : []; });
    const largura = Math.max(3, ...fileiras.map((f) => f.length)) * LARG;
    fileiras.forEach((f, y) => f.forEach((id, i) => { pos[id] = [largura * (i + 0.5) / f.length, y * ALT + 52]; }));
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('width', largura); svg.setAttribute('height', ALT * fileiras.length);
    svg.setAttribute('aria-hidden', 'true');
    const linhas = ids.flatMap((de) => (PD.ROTAS[de] ?? []).filter(([para]) => pos[para]).map(([para]) => [de, para]));
    const peso = ([de, para]) => (de === sel ? 2 : para === sel ? 1 : 0);
    for (const l of linhas.sort((a, b) => peso(a) - peso(b))) {
      const n = document.createElementNS(NS, 'line'), [[x1, y1], [x2, y2]] = l.map((id) => pos[id]);
      Object.entries({ x1, y1: y1 + 44, x2, y2: y2 - 34, class: ['', 'vem', 'vai'][peso(l)] }).forEach(([k, v]) => n.setAttribute(k, v));
      svg.append(n);
    }
    const nos = Object.entries(pos).map(([id, [cx, cy]]) => {
      const b = el('button', { type: 'button', className: 'no', onclick: () => abrirMapa(id) }, retrato(id, pet.dex.includes(id)));
      b.append(el('small', {}, pet.dex.includes(id) ? PD.CRIATURAS[id].nome : '???'));
      b.ariaLabel = conhecido(id);
      b.setAttribute('aria-pressed', id === sel);
      if (id === pet.id) b.classList.add('atual');
      b.style.left = `${(cx - LARG / 2) / largura * 100}%`; b.style.width = `${LARG / largura * 100}%`; b.style.top = `${cy - 34}px`;
      return b;
    });
    svg.setAttribute('viewBox', `0 0 ${largura} ${ALT * fileiras.length}`); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('width', '100%');
    const ceu = el('div', { className: 'ceu' }, svg, ...nos);
    ceu.style.height = `${ALT * fileiras.length}px`;
    return el('div', { className: 'mapa' }, ceu);
  }
  // Uma família por vez: o elemento em cima, os três iniciais dele embaixo, e a árvore do escolhido.
  function abrirMapa(id = pet.id) {
    if (id === 'ovo') id = PD.iniciais(PD.OVOS[pet.ovo].elemento ?? 'fogo')[0];
    const c = PD.CRIATURAS[id], visto = pet.dex.includes(id), fusao = c.estagio === 'fusao', familia = PD.linhaDe(id);
    const vem = Object.entries(PD.ROTAS).flatMap(([de, rotas]) => rotas.filter(([para]) => para === id).map((rota) => [de, de, rota]));
    const lista = (itens) => el('ul', { className: 'rotas' }, ...itens.map(([quem, de, rota]) => el('li', {}, el('b', {}, quem === 'ovo' ? 'Ovo' : conhecido(quem)), condicoes(de, rota))));
    const cores = Object.keys(PD.VARIANTES).filter((v) => v !== 'comum' && pet.dexVariantes.includes(`${id}:${v}`));
    const aba = (texto, ligada, onclick, cor) => { const b = opcao(texto, onclick); b.setAttribute('aria-pressed', ligada); if (cor) b.style.setProperty('--cor', cor); return b; };
    const vistasEm = (ids) => ids.filter((k) => pet.dex.includes(k)).length;
    const partes = [
      el('div', { className: 'abas' }, ...PD.ELEMENTOS_DE_OVO.map((e) => aba(PD.ELEMENTOS[e].nome, !fusao && c.elemento === e, () => abrirMapa(PD.iniciais(e)[0]), PD.ELEMENTOS[e].cor)), aba('Fusões', fusao, () => abrirMapa(Object.keys(PD.FUSOES)[0]), '#fff')),
      ...(fusao ? [] : [el('div', { className: 'iniciais' }, ...PD.iniciais(c.elemento).map((b) => {
        const x = el('button', { type: 'button', className: 'inicial', onclick: () => abrirMapa(b), ariaLabel: `Família de ${conhecido(b)}` }, retrato(b, pet.dex.includes(b)), el('small', {}, `${vistasEm(PD.LINHAS[b])} de ${PD.LINHAS[b].length}`));
        x.setAttribute('aria-pressed', b === familia);
        return x;
      }))]),
      desenharMapa(id, fusao ? Object.keys(PD.FUSOES) : PD.LINHAS[familia]),
      el('div', { className: 'detalhe' }, retrato(id, visto), el('div', {}, el('h2', {}, conhecido(id)),
        p([PD.ESTAGIOS[c.estagio].nome, PD.ELEMENTOS[c.elemento].nome, PD.TIPOS[c.tipo].nome].join(' · ')))),
    ];
    if (cores.length) partes.push(el('div', { className: 'cores' }, ...cores.map((v) => el('div', {}, retrato(id, true, v), el('small', {}, PD.VARIANTES[v].nome)))));
    if (PD.FUSOES[id]) partes.push(el('h3', {}, 'Como chegar'), p('Fusão de dois pets Supremos ou Lendários, em Time:'),
      el('ul', { className: 'rotas' }, ...PD.FUSOES[id].map((par) => el('li', {}, par.map((e) => PD.ELEMENTOS[e].nome).join(' + ')))));
    if (vem.length) partes.push(el('h3', {}, 'Como chegar'), lista(vem));
    if (PD.ROTAS[id]) partes.push(el('h3', {}, 'Evolui para'), lista(PD.ROTAS[id].map((rota) => [rota[0], id, rota])));
    if (PD.ROTAS[pet.id] && pet.id !== 'ovo') partes.push(opcao(`Próximas evoluções de ${nome()}`, () => abrirProximas()));
    partes.push(opcao(`Memorial (${pet.memorias.length})`, abrirMemorial), fechar('Fechar'));
    abrir(`Evoluções: ${pet.dex.length} de ${Object.keys(PD.CRIATURAS).length}`, partes, 'mapa');
  }

  // Barra com quanto falta. Sem "meta", só o texto.
  function linhaRequisito(q) {
    if (q.oculto) return el('div', { className: 'req oculto' }, el('span', {}, '???'), el('small', {}, 'ainda em segredo'));
    const conta = q.meta === undefined ? q.nota ?? '' : q.ok ? `tem ${q.feito}` : `${q.feito} de ${q.meta}`;
    const e = el('div', { className: q.ok ? 'req ok' : 'req falta' }, el('span', {}, q.texto), el('small', {}, conta));
    if (q.meta) e.append(progresso(q.feito, q.meta));
    return e;
  }
  function progresso(feito, meta) {
    const i = el('i', { className: 'progresso' }, el('b', {}));
    i.firstChild.style.width = `${Math.min(1, feito / meta) * 100}%`;
    return i;
  }
  function abrirProximas(recado) {
    const rotas = PD.ROTAS[pet.id], c = PD.CRIATURAS[pet.id], mapa = opcao('Ver o mapa inteiro', () => abrirMapa()), partes = [];
    if (pet.id === 'ovo') return abrirMapa();
    if (rotas && !pet.opcoes.tutorial.includes('proximas')) {
      pet.opcoes.tutorial.push('proximas');
      salvar(false);
      partes.push(p('Aqui aparece tudo em que ele pode virar e o que falta para cada forma. Os atributos que você treinar decidem o caminho, e a amizade sobe com carinho e cuidado.'));
    }
    if (!rotas) partes.push(p(`${nome()} está na forma final.`));
    else {
      const t = PD.tempos(pet).evolui, certa = PD.rotaAtual(pet), segredo = PD.temSegredo(pet).length, falta = PD.PISTA - pet.contaPista;
      const meta = PD.rotaDaMeta(pet), dicas = PD.faltaParaMeta(pet);
      if (typeof recado === 'string') partes.push(p(recado));
      partes.push(p(meta ? `Objetivo: ${conhecido(meta[0])}. ${t ? `Pode evoluir em ${duracao(t)}, e` : 'Já tem idade, mas'} ele espera até cumprir tudo.`
        : t ? `Pode evoluir em ${duracao(t)}. Vale o primeiro caminho com tudo cumprido, ou marque um objetivo e ele espera por essa forma.` : certa ? 'Está pronto para evoluir!' : 'Já tem idade. Evolui assim que cumprir um dos caminhos.'));
      partes.push(...rotas.map((rota) => {
        const [id, , rara] = rota, n = PD.CRIATURAS[id], reqs = PD.requisitosVisiveis(pet, pet.id, rota), alvo = rota === meta;
        const marcar = () => { const r = PD.marcarMeta(pet, alvo ? '' : id); agir(r); abrirProximas(r.msg); };
        return el('section', { className: `caminho${rota === certa ? ' certa' : alvo ? ' alvo' : ''}` },
          el('div', { className: 'detalhe' }, retrato(id, pet.dex.includes(id)), el('div', {}, el('h3', {}, conhecido(id)), p(`${PD.ESTAGIOS[n.estagio].nome}${pet.dex.includes(id) ? ` de ${PD.ELEMENTOS[n.elemento].nome}` : ''}${rara ? ', forma rara' : ''}`), ...(rota === certa ? [el('p', { className: 'agora' }, t ? 'Se fosse hoje, seria esta' : 'É a próxima')] : []))),
          ...(reqs.length ? reqs.flatMap((q) => { const d = alvo && dicas.find((x) => x.id === q.id)?.dica; return [linhaRequisito(q), ...(d ? [el('p', { className: 'dica' }, d)] : [])]; }) : [p('Só precisa de tempo.')]),
          opcao(alvo ? 'Tirar o objetivo' : 'Quero esta forma', marcar, { ariaLabel: alvo ? 'Tirar o objetivo' : `Quero esta forma: ${conhecido(id)}` }));
      }));
      if (segredo) partes.push(p(`Formas raras guardam segredo. Mais ${plural(falta, 'vitória')} ou ${falta === 1 ? 'treino perfeito' : 'treinos perfeitos'} e você descobre um requisito.`));
    }
    if (['supremo', 'lendario'].includes(c.estagio)) partes.push(p('Ele também pode se fundir com outro Supremo ou Lendário, em Time.'));
    abrir(rotas ? 'Próximas evoluções' : 'Evoluções', [mapa, ...partes, fechar('Fechar')], 'proximas'); // o mapa vem antes: a lista passa da dobra
  }

  function abrirMemorial() {
    const CAUSAS = { despedida: 'despediu-se', 'doença': 'adoeceu', abandono: 'cansou de esperar', 'fusão': 'uniu-se em fusão' };
    const itens = pet.memorias.map((m) => el('li', {}, retrato(m.id, true, m.cor ?? m.variante), el('div', {}, el('b', {}, m.nome),
      el('small', {}, `${PD.CRIATURAS[m.id].nome}, geração ${m.geracao}. Viveu ${plural(m.dias, 'dia')}, ${plural(m.vitorias, 'vitória')} e ${CAUSAS[m.causa]}.`))));
    abrir('Memorial', [p(itens.length ? 'Quem já passou por aqui:' : 'Ninguém partiu ainda. Quando acontecer, a lembrança fica aqui.'),
      el('ul', { className: 'lista' }, ...itens), opcao('Voltar às evoluções', () => abrirMapa()), fechar('Fechar')]);
  }
  const plural = (n, palavra) => `${n} ${palavra}${n === 1 ? '' : 's'}`;

  function duracao(min) {
    if (min < 1) return 'menos de 1 min';
    if (min < 60) return `${Math.floor(min)} min`;
    if (min < 1440) return `${Math.floor(min / 60)} h`;
    const dias = Math.floor(min / 1440), horas = Math.floor((min % 1440) / 60);
    return `${dias} d${horas ? ` ${horas} h` : ''}`;
  }
  const fatos = (pares) => el('dl', { className: 'fatos' }, ...pares.flatMap(([k, v]) => [el('dt', {}, k), el('dd', {}, String(v))]));
  function abrirFicha() {
    const c = PD.CRIATURAS[pet.id], t = PD.tempos(pet), ovo = pet.id === 'ovo', partes = [];
    if (ovo) {
      partes.push(fatos([['Choca em', duracao(t.evolui)], ['Calor agora', `${pet.calor} de ${PD.REGRAS.calorMax}`],
        ['Casca', PD.OVOS[pet.ovo].nome], ['Variante', PD.VARIANTES[pet.variante].nome], ['Geração', pet.geracao], ...(pet.pais ? [['Filho de', pet.pais.join(' e ')]] : []), ...(pet.heranca ? [['Herança', `poder +${pet.heranca}`]] : [])]), p(sorteioDe(pet.ovo)));
      if (pet.ovo === 'comum') partes.push(opcao('Escolher o elemento', () => abrirEscolha()));
    } else {
      partes.push(el('h3', {}, 'Agora'), fatos([
        ...(pet.doente ? [['Sem remédio, parte em', duracao(t.fatal)]] : []),
        ...(pet.recupera ? [['Repouso', duracao(t.recupera)]] : []),
        ['Fica com fome em', t.fome ? duracao(t.fome) : 'já está'], ['Fica triste em', t.animo ? duracao(t.animo) : 'já está'],
        ['Energia cheia em', t.energiaCheia ? duracao(t.energiaCheia) : 'já está'],
        ['Descuidos neste estágio', pet.erros],
      ]));
      partes.push(el('h3', {}, `Amizade: ${PD.nivelAmizade(pet)}`), el('div', { className: 'caminho' }, linhaRequisito({ texto: 'Amizade', feito: pet.amizade, meta: PD.AMIZADE.max })),
        el('h3', {}, 'Atributos'), el('div', { className: 'caminho' }, ...Object.entries(PD.ATRIBUTOS).map(([id, a]) => linhaRequisito({ texto: a.nome, feito: pet.atributos[id], meta: PD.ESTAGIOS[c.estagio].tetoPoder || undefined, nota: '0' }))));
      partes.push(opcao(PD.ROTAS[pet.id] ? 'Próximas evoluções' : 'Ver evoluções', () => abrirProximas()));
      const herdados = PD.ataques(pet.id, pet.herdados).filter((a) => a.de).map((a) => a.nome);
      partes.push(el('h3', {}, 'Quem é'), fatos([
        ['Forma', PD.nomeDaForma(pet)], ...(pet.mutacao ? [['Mutação', PD.ELEMENTOS[pet.mutacao].nome]] : []), ['Elemento', PD.ELEMENTOS[c.elemento].nome], ['Tipo', PD.TIPOS[c.tipo].nome], ['Variante', PD.VARIANTES[pet.variante].nome],
        ...(pet.cor ? [['Cor', 'mistura dos pais']] : []), ...(pet.pais ? [['Veio de', pet.pais.join(' e ')]] : []), ...(herdados.length ? [['Golpes a mais', herdados.join(', ')]] : []),
        ['Geração', pet.geracao], ['Idade', duracao((Date.now() - pet.nascidoEm) / 60000)],
        ['Batalhas', `${pet.totalVitorias} de ${pet.totalBatalhas} vencidas`], ['Treinos', pet.treinos],
        ...(pet.heranca ? [['Herança', `poder +${pet.heranca}`]] : []),
      ]));
      partes.push(opcao('Mudar o nome', () => batizar(`Como ${nome()} vai se chamar?`)), opcao('Despedir-se e receber um ovo', confirmarOvo));
    }
    abrir(nome(), [...partes, fechar('Fechar')]);
  }
  // Botões com a casca de cada elemento, e os ovos especiais do Ninho quando "especiais". "nota" escreve embaixo.
  const cascas = (aoEscolher, nota, especiais = true) => el('div', { className: 'cascas' }, ...[...PD.ELEMENTOS_DE_OVO, ...(especiais ? Object.keys(pet.ninho).filter((o) => !PD.OVOS[o].elemento) : [])].map((ovo) => {
    const b = el('button', { type: 'button', className: 'opcao casca', onclick: () => aoEscolher(ovo) }, retrato('ovo', true, ovo), el('b', {}, PD.OVOS[ovo].elemento ? PD.ELEMENTOS[ovo].nome : PD.OVOS[ovo].nome), ...(nota ? [el('small', {}, nota(ovo))] : []));
    return b;
  }));
  // O primeiro ovo, ou um que ainda não tem elemento.
  function abrirEscolha(recado) {
    abrir('Qual é o elemento do seu ovo?', [
      p(typeof recado === 'string' ? recado : 'Você escolhe só o elemento. Quem vem dentro é surpresa: um de três iniciais, com a mesma chance.'),
      cascas((ovo) => {
        const r = PD.escolherOvo(pet, ovo, Date.now());
        if (!r.ok) return abrirEscolha(r.msg);
        pet = r.pet;
        fila = [];
        $('janela').close();
        agir(r);
        falar('Toque no ovo para mantê-lo quentinho: em uns 5 minutos ele choca.', 7000);
      }, (ovo) => (PD.OVOS[ovo].elemento ? `vence ${PD.ELEMENTOS[PD.ELEMENTOS[ovo].vence].nome}` : '')),
      ...(PD.aparelho.temGoogle && !PD.nuvem.conta() ? [opcao('Já tenho uma conta', entrarGoogle)] : [])], 'escolha-ovo');
  }
  function confirmarOvo() {
    const quem = nome(), heranca = PD.herancaDe(pet);
    abrir(`Despedir-se de ${quem}?`, [
      ...(PD.podeAbrirOvo(pet).ok ? [p('Quer ficar com os dois? O time ainda tem lugar para mais um ovo.'), opcao('Trazer mais um ovo, sem despedida', () => abrirOutroOvo())] : []),
      p(`${quem} vai embora de vez e deixa um ovo ${heranca ? `que herda poder +${heranca}` : 'sem herança: ela só vem a partir do estágio Campeão'}. Não dá para desfazer.`),
      p('Moedas, itens, cenários, aliados, Aventura e evoluções descobertas ficam com você. Para se despedir, escolha o elemento do ovo:'),
      cascas((ovo) => { pet = PD.renascer(pet, Date.now(), 'despedida', undefined, ovo); fila = []; salvar(); $('janela').close(); falar(`${quem} deixou um ovo.`); }),
      fechar(`Ficar com ${quem}`),
    ]);
  }

  // ---------- aventura ----------
  const avisar = (r, reabrir) => { agir(r, 'feliz'); reabrir(r.msg); };
  // Faixa da paisagem com o chefe: em silhueta até ser vencido.
  function paisagem(r) {
    const cena = document.createElement('canvas'), c = document.createElement('canvas');
    cena.width = L; cena.height = A; c.width = L; c.height = 62;
    const antes = ctx;
    ctx = cena.getContext('2d');
    fundo(0, r.cenario);
    if (!r.vencida) ctx.filter = 'brightness(0)';
    PD.desenharSprite(ctx, r.chefe.id, 'normal', 92, CHAO - T - 10, r.chefe.variante);
    ctx = antes;
    c.className = 'paisagem';
    c.getContext('2d').drawImage(cena, 0, -40);
    return c;
  }
  const trilha = (r) => el('span', { className: 'trilha', ariaHidden: 'true' }, ...Array.from({ length: r.total + 1 }, (_, i) => el('i', { className: i < r.passo ? 'feito' : r.aberta && i === r.passo ? 'agora' : '' })));
  const situacao = (r) => (!r.aberta ? 'Fechada: vença o chefe da região anterior.' : r.vencida ? 'Vencida. Dá para explorar à vontade.' : r.noChefe ? 'Só falta o chefe!' : `${r.passo} de ${r.total} rivais, depois o chefe.`);

  function abrirAventura(recado) {
    const partes = [];
    if (!pet.opcoes.tutorial.includes('aventura')) {
      pet.opcoes.tutorial.push('aventura');
      salvar(false);
      partes.push(p('Seis regiões, cada uma com cinco rivais, um chefe e um treinador com o próprio time. O chefe entrega um ovo especial e abre o caminho.'),
        p('Baixe a vida de um rival pela metade e tente conversar: se ele confiar em você, vira aliado.'));
    }
    if (typeof recado === 'string') partes.push(p(recado));
    partes.push(p(pet.id === 'ovo' ? 'Espere o ovo chocar e crescer para lutar.' : `Seu poder: ${PD.poderTotal(pet)}. Energia: ${pet.energia} de ${PD.MAX_ENERGIA}, e cada luta gasta 1.`));
    const regioes = Object.keys(PD.REGIOES).map((id) => {
      const r = PD.regiao(pet, id);
      const b = el('button', { type: 'button', className: r.aberta ? 'regiao' : 'regiao fechada', disabled: !r.aberta, onclick: () => { som('toque'); abrirRegiao(id); } }, paisagem(r),
        el('span', {}, el('b', {}, r.nome), trilha(r), el('small', {}, situacao(r))));
      return b;
    });
    const atual = Object.keys(PD.REGIOES).find((id) => !PD.regiao(pet, id).vencida);
    const soma = (o) => Object.values(o).reduce((a, n) => a + n, 0);
    partes.push(el('div', { className: 'linha' }, opcao(`Aliados (${Object.keys(pet.aliados).length})`, () => abrirAliados()), opcao(`Ninho (${soma(pet.ninho)})`, () => abrirNinho())),
      ...(atual && pet.id !== 'ovo' ? [opcao(`Continuar: ${PD.REGIOES[atual].nome}`, () => abrirRegiao(atual))] : []),
      opcao('Luta livre', () => lutar(() => PD.novaBatalha(pet), abrirAventura)),
      el('div', { className: 'regioes' }, ...regioes), fechar('Fechar'));
    abrir('Aventura', partes, 'aventura');
  }

  function abrirRegiao(id, recado) {
    const r = PD.regiao(pet, id), v = PD.proximoRival(pet, id), c = PD.CRIATURAS[v.id], A5 = PD.AVENTURA, pct = (n) => `${Math.round(n * 100)}%`;
    const ir = (explorar) => () => lutar(() => PD.novaAventura(pet, id, explorar), (msg) => abrirRegiao(id, msg));
    const partes = [paisagem(r), el('p', {}, situacao(r))];
    if (typeof recado === 'string') partes.push(p(recado));
    if (r.vencida) partes.push(p(`Rivais de poder ${r.poder[0]} a ${r.poder[1]}. O seu é ${PD.poderTotal(pet)}.`), opcao('Explorar', ir(true)), opcao(`Desafiar ${c.nome} de novo (poder ${v.poder})`, ir(false)));
    else {
      partes.push(el('h3', {}, v.chefe ? 'O chefe' : `Rival ${r.passo + 1} de ${r.total}`),
        el('div', { className: 'detalhe' }, retrato(v.id, true, v.variante), el('div', {}, el('h2', {}, c.nome), p(`${PD.ELEMENTOS[c.elemento].nome} · ${PD.TIPOS[c.tipo].nome}`), p(`Poder ${v.poder}. O seu é ${PD.poderTotal(pet)}.`))),
        ...(v.chefe ? [p('Tem mais vida, e com metade dela enche a carga. Um amuleto e um aliado ajudam muito.')] : []),
        opcao(v.chefe ? 'Enfrentar o chefe' : 'Lutar', ir(false)));
    }
    const tr = PD.treinador(pet, id), ess = PD.ITENS[PD.ESSENCIAS[r.elemento].item].nome;
    partes.push(el('h3', {}, `Treinador: ${tr.nome}`), el('div', { className: 'quem' }, ...tr.time.map((q) => el('div', {}, retrato(q.id, tr.vencido > 0 || pet.dex.includes(q.id), q.mutacao && { mutacao: q.mutacao, base: 'comum' }), el('small', {}, `poder ${q.poder}`)))),
      p(tr.vencido ? `Você já venceu. A revanche vale ${tr.moedas} moedas.` : `Vencer o time inteiro vale ${tr.moedas} moedas e uma ${ess}. O seu time também entra: dá para trocar no meio da luta.`),
      opcao(`Desafiar ${tr.nome}`, () => lutar(() => PD.novoDuelo(pet, id), (msg) => abrirRegiao(id, msg))));
    const moradores = [...r.trilha, ...r.raros];
    partes.push(el('h3', {}, 'Quem mora aqui'), el('div', { className: 'quem' }, ...moradores.map((m) => {
      const raro = r.raros.includes(m), visto = pet.aliados[m] || pet.dex.includes(m) || (!raro && r.trilha.indexOf(m) < r.passo);
      return el('div', {}, retrato(m, visto), el('small', {}, visto ? PD.CRIATURAS[m].nome : '???'), el('small', {}, pet.aliados[m] ? `aliado nv. ${pet.aliados[m]}` : raro ? 'raro' : ''));
    })));
    partes.push(el('h3', {}, 'Prêmios'), el('ul', { className: 'rotas' },
      el('li', {}, el('b', {}, 'Cada rival'), `${r.moedas} moedas e ${pct(A5.ovoTrilha)} de chance de um ${PD.OVOS[r.elemento].nome} e ${pct(PD.MUTACAO.trilha)} de uma ${ess}`),
      el('li', {}, el('b', {}, r.vencida ? 'O chefe, de novo' : 'O chefe'), r.vencida
        ? `${Math.round(r.moedas * A5.moedasRevanche)} moedas, ${pct(A5.ovoRevanche)} de chance de um ${PD.OVOS[r.elemento].nome}, ${pct(PD.MUTACAO.revanche)} de uma ${ess} e ${pct(A5.raroRevanche)} de um Ovo raro`
        : `${r.moedas * A5.moedasChefe} moedas, um ${PD.OVOS[r.elemento].nome}, uma ${ess}${id === Object.keys(PD.REGIOES).at(-1) ? ', um Ovo raro' : ''} e o cenário ${PD.CENARIOS[r.cenario].nome}`)));
    abrir(r.nome, [...partes, opcao('Voltar ao mapa', () => abrirAventura()), fechar('Fechar')], `regiao-${id}`);
  }

  function abrirAliados(recado) {
    const A5 = PD.AVENTURA;
    const itens = Object.entries(pet.aliados).map(([id, nivel]) => {
      const c = PD.CRIATURAS[id], g = PD.golpeAliado(id), vai = pet.aliado === id;
      const b = opcao(vai ? 'Vai junto' : 'Levar', () => avisar(PD.escolherAliado(pet, vai ? '' : id), abrirAliados));
      b.setAttribute('aria-pressed', vai);
      return el('li', {}, retrato(id, true), el('div', {}, el('b', {}, c.nome), el('small', {}, `Nível ${nivel}, ${PD.ELEMENTOS[c.elemento].nome}. ${g.nome}: ${g.efeito ? PD.EFEITOS[g.efeito] : g.desc}`)), b);
    });
    abrir('Aliados', [p(typeof recado === 'string' ? recado : itens.length ? 'Um deles vai junto e ataca uma vez por luta, sem errar, quando você chama.' : 'Ninguém ainda. Na Aventura, baixe a vida de um rival pela metade e converse com ele.'),
      el('ul', { className: 'lista' }, ...itens),
      ...(itens.length ? [p(`Recrutar a mesma espécie de novo sobe o nível, até ${A5.nivelMax}. O golpe usa ${A5.forcaAliado.map((f) => `${f * 100}%`).join(', ')} do poder do seu pet.`)] : []),
      opcao('Voltar ao mapa', () => abrirAventura()), fechar('Fechar')], 'aliados');
  }

  function sorteioDe(ovo) {
    if (ovo === 'familia') return 'Quase sempre nasce da família de um dos pais. As cores e os golpes vêm dos dois.';
    if (ovo === 'raro') return 'Qualquer um dos iniciais, sempre com uma variante de cor.';
    if (ovo === 'comum') return 'Ainda sem elemento. Escolha um antes de ele chocar.';
    const ids = PD.iniciais(ovo), vistos = ids.filter((id) => pet.dex.includes(id)).map((id) => PD.CRIATURAS[id].nome), faltam = ids.length - vistos.length;
    return `Um de ${ids.length} iniciais, com a mesma chance: ${[...vistos, ...(faltam ? [vistos.length ? `mais ${plural(faltam, 'surpresa')}` : 'todos surpresa'] : [])].join(', ')}.`;
  }
  function abrirNinho(recado) {
    const itens = Object.entries(pet.ninho).map(([ovo, n]) => el('li', {}, retrato('ovo', true, ovo), el('div', {}, el('b', {}, `${PD.OVOS[ovo].nome} ×${n}`), el('small', {}, sorteioDe(ovo))),
      opcao('Chocar', () => assumir(PD.chocarOutro(pet, ovo, Date.now()), abrirNinho), { disabled: !PD.podeAbrirOvo(pet).ok })));
    abrir('Ninho', [p(typeof recado === 'string' ? recado : !itens.length ? 'Nenhum ovo guardado. Eles vêm dos chefes e, com sorte, dos rivais da Aventura.'
      : PD.podeAbrirOvo(pet).ok ? 'Os ovos daqui não custam moedas. Toque em Chocar para trazer um para a casa.' : `O time já tem ${PD.EQUIPE.vagas} pets. Os ovos esperam aqui.`),
      el('ul', { className: 'lista' }, ...itens), opcao('Voltar ao mapa', () => abrirAventura()), fechar('Fechar')], 'ninho');
  }

  // ---------- time ----------
  const elementoDe = (q) => PD.ELEMENTOS[PD.CRIATURAS[q.id].elemento].nome;
  const resumo = (q) => (q.id === 'ovo' ? (q.ovo === 'familia' ? `Filhote de ${q.pais.join(' e ')}` : PD.OVOS[q.ovo].nome) : `${PD.ESTAGIOS[PD.CRIATURAS[q.id].estagio].nome} de ${elementoDe(q)}, poder ${PD.poderTotal(q)}`);
  const daqui = (t) => duracao((t - Date.now()) / 60000);
  const viagemDe = (g) => (PD.jaVoltou(g, Date.now()) ? 'Voltou da expedição!' : `Em ${PD.REGIOES[g.viagem.regiao].nome}, volta em ${daqui(g.viagem.volta)}`);
  // Botão com o motivo embaixo quando não dá.
  function acao(titulo, pode, texto, onclick) {
    const b = opcao('', () => { som('toque'); onclick(); }, { className: 'opcao dupla', disabled: !pode.ok });
    b.append(el('b', {}, titulo), el('small', {}, pode.ok ? texto : pode.msg));
    return b;
  }
  // Mostra o resultado de uma regra que mudou quem está selecionado.
  function assumir(r, reabrir) {
    if (!r.ok) { agir(r); return reabrir(r.msg); }
    pet = r.pet ?? pet;
    $('janela').close();
    agir(r);
    PD.sincronizar();
  }

  function abrirEquipe(recado) {
    const partes = [], agora = Date.now();
    if (!pet.opcoes.tutorial.includes('equipe')) {
      pet.opcoes.tutorial.push('equipe');
      salvar(false);
      partes.push(p(`Você pode cuidar de até ${PD.EQUIPE.vagas} pets ao mesmo tempo. Todos sentem fome, crescem e evoluem juntos, e lutam como um time.`),
        p('Toque em um deles na tela para cuidar dele. Daqui saem também expedições, filhotes e fusões.'));
    }
    if (typeof recado === 'string') partes.push(p(recado));
    const item = (q, texto, botao) => el('li', {}, retrato(q.id, true, PD.tinta(q)), el('div', {}, el('b', {}, PD.nomeDe(q)), el('small', {}, resumo(q)), ...(texto ? [el('small', {}, texto)] : [])), botao);
    const todos = [[pet, -1], ...pet.equipe.map((g, i) => [g, i])].sort(([a], [b]) => a.lugar - b.lugar);
    partes.push(el('ul', { className: 'lista' }, ...todos.map(([q, i]) => (i < 0 ? item(q, 'Selecionado agora', opcao('Ficha', abrirFicha))
      : item(q, q.viagem ? viagemDe(q) : PD.queixa(q), PD.jaVoltou(q, agora) ? opcao('Receber', () => receberViagem(i)) : opcao('Ver', () => abrirMembro(i), { ariaLabel: `Ver ${PD.nomeDe(q)}` }))))));
    partes.push(acao('Trazer mais um ovo', PD.podeAbrirOvo(pet), `Cabem mais ${PD.EQUIPE.vagas - todos.length}.`, () => abrirOutroOvo()), fechar('Fechar'));
    abrir(`Time: ${todos.length} de ${PD.EQUIPE.vagas}`, partes, 'equipe');
  }
  function abrirOutroOvo(recado) {
    const pode = PD.podeAbrirOvo(pet);
    if (!pode.ok) return agir(pode);
    abrir('Mais um ovo', [
      p(typeof recado === 'string' ? recado : `Escolha o elemento. Vem um de três iniciais, em uma família nova, sem herança. Você tem ${pet.moedas} moedas.`),
      cascas((ovo) => assumir(PD.chocarOutro(pet, ovo, Date.now()), abrirOutroOvo), (ovo) => (pet.ninho[ovo] ? `grátis, do Ninho (${pet.ninho[ovo]})` : `${PD.PRECO_OVO} moedas`)),
      p('Os ovos do Ninho vêm dos chefes e dos rivais da Aventura.'),
      fechar('Agora não')], 'outro-ovo');
  }
  function receberViagem(i) {
    const r = PD.recolher(pet, i, Date.now());
    agir(r, 'moeda');
    const g = pet.equipe[i];
    if (!r.ok) return abrirEquipe(r.msg);
    abrir('De volta!', [el('div', { className: 'detalhe' }, retrato(g.id, true, PD.tinta(g)), p(r.msg)),
      acao('Mandar de novo', PD.podeViajar(pet, g), 'Escolher destino e duração.', () => abrirViagem(i)), opcao('Voltar ao time', () => abrirEquipe()), fechar('Fechar')], 'viagem');
  }

  function abrirMembro(i, recado) {
    const g = pet.equipe[i], agora = Date.now(), quem = PD.nomeDe(g), ovo = g.id === 'ovo', eu = nome(), partes = [];
    partes.push(el('div', { className: 'detalhe' }, retrato(g.id, true, PD.tinta(g)), el('div', {}, el('h2', {}, quem), p(resumo(g)))));
    if (typeof recado === 'string') partes.push(p(recado));
    if (g.viagem) {
      partes.push(p(viagemDe(g)), opcao('Chamar de volta sem prêmio', () => { const r = PD.chamarDeVolta(pet, i); agir(r); abrirMembro(i, r.msg); }));
    } else {
      partes.push(el('div', { className: 'grade' },
        acao(ovo ? 'Cuidar deste ovo' : `Cuidar de ${quem}`, { ok: true }, 'Vira o selecionado na tela.', () => { $('janela').close(); selecionar(i); }),
        ...(ovo ? [] : [
          acao('Mandar em expedição', PD.podeViajar(pet, g), 'Ele sai sozinho e volta com moedas e itens.', () => abrirViagem(i)),
          ...(pet.id === 'ovo' ? [] : [
            acao(`Ter um filhote com ${eu}`, PD.podeTerFilhote(pet, g, agora), 'Um ovo com as cores e os golpes dos dois.', () => abrirFilhote(i)),
            acao(`Fundir com ${eu}`, PD.podeFundir(pet, g), 'Os dois viram uma forma exclusiva.', () => abrirFusao(i)),
          ]),
        ])));
    }
    partes.push(opcao('Voltar ao time', () => abrirEquipe()), fechar('Fechar'));
    abrir('Time', partes, `membro-${i}`);
  }

  // Conta de somar com retratos: um + outro = resultado.
  function somaDe(g, id, visto, cor, texto) {
    const com = (r, t) => el('div', { className: 'grade' }, r, el('small', {}, t));
    return el('div', { className: 'par' }, com(retrato(pet.id, true, PD.tinta(pet)), nome()), '+', com(retrato(g.id, true, PD.tinta(g)), PD.nomeDe(g)), '=', com(retrato(id, visto, cor), texto));
  }
  function abrirFilhote(i) {
    const g = pet.equipe[i], heranca = PD.herancaDoFilhote(pet, g);
    abrir('Ter um filhote', [somaDe(g, 'ovo', true, PD.misturarCores(pet, g), 'Ovo'),
      p('O filhote mistura as cores dos dois e aprende um golpe de cada um. Os pais continuam com você.'),
      p(`Geração ${Math.max(pet.geracao, g.geracao) + 1}, ${heranca ? `com herança de poder +${heranca}` : 'sem herança'}. Depois os pais descansam ${duracao(PD.EQUIPE.descansoFilhote * 60 / pet.velocidade)} antes de ter outro.`),
      opcao('Ter o filhote', () => {
        const r = PD.terFilhote(pet, i, Date.now());
        agir(r, 'evoluir');
        if (!r.ok) return abrirMembro(i, r.msg);
        abrirEquipe(`${r.msg} Ele já está na casa: aqueça para chocar mais depressa.`);
      }), opcao('Agora não', () => abrirMembro(i))], 'filhote');
  }
  function abrirFusao(i) {
    const g = pet.equipe[i], id = PD.formaDaFusao(pet, g), visto = pet.dex.includes(id), poder = PD.CRIATURAS[id].base + PD.poderDaFusao(pet, g) + Math.max(pet.heranca, g.heranca);
    abrir('Fundir os dois?', [somaDe(g, id, visto, undefined, visto ? PD.CRIATURAS[id].nome : '???'),
      p(`${nome()} e ${PD.nomeDe(g)} viram um só, de ${PD.ELEMENTOS[PD.CRIATURAS[id].elemento].nome}, com poder ${poder} e os golpes próprios dos dois.`),
      p('Os dois deixam de existir separados e não dá para desfazer. A lembrança deles fica no Memorial.'),
      opcao('Fundir de vez', () => {
        const de = pet.id, r = PD.fundir(pet, i, Date.now());
        if (!r.ok) { agir(r); return abrirMembro(i, r.msg); }
        assumir(r);
        fila.push({ tipo: 'evoluiu', de, para: pet.id, fusao: true });
        proximaEvolucao();
      }), opcao('Agora não', () => abrirMembro(i))], 'fusao');
  }

  let duracaoEscolhida = 'curta';
  function abrirViagem(i, recado) {
    const g = pet.equipe[i], d = PD.EXPEDICOES[duracaoEscolhida], pct = (n) => `${Math.round(n * 100)}%`, ritmo = pet.velocidade;
    const tempo = (id) => duracao(PD.EXPEDICOES[id].horas * 60 / ritmo);
    abrir(`Expedição de ${PD.nomeDe(g)}`, [
      ...(typeof recado === 'string' ? [p(recado)] : []),
      escolha(Object.entries(PD.EXPEDICOES).map(([id, e]) => [id, tempo(id)]), duracaoEscolhida, (v) => { duracaoEscolhida = v; abrirViagem(i); }),
      p(`Traz moedas, ${d.itens < 1 ? `${pct(d.itens)} de chance de um item` : plural(d.itens, 'item').replace('items', 'itens')} e ${pct(d.ovo)} de chance de um ovo do elemento da região. Até ${PD.EQUIPE.viagens} pets viajam ao mesmo tempo.`),
      el('div', { className: 'grade' }, ...Object.keys(PD.REGIOES).filter((id) => PD.regiao(pet, id).aberta).map((id) => acao(PD.REGIOES[id].nome, PD.podeIrPara(pet, g, id),
        `${PD.moedasDaViagem(g, id, duracaoEscolhida)} moedas${PD.temBonus(g, id) ? ', com vantagem de elemento' : ''}`, () => {
          const r = PD.enviar(pet, i, id, duracaoEscolhida, Date.now());
          agir(r);
          if (r.ok) { PD.sincronizar(); abrirEquipe(r.msg); } else abrirViagem(i, r.msg);
        }))),
      p('Vencer um chefe na Aventura abre outro destino.'),
      opcao('Voltar', () => abrirMembro(i)), fechar('Fechar')], 'expedicao');
  }

  // ---------- guia ----------
  const BT = PD.BATALHA;
  function abrirGuia() {
    const R = PD.REGRAS, E = PD.ESTAGIOS, AV = PD.AVENTURA, EQ = PD.EQUIPE, AM = PD.AMIZADE, d = duracao, pct = (n) => `${Math.round(n * 100)}%`;
    const tempo = (id) => (E[id].dura === Infinity ? 'forma final' : d(E[id].dura));
    const cadeia = (tab, ids) => ids.map((id) => `${tab[id].nome} vence ${tab[tab[id].vence].nome}`).join(', ');
    const topico = (titulo, ...linhas) => el('details', { name: 'guia' }, el('summary', {}, titulo), el('ul', {}, ...linhas.map((l) => el('li', {}, l))));
    const partes = [
      p('Tempos no ritmo Clássico. No Rápido tudo corre 12 vezes mais, menos o prazo da doença.'),
      topico('O ovo',
        `Choca em ${d(E.ovo.dura / 2)} se ficar quentinho, ou em ${d(E.ovo.dura)} se esfriar.`,
        `Cada toque dá 1 de calor, até ${R.calorMax}. Ele perde 1 por minuto.`,
        'Você escolhe o elemento, e o bebê é surpresa: um de três iniciais, com a mesma chance. O calor só apressa o ovo.',
        `Para ter mais um pet, toque num + do chão ou abra Time. Um ovo de qualquer elemento custa ${PD.PRECO_OVO} moedas; os do Ninho, ganhos na Aventura, são grátis.`,
        'O Ovo raro traz qualquer inicial, sempre com uma cor diferente.',
        'O ovo não morre, então pode esperar.'),
      topico('Cuidados do dia a dia',
        'Carne enche a fome, doce ou vitória enche o ânimo.',
        `Barra zerada por ${R.tolerancia} minutos conta como descuido e tira amizade. Doença sem remédio por 1 h também. Descuido não muda mais a evolução.`,
        `A energia volta 1 a cada ${R.energia} minutos, até ${PD.MAX_ENERGIA}. Treinar e batalhar gastam 1 cada.`,
        'Das 22h às 7h ele dorme: a fome para e a energia continua voltando. Acordar custa ânimo.'),
      topico('Sugestões, achados e missões',
        'A barra abaixo do pet diz o que vale a pena fazer agora. Toque nela para ir direto, ou na seta para ver outra ideia.',
        `Acordado e com saúde, ele acha algo no chão a cada ${PD.NO_CHAO.minutos} minutos, mesmo com o jogo fechado. Até ${PD.NO_CHAO.max} esperam por você: quase sempre moedas, às vezes um item.`,
        `São três missões por dia, de ${PD.PREMIO_MISSAO} moedas cada. Cumprir as três rende mais ${PD.PREMIO_TRES.moedas} moedas e uma ${PD.ITENS[PD.PREMIO_TRES.item].nome}. Dá para trocar uma por dia.`),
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
        'Na Ficha, toque em Despedir-se e receber um ovo. Você escolhe o elemento, e só a despedida deixa herança.', 'Se ele partir por doença ou abandono, fica um ovo do mesmo elemento.',
        `Herança para o novo ovo: Campeão +${E.campeao.heranca}, Supremo +${E.supremo.heranca}, Lendário +${E.lendario.heranca}, Fusão +${E.fusao.heranca}, mais 1 a cada 20 de poder treinado. O total vai até ${R.herancaMax}.`,
        'Moedas, itens, cenários, aliados, ovos do Ninho, o resto do time e evoluções descobertas continuam seus.',
        `Para ter outro sem se despedir, traga mais um ovo: cabem ${EQ.vagas}.`),
      topico('Evoluções',
        `Idade mínima: Bebê ${tempo('bebe')}, Novato ${tempo('novato')}, Campeão ${tempo('campeao')}, Supremo ${tempo('supremo')}. Lendário é a forma final, fora a fusão.`,
        `São ${Object.keys(PD.LINHAS).length} famílias, três por elemento. Bebê e Novato só precisam de tempo.`,
        'Quando o Novato cresce, o atributo mais treinado escolhe o caminho. O esqueleto vira espadachim de duas espadas com Força, cavaleiro de escudo com Defesa ou mago de cajado com Mente. No empate vale o primeiro caminho, ou o do seu objetivo.',
        'Para virar Supremo e depois Lendário, ele pede vitórias, o atributo do caminho e amizade. Sem cumprir, ele espera.',
        'Supremos ganham uma aura na cor do elemento, e a dos Lendários é maior.',
        'Em Evoluções, toque em Quero esta forma para marcar um objetivo. Só ele passa a valer, e o pet espera, mesmo com idade, até cumprir tudo. Dá para tirar quando quiser.',
        'As vitórias recomeçam do zero a cada estágio. Atributos e amizade continuam com ele.',
        'Evoluções mostra o que falta para cada próxima forma e, no mapa, todas as outras.',
        `Formas raras começam com os requisitos em segredo. A cada ${PD.PISTA} vitórias ou treinos perfeitos você descobre um, e ele fica descoberto para os próximos pets.`),
      topico('Essências e mutações',
        'Uma essência de outro elemento muda o corpo do pet: as cores, os enfeites e o nome. Um lobo de Fogo com Essência do Abismo vira um lobo das Chamas Negras.',
        ...Object.entries(PD.ESSENCIAS).map(([e, x]) => `${PD.ITENS[x.item].nome}: mutação de ${PD.ELEMENTOS[e].nome}, com o golpe ${PD.CRIATURAS[x.golpe].golpe}.`),
        'Vale de Novato em diante, continua quando ele evolui e só outra essência troca. O elemento dele, nas vantagens, segue o mesmo.',
        `Cada pet guarda até dois golpes a mais, entre herdados e de mutação. O chefe e o treinador de cada região dão a essência dela na primeira vitória. Depois, ${pct(PD.MUTACAO.revanche)} de chance na revanche do chefe e ${pct(PD.MUTACAO.trilha)} nos rivais. A Loja também vende.`),
      topico('Treinos e atributos',
        ...Object.values(PD.ATRIBUTOS).map((a) => `${a.nome}, ${a.treino}: ${a.como.toLowerCase()}`),
        'São três rodadas, e cada acerto vale 1 ponto. A soma dos quatro atributos é o poder treinado. Vencer uma batalha dá mais 1 ao atributo mais baixo.',
        `O poder treinado tem limite por estágio: ${['novato', 'campeao', 'supremo', 'lendario', 'fusao'].map((id) => `${E[id].nome} ${E[id].tetoPoder}`).join(', ')}.`,
        'No limite, treinar troca pontos: sobe um atributo e tira do maior dos outros. Assim dá para corrigir o caminho.'),
      topico('Amizade',
        `Vai de 0 a ${AM.max} e não recomeça quando ele evolui: ${AM.niveis.join(', ')}.`,
        `Carinho, tocando nele, vale ${AM.carinho}. Contam ${AM.mimos} seguidos, e volta um a cada ${AM.minMimo} minutos.`,
        `Também sobe com carne na hora da fome (+${AM.comida}), limpeza (+${AM.limpar}), remédio (+${AM.remedio}), vitória (+${AM.vitoria}), treino perfeito (+${AM.treinoPerfeito}) e bola (+${AM.bola}).`,
        `Cada descuido tira ${AM.descuido}, e acordá-lo tira ${AM.acordar}.`),
      topico('Batalha e ataques',
        `A luta é em tempo real e dura até ${BT.dura} segundos. Se o tempo acabar, vence quem tiver a maior parte da vida.`,
        'Arraste o círculo para andar. Tocar num golpe mira no rival; segurar, arrastar e soltar escolhe a direção.',
        ...PD.ataques('solarion').map((a, i) => `${['Investida', 'Golpe próprio', 'Técnica do elemento', 'Golpe final'][i]}${['', '', ', a partir de Campeão', ', a partir de Supremo'][i]}: ${['avança e bate de perto, sem elemento', 'voa do jeito do elemento', 'marca o chão e estoura logo depois, com um efeito do elemento', 'demora a sair, prende no lugar e atravessa a arena'][i]}. Volta em ${String(a.recarga).replace('.', ',')} s.`),
        'O vermelho no chão mostra onde o rival vai acertar.',
        `Golpe próprio de cada elemento: ${Object.entries(PD.TIROS).filter(([e]) => e !== 'neutro').map(([e, t]) => `${PD.ELEMENTOS[e].nome} ${t.como}`).join('; ')}.`,
        `Cada tipo de rival luta de um jeito: ${Object.entries(PD.ESTILOS).map(([t, e]) => `${PD.TIPOS[t].nome} ${e.como}`).join('; ')}.`,
        'Depois de levar um golpe, o rival fica mais atento. Espere a hora em vez de apertar tudo.',
        `Esquiva: por um instante nada acerta, e volta em ${String(BT.esquiva.recarga).replace('.', ',')} s. Se um golpe passar por você nessa hora, o seu próximo sai ${BT.contra * 100}% mais forte.`,
        'O atributo mais treinado aparece na luta: Força nos golpes comuns, Mente na técnica e no golpe final, Defesa no dano que ele leva e Agilidade no passo e na esquiva.',
        ...Object.values(PD.ELEMENTOS).filter((e) => e.tecnica).map((e) => `${e.nome}, ${e.tecnica}: ${PD.EFEITOS[e.efeito]}`)),
      topico('Mini games',
        'Ficam em Jogos e não gastam energia: dá para jogar quando quiser, até com ele dormindo ou ainda no ovo.',
        `Medalha rende moedas: ${PD.ARCADE.moedas.map((n, i) => `${PD.MEDALHAS[i + 1].toLowerCase()} ${n}`).join(', ')}, até ${PD.ARCADE.limite} por dia. Rende também 1 de ânimo e, nas ${PD.ARCADE.amizade} primeiras do dia, 1 de amizade.`,
        `Todo dia um deles é o jogo do dia: ${PD.MEDALHAS[PD.ARCADE.minPremio].toLowerCase()} ou melhor nele rende uma ${PD.ITENS[PD.ARCADE.premio].nome}, que devolve energia.`,
        ...Object.values(PD.JOGOS).map((j) => `${j.nome}: bronze, prata e ouro ${j.menor ? 'com até' : 'a partir de'} ${j.unidade === 'nível' ? `nível ${j.medalhas.join(', ')}` : `${j.medalhas.join(', ')} ${j.unidade}s`}.`),
        'Doente ou de repouso, ele só pode os jogos parados. O tempo espera enquanto você joga e é compensado depois.'),
      topico('Aventura',
        `São ${Object.keys(PD.REGIOES).length} regiões. Em cada uma, vença os rivais da trilha e depois o chefe para abrir a próxima. Perder não faz voltar atrás.`,
        'O avanço, os aliados e os ovos são seus: continuam quando o pet dá lugar a outro.',
        ...Object.values(PD.REGIOES).map((r) => `${r.nome}: rivais de poder ${r.poder[0]} a ${r.poder[1]}, chefe de poder ${r.chefe.poder}.`),
        `O chefe tem ${Math.round((AV.vidaChefe - 1) * 100)}% mais vida e, ao cair para metade dela, se enfurece e ataca mais depressa.`,
        `Rival com menos de ${AV.facil * 100}% do seu poder não conta como vitória para evoluir.`,
        'Região vencida pode ser explorada à vontade, e só assim aparecem os moradores raros.',
        `Cada região tem um treinador, com um time de ${Math.min(...Object.values(PD.TREINADORES).map((x) => x.time.length))} ou ${Math.max(...Object.values(PD.TREINADORES).map((x) => x.time.length))} pets que entram um de cada vez. Contra ele a luta dura mais ${BT.duraPorPet} segundos por pet.`,
        'A Luta livre é contra um selvagem do mesmo estágio do seu pet.'),
      topico('Recrutar e aliados',
        `Na Aventura, um rival com ${AV.escuta * 100}% da vida ou menos aceita conversa. Chefes não. Com ${AV.confianca} de confiança ele vira aliado.`,
        'O que ele diz mostra o humor: vaidoso quer elogio, assustado quer calma, entediado quer brincar, valentão quer desafio.',
        `A luta para enquanto vocês conversam. Resposta certa rende 1 de confiança. Errada tira 1 e ele ataca na hora. No ${AV.paciencia}º erro ele encerra a conversa.`,
        `Entre uma conversa e outra passam ${AV.folego} segundos de luta: esquive sem bater para não derrubá-lo.`,
        `Presente rende 1, e o preferido rende 2: ${Object.values(PD.TIPOS).map((t) => `${t.nome} prefere ${PD.ITENS[t.presente].nome.toLowerCase()}`).join(', ')}.`,
        'Recrutar abre caminho na trilha como uma vitória, mas não rende moedas nem conta para evoluir.',
        `Um aliado por vez vai junto e ataca uma vez por luta, sem errar, quando você chama. Bate com ${AV.forcaAliado.map((f) => `${f * 100}%`).join(', ')} do poder do seu pet, nos níveis 1, 2 e 3.`),
      topico('Time',
        `Cabem ${EQ.vagas} pets, todos vivos ao mesmo tempo: sentem fome, sujam, dormem, crescem e evoluem juntos.`,
        'Toque em um deles na tela para selecionar. As barras, os botões e as sugestões são sempre do selecionado, marcado com um círculo amarelo.',
        'As regras de doença e abandono valem para cada um. Abrir o jogo zera a contagem de abandono de todos.',
        'Só o selecionado acha coisas no chão.'),
      topico('Trocar na luta',
        'A luta é um contra um, mas todo o time pode entrar. Toque em Trocar e escolha quem vai: a luta espera.',
        `Cada pet que entra gasta 1 de energia. Quem sai fica com a vida que tinha. Entre uma troca e outra passam ${BT.esperaTroca} segundos.`,
        'Se o seu cair, outro pode entrar. Você só perde quando ninguém mais puder lutar.',
        'Doente, de repouso, com fome zerada, sem energia, bebê ou em expedição não entra.',
        'Na vitória, todos os que lutaram ganham a vitória, amizade e poder. Na luta online vai só o selecionado.'),
      topico('Expedições',
        `Os pets do time, a partir de Novato, podem sair sozinhos, menos o selecionado. Enquanto viajam, o tempo deles para. Até ${EQ.viagens} ao mesmo tempo.`,
        ...Object.values(PD.EXPEDICOES).map((e) => `${d(e.horas * 60)}: moedas da região vezes ${e.moedas}, ${e.itens < 1 ? `${pct(e.itens)} de chance de um item` : `${e.itens} ${e.itens > 1 ? 'itens' : 'item'}`} e ${pct(e.ovo)} de chance de um ovo do elemento dela.`),
        'O destino precisa estar aberto na Aventura, e o pet, ter o poder do primeiro rival de lá.',
        `Elemento que vence o da região rende ${pct(EQ.bonusElemento - 1)} a mais de moedas. Ninguém se machuca.`),
      topico('Filhotes',
        'O selecionado e outro do time, os dois Campeões ou mais, podem ter um ovo. Os pais continuam.',
        'As cores do filhote são a mistura das dos pais. Quem não tem cor rara passa a do elemento.',
        `Ele aprende um golpe de cada um. Um pai que já herdou golpes pode passar um deles, com ${pct(EQ.passaHerdado)} de chance.`,
        `${pct(EQ.puxaBebe * 2)} das vezes nasce o inicial da família de um dos pais. Se houver variante rara, ela passa com ${pct(EQ.passaVariante)} de chance.`,
        `Herda metade da média do que os dois deixariam. Os pais descansam ${EQ.descansoFilhote} h antes de ter outro.`),
      topico('Fusão',
        'Dois pets Supremos ou Lendários de elementos diferentes viram uma forma exclusiva, que não existe de outro jeito. Não dá para desfazer.',
        ...Object.entries(PD.FUSOES).map(([id, pares]) => `${conhecido(id)}: ${pares.map((par) => par.map((x) => PD.ELEMENTOS[x].nome).join(' + ')).join(', ou ')}.`),
        'O poder treinado é o do mais forte mais um terço do outro, dividido como os atributos dos dois somados. Fica a maior amizade, a maior herança, a variante mais rara e o golpe próprio de cada um.'),
      topico('Online e amigos',
        'Precisa da conta e de um apelido. O e-mail e o nome do Google nunca aparecem para os outros.',
        `Adicione amigos pelo código de cada um. Cabem ${PD.ONLINE.amigos}.`,
        'Você luta com o pet do seu amigo como ele está na nuvem, então os dois não precisam jogar na mesma hora. O pet dele não perde nada.',
        `Vencer rende ${PD.ONLINE.premioAmigo} moedas e 1 vitória no ranking, só na primeira vez do dia contra cada amigo. Perder custa ânimo, mas nunca adoece.`,
        `Aliados e amuletos ficam de fora. O jogo comanda o pet do seu amigo.`,
        `O servidor refaz as contas de cada luta para conferir. Quem fecha o jogo no meio perde.`),
      topico('Torneio semanal',
        `Vai de segunda a domingo, com ${PD.TORNEIO.lutasDia} lutas por dia. Vitória vale ${PD.TORNEIO.vitoria} pontos e derrota ${PD.TORNEIO.derrota}.`,
        'O rival é o pet de outro jogador, do mesmo estágio e com poder parecido. Se não houver, vem um selvagem, mais forte a cada vitória da semana.',
        ...Object.values(PD.TORNEIO.ranques).map((r) => `${r.nome}: a partir de ${plural(r.pontos, 'ponto')}, ${r.moedas} moedas${r.ovo ? ` e um ${PD.OVOS[r.ovo].nome}` : ''}.`),
        `Com ${PD.TORNEIO.minPodio} pessoas ou mais, os três primeiros ganham ainda ${PD.TORNEIO.podio.join(', ')} moedas. Todo ranque dá um troféu.`),
      topico('Trocas e presentes',
        'Dá para trocar pets do time, menos o selecionado, ovos do Ninho e itens da Mochila com os amigos.',
        'Quem propõe entrega algo, o amigo responde com outra coisa e quem propôs aceita ou recusa. Presente não pede nada de volta.',
        `O que foi oferecido sai do seu jogo e volta se a troca não acontecer. Até ${PD.ONLINE.trocas} ofertas em aberto por vez.`,
        'O pet recebido conta como forma descoberta. As vitórias e os treinos dele não contam nas suas conquistas.'),
      topico('Passos',
        `No app Android, cada ${PD.PASSOS.porEnergia} passos seus viram 1 de energia. A reserva guarda até ${milhar(PD.PASSOS.porEnergia * PD.PASSOS.guarda)} passos.`,
        'Quem conta é o celular, mesmo com o jogo fechado. Abra o jogo pelo menos uma vez por semana para não perder passos.'),
      topico('Ovos especiais',
        ...Object.entries(PD.OVOS).map(([id, o]) => `${o.nome}: ${sorteioDe(id)}`),
        'O comum é o que todo pet deixa. O de elemento vem do chefe da região e, com sorte, dos rivais. O raro vem do último chefe e, às vezes, de uma revanche com qualquer chefe.',
        'Ficam no Ninho até você começar outro ovo, na Ficha. Um ovo comum que está chocando também pode ser trocado.'),
      topico('Elementos e tipos',
        `${cadeia(PD.ELEMENTOS, ['fogo', 'planta', 'raio', 'agua'])}. Luz e Sombra se ferem mais, uma à outra.`,
        `${cadeia(PD.TIPOS, ['guardiao', 'glitch', 'fera'])}.`,
        'Vantagem de elemento bate 25% mais forte, de tipo 15%. As duas se somam.'),
      topico('Variantes',
        'Alguns ovos já nascem com cores raras, que ficam por toda a vida. A cada geração a chance aumenta.',
        ...Object.values(PD.VARIANTES).filter((v) => v.chance).map((v) => `${v.nome} (${Math.round(v.chance * 100)}%): ${v.efeito}`),
        'O Prisma, na Loja, muda a variante.'),
      topico('Moedas e prêmios', 'Vêm de vitórias, das três missões do dia, dos mini games, de treinos perfeitos, do presente do dia e das conquistas. Na Loja viram itens e cenários.',
        'O presente fica em Missões, um por dia, e melhora a cada um até o sétimo. Faltar um dia não perde o lugar.'),
      topico('Apagar tudo e recomeçar', 'Em Ajustes, Apagar progresso limpa o jogo deste celular e o salvo na sua conta, e você escolhe o primeiro ovo de novo. Não dá para desfazer.',
        'A conta, os amigos, os pontos e os troféus do modo online continuam.'),
      topico('Conta e nuvem', 'A conta é opcional e fica em Ajustes. Com ela, o jogo é salvo na nuvem enquanto você joga e ao sair.',
        'Em outro celular, entre com a mesma conta para continuar com o mesmo pet. Se os dois tiverem jogos diferentes, você escolhe qual fica.'),
    ];
    abrir('Guia', [...partes, fechar('Fechar')], 'guia');
  }

  const opcao = (texto, onclick, props) => el('button', { type: 'button', className: 'opcao', onclick, ...props }, texto);
  const ESCUROS = { fogo: '#c2301c', agua: '#1c6fc0', planta: '#2f7d2c', raio: '#b87c00', luz: '#d9a83a', sombra: '#4b1d86' };
  const figurinha = (id) => { const e = PD.ITENS[id]?.essencia, c = e ? icone('gema', { c: PD.ELEMENTOS[e].cor, d: ESCUROS[e] }) : icone(id); c.className = 'icone'; return c; };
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
      nuvemParada = false; social = null;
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
      opcao('Sair', async () => { await subir(true); await PD.nuvem.sair(); nuvemParada = false; social = null; abrirConta(); }), fechar('Continuar na conta')], 'conta');
  }
  function confirmarExclusao() {
    abrir('Excluir a conta?', [p('A conta, o jogo salvo na nuvem e o seu perfil online, com amigos e troféus, são apagados de vez. O pet que está neste celular continua aqui.'),
      ...(social?.trocas?.some((t) => t.minha || t.volta) ? [p('Você tem trocas em aberto. Cancele antes, em Online, para receber de volta o que ofereceu.')] : []),
      opcao('Excluir de vez', async () => {
        try { await PD.nuvem.excluir(); social = null; abrirConta('Conta excluída.'); } catch (e) { abrirConta(ERROS[e.tipo]); }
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
    const cartao = (q) => el('div', { className: 'detalhe' }, retrato(q.id, true, PD.tinta(q)), el('div', {}, el('h2', {}, PD.nomeDe(q)),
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

  // ---------- online: amigos, trocas e torneio ----------
  let social = null, novidades = [], filaRede = Promise.resolve(), avisoEnvio = '', ultimoSocial = 0;
  const contaViva = () => { const c = PD.nuvem.conta(); return c && !c.expirou ? c : null; };
  const emFila = (fn) => (filaRede = filaRede.then(fn, fn)); // um pedido por vez, na ordem
  const novoId = () => { const h = [...crypto.getRandomValues(new Uint8Array(16))].map((b, i) => (i === 6 ? (b & 15) | 64 : i === 8 ? (b & 63) | 128 : b).toString(16).padStart(2, '0')).join(''); return h.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5'); };
  // Manda o que ainda não foi confirmado, busca o que mudou e abre o correio. Devolve o tipo do erro, se houver.
  const sincronizarSocial = () => emFila(async () => {
    const c = contaViva();
    if (!c || chegou || nuvemParada) return undefined;
    ultimoSocial = Date.now();
    try {
      for (const e of pet.envios.filter((x) => x.conta === c.id)) {
        const r = await PD.online.enviar(e);
        if (!r.ok) avisoEnvio = r.msg;
        PD.fimDoEnvio(pet, e.id, r.ok, Date.now());
        salvar();
      }
      const marca = JSON.stringify(pet.correio), veio = await PD.online.estado(pet);
      if (PD.nuvem.conta()?.id !== c.id) return undefined;
      social = veio;
      // Se o jogo mudou enquanto a resposta vinha, as cartas ficam para a próxima: assim nenhuma é pulada.
      if (veio.perfil && marca === JSON.stringify(pet.correio)) {
        const cartas = PD.abrirCorreio(pet, veio.perfil.id, veio.correio, Date.now());
        if (veio.correio.length) salvar();
        novidades.push(...cartas);
      }
    } catch (e) { return e.tipo ?? 'servidor'; }
  });
  const pedeOnline = () => !!social?.perfil && (social.pedidos.length > 0 || social.trocas.some((t) => (t.minha ? t.estado === 'respondida' : t.estado === 'aberta')));
  const trofeu = (ranque) => { const c = icone('trofeu', { y: PD.TORNEIO.ranques[ranque]?.cor ?? '#c9bfa4' }); c.className = 'icone'; return c; };
  const figuraDe = (k) => (k.tipo === 'pet' ? retrato(k.pet.id, true, PD.tinta(k.pet)) : k.tipo === 'ovo' ? retrato('ovo', true, k.id) : figurinha(k.id));
  const sobre = (k) => (k.tipo === 'pet' ? resumo(k.pet) : k.tipo === 'ovo' ? sorteioDe(k.id) : PD.ITENS[k.id].efeito);
  const linhaDe = (fig, titulo, textos, ...botao) => el('li', { className: botao.length ? '' : 'sem-botao' }, fig, el('div', {}, el('b', {}, titulo), ...textos.filter(Boolean).map((t) => el('small', {}, t))), ...botao);
  const petDe = (q) => { const r = PD.limparRetrato(q); return r ? retrato(r.id, true, PD.tinta(r)) : retrato('ovo', false); };
  const descrevePet = (q) => { const r = PD.limparRetrato(q); return !r ? 'Sem pet na nuvem' : r.id === 'ovo' ? 'Um ovo' : `${r.apelido ? `${r.apelido}, ` : ''}${PD.CRIATURAS[r.id].nome} de poder ${r.poder}`; };

  // Chama o servidor, atualiza tudo e volta para a tela com o recado.
  async function pedirOnline(pedido, voltar, certo) {
    esperar();
    let recado;
    try { const r = await emFila(pedido); recado = r.ok ? certo ?? r.msg : r.msg; som(r.ok ? 'feliz' : 'nao'); } catch (e) { recado = ERROS[e.tipo] ?? ERROS.servidor; }
    await sincronizarSocial();
    if (janela === 'esperar' && $('janela').open) voltar(recado);
    else if (recado) falar(recado);
  }
  const esperar = (texto = 'Falando com o servidor...') => abrir('Online', [p(texto)], 'esperar');

  function abrirOnline(recado, buscando = false) {
    const partes = [], conta = contaViva();
    if (typeof recado === 'string') partes.push(p(recado));
    if (!conta) {
      partes.push(p('Com uma conta você tem amigos, batalhas contra os pets deles, trocas e um torneio por semana. O resto do jogo continua funcionando sem ela.'), opcao(PD.nuvem.conta() ? 'Entrar de novo' : 'Ver a conta', () => abrirConta()));
      return abrir('Online', [...partes, fechar('Fechar')], 'online');
    }
    if (nuvemParada) return abrir('Online', [p('O jogo da nuvem é de uma versão mais nova. Atualize o app para jogar online.'), fechar('Fechar')], 'online');
    if (!buscando) {
      sincronizarSocial().then((erro) => {
        if (janela === 'online' && $('janela').open && !$('janela-corpo').querySelector('input:focus')) abrirOnline(erro ? ERROS[erro] : avisoEnvio || recado, true);
        avisoEnvio = '';
      });
    }
    if (!social) return abrir('Online', [...partes, ...(buscando ? [opcao('Tentar de novo', () => abrirOnline())] : [p('Procurando seus amigos...')]), fechar('Fechar')], 'online');
    if (!social.perfil) return abrirPerfil(recado);
    const { perfil, amigos, pedidos, enviados, trocas, torneio: to } = social;
    partes.push(el('div', { className: 'cracha' }, el('b', {}, perfil.apelido), el('span', {}, 'Seu código: ', el('strong', {}, perfil.codigo)), el('small', {}, 'Passe para um amigo: com ele vocês se adicionam.')),
      el('div', { className: 'linha' }, ...(PD.aparelho.podeCompartilhar ? [opcao('Mandar o código', () => PD.aparelho.compartilhar(`Vamos jogar petDigital! Meu código de amigo é ${perfil.codigo}. Baixe em https://github.com/FelpHendeson/petDigital/releases/latest`))] : []), opcao('Meu perfil', () => abrirPerfil())));
    const ranque = PD.ranqueDe(to.pontos);
    partes.push(el('h3', {}, 'Torneio da semana'), el('ul', { className: 'lista' }, linhaDe(trofeu(ranque), ranque ? PD.TORNEIO.ranques[ranque].nome : 'Sem ranque ainda', [`${plural(to.pontos, 'ponto')}${to.lugar ? `, ${to.lugar}º de ${to.gente}` : ''}`, `${plural(to.restam, 'luta')} hoje`], opcao('Abrir', () => abrirTorneio()))));
    if (pedidos.length) partes.push(el('h3', {}, 'Querem ser seus amigos'), el('ul', { className: 'lista' }, ...pedidos.map((a) => el('li', { className: 'sem-icone' }, el('b', {}, a.apelido),
      el('div', { className: 'linha' }, opcao('Aceitar', () => pedirOnline(() => PD.online.responder(a.codigo, true), abrirOnline)), opcao('Recusar', () => pedirOnline(() => PD.online.responder(a.codigo, false), abrirOnline)))))));
    if (trocas.length || pet.envios.length) partes.push(el('h3', {}, 'Trocas'), el('ul', { className: 'lista' }, ...trocas.map((t) => {
      const k = PD.limparPacote(t.da, Date.now());
      return linhaDe(k ? figuraDe(k) : retrato('ovo', false), t.minha ? `Para ${t.apelido}` : `De ${t.apelido}`, [`${t.presente ? 'Presente: ' : ''}${k ? PD.nomeDoPacote(k) : '???'}`, situacaoDaTroca(t)], opcao('Ver', () => abrirTroca(t.id)));
    })), ...(pet.envios.length ? [p(`${plural(pet.envios.length, 'envio')} esperando a internet voltar.`)] : []));
    partes.push(el('h3', {}, `Amigos: ${amigos.length}`));
    if (amigos.length) partes.push(el('ul', { className: 'lista' }, ...amigos.map((a) => linhaDe(petDe(a.pet), a.apelido, [descrevePet(a.pet), `${plural(a.pontos, 'ponto')} na semana`], opcao('Ver', () => abrirAmigo(a.codigo), { ariaLabel: `Ver ${a.apelido}` })))));
    if (enviados.length) partes.push(p(`Esperando resposta de ${enviados.map((a) => a.apelido).join(', ')}.`));
    const campo = el('input', { maxLength: 8, placeholder: 'Código do amigo', autocomplete: 'off', autocapitalize: 'characters', enterKeyHint: 'done' });
    campo.setAttribute('aria-label', 'Código do amigo');
    partes.push(el('form', { className: 'grade', onsubmit(e) { e.preventDefault(); const codigo = campo.value; if (codigo.trim()) pedirOnline(() => PD.online.pedir(codigo), abrirOnline); } }, campo, el('button', { type: 'submit', className: 'opcao' }, 'Adicionar amigo')),
      opcao('Ranking', () => abrirRanking()), fechar('Fechar'));
    abrir('Online', partes, 'online');
  }

  function abrirPerfil(recado) {
    const { perfil } = social, partes = [];
    if (typeof recado === 'string') partes.push(p(recado));
    if (!perfil) partes.push(p('Escolha um apelido para jogar com os amigos.'));
    partes.push(p('Quem joga online pode ver o seu apelido, o seu pet, as suas vitórias e o seu lugar no ranking. O seu e-mail e o seu nome do Google não aparecem para ninguém.'));
    const campo = el('input', { maxLength: 14, value: perfil?.apelido ?? '', placeholder: 'Seu apelido', autocomplete: 'off', enterKeyHint: 'done' });
    campo.setAttribute('aria-label', 'Seu apelido');
    partes.push(el('form', { className: 'grade', onsubmit(e) {
      e.preventDefault();
      const apelido = campo.value;
      pedirOnline(async () => { await subir(true); return PD.online.perfil(apelido); }, (r) => (social?.perfil ? abrirOnline(r) : abrirPerfil(r)), perfil ? 'Apelido trocado.' : 'Tudo pronto! Agora adicione um amigo.');
    } }, campo, el('button', { type: 'submit', className: 'grande' }, perfil ? 'Trocar apelido' : 'Entrar no modo online')));
    if (perfil) partes.push(p(`${plural(perfil.vitorias, 'vitória')} online.`), ...estante(social.trofeus), opcao('Sair do modo online', () => abrir('Sair do modo online?', [
      p('O seu perfil, os amigos, os pontos e os troféus do servidor são apagados. O pet e o jogo salvo na nuvem continuam.'),
      opcao('Apagar o perfil online', () => pedirOnline(() => PD.online.sair(), abrirOnline, 'Perfil online apagado.')), opcao('Voltar', () => abrirOnline())], 'perfil')), opcao('Voltar', () => abrirOnline()));
    else partes.push(fechar('Agora não'));
    abrir('Seu perfil', partes, 'perfil');
  }
  function estante(trofeus) {
    if (!trofeus.length) return [];
    return [el('h3', {}, `Troféus: ${trofeus.length}`), el('div', { className: 'cores' }, ...trofeus.slice(0, 24).filter((f) => PD.TORNEIO.ranques[f.ranque]).map((f) => el('div', {}, trofeu(f.ranque), el('small', { style: 'display:block' }, f.lugar ? `${f.lugar}º lugar` : PD.TORNEIO.ranques[f.ranque].nome))))];
  }

  const amigoDe = (codigo) => social?.amigos.find((a) => a.codigo === codigo);
  function abrirAmigo(codigo, recado) {
    const a = amigoDe(codigo);
    if (!a) return abrirOnline(recado);
    const r = PD.limparRetrato(a.pet), c = PD.CRIATURAS[r?.id], pronto = c && !['ovo', 'bebe'].includes(c.estagio), eu = PD.podeLutar(pet);
    const pode = !pronto ? { ok: false, msg: `O pet de ${a.apelido} ainda é novo demais.` } : eu;
    abrir(a.apelido, [
      ...(typeof recado === 'string' ? [p(recado)] : []),
      el('div', { className: 'detalhe' }, petDe(a.pet), el('div', {}, el('h2', {}, r ? r.apelido || c.nome : 'Sem pet'), p(!r ? 'Ainda não salvou na nuvem.' : r.id === 'ovo' ? 'Um ovo' : `${c.nome}, ${PD.ELEMENTOS[c.elemento].nome} · ${PD.TIPOS[c.tipo].nome}`), ...(r && r.id !== 'ovo' ? [p(`Poder ${r.poder}, geração ${r.geracao}`)] : []))),
      fatos([['Vitórias online', a.vitorias], ['Pontos na semana', a.pontos], ['Formas descobertas', a.formas]]),
      ...estante(a.trofeus),
      el('div', { className: 'grade' },
        acao('Lutar', pode, `${a.venceuHoje ? 'O prêmio de hoje você já ganhou.' : `Vencer rende ${PD.ONLINE.premioAmigo} moedas, uma vez por dia.`} Gasta 1 de energia.`, () => lutarOnline(a, false)),
        acao('Lutar com poder igual', pode, 'Os dois entram com o mesmo poder. Vale o mesmo prêmio.', () => lutarOnline(a, true)),
        acao('Propor uma troca', { ok: true }, 'Você oferece algo e seu amigo responde com outra coisa.', () => escolherPacote('Propor uma troca', `O que você oferece a ${a.apelido}? Fica guardado no servidor até a troca fechar.`, (qual) => enviarPacote(qual, { acao: 'oferecer', amigo: codigo, presente: false }, (r2) => abrirAmigo(codigo, r2), 'Oferta enviada!'), () => abrirAmigo(codigo))),
        acao('Dar um presente', { ok: true }, 'Sem nada em troca.', () => escolherPacote('Dar um presente', `O que ${a.apelido} vai ganhar?`, (qual) => enviarPacote(qual, { acao: 'oferecer', amigo: codigo, presente: true }, (r2) => abrirAmigo(codigo, r2), 'Presente enviado!'), () => abrirAmigo(codigo)))),
      opcao('Remover dos amigos', () => abrir(`Remover ${a.apelido}?`, [p('Vocês saem da lista um do outro. As trocas em aberto são desfeitas e cada um recebe de volta o que pôs.'),
        opcao('Remover', () => pedirOnline(() => PD.online.remover(codigo), abrirOnline)), opcao('Voltar', () => abrirAmigo(codigo))], 'amigo')),
      opcao('Voltar', () => abrirOnline()), fechar('Fechar')], 'amigo');
  }

  // ---------- trocas ----------
  function escolherPacote(titulo, texto, aoEscolher, voltar) {
    const item = (fig, nomeDele, detalhe, qual, motivo) => linhaDe(fig, nomeDele, [detalhe, motivo], opcao('Escolher', () => (qual.tipo === 'pet' ? confirmarPet(qual) : aoEscolher(qual)), { disabled: !!motivo, ariaLabel: `Escolher ${nomeDele}` }));
    const confirmarPet = (qual) => { const g = pet.equipe[qual.i], quem = PD.nomeDe(g); abrir(`Entregar ${quem}?`, [el('div', { className: 'detalhe' }, retrato(g.id, true, PD.tinta(g)), p(resumo(g))), p(`Se for aceito, ${quem} vai embora com seu amigo e você não tem como trazê-lo de volta sozinho.`), opcao(`Entregar ${quem}`, () => aoEscolher(qual)), opcao('Voltar', () => escolherPacote(titulo, texto, aoEscolher, voltar))], 'pacote'); };
    const lista = [
      ...pet.equipe.map((g, i) => item(retrato(g.id, true, PD.tinta(g)), PD.nomeDe(g), resumo(g), { tipo: 'pet', i }, g.viagem ? 'Está em expedição.' : '')),
      ...Object.entries(pet.ninho).map(([id, n]) => item(retrato('ovo', true, id), `${PD.OVOS[id].nome} ×${n}`, sorteioDe(id), { tipo: 'ovo', id })),
      ...Object.entries(pet.mochila).map(([id, n]) => item(figurinha(id), `${PD.ITENS[id].nome} ×${n}`, PD.ITENS[id].efeito, { tipo: 'item', id })),
    ];
    abrir(titulo, [p(lista.length ? texto : 'Você ainda não tem o que dar. Valem os outros pets do time, ovos do Ninho e itens da Mochila.'),
      el('ul', { className: 'lista' }, ...lista), ...(lista.length ? [p(`${nome()} está selecionado: para trocá-lo, selecione outro antes.`)] : []), opcao('Voltar', voltar)], 'pacote');
  }
  async function enviarPacote(qual, envio, voltar, certo) {
    const c = contaViva(), r = c ? PD.prepararEnvio(pet, c.id, qual, { id: novoId(), ...envio }) : { ok: false, msg: ERROS.sessao };
    if (!r.ok) { som('nao'); return voltar(r.msg); }
    salvar();
    esperar();
    avisoEnvio = '';
    const erro = await sincronizarSocial(), recado = avisoEnvio || (erro ? 'Sem internet agora. O envio segue sozinho quando ela voltar.' : certo);
    som(avisoEnvio ? 'nao' : 'feliz');
    avisoEnvio = '';
    if (janela === 'esperar' && $('janela').open) voltar(recado); else falar(recado);
  }
  const situacaoDaTroca = (t) => (t.estado === 'respondida' ? (t.minha ? 'Respondeu! Falta você aceitar.' : 'Falta seu amigo aceitar.') : t.minha ? 'Esperando a resposta.' : t.presente ? 'É para você!' : 'Quer trocar com você.');
  function abrirTroca(id) {
    const t = social?.trocas.find((x) => x.id === id);
    if (!t) return abrirOnline();
    const cartao = (bruto) => { const k = PD.limparPacote(bruto, Date.now()); return k ? el('ul', { className: 'lista' }, linhaDe(figuraDe(k), PD.nomeDoPacote(k), [sobre(k), ...(k.tipo === 'pet' && k.pet.herdados.length ? [`Golpes herdados: ${k.pet.herdados.map((h) => PD.CRIATURAS[h].golpe).join(', ')}`] : [])])) : p('Isto só aparece em uma versão mais nova do app.'); };
    const desfazer = (texto) => opcao(texto, () => pedirOnline(() => PD.online.fecharTroca(id, false), abrirOnline, 'Troca desfeita.')), partes = [];
    partes.push(el('h3', {}, t.minha ? 'Você dá' : `${t.apelido} dá`), cartao(t.da));
    if (t.volta) partes.push(el('h3', {}, t.minha ? `${t.apelido} dá` : 'Você dá'), cartao(t.volta));
    partes.push(p(situacaoDaTroca(t)));
    if (t.minha && t.estado === 'respondida') partes.push(opcao('Aceitar a troca', () => pedirOnline(() => PD.online.fecharTroca(id, true), abrirOnline, 'Troca feita!')), desfazer('Recusar'));
    else if (t.minha) partes.push(desfazer('Cancelar a oferta'));
    else if (t.estado === 'respondida') partes.push(desfazer('Desistir da troca'));
    else if (pet.envios.some((e) => e.id === id)) partes.push(p('A sua resposta vai seguir quando a internet voltar.'));
    else if (t.presente) partes.push(opcao('Aceitar o presente', () => pedirOnline(() => PD.online.aceitarPresente(id), abrirOnline, 'Presente aceito!')), desfazer('Devolver'));
    else partes.push(opcao('Escolher o que dar em troca', () => escolherPacote('Responder à troca', `O que você dá a ${t.apelido}?`, (qual) => enviarPacote(qual, { id, acao: 'responder' }, abrirOnline, 'Resposta enviada! Falta seu amigo aceitar.'), () => abrirTroca(id))), desfazer('Recusar'));
    abrir(t.presente ? 'Presente' : 'Troca', [...partes, opcao('Voltar', () => abrirOnline())], 'troca');
  }

  // ---------- torneio e ranking ----------
  function abrirTorneio(recado) {
    if (!social?.perfil) return abrirOnline(recado);
    const { torneio: to, trofeus } = social, TO = PD.TORNEIO, atual = PD.ranqueDe(to.pontos), prox = Object.values(TO.ranques).find((r) => r.pontos > to.pontos);
    abrir('Torneio da semana', [
      ...(typeof recado === 'string' ? [p(recado)] : []),
      el('div', { className: 'detalhe' }, trofeu(atual), el('div', {}, el('h2', {}, atual ? TO.ranques[atual].nome : 'Sem ranque'), p(`${plural(to.pontos, 'ponto')}, ${plural(to.vitorias, 'vitória')} em ${plural(to.lutas, 'luta')}.`), p(prox ? `Faltam ${prox.pontos - to.pontos} para ${prox.nome}.` : 'É o ranque mais alto!'))),
      fatos([['Seu lugar', to.lugar ? `${to.lugar}º de ${to.gente}` : 'entre na disputa'], ['Lutas de hoje', `${to.restam} de ${TO.lutasDia}`], ['Acaba em', plural(to.dias, 'dia')]]),
      acao('Lutar', to.restam ? PD.podeLutar(pet) : { ok: false, msg: 'Acabaram as lutas de hoje. Amanhã tem mais.' }, `Vitória vale ${TO.vitoria} pontos e derrota ${TO.derrota}. Gasta 1 de energia.`, () => lutarOnline(null)),
      opcao('Ranking', () => abrirRanking()),
      el('h3', {}, 'Prêmios'), el('ul', { className: 'lista' }, ...Object.entries(TO.ranques).map(([id, r]) => linhaDe(trofeu(id), r.nome, [`A partir de ${plural(r.pontos, 'ponto')}: ${r.moedas} moedas${r.ovo ? ` e um ${PD.OVOS[r.ovo].nome}` : ''}`]))),
      p(`Com ${TO.minPodio} pessoas ou mais, os três primeiros ganham ainda ${TO.podio.join(', ')} moedas. O prêmio e o troféu chegam na segunda-feira.`),
      ...estante(trofeus), opcao('Voltar', () => abrirOnline()), fechar('Fechar')], 'torneio');
  }
  let qualRanking = 'semana';
  async function abrirRanking() {
    const abas = () => escolha([['semana', 'Semana'], ['vitorias', 'Vitórias'], ['amigos', 'Amigos']], qualRanking, (v) => { qualRanking = v; abrirRanking(); });
    const mostrar = (...partes) => abrir('Ranking', [abas(), ...partes, opcao('Voltar', () => abrirOnline()), fechar('Fechar')], 'ranking');
    const qual = qualRanking;
    let linhas;
    if (qual === 'amigos') {
      const { perfil, torneio: to, amigos } = social, todos = [{ apelido: perfil.apelido, valor: to.pontos, eu: true, pet: { ...pet, nome: pet.apelido, poder: PD.poderTotal(pet) } }, ...amigos.map((a) => ({ apelido: a.apelido, valor: a.pontos, pet: a.pet }))].sort((a, b) => b.valor - a.valor);
      linhas = todos.map((l) => ({ ...l, lugar: 1 + todos.filter((o) => o.valor > l.valor).length }));
    } else {
      mostrar(p('Buscando...'));
      try { ({ linhas } = await PD.online.ranking(qual)); } catch (e) { linhas = ERROS[e.tipo] ?? ERROS.servidor; }
      if (janela !== 'ranking' || !$('janela').open || qual !== qualRanking) return;
      if (typeof linhas === 'string') return mostrar(p(linhas));
    }
    mostrar(p({ semana: 'Pontos no torneio desta semana, entre todos os jogadores.', vitorias: 'Vitórias conferidas pelo servidor, desde sempre.', amigos: 'Você e os seus amigos no torneio desta semana.' }[qual]),
      linhas.length ? el('ul', { className: 'lista' }, ...linhas.map((l) => el('li', { className: l.eu ? 'posicao eu' : 'posicao' }, el('b', {}, `${l.lugar}º`), petDe(l.pet), el('div', {}, el('b', {}, l.apelido), el('small', {}, descrevePet(l.pet))), el('b', {}, String(l.valor))))) : p('Ninguém por aqui ainda. Seja o primeiro!'));
  }

  // ---------- batalha online ----------
  // "amigo" vazio é uma luta do torneio.
  async function lutarOnline(amigo, igual) {
    const voltar = (msg) => (amigo ? abrirAmigo(amigo.codigo, msg) : abrirTorneio(msg));
    if (PD.acordar(pet, Date.now())) { salvar(); $('janela').close(); return falar('Você o acordou. Ele ficou um pouco rabugento.'); }
    const pode = PD.podeLutar(pet);
    if (!pode.ok) { som('nao'); return voltar(pode.msg); }
    esperar('Preparando a luta...');
    const erro = await subir(true); // o servidor luta com o pet que está na nuvem
    if (janela !== 'esperar' || !$('janela').open || modo !== 'casa') return; // desistiu de esperar
    let r;
    if (chegou || nuvemParada) r = { ok: false, msg: 'O jogo da nuvem mudou em outro aparelho. Feche esta janela para acertar qual vale.' };
    else if (!erro) {
      modo = 'nuvem'; // nada muda no jogo enquanto a luta não começa
      try { r = await emFila(() => PD.online.abrirLuta(amigo?.codigo, igual)); } catch (e) { r = { ok: false, msg: ERROS[e.tipo] ?? ERROS.servidor }; }
      modo = 'casa';
    } else r = { ok: false, msg: ERROS[erro] };
    if (!r.ok) { som('nao'); return voltar(r.msg); }
    $('janela').close();
    const b = PD.batalhaOnline(pet, r);
    salvar();
    comecarLuta(b, r.quem ? `${nomeRival(b)}, de ${r.quem}, aceita o desafio!` : `Um ${nomeRival(b)} selvagem entrou no torneio!`);
  }
  async function conferirLuta(b) {
    esperar('Conferindo o resultado...');
    modo = 'nuvem';
    let r;
    try { r = await emFila(() => PD.online.fecharLuta(b)); } catch (e) { r = e; }
    modo = 'casa';
    if (r instanceof Error) {
      return abrir('Falta conferir', [p(`${ERROS[r.tipo] ?? ERROS.servidor} A luta só vale depois que o servidor confere, em até ${PD.ONLINE.prazo} minutos.`), opcao('Tentar de novo', () => conferirLuta(b)), fechar('Deixar para lá e perder a luta')], 'conferir');
    }
    if (!r.ok) return abrir('A luta não valeu', [p(r.msg), fechar('Fechar')], 'conferir');
    const venceu = r.fim === 'vitoria', rival = b.rival.nome || PD.CRIATURAS[b.rival.id].nome;
    const pista = PD.fimOnline(pet, venceu);
    const missao = contar('batalha', ...(venceu ? ['vitoria'] : []));
    som(venceu ? 'vitoria' : 'derrota');
    salvar();
    await sincronizarSocial();
    pintarPainel();
    const amigo = !b.torneio && social?.amigos.find((a) => a.apelido === b.quem), partes = [p(venceu ? `Venceu ${rival}${b.quem ? `, de ${b.quem}` : ''}.` : `${rival} venceu desta vez.`)];
    if (b.torneio) partes.push(p(r.vale ? `+${plural(r.pontos, 'ponto')} no torneio.` : 'A semana virou durante a luta, então ela não deu pontos.'));
    else if (venceu) partes.push(p(r.vale ? `+${PD.ONLINE.premioAmigo} moedas!` : 'O prêmio de hoje contra este amigo você já ganhou.'));
    if (pista) partes.push(p(textoPista(pista)));
    if (missao) partes.push(p(missao));
    partes.push(b.torneio ? opcao('Voltar ao torneio', () => abrirTorneio()) : opcao('Voltar', () => (amigo ? abrirAmigo(amigo.codigo) : abrirOnline())), fechar('Voltar para casa'));
    novidades = novidades.filter((c) => c.tipo !== 'premio'); // já foi contado aqui
    abrir(venceu ? 'Vitória!' : 'Não foi desta vez', partes, 'conferir');
  }

  // O que chegou pelo correio, mostrado de uma vez quando a tela está livre.
  function abrirNovidades() {
    const itens = novidades.splice(0).map((c) => {
      if (c.tipo === 'torneio') { const r = PD.TORNEIO.ranques[c.ranque]; return linhaDe(trofeu(c.ranque), `Troféu de ${r.nome}${c.lugar ? `, ${c.lugar}º lugar` : ''}`, [`O torneio acabou! +${c.moedas} moedas${c.ovo ? ` e um ${PD.OVOS[c.ovo].nome}` : ''}.`]); }
      if (c.tipo === 'desafio') return linhaDe(trofeu(''), c.venceu ? `Seu pet venceu ${c.quem}!` : `${c.quem} venceu seu pet`, ['Foi um desafio pela nuvem. Nada muda no seu pet.']);
      if (c.tipo === 'premio') return linhaDe(trofeu(''), `+${c.moedas} moedas`, ['Prêmio de batalha com amigo.']);
      if (c.tipo === 'pacote' && c.pacote) return linhaDe(figuraDe(c.pacote), PD.nomeDoPacote(c.pacote), [c.motivo === 'devolvido' ? 'Voltou para você: a troca não aconteceu.' : c.motivo === 'presente' ? `Presente de ${c.quem}!` : `Troca com ${c.quem}.`, { pet: 'Está no Time.', ovo: 'Está no Ninho.', item: 'Está na Mochila.' }[c.pacote.tipo]]);
      return null;
    }).filter(Boolean);
    if (!itens.length) return;
    som('moeda'); vibrar(60);
    abrir('Chegou para você', [el('ul', { className: 'lista' }, ...itens), opcao('Abrir o Online', () => abrirOnline()), fechar('Fechar')], 'novidades');
  }

  // ---------- passos ----------
  const milhar = (n) => n.toLocaleString('pt-BR');
  function diaLocal() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
  function abrirPassos(recado) {
    const { porEnergia, guarda } = PD.PASSOS, partes = [], ligado = PD.aparelho.passosLigados(), { saldo, dias, total } = pet.passos;
    if (typeof recado === 'string') partes.push(p(recado));
    if (ligado) {
      const cheia = pet.energia >= PD.MAX_ENERGIA, n = Math.min(Math.floor(saldo / porEnergia), PD.MAX_ENERGIA - pet.energia);
      partes.push(fatos([['Passos hoje', milhar(dias[diaLocal()] ?? 0)], ['Na reserva', `${milhar(saldo)} de ${milhar(porEnergia * guarda)}`], ['Desde o começo', milhar(total)], ['Energia', `${pet.energia} de ${PD.MAX_ENERGIA}`]]),
        acao('Virar energia', pet.id === 'ovo' ? { ok: false, msg: 'Espere o ovo chocar.' } : cheia ? { ok: false, msg: 'A energia já está cheia. Os passos esperam na reserva.' } : n ? { ok: true } : { ok: false, msg: `Faltam ${milhar(porEnergia - saldo)} passos.` }, `Usa ${milhar(n * porEnergia)} passos e dá ${n} de energia.`, () => avisar(PD.usarPassos(pet), abrirPassos)),
        p(`Cada ${porEnergia} passos valem 1 de energia. A contagem segue com o jogo fechado; abra pelo menos uma vez por semana para não perder nada.`),
        opcao('Parar de contar', () => { PD.aparelho.desligarPassos(); abrirPassos('A contagem parou. O que está na reserva continua seu.'); }));
      PD.aparelho.lerPassos();
    } else {
      partes.push(p(`Leve ${nome()} para passear: cada ${porEnergia} passos seus viram 1 de energia.`),
        p('Quem conta é o próprio celular, que vai pedir a sua permissão. O jogo guarda só quantos passos você deu em cada dia.'),
        opcao('Contar meus passos', () => PD.aparelho.ligarPassos()));
    }
    abrir('Passos', [...partes, fechar('Fechar')], 'passos');
  }
  // Chamados pelo Android.
  PD.passosMudaram = (deu) => {
    if (deu) som('feliz');
    if (janela === 'passos' && $('janela').open) abrirPassos(deu ? 'Pronto! Agora é só caminhar.' : 'O Android não liberou a contagem de passos.');
  };
  PD.passosChegaram = (dias) => {
    const novos = PD.contarPassos(pet, dias);
    if (!novos) return;
    salvar();
    pintarPainel();
    if (janela === 'passos' && $('janela').open) abrirPassos();
  };

  async function procurarVersao() {
    versaoNova = await PD.procurarVersao(PD.aparelho.versao) ?? versaoNova;
    if (versaoNova && modo === 'casa') falar(`Saiu a versão ${versaoNova.versao}! Baixe em Ajustes.`, 6000);
  }

  // ---------- tutorial ----------
  const TUTORIAL = {
    bebe: () => [`Cuide de ${nome()}`, [p('Carne enche a fome e doce melhora o ânimo. Limpe a sujeira quando ela juntar. Barra vazia por muito tempo conta como descuido e tira amizade.'),
      p('Como bebê ele tem fome depressa, mas em 10 minutos já evolui. Faça carinho tocando nele: a amizade abre evoluções.'), p(`Cabem até ${PD.EQUIPE.vagas} pets na casa. Toque num + do chão para trazer outro ovo.`), p('Todo dia tem um presente e três missões em Missões. O botão "?" explica o resto.'), fechar('Entendi')]],
    novato: () => ['Hora de treinar e lutar', [p('O que você treinar decide em que ele vai virar: cada família tem um caminho por atributo. Treinar e batalhar gastam 1 de energia, que volta com o tempo.'),
      p('A batalha é em tempo real: ande, golpeie e se esquive. Em Evoluções você vê o que falta para cada próxima forma. As lutas ficam em Aventura.'), fechar('Entendi')]],
  };
  function mostrarTutorial() {
    if (pet.id === 'ovo') return;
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
      escolha([[1, 'Clássico'], [12, 'Rápido']], pet.velocidade, (v) => { pet.velocidade = v; for (const q of [pet, ...pet.equipe]) q.relogio = Date.now(); salvar(); abrirAjustes(); })));
    partes.push(linha('Recomeçar', opcao('Apagar progresso', () => confirmarRecomeco())));
    if (PD.aparelho.versao) partes.push(p(`Versão ${PD.aparelho.versao}`));
    abrir('Ajustes', [...partes, fechar('Fechar')], 'ajustes');
  }

  function confirmarRecomeco(recado) {
    const c = PD.nuvem.conta(), quem = pet.equipe.length ? `${nome()} e o resto do time` : nome();
    if (c?.expirou) return abrir('Apagar o progresso?', [p('O acesso à conta venceu. Entre de novo antes, para apagar também o jogo salvo na nuvem.'), opcao('Ver a conta', () => abrirConta()), fechar('Voltar ao jogo')], 'recomeco');
    abrir('Apagar o progresso?', [
      ...(typeof recado === 'string' ? [p(recado)] : []),
      p(`${quem}, moedas, itens, Aventura, evoluções descobertas, conquistas e recordes são apagados de vez. Você volta à escolha do primeiro ovo.`),
      p(c ? 'O jogo salvo na nuvem também é apagado. Continuam a sua conta e o perfil online, com amigos, pontos e troféus.' : 'Você não está em uma conta. Se já salvou o jogo em uma, ele continua lá e volta quando você entrar.'),
      ...(social?.trocas?.some((t) => t.minha || t.volta) ? [p('Você tem trocas em aberto. O que ofereceu volta para o jogo novo se elas não acontecerem.')] : []),
      opcao('Apagar tudo e recomeçar', recomecar), fechar('Não apagar')], 'recomeco');
  }
  // Com conta, a nuvem vem primeiro: se ela falhar nada é apagado, e o jogo antigo não volta de lá depois.
  async function recomecar() {
    abrir('Apagar o progresso?', [p('Apagando...')], 'recomeco');
    const erro = await emFila(async () => {
      const novo = PD.recomecar(pet, Date.now());
      if (PD.nuvem.conta()) {
        while (subindo) await new Promise((ok) => setTimeout(ok, 100));
        subindo = true;
        try { if (!await PD.nuvem.substituir(novo)) return 'O jogo da nuvem é de uma versão mais nova. Atualize o app antes.'; } catch (e) { return ERROS[e.tipo] ?? ERROS.servidor; } finally { subindo = false; }
      }
      pet = novo;
      fila = []; novidades = []; ausencia = [];
      chegou = null; nuvemParada = false;
      salvar(false); PD.sincronizar();
      return '';
    });
    if (erro) return confirmarRecomeco(`${erro} Nada foi apagado.`);
    pintarPainel();
    falar('Um novo começo!');
    abrirEscolha();
  }

  const descrever = ({ item, moedas }) => (item ? PD.ITENS[item].nome : `${moedas} moedas`);
  function abrirMissoes(recado) {
    const lista = PD.missoesDoDia(pet, Date.now()).map((m) => {
      const { nome: titulo, meta } = PD.MISSOES[m.id], feita = m.feito >= meta;
      return el('li', { className: feita ? 'sem-icone feita' : 'sem-icone' }, el('b', {}, titulo), el('span', {}, feita ? 'Feita!' : `${m.feito} de ${meta}`),
        ...(feita || pet.missoes.trocou ? [] : [opcao('Trocar', () => { const r = PD.trocarMissao(pet, m.id, Date.now()); agir(r); abrirMissoes(r.msg); }, { ariaLabel: `Trocar a missão ${titulo}` })]));
    });
    salvar(false);
    const tem = PD.temPresente(pet, Date.now()), brinde = PD.PRESENTES[pet.presente.passo];
    abrir('Missões de hoje', [
      el('h3', {}, 'Presente do dia'),
      ...(typeof recado === 'string' ? [p(recado)] : []),
      tem ? opcao(`Abrir o presente: ${descrever(brinde)}`, () => ficou(PD.pegarPresente(pet, Date.now()), abrirMissoes)) : p(`Amanhã tem ${descrever(brinde)}.`),
      el('h3', {}, 'Missões'), p(`Cada uma vale ${PD.PREMIO_MISSAO} moedas. ${pet.missoes.completou ? 'As três estão feitas! Amanhã chegam outras.' : `As três juntas rendem mais ${PD.PREMIO_TRES.moedas} moedas e uma ${PD.ITENS[PD.PREMIO_TRES.item].nome}.${pet.missoes.trocou ? '' : ' Você pode trocar uma por dia.'}`}`), el('ul', { className: 'lista missoes' }, ...lista),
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
      const b = opcao(usa ? 'Em uso' : tem ? 'Usar' : c.preco ? `${c.preco}` : 'Aventura', () => ficou(PD.comprar(pet, 'cenario', id), abrirLoja), { disabled: usa || (!tem && !(pet.moedas >= c.preco)) });
      if (!tem) b.ariaLabel = c.preco ? `Comprar ${c.nome} por ${c.preco} moedas` : `${c.nome}: vença o chefe da região na Aventura`;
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
      opcao('Usar', () => { if (PD.ITENS[id].essencia) return abrirMutacao(id); const r = PD.usarItem(pet, id); agir(r); abrirMochila(r.msg); })));
    const texto = typeof recado === 'string' ? recado : itens.length ? 'O que vamos usar?' : 'Está vazia. Compre itens na Loja.';
    abrir('Mochila', [p(texto), el('ul', { className: 'lista' }, ...itens), fechar('Fechar')], 'mochila');
  }

  // Mostra como ele fica antes de gastar a essência.
  function abrirMutacao(id) {
    const { nome: titulo, essencia } = PD.ITENS[id], c = PD.CRIATURAS[pet.id], depois = { ...pet, equipe: [], herdados: [...pet.herdados] };
    if (['ovo', 'bebe'].includes(c.estagio)) return abrirMochila(`${titulo}: só a partir de Novato.`);
    if (!PD.mutar(depois, essencia)) return abrirMochila(c.elemento === essencia ? `${nome()} já é de ${PD.ELEMENTOS[essencia].nome}. A mutação pede outro elemento.` : `${nome()} já tem esta mutação.`);
    const com = (q) => el('div', { className: 'grade' }, retrato(q.id, true, PD.tinta(q)), el('small', {}, PD.nomeDaForma(q)));
    const perde = pet.herdados.filter((h) => !depois.herdados.includes(h)).map((h) => PD.CRIATURAS[h].golpe);
    abrir(titulo, [el('div', { className: 'par dois' }, com(pet), '›', com(depois)),
      p(`${nome()} muda de corpo e aprende ${PD.CRIATURAS[PD.ESSENCIAS[essencia].golpe].golpe}, um golpe de ${PD.ELEMENTOS[essencia].nome}.${perde.length ? ` Ele esquece ${perde.join(' e ')}.` : ''}`),
      p('A mutação continua quando ele evolui. Só outra essência troca. O elemento dele, nas vantagens, segue o mesmo.'),
      opcao('Dar a essência', () => {
        const corDe = PD.tinta(pet), r = PD.usarItem(pet, id);
        if (!r.ok) { agir(r); return abrirMochila(r.msg); }
        $('janela').close();
        salvar();
        fila.unshift({ tipo: 'evoluiu', de: pet.id, para: pet.id, lugar: pet.lugar, corDe, mutou: true });
        proximaEvolucao();
      }), opcao('Agora não', () => abrirMochila())], 'mutacao');
  }

  // Botão voltar do Android: devolve true se havia algo para fechar.
  PD.voltar = () => {
    if (modo === 'jogo' && !$('janela').open) { arcade.sair(); return true; }
    if (!$('janela').open || escolhendo) return false; // na escolha do jogo, voltar sai do app
    $('janela').close();
    return true;
  };

  // ---------- mini games ----------
  // Pinta a paisagem em outra tela de 160x128.
  function pintarFundo(tela, t, onde) {
    const antes = ctx;
    ctx = tela.getContext('2d');
    fundo(t, onde);
    ctx = antes;
  }
  const arcade = PD.criarArcade({
    pet: () => pet, comecar: () => { modo = 'jogo'; }, terminar: () => { modo = 'casa'; pintarPainel(); },
    som, vibrar, nome, salvar, contar, icone, retrato, pintarFundo, el, p, opcao: (...a) => opcao(...a), acao, fechar, abrir, plural, tela: $('nome').closest('main'),
  });

  // ---------- cena ----------
  const CASA_L = 240, CASA_A = 192;
  function tela(largura, altura) {
    const c = $('cena');
    if (c.width === largura && c.height === altura) return;
    c.width = largura; c.height = altura;
    ctx.imageSmoothingEnabled = false;
  }
  const ret = (a, b, w, h, cor) => { ctx.fillStyle = cor; ctx.fillRect(Math.round(a), Math.round(b), w, h); };
  // [céu, céu baixo, morro, chão, grama], de dia, à tarde e à noite.
  const CORES = {
    campo: [['#8edbf2', '#c3f0f2', '#7fc4a8', '#77c25d', '#9bdc72'], ['#f7a072', '#fcc98b', '#9a7fa8', '#6fa869', '#8fc777'], ['#1f2352', '#2f3570', '#2b4a63', '#2a6158', '#357768']],
    praia: [['#7fd3f5', '#c9f1f7', '#3aa0cf', '#f3dca2', '#fff0c4'], ['#f58f6c', '#fdc58a', '#5a6fae', '#e0b883', '#f3d3a0'], ['#1a2350', '#2b3b78', '#1f4a7d', '#8b7f86', '#a59a9b']],
    vulcao: [['#e8a07c', '#f6cda0', '#6d3f4e', '#5a4450', '#7a5a60'], ['#b4483f', '#ee8a52', '#4d2838', '#46323f', '#664650'], ['#2a1430', '#5a2238', '#33182a', '#2f2233', '#4a3442']],
    bosque: [['#a8e6d0', '#d5f3cf', '#4d9a68', '#5ea552', '#86cc62'], ['#f0a86c', '#f8d596', '#5f7a55', '#587f4a', '#7ba35a'], ['#14283f', '#1e3b4d', '#17443f', '#1d4a3f', '#2a6250']],
    serra: [['#9fb4d8', '#d3dcec', '#7a7f9e', '#8d8a86', '#b5b19c'], ['#c07a86', '#f0b48c', '#6a5a7c', '#77696a', '#9a8778'], ['#181a38', '#2a2d58', '#33365c', '#35364a', '#4d4e64']],
    templo: [['#ffe9b0', '#fff6da', '#e8c987', '#e6d5b0', '#fff3d2'], ['#f7b07c', '#fdd9a0', '#c99a78', '#cfb08c', '#ecd2a6'], ['#2b2a5a', '#48457c', '#575488', '#6a6690', '#8f8ab0']],
    vale: [['#4a3a78', '#7c5a9c', '#3a2a5c', '#4b3f5e', '#6b5a82'], ['#4a2a58', '#9a4a6c', '#33204c', '#43344f', '#5f4a6c'], ['#120c28', '#2a1a48', '#1d1236', '#241b36', '#3a2d52']],
    espaco: [['#120f2e', '#221a4d', '#3a2f73', '#8f8bb0', '#b3b0cc'], ['#120f2e', '#221a4d', '#3a2f73', '#8f8bb0', '#b3b0cc'], ['#0b0920', '#17113a', '#2b2259', '#6d6a90', '#8d8aac']],
  };
  function fundo(t, onde = pet.cenario) {
    const h = new Date().getHours();
    const n = PD.noite(Date.now()), tarde = h >= 17 && !n;
    const espaco = onde === 'espaco';
    const [ceu, ceu2, morro, chao, grama] = CORES[onde][n ? 2 : tarde ? 1 : 0];
    ret(0, 0, L, A, ceu); ret(0, 46, L, 44, ceu2);
    if (n || espaco) for (const [a, b] of [[14, 12], [40, 28], [71, 9], [98, 24], [146, 38], [60, 38], [22, 52], [110, 56]]) ret(a, b, 1, 1, '#fff');
    if (espaco) { ret(122, 10, 18, 18, '#5fc9ea'); ret(120, 13, 22, 12, '#5fc9ea'); ret(125, 13, 7, 5, '#6fc142'); ret(131, 20, 6, 4, '#6fc142'); }
    else if (onde === 'vale') { ret(120, 11, 20, 14, '#ff9a5c'); ret(123, 8, 14, 20, '#ff9a5c'); ret(122, 12, 16, 12, '#120c28'); ret(124, 10, 12, 16, '#120c28'); }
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
    } else if (onde === 'serra') {
      for (const [pico, y, neve] of [[30, 40, 1], [132, 46, 1], [82, 28, 1]]) for (let i = 0; i < 90 - y; i++) ret(pico - Math.floor(i * 0.8), y + i, Math.floor(i * 1.6) + 1, 1, neve && i < 10 ? '#f2f4fa' : morro);
      const raio = Math.floor(t / 90) % 50;
      if (raio === 1 || raio === 3) for (const [a, b, w, h] of [[52, 8, 3, 12], [49, 19, 6, 3], [48, 21, 3, 11], [45, 31, 6, 3], [45, 33, 2, 9]]) ret(a, b, w, h, '#ffe14a');
    } else if (onde === 'templo') {
      ret(0, 78, L, 12, morro);
      ret(18, 34, 124, 6, morro); ret(26, 29, 108, 5, morro); ret(42, 25, 76, 4, morro);
      for (const a of [24, 50, 98, 124]) { ret(a, 40, 12, 40, grama); ret(a + 8, 40, 4, 40, morro); ret(a - 2, 40, 16, 3, grama); ret(a - 2, 77, 16, 3, grama); }
    } else if (onde === 'bosque') {
      for (const [a, b, r] of [[8, 58, 20], [44, 50, 24], [84, 58, 19], [118, 48, 25], [150, 60, 18]]) {
        ret(a - 3, b, 6, 92 - b, '#5a3a2c');
        for (let y = -r; y <= r * 0.5; y += 2) { const w = Math.round(Math.sqrt(1 - (y / r) ** 2) * r); ret(a - w, b + y, w * 2, 2, y < -r * 0.45 ? grama : morro); }
      }
    } else for (let i = 0; i < L; i += 2) { const m = Math.round(9 * Math.sin(i / 17) + 6 * Math.sin(i / 7 + 2)); ret(i, 74 - m, 2, 30 + m, morro); }
    ret(0, 90, L, A - 90, chao); ret(0, 90, L, 2, grama);
    for (const [a, b] of [[10, 98], [34, 120], [77, 101], [118, 121], [142, 100], [92, 118]]) {
      if (onde === 'campo') { ret(a, b, 1, 3, grama); ret(a + 2, b - 1, 1, 4, grama); } else ret(a, b, 5, 2, grama);
    }
  }
  function figura(id, pose, px, py, vira, branco, variante = PD.tinta(pet, id)) {
    ctx.save();
    ctx.translate(Math.round(px) + (vira ? T : 0), Math.round(py));
    if (vira) ctx.scale(-1, 1);
    if (branco) ctx.filter = 'brightness(0) invert(1)';
    PD.desenharSprite(ctx, id, pose, 0, 0, variante);
    ctx.restore();
  }
  const paisagemDaCasa = Object.assign(document.createElement('canvas'), { width: L, height: A });
  const sombra = (id, px) => { const { l } = PD.FOLHAS[id]; ret(px + (T - l) / 2 + 2, CHAO - 1, l - 4, 3, '#1d163340'); };
  // Onde cada pet fica na casa: o meio e os pés, do primeiro ao último lugar. Além das vagas, só em jogos antigos.
  const CANTOS = [[120, 182], [46, 168], [194, 168], [82, 143], [158, 143], [120, 143]];
  const canto = (lugar) => CANTOS[Math.min(lugar, CANTOS.length - 1)];
  function cocos(q, cx, pe) {
    for (let i = 0; i < q.coco; i++) {
      const a = cx + [-34, 24, -22, 34][i], b = pe - 3;
      ret(a + 3, b, 4, 3, '#603726'); ret(a + 1, b + 3, 8, 3, '#7a4a2a'); ret(a, b + 6, 10, 3, '#603726');
    }
  }
  // Trouxinhas do que o selecionado achou, com um brilho que chama a atenção.
  const LUGARES = [70, 158, 206], PISO = CASA_A - 13;
  function achados(t) {
    for (let i = 0; i < pet.achados.n; i++) {
      const a = LUGARES[i], b = PISO, brilho = Math.floor(t / 250 + i * 3) % 8;
      ret(a + 3, b, 4, 2, '#1d1633'); ret(a, b + 2, 10, 8, '#1d1633'); ret(a + 1, b + 3, 8, 6, '#d6a06a'); ret(a + 4, b + 1, 2, 2, '#d93a34'); ret(a + 1, b + 3, 3, 2, '#f0c896');
      if (brilho < 2 && !calmo) { ret(a + 10, b - 3, 1, 5, '#fff'); ret(a + 8, b - 1, 5, 1, '#fff'); }
    }
  }
  function desenharCoracao(cx, cy) {
    for (const [i, l] of ['.xx.xx.', 'xxxxxxx', 'xxxxxxx', '.xxxxx.', '..xxx..', '...x...'].entries()) [...l].forEach((ch, j) => ch === 'x' && ret(cx + j, cy + i, 1, 1, '#e02c62'));
  }

  // ---------- cena do treino ----------
  // Alturas da bola e do escudo; onde fica o pet na corrida e em que parte do trajeto o obstáculo o alcança.
  const ALTURAS = [66, 84, 102], CORREDOR = 84, ENCONTRO = (CORREDOR + T / 2 + 14) / (L + 28);
  function cenaTreino(t) {
    if (treino.tipo === 'defesa') return cenaDefesa(t);
    if (treino.tipo === 'agilidade') return cenaCorrida(t);
    if (treino.tipo === 'mente') return cenaMente(t);
    const f = anim?.tipo === 'soco' ? (t - anim.ini) / anim.dur : 0;
    const avanco = f ? Math.sin(Math.min(1, f) * Math.PI) * 24 : 0;
    const balanca = f > 0.4 && anim.acertou ? Math.round(Math.sin(t / 40) * 3) : 0;
    ret(38, 66, 4, 46, '#603726'); ret(28 + balanca, 60, 24, 32, '#1d1633'); ret(29 + balanca, 61, 22, 30, '#d6a06a');
    ret(33 + balanca, 68, 14, 14, '#d93a34'); ret(36 + balanca, 71, 8, 8, '#fff'); ret(38 + balanca, 73, 4, 4, '#d93a34');
    sombra(pet.id, 78 - avanco);
    figura(pet.id, f ? 'aberta' : 'normal', 78 - avanco, CHAO - T + 1 - (Math.floor(t / 400) % 2), false);
  }
  const parte = (tipo, t) => (anim?.tipo === tipo ? (t - anim.ini) / anim.dur : -1); // negativo: ainda não começou
  function cenaDefesa(t) {
    const f = parte('bola', t), pulo = Math.floor(t / 400) % 2;
    sombra(pet.id, 92);
    figura(pet.id, f > 0 && anim.escudo >= 0 ? 'aberta' : 'normal', 92, CHAO - T + 1 - pulo, false);
    if (f < 0) return;
    const y = ALTURAS[anim.altura], a = -10 + f * 96;
    if (anim.escudo >= 0) { const e = ALTURAS[anim.escudo]; ret(84, e - 9, 7, 18, '#1d1633'); ret(85, e - 8, 5, 16, '#5fc9ea'); ret(85, e - 8, 2, 16, '#fff'); }
    ret(a - 5, y - 3, 10, 6, '#1d1633'); ret(a - 3, y - 5, 6, 10, '#1d1633'); ret(a - 4, y - 2, 8, 4, '#d93a34'); ret(a - 2, y - 4, 4, 8, '#d93a34'); ret(a - 2, y - 3, 2, 2, '#fff');
  }
  function cenaCorrida(t) {
    const f = parte('corrida', t), ar = f >= 0 && anim.pulou ? (t - anim.pulou) / PULO : 1;
    const alto = ar < 1 ? Math.round(Math.sin(ar * Math.PI) * 34) : Math.floor(t / 120) % 2 * 2;
    for (let i = 0; i < 6; i++) ret((i * 31 + (calmo ? 0 : Math.floor(t / 14))) % (L + 12) - 12, 98 + (i * 7) % 18, 10, 1, '#1d163333'); // o chão passa correndo
    sombra(pet.id, CORREDOR);
    figura(pet.id, ar < 1 ? 'aberta' : 'normal', CORREDOR, CHAO - T + 1 - alto, false);
    if (f < 0) return;
    const a = -14 + f * (L + 28);
    ret(a - 6, CHAO - 11, 12, 13, '#1d1633'); ret(a - 5, CHAO - 10, 10, 11, '#9a6238'); ret(a - 5, CHAO - 10, 10, 3, '#c98a55'); ret(a - 1, CHAO - 7, 2, 8, '#603726');
  }
  function cenaMente(t) {
    const f = parte('ordem', t), larg = 40, a = 14, b = 14;
    sombra(pet.id, 78);
    figura(pet.id, 'normal', 78, CHAO - T + 1 - Math.floor(t / 400) % 2, false);
    ret(a + 2, b, larg - 4, larg, '#1d1633'); ret(a, b + 2, larg, larg - 4, '#1d1633'); ret(a + 3, b + 1, larg - 6, larg - 2, '#fff'); ret(a + 1, b + 3, larg - 2, larg - 6, '#fff');
    ret(a + larg + 3, b + larg - 2, 7, 7, '#1d1633'); ret(a + larg + 4, b + larg - 1, 5, 5, '#fff'); ret(a + larg + 13, b + larg + 6, 5, 5, '#1d1633'); ret(a + larg + 14, b + larg + 7, 3, 3, '#fff');
    if (f < 0 || f >= 1) { for (let i = 0; i < 3; i++) ret(a + 10 + i * 8, b + 18, 4, 4, '#1d1633'); return; }
    const passo = f * anim.ordem.length;
    if (passo % 1 < 0.78) ctx.drawImage(IMG[FIGURAS[anim.ordem[Math.floor(passo)]]], a + 8, b + 8, 24, 24); // some entre uma e outra, para repetidas aparecerem
  }
  const bolha = (cx, cy, rx, cor, cheia) => { ctx.beginPath(); ctx.ellipse(Math.round(cx), Math.round(cy), rx, rx * 0.32, 0, 0, 7); if (cheia) { ctx.fillStyle = cor; ctx.fill(); } else { ctx.strokeStyle = cor; ctx.lineWidth = 1.5; ctx.stroke(); } };
  const passeio = {}; // por lugar: { x, destino, virado }, em pontos a partir do canto
  function cenaCasa(t) {
    tela(CASA_L, CASA_A);
    pintarFundo(paisagemDaCasa, t, pet.cenario);
    ctx.drawImage(paisagemDaCasa, 0, 0, CASA_L, CASA_A);
    if (anim?.tipo === 'evoluiu') {
      const f = (t - anim.ini) / anim.dur, nova = f > 0.75 || (f > 0.25 && Math.floor(f * f * 30) % 2 > 0), id = nova ? anim.para : anim.de, cor = nova ? anim.corPara : anim.corDe;
      const [cx] = CANTOS[0], pe = 172, px = cx - T / 2, py = pe - T + 1;
      if (!calmo) for (let i = 0; i < 12; i++) { const g = i / 12 * Math.PI * 2 + t / 600, d = 70 * (1 - (t / 900 + i / 12) % 1); ret(cx + Math.cos(g) * d, pe - 30 + Math.sin(g) * d * 0.7, 3, 3, i % 2 ? '#fff' : PD.ELEMENTOS[anim.para === anim.de && pet.mutacao ? pet.mutacao : PD.CRIATURAS[anim.para].elemento].cor); }
      bolha(cx, pe, 26, '#1d163340', true);
      if (nova) PD.desenharAura(ctx, id, 'normal', px, py, cor, t, calmo);
      figura(id, 'normal', px, py, false, !calmo && f > 0.2 && f < 0.75, cor);
      return;
    }
    const time = [pet, ...pet.equipe], cabem = PD.faltaEscolher(pet) ? 0 : PD.EQUIPE.vagas - time.length;
    // Lugares vazios: um convite para trazer outro ovo.
    if (cabem > 0) CANTOS.slice(0, PD.EQUIPE.vagas).forEach(([cx, pe], lugar) => {
      if (time.some((q) => q.lugar === lugar)) return;
      ctx.globalAlpha = 0.5; bolha(cx, pe - 2, 17, '#1d163355', true); ctx.globalAlpha = 0.85;
      ret(cx - 1, pe - 6, 3, 9, '#ffffff'); ret(cx - 4, pe - 3, 9, 3, '#ffffff'); ctx.globalAlpha = 1;
    });
    for (const q of time.filter((g) => !g.viagem).sort((a, b) => canto(a.lugar)[1] - canto(b.lugar)[1])) morador(q, t);
    achados(t);
  }
  function morador(q, t) {
    const eu = q === pet, [cx, pe] = canto(q.lugar), ovo = q.id === 'ovo', dorme = PD.dormindo(q, Date.now()), tempo = t + q.lugar * 737;
    const { l: larg, a: alt } = PD.FOLHAS[q.id], v = (passeio[q.lugar] ??= { x: 0, destino: 0, virado: false }), cor = PD.tinta(q);
    let pose = dorme || (Math.floor(tempo / 180) % 23 === 0 && !ovo) ? 'dorme' : 'normal', pulo = Math.floor(tempo / 500) % 2, dx = 0;
    const comendo = eu && anim?.tipo === 'comer';
    if (ovo) { pulo = 0; v.x = 0; if (q.idade >= PD.ESTAGIOS.ovo.dura / 2) pose = 'aberta'; dx = eu && anim?.tipo === 'balanco' ? Math.round(Math.sin(t / 30) * 2) : 0; }
    else if (comendo) { pose = Math.floor(t / 180) % 2 ? 'aberta' : 'normal'; v.virado = false; pulo = 0; }
    else if (!dorme && !q.doente && !calmo) {
      if (Math.abs(v.destino - v.x) < 1) { if (Math.random() < 0.01) v.destino = (Math.random() - 0.5) * (q.lugar ? 16 : 40); }
      else { v.virado = v.destino > v.x; v.x += Math.sign(v.destino - v.x) * 0.5; pulo = Math.floor(tempo / 160) % 2 * 2; }
    }
    if (dorme) pulo = 0;
    const px = Math.max(-6, Math.min(CASA_L - T + 6, cx + v.x - T / 2)) + dx, py = pe - T + 1 - pulo;
    cocos(q, cx, pe);
    bolha(px + T / 2, pe, Math.max(12, larg / 2), '#1d163344', true);
    if (eu && pet.equipe.length) { bolha(px + T / 2, pe, Math.max(14, larg / 2 + 3), '#ffe14a'); }
    if (!ovo) PD.desenharAura(ctx, q.id, pose, px, py, v.virado && cor?.mutacao ? 'comum' : cor, t, calmo);
    figura(q.id, pose, px, py, v.virado, false, cor);
    if (eu && pet.equipe.length) { const sx = Math.round(px + T / 2), sy = Math.max(2, pe - alt - 12 + (Math.floor(t / 350) % 2)); ret(sx - 4, sy, 9, 2, '#1d1633'); ret(sx - 3, sy, 7, 2, '#ffe14a'); ret(sx - 2, sy + 2, 5, 1, '#ffe14a'); ret(sx - 1, sy + 3, 3, 1, '#ffe14a'); ret(sx, sy + 4, 1, 1, '#ffe14a'); }
    if (comendo) {
      const f = (t - anim.ini) / anim.dur, corte = Math.floor(f * 4) * 3;
      ctx.drawImage(IMG[anim.item], 0, 0, 12, Math.max(0, 12 - corte), Math.round(px + (T - larg) / 2) - 10, pe - 8 - Math.round(alt * 0.4) + corte, 12, Math.max(0, 12 - corte));
    }
    const bx = Math.min(CASA_L - 14, px + (T + larg) / 2 - 6), by = Math.max(4, pe - alt - 10), ic = t - coracao; // balão ao lado da cabeça
    if (eu && ic < 900) desenharCoracao(bx, by - ic / 90);
    else if (dorme) { const z = Math.floor(tempo / 600) % 3; for (let i = 0; i <= z; i++) letraZ(bx + i * 6, by + 6 - i * 9, 3 + i); }
    else if (q.doente) { ret(bx, by, 11, 11, '#fff'); ret(bx + 4, by + 2, 3, 7, '#d93a34'); ret(bx + 2, by + 4, 7, 3, '#d93a34'); }
    else if (!ovo && (q.fome === 0 || q.animo === 0) && Math.floor(t / 400) % 2) { ret(bx + 3, by - 2, 4, 8, '#e02c62'); ret(bx + 3, by + 8, 4, 3, '#e02c62'); }
    else if (!eu && !ovo && q.fome === 1) { ctx.drawImage(IMG.carne, bx, by, 12, 12); }
    else if (!eu && ovo && !q.calor && Math.floor(t / 600) % 2) { ret(bx + 3, by, 2, 8, '#5fc9ea'); ret(bx, by + 3, 8, 2, '#5fc9ea'); }
  }
  function letraZ(a, b, n) { ret(a, b, n + 1, 1, '#fff'); ret(a, b + n, n + 1, 1, '#fff'); for (let i = 0; i < n; i++) ret(a + n - i, b + i, 1, 1, '#fff'); }

  let ultimo = 0;
  function quadro(t) {
    requestAnimationFrame(quadro);
    if (mira) $('cursor').style.left = `${posicao(t) * 100}%`;
    if (modo === 'batalha') return cenaBatalha(t); // em tempo real, todo quadro conta
    if (modo === 'jogo' || t - ultimo < 32) return; // o mini game tem a própria tela
    ultimo = t;
    if (anim && t - anim.ini >= anim.dur) { const f = anim.fim; anim = null; f?.(); }
    if (modo === 'treino') { fundo(t); cenaTreino(t); } else cenaCasa(t);
  }

  $('cena').onclick = (e) => {
    if (modo !== 'casa' || anim) return;
    const { left, top, width } = $('cena').getBoundingClientRect(), a = (e.clientX - left) * CASA_L / width, b = (e.clientY - top) * CASA_L / width;
    // A trouxinha é pequena, então vale tocar em volta dela.
    if (b > PISO - 6 && LUGARES.slice(0, pet.achados.n).some((x) => a > x - 7 && a < x + 17)) return pegarAchado();
    const perto = (lugar, alto, meia) => { const [cx, pe] = canto(lugar), x = cx + (passeio[lugar]?.x ?? 0); return Math.abs(a - x) < meia && b < pe + 6 && b > pe - alto; };
    // Do que está na frente para o que está atrás.
    const time = [pet, ...pet.equipe].filter((q) => !q.viagem).sort((x, y) => canto(y.lugar)[1] - canto(x.lugar)[1]);
    const alvo = time.find((q) => { const f = PD.FOLHAS[q.id]; return perto(q.lugar, Math.max(30, f.a + 4), Math.max(16, f.l / 2)); });
    if (alvo && alvo !== pet) return selecionar(pet.equipe.indexOf(alvo));
    if (!alvo && !PD.faltaEscolher(pet) && PD.podeAbrirOvo(pet).ok && CANTOS.slice(0, PD.EQUIPE.vagas).some((_, l) => !PD.noLugar(pet, l) && perto(l, 26, 22))) { som('toque'); return abrirOutroOvo(); }
    tocarNoPet();
  };
  function tocarNoPet() {
    if (PD.faltaEscolher(pet)) return abrirEscolha();
    if (pet.id === 'ovo') {
      anim = { tipo: 'balanco', ini: performance.now(), dur: 200 };
      falar(PD.aquecer(pet).msg);
      som('toque'); vibrar(20);
      salvar(); pintarPainel();
    } else if (!PD.dormindo(pet, Date.now())) {
      const { contou } = PD.acariciar(pet);
      falar(pet.doente ? `${nome()} geme baixinho.` : contou ? `${nome()} gostou do carinho! Amizade +${PD.AMIZADE.carinho}.` : `${nome()} já está cheio de mimo. Volte daqui a pouco.`);
      if (!pet.doente) { som('feliz'); vibrar(30); coracao = performance.now(); contar('carinho'); salvar(); pintarPainel(); }
    }
  }

  let parado = false, ausencia = [];
  function relogio() {
    if (parado || escolhendo) return;
    const livre = modo === 'casa' && !anim && !$('janela').open;
    if (chegou && livre) { if (chegou.acao === 'adotar') adotar(chegou.linha); else return perguntarQual(chegou); }
    // Durante uma luta ou treino o tempo espera: é compensado na volta.
    if (PD.faltaEscolher(pet)) { // o tempo só começa depois da escolha
      pet.relogio = pet.visto = Date.now();
      if (livre && !pet.opcoes.tutorial.includes('ovo')) { pet.opcoes.tutorial.push('ovo'); abrirEscolha(); }
      return pintarPainel();
    }
    if (modo === 'casa' && !anim) {
      const sumiu = Date.now() - pet.relogio, fora = sumiu > 10 * 60000, antes = PD.fotoDaAusencia(pet, pet.relogio);
      const eventos = PD.avancarTime(pet, Date.now()), partiu = eventos.some((e) => e.tipo === 'partiu');
      if (!partiu) PD.visitar(pet, Date.now());
      tratar(eventos);
      if (fora && eventos.some((e) => e.tipo === 'descuido')) falar('Sentiram sua falta e passaram aperto.', 6000);
      if (eventos.length) salvar(false);
      if (pet.achados.n > antes.achados && !fora && Date.now() > falaAte) falar(`${nome()} achou alguma coisa no chão!`, 5000);
      if (sumiu > 3 * 3600000 && !partiu) ausencia = PD.resumoDaAusencia(antes, pet, eventos, Date.now());
      if (ausencia.length && livre && !$('janela').open) {
        abrir('Enquanto você esteve fora', [el('ul', { className: 'rotas' }, ...ausencia.splice(0).map((l) => el('li', {}, l))), fechar('Ver como ele está')], 'ausencia');
      }
      proximaEvolucao();
      if (livre && modo === 'casa' && !fila.length && !$('janela').open) {
        if (Date.now() > falaAte) conferirConquistas();
        mostrarTutorial();
        if (novidades.length && !$('janela').open) abrirNovidades();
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
      sincronizarSocial();
    }
    if (volta && PD.aparelho.passosLigados()) PD.aparelho.lerPassos();
    relogio();
  };
  document.addEventListener('visibilitychange', () => (document.hidden ? PD.pausar() : PD.retomar()));
  setInterval(() => parado || salvar(false), 15000);
  setInterval(() => parado || subir(), 10000);
  setInterval(() => parado || modo !== 'casa' || !(social?.perfil || pet.envios.length) || Date.now() - ultimoSocial < 180000 || sincronizarSocial(), 20000);
  setInterval(() => parado || !PD.aparelho.passosLigados() || PD.aparelho.lerPassos(), 60000);
  setInterval(relogio, 500);
  setInterval(() => parado || PD.sincronizar(), 5000);
  PD.carregarSprites().then(async () => {
    requestAnimationFrame(quadro);
    pintarPainel();
    await buscar();
    relogio(); salvar(false); PD.sincronizar();
    procurarVersao();
    sincronizarSocial();
    if (PD.aparelho.passosLigados()) PD.aparelho.lerPassos();
    // Quem atualizou com o pet já nascido também recebe a oferta de avisos.
    if (PD.aparelho.existe && pet.id !== 'ovo' && !pet.opcoes.avisos && !pet.opcoes.perguntou && !$('janela').open) oferecerAvisos();
  });
})((globalThis.PD ??= {}));
