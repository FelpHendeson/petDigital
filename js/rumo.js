// O que vale a pena fazer agora: sugestões da tela inicial e resumo da ausência. Sem nada de tela.
(function (PD) {
  // Como resolver cada requisito que falta para o objetivo.
  const DICAS = {
    maior: (v) => `Treine ${PD.ATRIBUTOS[v].nome} até passar dos outros. Treino: ${PD.ATRIBUTOS[v].treino}.`,
    vitorias: () => 'Vença lutas na Aventura. Rival fraco demais não conta.',
    amizade: () => 'Carinho, comida na hora da fome, limpeza, vitórias e treinos perfeitos.',
  };
  function dicaDe(id, valor) {
    if (PD.ATRIBUTOS[id]) return `Treinar: ${PD.ATRIBUTOS[id].treino}.`;
    const d = DICAS[id];
    return typeof d === 'function' ? d(valor) : d ?? '';
  }
  // Requisitos do objetivo que ainda faltam e que o jogador já conhece, com a dica de cada um.
  function faltaParaMeta(p) {
    const rota = PD.rotaDaMeta(p);
    if (!rota) return [];
    return PD.requisitosVisiveis(p, p.id, rota).filter((q) => !q.ok && !q.oculto).map((q) => ({ ...q, dica: dicaDe(q.id, rota[1][q.id]) }));
  }

  // Um passo possível agora para um requisito, ou null se só resta esperar.
  function passoPara(p, q) {
    const luta = PD.podeLutar(p).ok, falta = q.meta - q.feito;
    if (q.id === 'maior') { const qual = PD.rotaDaMeta(p)[1].maior; return luta ? { id: 'treino', qual, texto: `Objetivo: ${PD.ATRIBUTOS[qual].nome} acima dos outros. Treinar` } : null; }
    if (PD.ATRIBUTOS[q.id]) return luta ? { id: 'treino', qual: q.id, texto: `Objetivo: ${PD.ATRIBUTOS[q.id].nome} +${falta}. Treinar` } : null;
    if (q.id === 'vitorias') return luta ? { id: 'aventura', texto: `Objetivo: ${falta === 1 ? 'falta 1 vitória' : `faltam ${falta} vitórias`}. Lutar` } : null;
    if (q.id === 'amizade') return p.mimos && !p.doente ? { id: 'carinho', texto: `Objetivo: amizade ${q.feito} de ${q.meta}. Fazer carinho` } : null;
    return null;
  }
  const DA_MISSAO = { carne: 'carne', carinho: 'carinho', limpar: 'limpar', treino: 'treino', mosca: 'treino', batalha: 'aventura', vitoria: 'aventura', aventura: 'aventura', jogo: 'jogos' };
  const ACORDAM = ['carne', 'doce', 'limpar', 'remedio', 'treino', 'aventura', 'carinho'];

  // O que está incomodando um pet, em uma frase, ou '' quando está tudo bem.
  function queixa(g) {
    const nome = PD.nomeDe(g);
    if (g.id === 'ovo') return g.calor ? '' : 'Aquecer o outro ovo';
    if (g.doente) return `${nome} está doente`;
    if (PD.dormindo(g)) return '';
    return g.fome <= 1 ? `${nome} está com fome` : g.animo === 0 ? `${nome} está triste` : g.coco >= 3 ? `${nome} quer limpeza` : '';
  }
  // Lista em ordem de importância. Cada item: { id: o que abrir, texto, ... }. Só entra o que dá para fazer já.
  function sugestoes(p, agora) {
    const s = [], por = (id, texto, extra) => s.push({ id, texto, ...extra });
    const ovo = p.id === 'ovo', nome = PD.nomeDe(p), { estagio } = PD.CRIATURAS[p.id], luta = PD.podeLutar(p).ok;
    if (PD.faltaEscolher(p)) return [{ id: 'escolher', texto: 'Escolher o elemento do ovo' }];
    if (ovo && !p.calor) por('aquecer', 'Aquecer o ovo');
    if (p.doente) por('remedio', `Dar remédio para ${nome}`);
    if (!ovo && !p.doente && p.fome <= 1) por('carne', `Dar carne para ${nome}`);
    if (!ovo && !p.doente && p.animo === 0) por('doce', `Animar ${nome} com um doce`);
    if (p.coco >= 3) por('limpar', 'Limpar a sujeira');
    // Quem mais do time precisa de cuidado. Tocar seleciona o pet.
    p.equipe.forEach((g, i) => { const texto = !g.viagem && PD.queixa(g); if (texto) por('cuidar', texto, { i }); });
    p.equipe.forEach((g, i) => { if (PD.jaVoltou(g, agora)) por('receber', `Receber ${PD.nomeDe(g)} da expedição`, { i }); });
    if (PD.temPresente(p, agora)) por('missoes', 'Abrir o presente do dia');
    if (p.achados.n) por('achado', `Ver o que ${ovo ? 'está no chão' : `${nome} achou`}`);

    const passo = faltaParaMeta(p).map((q) => passoPara(p, q)).find(Boolean);
    if (passo) s.push(passo);
    else if (PD.ROTAS[p.id] && !['ovo', 'bebe'].includes(estagio) && !PD.rotaDaMeta(p)) por('objetivo', 'Escolher em que ele vai evoluir');

    const doDia = PD.jogoDoDia(agora), jogos = PD.jogosHoje(p, agora);
    if (!jogos.premio && PD.podeJogar(p, doDia).ok) por('jogos', `Jogo do dia: ${PD.JOGOS[doDia].nome} vale ${PD.ITENS[PD.ARCADE.premio].nome}`);
    const i = p.equipe.findIndex((g) => PD.podeViajar(p, g).ok && Object.keys(PD.REGIOES).some((r) => PD.podeIrPara(p, g, r).ok));
    if (i >= 0) por('expedicao', `Mandar ${PD.nomeDe(p.equipe[i])} em expedição`, { i });

    for (const m of PD.missoesDoDia(p, agora)) {
      const { nome: titulo, meta } = PD.MISSOES[m.id], id = DA_MISSAO[m.id];
      const da = { carne: !ovo && !p.doente && p.fome < PD.MAX, limpar: p.coco > 0, carinho: !ovo && !p.doente, jogos: true }[id] ?? luta;
      if (m.feito < meta && da) por(id, `Missão: ${titulo} (${m.feito} de ${meta})`);
    }
    if (luta) por('aventura', 'Seguir na Aventura');
    por('jogos', !ovo && p.energia === 0 ? 'Jogar enquanto a energia volta' : 'Jogar um mini game');
    // Dormindo, nada que o acorde. A mesma ação só aparece uma vez, pelo motivo mais importante.
    const vistos = new Set(), dorme = PD.dormindo(p, agora);
    return s.filter((x) => {
      const chave = x.id + (['receber', 'cuidar'].includes(x.id) ? x.i : '');
      if (vistos.has(chave) || (dorme && ACORDAM.includes(x.id))) return false;
      return vistos.add(chave);
    });
  }

  // Compara o jogo de antes e de depois da ausência. Devolve as frases do resumo; vazio quando nada de especial aconteceu.
  const foto = (p, agora) => ({ achados: p.achados.n, energia: p.energia, voltaram: p.equipe.filter((g) => PD.jaVoltou(g, agora)).length });
  function resumoDaAusencia(antes, p, eventos, agora) {
    const r = [], nome = PD.nomeDe(p), depois = foto(p, agora);
    for (const q of [p, ...p.equipe]) {
      const dele = (tipo) => eventos.filter((e) => e.tipo === tipo && (e.lugar ?? p.lugar) === q.lugar);
      if (dele('doente').length && q.doente) r.push(`${PD.nomeDe(q)} ficou doente e precisa de remédio.`);
      const motivos = [...new Set(dele('descuido').map((e) => e.motivo))], n = dele('descuido').length;
      if (n) r.push(`${PD.nomeDe(q)} teve ${n === 1 ? '1 descuido' : `${n} descuidos`}: ${motivos.join(', ')}.`);
    }
    const voltaram = depois.voltaram - antes.voltaram, achou = depois.achados - antes.achados;
    if (voltaram > 0) r.push(voltaram === 1 ? 'Um pet voltou da expedição.' : `${voltaram} pets voltaram de expedição.`);
    if (achou > 0) r.push(`${nome} achou ${achou === 1 ? 'uma coisa' : `${achou} coisas`} no chão. Toque para ver o que é.`);
    if (r.length && depois.energia > antes.energia) r.push(`A energia de ${nome} subiu de ${antes.energia} para ${depois.energia}.`);
    const famintos = [p, ...p.equipe].filter((q) => q.id !== 'ovo' && !q.viagem && !q.doente && q.fome <= 1).map((q) => PD.nomeDe(q));
    if (r.length && famintos.length) r.push(`Com fome: ${famintos.join(', ')}.`);
    return r;
  }

  Object.assign(PD, { faltaParaMeta, sugestoes, queixa, fotoDaAusencia: foto, resumoDaAusencia });
})((globalThis.PD ??= {}));
