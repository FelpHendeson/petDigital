// Catálogo: criaturas, estágios e regras de evolução. Mexa aqui para balancear o jogo.
(function (PD) {
  // Tempos em minutos de jogo. "dura" = idade mínima no estágio para evoluir;
  // "heranca" = poder que o próximo ovo recebe.
  PD.ESTAGIOS = {
    ovo: { nome: 'Ovo', dura: 10 },
    bebe: { nome: 'Bebê', dura: 10, fome: 5, animo: 7, coco: 9, tetoPoder: 0, heranca: 0 },
    novato: { nome: 'Novato', dura: 12 * 60, fome: 60, animo: 70, coco: 150, tetoPoder: 25, heranca: 0 },
    campeao: { nome: 'Campeão', dura: 36 * 60, fome: 75, animo: 90, coco: 180, tetoPoder: 60, heranca: 1 },
    supremo: { nome: 'Supremo', dura: 72 * 60, fome: 90, animo: 110, coco: 200, tetoPoder: 120, heranca: 3 },
    lendario: { nome: 'Lendário', dura: Infinity, fome: 100, animo: 120, coco: 220, tetoPoder: 180, heranca: 6 },
  };

  // Números das regras. O Guia do jogo lê daqui, então o texto nunca fica diferente do que acontece.
  PD.REGRAS = {
    calorMax: 4,
    tolerancia: 20, // minutos com barra zerada até contar como descuido
    adoeceFome: 360, adoeceSujeira: 60, docesSeguidos: 6,
    recuperacao: 30, // minutos de repouso depois do remédio
    fatal: 48 * 60, // minutos reais, acordado, sem remédio depois que o jogador viu a doença
    abandono: 7, avisosAbandono: [5, 6.5], // dias reais sem abrir o jogo
    energia: 20, // minutos para recuperar 1 de energia
    herancaMax: 40,
  };

  // "tecnica" e "final" são os ataques que toda criatura do elemento aprende.
  PD.ELEMENTOS = {
    neutro: { nome: 'Neutro', vence: '', cor: '#d8d4e6' },
    fogo: { nome: 'Fogo', vence: 'planta', cor: '#ff8a2e', tecnica: 'Brasa Viva', efeito: 'queima', final: 'Erupção' },
    planta: { nome: 'Planta', vence: 'raio', cor: '#8ee04a', tecnica: 'Raiz Faminta', efeito: 'drena', final: 'Selva Furiosa' },
    raio: { nome: 'Raio', vence: 'agua', cor: '#ffe14a', tecnica: 'Choque', efeito: 'paralisa', final: 'Tempestade' },
    agua: { nome: 'Água', vence: 'fogo', cor: '#5fc9ea', tecnica: 'Casco de Gelo', efeito: 'escudo', final: 'Maremoto' },
    luz: { nome: 'Luz', vence: 'sombra', cor: '#fff3a0', tecnica: 'Alvorada', efeito: 'cura', final: 'Clarão Eterno' },
    sombra: { nome: 'Sombra', vence: 'luz', cor: '#b05cff', tecnica: 'Maldição', efeito: 'fraqueza', final: 'Eclipse' },
  };
  PD.EFEITOS = {
    queima: 'O rival perde vida por 3 turnos.',
    drena: 'Recupera metade do dano em vida.',
    paralisa: 'O rival perde a vez.',
    escudo: 'Corta pela metade o próximo golpe do rival.',
    cura: 'Recupera um quinto da vida.',
    fraqueza: 'O rival bate mais fraco por 2 turnos.',
  };
  PD.TIPOS = {
    guardiao: { nome: 'Guardião', vence: 'glitch' },
    glitch: { nome: 'Glitch', vence: 'fera' },
    fera: { nome: 'Fera', vence: 'guardiao' },
  };

  // Cada linha: id, nome, estágio, elemento, tipo, poder base, golpe especial.
  PD.CRIATURAS = Object.fromEntries([
    ['ovo', 'Ovo', 'ovo', 'neutro', 'guardiao', 0, ''],
    ['fagulim', 'Fagulim', 'bebe', 'fogo', 'fera', 5, 'Faísca'],
    ['gotim', 'Gotim', 'bebe', 'agua', 'guardiao', 5, 'Bolha'],
    ['nevim', 'Nevim', 'bebe', 'luz', 'glitch', 5, 'Floco'],

    ['brasalto', 'Brasalto', 'novato', 'fogo', 'fera', 20, 'Sopro de Brasa'],
    ['faisquito', 'Faisquito', 'novato', 'raio', 'glitch', 20, 'Estalo'],
    ['musgoto', 'Musgoto', 'novato', 'planta', 'guardiao', 20, 'Chuva de Folhas'],
    ['marulho', 'Marulho', 'novato', 'agua', 'fera', 20, 'Jato Salgado'],
    ['lumico', 'Lumico', 'novato', 'luz', 'guardiao', 20, 'Pisca-Pisca'],
    ['breuzim', 'Breuzim', 'novato', 'sombra', 'glitch', 20, 'Susto'],

    ['fornalux', 'Fornalux', 'campeao', 'fogo', 'guardiao', 45, 'Fornalha Rubra'],
    ['magmoro', 'Magmoro', 'campeao', 'fogo', 'glitch', 46, 'Punho de Lava'],
    ['raiozil', 'Raiozil', 'campeao', 'raio', 'fera', 47, 'Presa Voltaica'],
    ['florumbra', 'Florumbra', 'campeao', 'planta', 'guardiao', 45, 'Punho de Raiz'],
    ['espinhaco', 'Espinhaço', 'campeao', 'planta', 'fera', 46, 'Rajada de Espinhos'],
    ['marejao', 'Marejão', 'campeao', 'agua', 'guardiao', 45, 'Onda Alta'],
    ['gelurso', 'Gelurso', 'campeao', 'agua', 'fera', 47, 'Patada Glacial'],
    ['auralume', 'Auralume', 'campeao', 'luz', 'guardiao', 46, 'Pena de Luz'],
    ['penumbro', 'Penumbro', 'campeao', 'sombra', 'fera', 46, 'Garra Noturna'],
    ['lodaco', 'Lodaço', 'campeao', 'sombra', 'glitch', 40, 'Onda de Lodo'],

    ['solarion', 'Solárion', 'supremo', 'fogo', 'guardiao', 88, 'Coroa Solar'],
    ['vulcanor', 'Vulcanor', 'supremo', 'fogo', 'glitch', 90, 'Cratera'],
    ['trovanor', 'Trovanor', 'supremo', 'raio', 'fera', 90, 'Juízo do Trovão'],
    ['silvarca', 'Silvarca', 'supremo', 'planta', 'guardiao', 86, 'Floresta Viva'],
    ['rosargo', 'Rosargo', 'supremo', 'planta', 'glitch', 89, 'Jardim de Garras'],
    ['abissaur', 'Abissaur', 'supremo', 'agua', 'fera', 88, 'Pressão Abissal'],
    ['glaciarca', 'Glaciarca', 'supremo', 'agua', 'guardiao', 90, 'Era do Gelo'],
    ['alvorel', 'Alvorel', 'supremo', 'luz', 'guardiao', 88, 'Lança da Aurora'],
    ['noturnix', 'Noturnix', 'supremo', 'sombra', 'fera', 90, 'Voo sem Lua'],
    ['eclipsor', 'Eclipsor', 'supremo', 'sombra', 'glitch', 95, 'Noite Total'],

    ['fenixal', 'Fenixal', 'lendario', 'fogo', 'guardiao', 145, 'Renascer das Cinzas'],
    ['astravolt', 'Astravolt', 'lendario', 'raio', 'fera', 147, 'Relâmpago Estelar'],
    ['arborion', 'Arborion', 'lendario', 'planta', 'guardiao', 144, 'Raiz do Mundo'],
    ['leviatar', 'Leviatar', 'lendario', 'agua', 'fera', 146, 'Dilúvio'],
    ['celestiel', 'Celestiel', 'lendario', 'luz', 'guardiao', 148, 'Mil Asas'],
    ['umbralis', 'Umbralis', 'lendario', 'sombra', 'glitch', 150, 'Buraco Negro'],
  ].map(([id, nome, estagio, elemento, tipo, base, golpe]) => [id, { nome, estagio, elemento, tipo, base, golpe }]));

  // Rotas de evolução, na ordem em que são testadas: vale a primeira com todas as condições cumpridas.
  // Rota sem condição é o caminho padrão. As contagens são só do estágio atual.
  PD.ROTAS = {
    ovo: ['fagulim', 'gotim', 'nevim'].map((id) => [id, { sorteio: id }]),
    fagulim: [['breuzim', { faminto: true }], ['faisquito', { dieta: 'doce' }], ['brasalto', {}]],
    gotim: [['breuzim', { faminto: true }], ['musgoto', { dieta: 'doce' }], ['brasalto', { dieta: 'carne' }], ['marulho', {}]],
    nevim: [['breuzim', { faminto: true }], ['lumico', { dieta: 'doce' }], ['marulho', {}]],

    brasalto: [['lodaco', { errosMin: 4 }], ['raiozil', { vitorias: 5 }], ['magmoro', { treinos: 10 }], ['fornalux', {}]],
    faisquito: [['lodaco', { errosMin: 4 }], ['auralume', { vitorias: 5, errosMax: 1 }], ['magmoro', { treinos: 10 }], ['raiozil', {}]],
    musgoto: [['lodaco', { errosMin: 4 }], ['raiozil', { vitorias: 5 }], ['espinhaco', { treinos: 10 }], ['florumbra', {}]],
    marulho: [['lodaco', { errosMin: 4 }], ['gelurso', { vitorias: 5 }], ['espinhaco', { treinos: 10 }], ['marejao', {}]],
    lumico: [['penumbro', { errosMin: 4 }], ['gelurso', { treinos: 10 }], ['auralume', {}]],
    breuzim: [['lodaco', { errosMin: 4 }], ['auralume', { vitorias: 5, errosMax: 0 }], ['penumbro', {}]],

    fornalux: [['solarion', { vitorias: 5, errosMax: 3 }], ['vulcanor', { vitorias: 5, errosMin: 4 }]],
    magmoro: [['solarion', { vitorias: 5, errosMax: 0 }], ['vulcanor', { vitorias: 5 }]],
    raiozil: [['trovanor', { vitorias: 5, errosMax: 3 }], ['noturnix', { vitorias: 8, errosMin: 4 }]],
    florumbra: [['silvarca', { vitorias: 5, errosMax: 3 }], ['rosargo', { vitorias: 5, errosMin: 4 }]],
    espinhaco: [['trovanor', { vitorias: 8, treinos: 15 }], ['rosargo', { vitorias: 5 }]],
    marejao: [['glaciarca', { vitorias: 5, treinos: 15 }], ['abissaur', { vitorias: 5 }]],
    gelurso: [['abissaur', { vitorias: 5, errosMin: 4 }], ['glaciarca', { vitorias: 5 }]],
    auralume: [['alvorel', { vitorias: 5, errosMax: 3 }], ['noturnix', { vitorias: 5, errosMin: 4 }]],
    penumbro: [['alvorel', { vitorias: 8, errosMax: 0 }], ['noturnix', { vitorias: 5 }]],
    lodaco: [['rosargo', { vitorias: 6, errosMax: 0 }], ['eclipsor', { vitorias: 10 }]],

    solarion: [['celestiel', { vitorias: 20, errosMax: 0 }], ['fenixal', { vitorias: 10, treinos: 20, errosMax: 2 }]],
    vulcanor: [['umbralis', { vitorias: 15, errosMin: 4 }], ['fenixal', { vitorias: 10, treinos: 20, errosMax: 2 }]],
    trovanor: [['astravolt', { vitorias: 10, treinos: 20, errosMax: 2 }]],
    silvarca: [['celestiel', { vitorias: 20, errosMax: 0 }], ['arborion', { vitorias: 10, treinos: 20, errosMax: 2 }]],
    rosargo: [['umbralis', { vitorias: 15, errosMin: 4 }], ['arborion', { vitorias: 10, treinos: 20, errosMax: 2 }]],
    abissaur: [['leviatar', { vitorias: 10, treinos: 20, errosMax: 2 }]],
    glaciarca: [['astravolt', { vitorias: 20, treinos: 10 }], ['leviatar', { vitorias: 10, treinos: 20, errosMax: 2 }]],
    alvorel: [['celestiel', { vitorias: 10, treinos: 20, errosMax: 2 }]],
    noturnix: [['astravolt', { vitorias: 20, errosMax: 0 }], ['umbralis', { vitorias: 10, treinos: 20 }]],
    eclipsor: [['celestiel', { vitorias: 20, errosMax: 0 }], ['umbralis', { vitorias: 10, treinos: 20 }]],
  };

  // Variantes nascem com o ovo e ficam por toda a vida. "cor" é uma matriz de cor 3x4
  // (vermelho, verde e azul de saída; quarta coluna soma), aplicada aqui e nos widgets do Android.
  PD.VARIANTES = {
    comum: { nome: 'Comum', chance: 0, efeito: 'As cores de sempre.' },
    aurora: { nome: 'Aurora', chance: 0.12, efeito: 'O ânimo cai mais devagar.', cor: [0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0] },
    noturna: { nome: 'Noturna', chance: 0.1, efeito: 'Recupera energia mais rápido.', cor: [0.45, 0.1, 0.15, 0, 0.1, 0.4, 0.15, 0, 0.25, 0.25, 0.6, 24] },
    cristal: { nome: 'Cristal', chance: 0.07, efeito: 'Tem mais vida nas batalhas.', cor: [0.35, 0.3, 0.15, 60, 0.2, 0.55, 0.2, 60, 0.2, 0.35, 0.45, 80] },
    dourada: { nome: 'Dourada', chance: 0.03, efeito: 'Ganha metade a mais de moedas em batalhas.', cor: [0.5, 0.7, 0.2, 10, 0.4, 0.55, 0.15, -8, 0.15, 0.2, 0.1, -10] },
  };

  // Usados pela Mochila. "usar" altera o pet e devolve false quando não faria efeito.
  PD.ITENS = {
    fruta: { nome: 'Fruta elétrica', preco: 15, efeito: 'Energia +3', usar: (p) => p.energia < PD.MAX_ENERGIA && ((p.energia = Math.min(PD.MAX_ENERGIA, p.energia + 3)), true) },
    bola: { nome: 'Bola', preco: 20, efeito: 'Ânimo +2, sem doce', usar: (p) => p.animo < PD.MAX && ((p.animo = Math.min(PD.MAX, p.animo + 2)), (p.minTriste = p.cAnimo = 0), true) },
    banquete: { nome: 'Banquete', preco: 30, efeito: 'Enche fome e ânimo', usar: (p) => (p.fome < PD.MAX || p.animo < PD.MAX) && ((p.fome = p.animo = PD.MAX), (p.minFome = p.minTriste = p.cFome = p.cAnimo = 0), true) },
    amuleto: { nome: 'Amuleto', preco: 45, efeito: 'Mais vida na próxima batalha', usar: (p) => !p.amuleto && (p.amuleto = true) },
    elixir: { nome: 'Elixir', preco: 60, efeito: 'Apaga um descuido', usar: (p) => p.erros > 0 && (p.erros--, true) },
    prisma: { nome: 'Prisma', preco: 150, efeito: 'Muda a variante de cor', usar: (p) => PD.trocarVariante(p) },
  };

  PD.CENARIOS = {
    campo: { nome: 'Campo', preco: 0 },
    praia: { nome: 'Praia', preco: 80 },
    vulcao: { nome: 'Vulcão', preco: 120 },
    espaco: { nome: 'Espaço', preco: 200 },
  };

  // Três destas são sorteadas a cada dia.
  PD.MISSOES = {
    carne: { nome: 'Dar 4 carnes', meta: 4 },
    carinho: { nome: 'Fazer carinho 5 vezes', meta: 5 },
    limpar: { nome: 'Limpar a sujeira 2 vezes', meta: 2 },
    treino: { nome: 'Treinar 3 vezes', meta: 3 },
    mosca: { nome: 'Acertar os 3 golpes de um treino', meta: 1 },
    batalha: { nome: 'Lutar 3 batalhas', meta: 3 },
    vitoria: { nome: 'Vencer 2 batalhas', meta: 2 },
  };
  // Um por dia em que o jogo é aberto, em ciclo. Faltar um dia não faz perder o lugar.
  PD.PRESENTES = [{ moedas: 15 }, { item: 'fruta' }, { moedas: 25 }, { item: 'bola' }, { moedas: 35 }, { item: 'banquete' }, { item: 'prisma' }];

  // "valor" diz quanto já foi feito; as vitórias e os treinos somam todas as gerações.
  const vitorias = (p) => p.total.vitorias + p.totalVitorias, treinos = (p) => p.total.treinos + p.treinos;
  const chegou = (estagio) => (p) => (p.dex.some((id) => PD.CRIATURAS[id].estagio === estagio) ? 1 : 0);
  PD.CONQUISTAS = {
    nascer: { nome: 'Olá, mundo', desc: 'Choque o primeiro ovo', meta: 1, moedas: 10, valor: chegou('bebe') },
    vencer1: { nome: 'Primeira vitória', desc: 'Vença uma batalha', meta: 1, moedas: 10, valor: vitorias },
    vencer25: { nome: 'Lutador', desc: 'Vença 25 batalhas', meta: 25, moedas: 40, valor: vitorias },
    vencer100: { nome: 'Invicto? Quase', desc: 'Vença 100 batalhas', meta: 100, moedas: 120, valor: vitorias },
    treinar10: { nome: 'Suando a camisa', desc: 'Treine 10 vezes', meta: 10, moedas: 20, valor: treinos },
    treinar100: { nome: 'Disciplina', desc: 'Treine 100 vezes', meta: 100, moedas: 100, valor: treinos },
    campeao: { nome: 'Gente grande', desc: 'Chegue a um Campeão', meta: 1, moedas: 30, valor: chegou('campeao') },
    supremo: { nome: 'Força suprema', desc: 'Chegue a um Supremo', meta: 1, moedas: 60, valor: chegou('supremo') },
    lendario: { nome: 'Lenda viva', desc: 'Chegue a um Lendário', meta: 1, moedas: 150, valor: chegou('lendario') },
    formas10: { nome: 'Explorador', desc: 'Descubra 10 formas', meta: 10, moedas: 40, valor: (p) => p.dex.length },
    formas20: { nome: 'Pesquisador', desc: 'Descubra 20 formas', meta: 20, moedas: 80, valor: (p) => p.dex.length },
    formasTodas: { nome: 'Mapa completo', desc: 'Descubra todas as formas', meta: Object.keys(PD.CRIATURAS).length, moedas: 300, valor: (p) => p.dex.length },
    cor1: { nome: 'Cor rara', desc: 'Tenha um pet de variante', meta: 1, moedas: 30, valor: (p) => p.dexVariantes.length },
    geracao3: { nome: 'Em família', desc: 'Chegue à 3ª geração', meta: 3, moedas: 40, valor: (p) => p.geracao },
    heranca10: { nome: 'Boa herança', desc: 'Tenha um pet com herança +10', meta: 10, moedas: 80, valor: (p) => p.heranca },
    cenarios: { nome: 'Viajante', desc: 'Tenha todos os cenários', meta: Object.keys(PD.CENARIOS).length, moedas: 60, valor: (p) => p.cenarios.length },
  };

  PD.PREMIO_MISSAO = 15;
  PD.PREMIO_VITORIA = { novato: 10, campeao: 18, supremo: 28, lendario: 40 };
})((globalThis.PD ??= {}));
