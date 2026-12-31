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
    fusao: { nome: 'Fusão', dura: Infinity, fome: 100, animo: 120, coco: 220, tetoPoder: 220, heranca: 8 }, // só juntando dois pets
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
    queima: 'O rival perde vida por 3 segundos.',
    drena: 'Recupera metade do dano em vida.',
    paralisa: 'O rival fica parado por 1 segundo.',
    escudo: 'Corta pela metade o próximo golpe do rival.',
    cura: 'Recupera um décimo da vida.',
    fraqueza: 'Os 2 próximos golpes do rival saem mais fracos.',
  };
  PD.TIPOS = {
    guardiao: { nome: 'Guardião', vence: 'glitch', presente: 'fruta' }, // "presente": o que mais agrada um rival do tipo
    glitch: { nome: 'Glitch', vence: 'fera', presente: 'bola' },
    fera: { nome: 'Fera', vence: 'guardiao', presente: 'banquete' },
  };

  // Como voa o golpe próprio de cada elemento: velocidade, tamanho, e o que faz no caminho ("cresce" até este tamanho,
  // "segue" o alvo tantos radianos por segundo). A força é a mesma para todos.
  PD.TIROS = {
    neutro: { vel: 175, raio: 7, como: 'voa reto' },
    fogo: { vel: 190, raio: 8, como: 'voa reto e depressa' },
    planta: { vel: 160, raio: 5, cresce: 15, como: 'cresce no caminho, melhor de longe' },
    raio: { vel: 270, raio: 5, como: 'fino e muito rápido' },
    agua: { vel: 135, raio: 13, como: 'onda larga e lenta' },
    luz: { vel: 200, raio: 6, prepara: 0.08, como: 'sai quase na hora' },
    sombra: { vel: 145, raio: 7, segue: 1, como: 'faz curva atrás do alvo' },
  };
  // Jeito de lutar do rival, pelo tipo: distância que prefere, vezes a pausa e o reflexo, gosto pela investida, passos por mudança de rumo.
  PD.ESTILOS = {
    guardiao: { longe: 120, pausa: 1.1, reflexo: 1.3, investida: 0.5, muda: 34, como: 'fica longe e se esquiva mais' },
    glitch: { longe: 95, pausa: 1, reflexo: 1, investida: 1, muda: 10, salta: 0.3, como: 'muda de rumo a toda hora e salta sem avisar' },
    fera: { longe: 70, pausa: 0.92, reflexo: 0.8, investida: 2.5, muda: 26, como: 'parte para cima e bate de perto' },
  };

  // Batalha em tempo real (arena.js). Tempos em segundos, distâncias em pontos da arena, que tem 240 de largura.
  PD.BATALHA = {
    dura: 90, // no fim do tempo vence quem tiver a maior parte da vida
    passo: 70, // velocidade de quem tem a Agilidade equilibrada
    esquiva: { recarga: 1.6, dura: 0.2, livre: 0.3, vel: 300 }, // "livre": tempo em que nada acerta
    contra: 0.5, contraDura: 2.5, // força a mais no golpe seguinte a uma esquiva na hora certa, e por quanto tempo vale
    paralisa: 1.1,
    entreTiros: 1.6, // golpes que voam, o próprio e os herdados, esperam ao menos isto um do outro
    entrada: 0.8, esperaTroca: 4, duraPorPet: 45, // segundos: proteção de quem entra, espera entre trocas, tempo a mais por pet do treinador
    dano: 0.32, queima: 0.03, cura: 0.1, // tamanho de todo dano; partes da vida que o fogo tira por segundo e que a cura devolve
    forcaRival: 0.92, avisoRival: 1.7, // força dos golpes do rival; quanto ele demora a mais para preparar cada um
    ia: [[1.5, 0.2, 0.2], [1.4, 0.27, 0.15], [1.35, 0.33, 0.12], [1.3, 0.38, 0.1], [1.25, 0.42, 0.08]], // do Novato à Fusão: pausa entre golpes, reflexo, erro de mira
    alerta: 1.9, // vezes o reflexo do rival logo depois de apanhar: apertar tudo de uma vez rende pouco
    furia: 0.75, // o chefe, com metade da vida, passa a esperar só esta parte entre os golpes
    perfil: 0.25, // quanto pesa ter treinado um atributo mais do que os outros. Treino por igual não muda nada.
  };

  // Cada linha: id, nome, estágio, elemento, tipo, poder base, golpe especial.
  PD.CRIATURAS = Object.fromEntries([
    ['ovo', 'Ovo', 'ovo', 'neutro', 'guardiao', 0, ''],
    ['fagulim', 'Fagulim', 'bebe', 'fogo', 'fera', 5, 'Faísca'],
    ['gotim', 'Gotim', 'bebe', 'agua', 'guardiao', 5, 'Bolha'],
    ['nevim', 'Nevim', 'bebe', 'luz', 'glitch', 5, 'Floco'],
    ['brotim', 'Brotim', 'bebe', 'planta', 'guardiao', 5, 'Semente'],
    ['zapim', 'Zapim', 'bebe', 'raio', 'fera', 5, 'Cosquinha'],
    ['sombrim', 'Sombrim', 'bebe', 'sombra', 'glitch', 5, 'Buu'],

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

    ['geiserion', 'Geiserion', 'fusao', 'agua', 'guardiao', 172, 'Gêiser Titânico'],
    ['queimandra', 'Queimandra', 'fusao', 'fogo', 'fera', 174, 'Floresta em Brasa'],
    ['tempestral', 'Tempestral', 'fusao', 'raio', 'fera', 175, 'Olho do Furacão'],
    ['florastrio', 'Florástrio', 'fusao', 'planta', 'glitch', 171, 'Primavera Estelar'],
    ['crepuscor', 'Crepuscor', 'fusao', 'luz', 'guardiao', 176, 'Último Raio de Sol'],
    ['umbravo', 'Umbravo', 'fusao', 'sombra', 'glitch', 178, 'Abismo Faminto'],
  ].map(([id, nome, estagio, elemento, tipo, base, golpe]) => [id, { nome, estagio, elemento, tipo, base, golpe }]));

  // Famílias que se dividem em três caminhos no Campeão, cada um puxado por um atributo.
  // elemento, [bebê, novato], depois atributo: [Campeão, Supremo, Lendário]. Tudo em "Nome/Golpe próprio"; o id sai do nome.
  const FAMILIAS = [
    ['sombra', ['Cranim/Dentinho', 'Ossito/Osso Voador'], {
      forca: ['Duelosso/Corte Duplo', 'Retalhosso/Dança das Lâminas', 'Ossoberano/Juízo das Duas Espadas'],
      defesa: ['Escudosso/Pancada de Escudo', 'Baluosso/Muralha de Ossos', 'Catacumbro/Portão da Cripta'],
      mente: ['Cajadosso/Fogo-Fátuo', 'Necrosso/Mãos do Além', 'Lichtar/Réquiem Eterno'] }],
    ['sombra', ['Morcim/Guincho', 'Morcegui/Mordidinha'], {
      forca: ['Presanoite/Presas Cruéis', 'Vampirro/Garra Escarlate', 'Draculor/Lua de Sangue'],
      defesa: ['Gargulito/Asa de Pedra', 'Gargulorde/Queda da Torre', 'Catedragor/Sino da Meia-Noite'],
      mente: ['Hipnoite/Olhar Hipnótico', 'Condenoite/Enxame Sombrio', 'Nosferion/Noite sem Fim'] }],
    ['fogo', ['Lobrim/Fagulha', 'Lobrasa/Uivo Quente'], {
      forca: ['Presardente/Mordida em Brasa', 'Fenrubro/Fúria da Alcateia', 'Fenragnar/Presa do Fim'],
      defesa: ['Lobarmado/Ombrada de Ferro', 'Lobastião/Forja Viva', 'Cerberor/Três Bocas de Fogo'],
      agilidade: ['Correbrasa/Trilha de Fogo', 'Rastrofogo/Rasante Ígneo', 'Cometor/Cauda de Cometa'] }],
    ['fogo', ['Dracim/Bafinho', 'Dracito/Sopro Curto'], {
      forca: ['Dracorte/Garra Flamejante', 'Dragoflama/Rugido de Fogo', 'Dragomante/Fúria do Dragão'],
      defesa: ['Dracasco/Escama Quente', 'Dracouraça/Couraça de Magma', 'Dracastelo/Fortaleza em Chamas'],
      mente: ['Dracinza/Runa de Cinza', 'Dracomago/Selo Ígneo', 'Pirodraco/Sol em Miniatura'] }],
    ['agua', ['Tubim/Borrifo', 'Tubarito/Nadadeira'], {
      forca: ['Tubacerra/Serra de Dentes', 'Serratuba/Mandíbula de Aço', 'Megalodor/Boca do Oceano'],
      defesa: ['Tubâncora/Âncora Girante', 'Ancorão/Casco de Navio', 'Abissâncora/Peso do Abismo'],
      agilidade: ['Tubajato/Jato Certeiro', 'Torpedão/Torpedo Vivo', 'Tsunarão/Crista do Tsunami'] }],
    ['agua', ['Polvim/Tintinha', 'Polvito/Ventosa'], {
      forca: ['Polvoxe/Oito Socos', 'Octopunho/Chuva de Punhos', 'Krakenor/Abraço do Kraken'],
      defesa: ['Polvelmo/Concha Dura', 'Polvoraça/Recife Vivo', 'Coralossus/Trono de Coral'],
      mente: ['Polvomago/Bolha Arcana', 'Tintomante/Nuvem de Tinta', 'Abissábio/Segredo das Profundezas'] }],
    ['planta', ['Cogum/Esporinho', 'Cogumito/Puf de Esporos'], {
      forca: ['Cogusoco/Soco de Raiz', 'Cogumestre/Mil Palmas', 'Imperogum/Punho da Floresta'],
      defesa: ['Cogutronco/Tronco Rolante', 'Cogufortim/Chapéu de Pedra', 'Micelion/Rede Eterna'],
      mente: ['Esporim/Esporo Brilhante', 'Esporomante/Jardim dos Sonhos', 'Oraculogum/Visão da Mata'] }],
    ['planta', ['Mantim/Patinha', 'Mantito/Foicinha'], {
      forca: ['Foicim/Foice Verde', 'Ceifolha/Colheita', 'Mantishogum/Corte do Shogum'],
      defesa: ['Cascafolha/Folha de Aço', 'Folharmada/Armadura de Casca', 'Jequitibug/Tronco Milenar'],
      agilidade: ['Saltafolha/Bote Veloz', 'Ventolamina/Lâmina do Vento', 'Zefirantis/Vendaval de Pétalas'] }],
    ['raio', ['Gatim/Estática', 'Faisgato/Arranhão'], {
      forca: ['Garrovolt/Garra Elétrica', 'Tigravolt/Bote do Trovão', 'Raijaguar/Rugido da Tormenta'],
      defesa: ['Gatarmado/Juba de Cobre', 'Leotrovão/Para-Raios', 'Leonimbus/Rei das Nuvens'],
      agilidade: ['Gatuzap/Shuriken de Raio', 'Ninjarraio/Mil Sombras de Luz', 'Relampardo/Golpe Instantâneo'] }],
    ['raio', ['Plugim/Bipe', 'Robotim/Parafuso'], {
      forca: ['Britabot/Punho Pneumático', 'Brocatron/Broca Total', 'Titanvolt/Martelo de Plasma'],
      defesa: ['Blindabot/Chapa Grossa', 'Tanquetron/Canhão Pesado', 'Fortaletron/Bateria de Cerco'],
      mente: ['Antenabot/Onda Curta', 'Cerebrotron/Sobrecarga', 'Omnitron/Satélite Final'] }],
    ['luz', ['Coelim/Pulinho', 'Coelito/Orelhada'], {
      forca: ['Lançoelho/Estocada', 'Cavacoelho/Justa Lunar', 'Lunarthur/Lança da Lua Cheia'],
      defesa: ['Escudoelho/Investida Santa', 'Paladoelho/Escudo Sagrado', 'Egidelho/Égide Celeste'],
      agilidade: ['Saltaluz/Chute Brilhante', 'Luacrobata/Meia-Lua', 'Lebrestela/Chuva de Estrelas'] }],
    ['luz', ['Potrim/Coicinho', 'Potrilux/Trote de Luz'], {
      forca: ['Unicorte/Chifre Afiado', 'Unilança/Carga Radiante', 'Excalicorno/Espada do Amanhecer'],
      defesa: ['Potrarmado/Casco Firme', 'Corcelmo/Barreira Dourada', 'Corcelestial/Carruagem do Sol'],
      mente: ['Potromante/Estrela Guia', 'Auricorno/Prisma Solar', 'Pegasolar/Asas da Alvorada'] }],
  ];
  const semAcento = (nome) => nome.normalize('NFD').replace(/[^a-z]/gi, '').toLowerCase();
  const TIPO_DO_ATRIBUTO = { forca: 'fera', agilidade: 'fera', defesa: 'guardiao', mente: 'glitch' };
  const ESTAGIOS_DA_LINHA = ['bebe', 'novato', 'campeao', 'supremo', 'lendario'], BASES = { bebe: 5, novato: 20, campeao: 46, supremo: 89, lendario: 147 };

  // O que cada estágio pede, depois que o Campeão já escolheu o caminho.
  const PEDE = { campeao: (a) => ({ vitorias: 5, [a]: 15, amizade: 40 }), supremo: (a) => ({ vitorias: 10, [a]: 45, amizade: 70 }) };
  // Rotas de evolução: { de: [[para, condições, 'rara'?]] }, testadas na ordem. "maior" é o atributo mais treinado entre os
  // caminhos daquela forma. Vitórias contam só no estágio atual; atributos e amizade são os do pet e têm de caber no teto.
  // Nas marcadas como "rara", os requisitos começam escondidos e aparecem com as pistas.
  PD.ROTAS = {};
  // Liga uma família: bebê > novato > um Campeão por atributo > Supremo > Lendário.
  function ligar(bebe, novato, caminhos) {
    PD.ROTAS[bebe] = [[novato, {}]];
    const lista = Object.entries(caminhos);
    PD.ROTAS[novato] = lista.map(([a, [campeao]]) => [campeao, lista.length > 1 ? { maior: a } : {}]);
    for (const [a, [campeao, supremo, lendario]] of lista) {
      PD.ROTAS[campeao] = [[supremo, PEDE.campeao(a)]];
      PD.ROTAS[supremo] = [[lendario, PEDE.supremo(a), 'rara']];
    }
  }
  ligar('fagulim', 'brasalto', { forca: ['magmoro', 'vulcanor', 'fenixal'], defesa: ['fornalux', 'solarion', 'fenixal'] });
  ligar('gotim', 'marulho', { forca: ['gelurso', 'abissaur', 'leviatar'], defesa: ['marejao', 'glaciarca', 'leviatar'] });
  ligar('brotim', 'musgoto', { forca: ['espinhaco', 'rosargo', 'arborion'], defesa: ['florumbra', 'silvarca', 'arborion'] });
  ligar('zapim', 'faisquito', { agilidade: ['raiozil', 'trovanor', 'astravolt'] });
  ligar('nevim', 'lumico', { mente: ['auralume', 'alvorel', 'celestiel'] });
  ligar('sombrim', 'breuzim', { agilidade: ['penumbro', 'noturnix', 'umbralis'], mente: ['lodaco', 'eclipsor', 'umbralis'] });
  for (const [elemento, base, caminhos] of FAMILIAS) {
    const criar = (texto, nivel, tipo) => {
      const [nome, golpe] = texto.split('/'), id = semAcento(nome), estagio = ESTAGIOS_DA_LINHA[nivel];
      PD.CRIATURAS[id] = { nome, estagio, elemento, tipo, base: BASES[estagio], golpe };
      return id;
    };
    const [bebe, novato] = base.map((t, i) => criar(t, i, TIPO_DO_ATRIBUTO[Object.keys(caminhos)[0]]));
    ligar(bebe, novato, Object.fromEntries(Object.entries(caminhos).map(([a, formas]) => [a, formas.map((t, i) => criar(t, i + 2, TIPO_DO_ATRIBUTO[a]))])));
  }
  // Família: do bebê, tudo o que se alcança. PD.linhaDe diz de qual bebê uma forma vem ('' nas fusões e no ovo).
  PD.LINHAS = {};
  for (const [id, c] of Object.entries(PD.CRIATURAS)) {
    if (c.estagio !== 'bebe') continue;
    const formas = [id];
    for (const de of formas) for (const [para] of PD.ROTAS[de] ?? []) if (!formas.includes(para)) formas.push(para);
    PD.LINHAS[id] = formas;
  }
  PD.linhaDe = (id) => Object.keys(PD.LINHAS).find((b) => PD.LINHAS[b].includes(id)) ?? '';
  PD.iniciais = (elemento) => Object.keys(PD.LINHAS).filter((b) => PD.CRIATURAS[b].elemento === elemento);
  PD.ROTAS.ovo = Object.keys(PD.LINHAS).map((id) => [id, { sorteio: id }]);

  // Mutação: uma essência de outro elemento muda o corpo do pet, dá a ele um golpe desse elemento e fica quando ele evolui.
  // "golpe" é a criatura que empresta o golpe; "nomes", como a forma passa a se chamar.
  PD.ESSENCIAS = {
    fogo: { item: 'chama', golpe: 'fenixal' }, agua: { item: 'lagrima', golpe: 'leviatar' }, planta: { item: 'raiz', golpe: 'arborion' },
    raio: { item: 'centelha', golpe: 'astravolt' }, luz: { item: 'pluma', golpe: 'celestiel' }, sombra: { item: 'essencia', golpe: 'umbralis' },
  };
  const NOMES_MUTACAO = {
    'fogo sombra': 'das Chamas Negras', 'agua fogo': 'do Gêiser', 'fogo planta': 'da Mata em Brasa', 'fogo raio': 'do Plasma', 'fogo luz': 'da Chama Solar',
    'agua planta': 'do Pântano', 'agua raio': 'da Tempestade', 'agua luz': 'da Aurora Boreal', 'agua sombra': 'das Profundezas', 'planta raio': 'da Floresta Elétrica',
    'luz planta': 'da Primavera Eterna', 'planta sombra': 'dos Espinhos Negros', 'luz raio': 'do Raio Sagrado', 'raio sombra': 'do Trovão Negro', 'luz sombra': 'do Eclipse',
  };
  // Matriz de cor de cada mutação, no formato das variantes: tons claros vão para o elemento e os escuros quase não mudam.
  PD.PELE_MUTANTE = {
    fogo: [0.7, 0.35, 0.15, 10, 0.25, 0.4, 0, -8, 0.1, 0.1, 0.35, 0], agua: [0.2, 0.2, 0.05, 0, 0.2, 0.55, 0.15, 8, 0.25, 0.3, 0.6, 22],
    planta: [0.3, 0.25, 0, 0, 0.3, 0.6, 0.15, 12, 0.1, 0.2, 0.35, 0], raio: [0.65, 0.4, 0, 14, 0.5, 0.45, 0, 4, 0.05, 0.1, 0.45, 0],
    luz: [0.5, 0.3, 0.1, 50, 0.4, 0.35, 0.1, 44, 0.3, 0.3, 0.3, 26], sombra: [0.35, 0.15, 0.1, 0, 0.12, 0.25, 0.08, -6, 0.3, 0.25, 0.5, 18],
  };
  PD.nomeDaMutacao = (a, b) => NOMES_MUTACAO[[a, b].sort().join(' ')] ?? '';
  PD.MUTACAO = { chefe: 1, revanche: 0.25, trilha: 0.04 }; // quantas o chefe dá na primeira vez; chances depois



  // Cada treino sobe um atributo. A soma dos quatro é o poder treinado do pet.
  PD.ATRIBUTOS = {
    forca: { nome: 'Força', treino: 'Soco no alvo', como: 'Pare o cursor no verde.' },
    defesa: { nome: 'Defesa', treino: 'Escudo', como: 'Bloqueie a bola na altura certa.' },
    agilidade: { nome: 'Agilidade', treino: 'Corrida', como: 'Pule na hora do obstáculo.' },
    mente: { nome: 'Mente', treino: 'Memória', como: 'Repita a ordem das figuras.' },
  };
  // Cresce com cuidado e cai com descuido. Não recomeça quando o pet evolui.
  PD.AMIZADE = {
    max: 100, niveis: ['Desconfiado', 'Conhecido', 'Amigo', 'Grande amigo', 'Melhor amigo'],
    mimos: 5, minMimo: 12, // carinhos que contam de cada vez, e minutos para voltar um
    carinho: 1, comida: 1, limpar: 1, remedio: 2, treinoPerfeito: 1, vitoria: 1, bola: 2, // ganhos
    descuido: 6, acordar: 2, // perdas
  };
  // Coisas que ele acha no chão enquanto está acordado, com o jogo aberto ou fechado. "minutos" são reais.
  PD.NO_CHAO = { minutos: 40, max: 3, moedas: [2, 4], item: 0.08, itens: ['fruta', 'bola'] };
  PD.PISTA = 3; // vitórias ou treinos perfeitos para descobrir um requisito de forma rara

  // Fusão: os elementos dos dois pets dizem o que nasce. Todo par de elementos diferentes está em uma linha só.
  PD.FUSOES = {
    geiserion: [['agua', 'fogo'], ['agua', 'luz']],
    queimandra: [['fogo', 'planta'], ['fogo', 'sombra']],
    tempestral: [['raio', 'agua'], ['raio', 'fogo'], ['raio', 'luz']],
    florastrio: [['planta', 'agua'], ['planta', 'raio'], ['planta', 'luz']],
    crepuscor: [['luz', 'sombra'], ['luz', 'fogo']],
    umbravo: [['sombra', 'agua'], ['sombra', 'planta'], ['sombra', 'raio']],
  };
  PD.EQUIPE = {
    vagas: 5, // pets no time, contando o selecionado
    viagens: 2, // expedições ao mesmo tempo
    descansoFilhote: 24, // horas até os pais poderem ter outro
    passaVariante: 0.5, // chance de o filhote puxar a variante rara de um dos pais
    puxaBebe: 0.45, // chance de nascer o inicial da família de cada um dos pais
    passaHerdado: 1 / 3, // chance de um pai passar um golpe que ele mesmo herdou, e não o próprio
    bonusElemento: 1.5, // moedas da expedição quando o elemento do pet vence o da região
  };
  // "moedas" multiplica o prêmio da região. "itens" é a quantidade; a parte quebrada é chance.
  PD.EXPEDICOES = {
    curta: { horas: 1, moedas: 1, itens: 0.35, ovo: 0.03 },
    media: { horas: 4, moedas: 3, itens: 1, ovo: 0.1 },
    longa: { horas: 8, moedas: 5, itens: 2, ovo: 0.2 },
  };
  PD.ACHADOS = ['fruta', 'fruta', 'bola', 'bola', 'banquete', 'banquete', 'amuleto', 'elixir']; // repetido = mais comum

  // Variantes nascem com o ovo e ficam por toda a vida. "cor" é uma matriz de cor 3x4
  // (vermelho, verde e azul de saída; quarta coluna soma), aplicada aqui e nos widgets do Android.
  PD.VARIANTES = {
    comum: { nome: 'Comum', chance: 0, efeito: 'As cores de sempre.' },
    aurora: { nome: 'Aurora', chance: 0.12, efeito: 'O ânimo cai mais devagar.', cor: [0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0] },
    noturna: { nome: 'Noturna', chance: 0.1, efeito: 'Recupera energia mais rápido.', cor: [0.45, 0.1, 0.15, 0, 0.1, 0.4, 0.15, 0, 0.25, 0.25, 0.6, 24] },
    cristal: { nome: 'Cristal', chance: 0.07, efeito: 'Tem mais vida nas batalhas.', cor: [0.35, 0.3, 0.15, 60, 0.2, 0.55, 0.2, 60, 0.2, 0.35, 0.45, 80] },
    dourada: { nome: 'Dourada', chance: 0.03, efeito: 'Ganha metade a mais de moedas em batalhas.', cor: [0.5, 0.7, 0.2, 10, 0.4, 0.55, 0.15, -8, 0.15, 0.2, 0.1, -10] },
  };

  // De cada ovo de elemento nasce um dos três iniciais dele, com a mesma chance. "cor" pinta a casca, como nas variantes.
  // O "comum" só existe antes de o jogador escolher o elemento do primeiro ovo, e em jogos antigos.
  const TODOS = Object.fromEntries(Object.keys(PD.LINHAS).map((id) => [id, 1]));
  const deElemento = (elemento, cor) => ({ nome: `Ovo de ${PD.ELEMENTOS[elemento].nome}`, elemento, bebes: Object.fromEntries(PD.iniciais(elemento).map((id) => [id, 1])), cor });
  PD.OVOS = {
    comum: { nome: 'Ovo comum', bebes: TODOS },
    planta: deElemento('planta', [0.3, 0.4, 0, 0, 0.4, 0.6, 0, 30, 0.2, 0.2, 0.1, 0]),
    agua: deElemento('agua', [0.2, 0.2, 0, 0, 0.3, 0.5, 0, 20, 0.2, 0.4, 0.3, 50]),
    raio: deElemento('raio', [0.6, 0.4, 0, 20, 0.5, 0.4, 0, 0, 0.1, 0.1, 0, 0]),
    fogo: deElemento('fogo', [0.4, 0.4, 0, 60, 0.4, 0.2, 0, -10, 0.2, 0.1, 0, 0]),
    luz: deElemento('luz', [0.3, 0.3, 0, 110, 0.3, 0.3, 0, 100, 0.3, 0.3, 0, 60]),
    sombra: deElemento('sombra', [0.3, 0.2, 0, 10, 0.2, 0.1, 0, 0, 0.3, 0.4, 0, 40]),
    familia: { nome: 'Ovo de família', bebes: TODOS }, // vem de dois pets do time; a cor da casca é a mistura deles
    raro: { nome: 'Ovo raro', bebes: TODOS, variante: true, cor: [0, 0, 1, 30, 0.2, 0.3, 0.2, 40, 1, 0, 0, 20] },
  };
  PD.ELEMENTOS_DE_OVO = Object.keys(PD.OVOS).filter((id) => PD.OVOS[id].elemento);
  PD.PRECO_OVO = 40; // de elemento, para chocar mais um sem gastar os do Ninho

  // Usados pela Mochila. "usar" altera o pet e devolve false quando não faria efeito.
  PD.ITENS = {
    fruta: { nome: 'Fruta elétrica', preco: 15, efeito: 'Energia +3', usar: (p) => p.energia < PD.MAX_ENERGIA && ((p.energia = Math.min(PD.MAX_ENERGIA, p.energia + 3)), true) },
    bola: { nome: 'Bola', preco: 20, efeito: 'Ânimo +2 e amizade +2, sem doce', usar: (p) => p.animo < PD.MAX && ((p.animo = Math.min(PD.MAX, p.animo + 2)), (p.minTriste = p.cAnimo = 0), PD.afeto(p, PD.AMIZADE.bola), true) },
    banquete: { nome: 'Banquete', preco: 30, efeito: 'Enche fome e ânimo', usar: (p) => (p.fome < PD.MAX || p.animo < PD.MAX) && ((p.fome = p.animo = PD.MAX), (p.minFome = p.minTriste = p.cFome = p.cAnimo = 0), true) },
    amuleto: { nome: 'Amuleto', preco: 45, efeito: 'Mais vida na próxima batalha', usar: (p) => !p.amuleto && (p.amuleto = true) },
    elixir: { nome: 'Elixir', preco: 60, efeito: 'Amizade +8', usar: (p) => p.amizade < PD.AMIZADE.max && (PD.afeto(p, 8), true) },
    prisma: { nome: 'Prisma', preco: 150, efeito: 'Muda a variante de cor', usar: (p) => PD.trocarVariante(p) },
    ...Object.fromEntries([['chama', 'Chama do Olimpo', 'fogo'], ['lagrima', 'Lágrima do Oceano', 'agua'], ['raiz', 'Raiz do Mundo', 'planta'], ['centelha', 'Centelha do Trovão', 'raio'], ['pluma', 'Pluma da Aurora', 'luz'], ['essencia', 'Essência do Abismo', 'sombra']]
      .map(([id, nome, elemento]) => [id, { nome, preco: 180, essencia: elemento, efeito: `Mutação de ${PD.ELEMENTOS[elemento].nome}`, usar: (p) => PD.mutar(p, elemento) }])),
  };

  PD.CENARIOS = {
    campo: { nome: 'Campo', preco: 0 },
    praia: { nome: 'Praia', preco: 80 },
    vulcao: { nome: 'Vulcão', preco: 120 },
    espaco: { nome: 'Espaço', preco: 200 },
    // Sem preço: só vencendo o chefe da região.
    bosque: { nome: 'Bosque' },
    serra: { nome: 'Serra' },
    templo: { nome: 'Templo' },
    vale: { nome: 'Vale' },
  };

  // ---------- Aventura ----------
  // Uma região abre quando o chefe da anterior cai. "poder" vai do primeiro ao último rival da trilha;
  // "raros" só aparecem explorando uma região já vencida.
  PD.REGIOES = {
    bosque: { nome: 'Bosque Sussurrante', elemento: 'planta', cenario: 'bosque', poder: [14, 26], moedas: 9,
      trilha: ['penumbro', 'retalhosso', 'vampirro', 'necrosso', 'eclipsor'], raros: ['leviatar', 'draculor'], chefe: { id: 'florumbra', poder: 30, variante: 'aurora' } },
    costa: { nome: 'Costa das Marés', elemento: 'agua', cenario: 'praia', poder: [30, 44], moedas: 14,
      trilha: ['tubarito', 'polvito', 'marejao', 'tubacerra', 'gelurso'], raros: ['abissaur', 'polvelmo'], chefe: { id: 'abissaur', poder: 50, variante: 'cristal' } },
    serra: { nome: 'Serra do Trovão', elemento: 'raio', cenario: 'serra', poder: [50, 68], moedas: 20,
      trilha: ['faisquito', 'raiozil', 'auralume', 'gelurso', 'trovanor'], raros: ['astravolt'], chefe: { id: 'trovanor', poder: 78, variante: 'noturna' } },
    cratera: { nome: 'Cratera Rubra', elemento: 'fogo', cenario: 'vulcao', poder: [76, 100], moedas: 28,
      trilha: ['lobrasa', 'dracorte', 'lobarmado', 'vulcanor', 'dragoflama'], raros: ['fenixal', 'fenrubro'], chefe: { id: 'vulcanor', poder: 112, variante: 'dourada' } },
    templo: { nome: 'Templo da Aurora', elemento: 'luz', cenario: 'templo', poder: [110, 142], moedas: 36,
      trilha: ['auralume', 'silvarca', 'glaciarca', 'solarion', 'alvorel'], raros: ['arborion', 'celestiel'], chefe: { id: 'celestiel', poder: 160, variante: 'dourada' } },
    vale: { nome: 'Vale do Eclipse', elemento: 'sombra', cenario: 'vale', poder: [155, 200], moedas: 45,
      trilha: ['penumbro', 'rosargo', 'trovanor', 'noturnix', 'eclipsor'], raros: ['leviatar', 'umbralis'], chefe: { id: 'umbralis', poder: 225, variante: 'noturna' } },
  };
  // Um treinador por região, com um time que entra um de cada vez. "mutacao" é a essência que ele deu ao pet.
  PD.TREINADORES = {
    bosque: { nome: 'Lia das Folhas', fala: 'Meus pets cresceram neste bosque. Mostre os seus!', cor: '#4fa82e', time: [{ id: 'cogumito', poder: 20 }, { id: 'mantito', poder: 24 }] },
    costa: { nome: 'Capitão Maré', fala: 'Aqui só navega quem sabe trocar na hora certa.', cor: '#3f9fd8', time: [{ id: 'tubacerra', poder: 38 }, { id: 'polvomago', poder: 44 }] },
    serra: { nome: 'Teo Faísca', fala: 'Pisque e a luta acabou!', cor: '#e8b92e', time: [{ id: 'gatuzap', poder: 58 }, { id: 'antenabot', poder: 64 }, { id: 'garrovolt', poder: 70, mutacao: 'fogo' }] },
    cratera: { nome: 'Rubra', fala: 'O calor daqui escolhe os fortes. E você?', cor: '#e8552e', time: [{ id: 'dracouraca', poder: 86 }, { id: 'rastrofogo', poder: 94 }, { id: 'fenrubro', poder: 104, mutacao: 'sombra' }] },
    templo: { nome: 'Irmã Alba', fala: 'Que a luz mostre quem treinou de verdade.', cor: '#e8cf6a', time: [{ id: 'paladoelho', poder: 124 }, { id: 'auricorno', poder: 134 }, { id: 'lunarthur', poder: 148 }] },
    vale: { nome: 'Conde Umbro', fala: 'Meu time não dorme há séculos.', cor: '#8a4fd8', time: [{ id: 'nosferion', poder: 178 }, { id: 'catacumbro', poder: 190 }, { id: 'ossoberano', poder: 210, mutacao: 'fogo' }] },
  };
  PD.AVENTURA = {
    vidaChefe: 1.2, moedasChefe: 5, moedasRevanche: 1.5, // moedas: vezes o prêmio da região
    moedasDuelo: [6, 2.5], // o treinador da região, na primeira vitória e depois
    ovoTrilha: 0.08, ovoRevanche: 0.25, raroRevanche: 0.05, raroExplorar: 0.15, // chances
    escuta: 0.5, // parte da vida a partir da qual o rival aceita conversar
    confianca: 3, paciencia: 2, nivelMax: 3,
    folego: 3, // segundos de luta entre uma conversa e outra
    forcaAliado: [0.6, 0.8, 1], // parte do poder do pet com que o aliado bate, por nível
    facil: 0.5, // rival com menos que esta parte do seu poder não conta para evoluir
  };
  // O humor muda a cada fala: é ele que diz a resposta certa.
  PD.RESPOSTAS = { elogiar: 'Elogiar', acalmar: 'Acalmar', brincar: 'Brincar', desafiar: 'Desafiar' };
  PD.FALAS = {
    elogiar: ['Viu só o meu golpe? Foi lindo, não foi?', 'Levei a manhã inteira ajeitando o visual.', 'Duvido que você já tenha visto alguém como eu.', 'Pode falar: eu sou o melhor daqui.'],
    acalmar: ['Não chega perto! Você é muito grande...', 'E-eu só queria voltar para casa.', 'Que barulho foi esse? Estou tremendo.', 'Você vai me machucar de novo?'],
    brincar: ['Aposto que você não me pega!', 'Que tédio... Aqui nunca acontece nada divertido.', 'Hihi! Tem uma folha na sua cabeça!', 'Lutar cansa. Não tem outro jogo?'],
    desafiar: ['Só respeito quem tem coragem!', 'Já desistiu? Pensei que fosse mais forte.', 'Ninguém daqui aguenta uma luta de verdade.', 'Fracote! Mostre do que é capaz!'],
  };

  // Três destas são sorteadas a cada dia.
  PD.MISSOES = {
    carne: { nome: 'Dar 4 carnes', meta: 4 },
    carinho: { nome: 'Fazer carinho 5 vezes', meta: 5 },
    limpar: { nome: 'Limpar a sujeira 2 vezes', meta: 2 },
    treino: { nome: 'Treinar 3 vezes', meta: 3 },
    mosca: { nome: 'Fazer um treino perfeito', meta: 1 },
    batalha: { nome: 'Lutar 3 batalhas', meta: 3 },
    vitoria: { nome: 'Vencer 2 batalhas', meta: 2 },
    aventura: { nome: 'Vencer ou recrutar 2 rivais na Aventura', meta: 2 },
    jogo: { nome: 'Ganhar medalha em 2 mini games', meta: 2 },
  };
  // Um por dia em que o jogo é aberto, em ciclo. Faltar um dia não faz perder o lugar.
  PD.PRESENTES = [{ moedas: 15 }, { item: 'fruta' }, { moedas: 25 }, { item: 'bola' }, { moedas: 35 }, { item: 'banquete' }, { item: 'prisma' }];

  // "valor" diz quanto já foi feito; as vitórias e os treinos somam todas as gerações.
  const somar = (p, campo) => [p, ...p.equipe].reduce((s, q) => s + q[campo], 0);
  const vitorias = (p) => p.total.vitorias + somar(p, 'totalVitorias'), treinos = (p) => p.total.treinos + somar(p, 'treinos');
  const chegou = (estagio) => (p) => (p.dex.some((id) => PD.CRIATURAS[id].estagio === estagio) ? 1 : 0);
  PD.CONQUISTAS = {
    nascer: { nome: 'Olá, mundo', desc: 'Choque o primeiro ovo', meta: 1, moedas: 10, valor: chegou('bebe') },
    vencer1: { nome: 'Primeira vitória', desc: 'Vença uma batalha', meta: 1, moedas: 10, valor: vitorias },
    vencer25: { nome: 'Lutador', desc: 'Vença 25 batalhas', meta: 25, moedas: 40, valor: vitorias },
    vencer100: { nome: 'Invicto? Quase', desc: 'Vença 100 batalhas', meta: 100, moedas: 120, valor: vitorias },
    treinar10: { nome: 'Suando a camisa', desc: 'Treine 10 vezes', meta: 10, moedas: 20, valor: treinos },
    treinar100: { nome: 'Disciplina', desc: 'Treine 100 vezes', meta: 100, moedas: 100, valor: treinos },
    amizade: { nome: 'Unha e carne', desc: 'Chegue a 100 de amizade com um pet', meta: 100, moedas: 80, valor: (p) => Math.max(p.amizade, ...p.equipe.map((g) => g.amizade)) },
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
    regiao1: { nome: 'Pé na estrada', desc: 'Vença o chefe de uma região', meta: 1, moedas: 30, valor: (p) => PD.regioesVencidas(p) },
    regioes: { nome: 'Dono do mapa', desc: 'Vença todos os chefes', meta: Object.keys(PD.REGIOES).length, moedas: 250, valor: (p) => PD.regioesVencidas(p) },
    aliado1: { nome: 'Novo amigo', desc: 'Recrute um rival', meta: 1, moedas: 30, valor: (p) => Object.keys(p.aliados).length },
    aliados10: { nome: 'Turma grande', desc: 'Recrute 10 espécies', meta: 10, moedas: 100, valor: (p) => Object.keys(p.aliados).length },
    ovo1: { nome: 'Casca diferente', desc: 'Choque um ovo da Aventura', meta: 1, moedas: 30, valor: (p) => (!['comum', 'familia'].includes(p.ovo) && p.id !== 'ovo' ? 1 : 0) },
    equipe2: { nome: 'Casa cheia', desc: 'Tenha 3 pets ao mesmo tempo', meta: 3, moedas: 40, valor: (p) => p.equipe.length + 1 },
    viagem1: { nome: 'Boa viagem', desc: 'Complete uma expedição', meta: 1, moedas: 20, valor: (p) => p.feitos.viagens },
    viagem25: { nome: 'Pé no mundo', desc: 'Complete 25 expedições', meta: 25, moedas: 100, valor: (p) => p.feitos.viagens },
    filhote1: { nome: 'Tal pai, tal filho', desc: 'Tenha um filhote de dois pets', meta: 1, moedas: 40, valor: (p) => p.feitos.filhotes },
    fusao1: { nome: 'Dois em um', desc: 'Faça uma fusão', meta: 1, moedas: 120, valor: (p) => p.feitos.fusoes },
    fusoes: { nome: 'Alquimista', desc: 'Descubra todas as fusões', meta: Object.keys(PD.FUSOES).length, moedas: 300, valor: (p) => Object.keys(PD.FUSOES).filter((id) => p.dex.includes(id)).length },
    trofeu1: { nome: 'Na estante', desc: 'Ganhe um troféu do torneio semanal', meta: 1, moedas: 40, valor: (p) => p.feitos.trofeus },
    trofeus5: { nome: 'Veterano', desc: 'Ganhe 5 troféus', meta: 5, moedas: 120, valor: (p) => p.feitos.trofeus },
    passos1: { nome: 'Perna boa', desc: 'Ande 10 mil passos', meta: 10000, moedas: 30, valor: (p) => p.passos.total },
    passos2: { nome: 'Andarilho', desc: 'Ande 200 mil passos', meta: 200000, moedas: 150, valor: (p) => p.passos.total },
    jogos1: { nome: 'Hora do recreio', desc: 'Ganhe medalha em um mini game', meta: 1, moedas: 10, valor: (p) => Object.keys(p.jogos.recordes).length },
    jogos50: { nome: 'Só mais uma', desc: 'Termine 50 partidas de mini games', meta: 50, moedas: 60, valor: (p) => p.jogos.partidas },
    jogosOuro: { nome: 'Rei do fliperama', desc: 'Ganhe ouro em todos os mini games', meta: 4, moedas: 120, valor: (p) => Object.entries(p.jogos.recordes).filter(([id, n]) => PD.medalha(id, n) === 3).length },
  };

  PD.PREMIO_MISSAO = 15;
  PD.PREMIO_TRES = { moedas: 20, item: 'fruta' }; // por cumprir as três do dia
  PD.PREMIO_VITORIA = { novato: 10, campeao: 18, supremo: 28, lendario: 40, fusao: 50 };
})((globalThis.PD ??= {}));
