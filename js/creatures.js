// Catálogo: criaturas, estágios e regras de evolução. Mexa aqui para balancear o jogo.
(function (PD) {
  // Tempos em minutos de jogo. "dura" = idade mínima no estágio para evoluir.
  PD.ESTAGIOS = {
    ovo: { nome: 'Ovo', dura: 1 },
    bebe: { nome: 'Bebê', dura: 10, fome: 5, animo: 7, coco: 9, tetoPoder: 0 },
    novato: { nome: 'Novato', dura: 12 * 60, fome: 60, animo: 70, coco: 150, tetoPoder: 25 },
    campeao: { nome: 'Campeão', dura: 36 * 60, fome: 75, animo: 90, coco: 180, tetoPoder: 60 },
    supremo: { nome: 'Supremo', dura: Infinity, fome: 90, animo: 110, coco: 200, tetoPoder: 120 },
  };

  PD.ELEMENTOS = {
    neutro: { nome: 'Neutro' },
    fogo: { nome: 'Fogo', vence: 'planta' },
    planta: { nome: 'Planta', vence: 'raio' },
    raio: { nome: 'Raio', vence: 'fogo' },
    sombra: { nome: 'Sombra' },
  };

  PD.CRIATURAS = {
    ovo: { nome: 'Ovo', estagio: 'ovo', elemento: 'neutro', base: 0, golpe: '', dica: 'Aqueça com toques para chocar.' },
    gotim: { nome: 'Gotim', estagio: 'bebe', elemento: 'neutro', base: 5, golpe: 'Bolha', dica: 'Sai de todo ovo.' },
    brasalto: { nome: 'Brasalto', estagio: 'novato', elemento: 'fogo', base: 20, golpe: 'Sopro de Brasa', dica: 'Gotim que come mais carne, ou carne e doce por igual.' },
    musgoto: { nome: 'Musgoto', estagio: 'novato', elemento: 'planta', base: 20, golpe: 'Chuva de Folhas', dica: 'Gotim que come mais doce do que carne.' },
    fornalux: { nome: 'Fornalux', estagio: 'campeao', elemento: 'fogo', base: 45, golpe: 'Fornalha Rubra', dica: 'Brasalto bem cuidado.' },
    florumbra: { nome: 'Florumbra', estagio: 'campeao', elemento: 'planta', base: 45, golpe: 'Punho de Raiz', dica: 'Musgoto bem cuidado.' },
    raiozil: { nome: 'Raiozil', estagio: 'campeao', elemento: 'raio', base: 47, golpe: 'Presa Voltaica', dica: 'Novato bem cuidado com 5 vitórias.' },
    lodaco: { nome: 'Lodaço', estagio: 'campeao', elemento: 'sombra', base: 40, golpe: 'Onda de Lodo', dica: 'Novato com 4 ou mais descuidos.' },
    solarion: { nome: 'Solárion', estagio: 'supremo', elemento: 'fogo', base: 88, golpe: 'Coroa Solar', dica: 'Fornalux com 5 vitórias e até 3 descuidos.' },
    silvarca: { nome: 'Silvarca', estagio: 'supremo', elemento: 'planta', base: 86, golpe: 'Floresta Viva', dica: 'Florumbra com 5 vitórias e até 3 descuidos.' },
    trovanor: { nome: 'Trovanor', estagio: 'supremo', elemento: 'raio', base: 90, golpe: 'Juízo do Trovão', dica: 'Raiozil com 5 vitórias e até 3 descuidos.' },
    eclipsor: { nome: 'Eclipsor', estagio: 'supremo', elemento: 'sombra', base: 95, golpe: 'Noite Total', dica: 'Lodaço que vence 10 batalhas e dá a volta por cima.' },
  };

  // Usados pela Mochila. "usar" altera o pet e devolve false quando não faria efeito.
  PD.ITENS = {
    fruta: { nome: 'Fruta elétrica', preco: 15, efeito: 'Energia +3', usar: (p) => p.energia < PD.MAX_ENERGIA && ((p.energia = Math.min(PD.MAX_ENERGIA, p.energia + 3)), true) },
    bola: { nome: 'Bola', preco: 20, efeito: 'Ânimo +2, sem doce', usar: (p) => p.animo < PD.MAX && ((p.animo = Math.min(PD.MAX, p.animo + 2)), (p.minTriste = p.cAnimo = 0), true) },
    banquete: { nome: 'Banquete', preco: 30, efeito: 'Enche fome e ânimo', usar: (p) => (p.fome < PD.MAX || p.animo < PD.MAX) && ((p.fome = p.animo = PD.MAX), (p.minFome = p.minTriste = p.cFome = p.cAnimo = 0), true) },
    amuleto: { nome: 'Amuleto', preco: 45, efeito: 'Mais vida na próxima batalha', usar: (p) => !p.amuleto && (p.amuleto = true) },
    elixir: { nome: 'Elixir', preco: 60, efeito: 'Apaga um descuido', usar: (p) => p.erros > 0 && (p.erros--, true) },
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
  PD.PREMIO_MISSAO = 15;
  PD.PREMIO_VITORIA = { novato: 10, campeao: 18, supremo: 28 };

  const bemCuidado = (p) => p.vitorias >= 5 && p.erros <= 3;

  // Recebe o pet e devolve o id da próxima forma, ou null se ainda não puder evoluir.
  PD.EVOLUCAO = {
    ovo: () => 'gotim',
    gotim: (p) => (p.doce > p.carne ? 'musgoto' : 'brasalto'),
    brasalto: (p) => (p.erros >= 4 ? 'lodaco' : p.vitorias >= 5 ? 'raiozil' : 'fornalux'),
    musgoto: (p) => (p.erros >= 4 ? 'lodaco' : p.vitorias >= 5 ? 'raiozil' : 'florumbra'),
    fornalux: (p) => (bemCuidado(p) ? 'solarion' : null),
    florumbra: (p) => (bemCuidado(p) ? 'silvarca' : null),
    raiozil: (p) => (bemCuidado(p) ? 'trovanor' : null),
    lodaco: (p) => (p.vitorias >= 10 ? 'eclipsor' : null),
  };
})((globalThis.PD ??= {}));
