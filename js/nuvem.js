// Conta e jogo salvo na nuvem (Supabase), mais o aviso de versão nova. Sem tela: quem decide o que mostrar é app.js.
// O jogo funciona inteiro sem conta e sem internet; aqui tudo pode falhar sem estragar nada.
(function (PD) {
  // Endereço e chave públicos: quem protege os dados são as regras do banco (supabase/migrations).
  const URL_API = 'https://pemqjysoiqqkdlpyqeil.supabase.co';
  const CHAVE_API = 'sb_publishable_3fpk3zvWOST3dM8w-t4pVQ_iEEOpLwy';
  const REPO = 'FelpHendeson/petDigital';
  PD.GOOGLE_ID = '429818392088-tpqf2klhch6m1ervdm95hs0bb5fb29qi.apps.googleusercontent.com'; // ID de cliente "Web" do Google Cloud
  const GUARDADO = 'petdigital-conta';

  // { id, email, acesso, renovar, expira, revisao, pendente, tentativa, salvoEm, expirou }
  // revisao: a última versão da nuvem que este aparelho conhece (0 = nenhuma).
  // pendente: o jogador fez algo que ainda não subiu. É o que separa "só estou atrasado" de "há dois jogos diferentes".
  let conta = null;
  try { conta = JSON.parse(localStorage.getItem(GUARDADO)); } catch { /* sem conta legível */ }
  function guardar(mudanca) {
    conta = mudanca && { ...conta, ...mudanca };
    try {
      if (conta) localStorage.setItem(GUARDADO, JSON.stringify(conta));
      else localStorage.removeItem(GUARDADO);
    } catch { /* armazenamento bloqueado */ }
  }

  const falha = (tipo) => Object.assign(new Error(tipo), { tipo }); // 'rede', 'sessao' ou 'servidor'
  async function pedir(caminho, { corpo, acesso, metodo = 'POST', cabecalhos, manter } = {}) {
    let r;
    try {
      r = await fetch(URL_API + caminho, {
        method: metodo, keepalive: !!manter, signal: AbortSignal.timeout(8000),
        headers: { apikey: CHAVE_API, 'Content-Type': 'application/json', ...(acesso && { Authorization: `Bearer ${acesso}` }), ...cabecalhos },
        ...(corpo && { body: JSON.stringify(corpo) }),
      });
      return { ok: r.ok, status: r.status, dados: await r.json().catch(() => null) };
    } catch { throw falha('rede'); }
  }

  const sessao = (d) => ({ acesso: d.access_token, renovar: d.refresh_token, expira: Date.now() + d.expires_in * 1000, expirou: false });
  let renovando = null;
  function renovar() {
    return (renovando ??= (async () => {
      const { ok, status, dados } = await pedir('/auth/v1/token?grant_type=refresh_token', { corpo: { refresh_token: conta.renovar } });
      if (ok) return guardar(sessao(dados));
      if (status === 429 || status >= 500) throw falha('servidor');
      guardar({ expirou: true });
      throw falha('sessao');
    })().finally(() => { renovando = null; }));
  }
  // Pedido em nome da conta, renovando o acesso quando ele vence.
  async function comConta(caminho, opcoes) {
    if (!conta || conta.expirou) throw falha('sessao');
    if (Date.now() > conta.expira - 60000) await renovar();
    let r = await pedir(caminho, { ...opcoes, acesso: conta.acesso });
    if (r.status === 401) { await renovar(); r = await pedir(caminho, { ...opcoes, acesso: conta.acesso }); }
    return r;
  }

  async function entrar(token, nonce, pendente) {
    const { ok, dados } = await pedir('/auth/v1/token?grant_type=id_token', { corpo: { provider: 'google', id_token: token, nonce } });
    if (!ok) throw falha('servidor');
    const { id, email } = dados.user;
    // Voltar à mesma conta continua de onde parou; outra conta começa sem conhecer nada da nuvem.
    if (conta?.id !== id) { guardar(null); guardar({ id, revisao: 0, pendente }); }
    guardar({ email, ...sessao(dados) });
  }
  async function sair() {
    const { acesso } = conta;
    guardar(null);
    await pedir('/auth/v1/logout?scope=local', { acesso }).catch(() => {});
  }
  async function excluir() {
    const { ok } = await comConta('/rest/v1/rpc/excluir_conta', { corpo: {} });
    if (!ok) throw falha('servidor');
    guardar(null);
  }

  // Chama uma função do servidor. As respostas dela são sempre { ok, msg, ... }; o resto é falha.
  async function funcao(nome, corpo) {
    const { ok, dados } = await comConta(`/rest/v1/rpc/${nome}`, { corpo });
    if (!ok || typeof dados?.ok !== 'boolean') throw falha('servidor');
    return dados;
  }

  async function ler() {
    const { ok, dados } = await comConta('/rest/v1/salvamentos?select=pet,revisao,salvo_em', { metodo: 'GET' });
    if (!ok) throw falha('servidor');
    return dados[0] ?? null;
  }
  // Grava só por cima da revisão conhecida. Devolve false se a nuvem tem algo que este aparelho não viu.
  let jogadas = 0;
  async function gravar(pet, manter) {
    const antes = jogadas, tentativa = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    // A marca permite reconhecer a própria gravação se o app fechar antes de a resposta chegar.
    if (conta) guardar({ tentativa });
    const { ok, status, dados } = await comConta(`/rest/v1/salvamentos?select=revisao,salvo_em${conta?.revisao ? `&revisao=eq.${conta.revisao}` : ''}`, {
      metodo: conta?.revisao ? 'PATCH' : 'POST', corpo: { pet: { ...pet, gravacao: tentativa } }, cabecalhos: { Prefer: 'return=representation' }, manter,
    });
    if (status === 409) return false;
    if (!ok) throw falha('servidor');
    if (!dados?.length) return false;
    if (conta) guardar({ revisao: dados[0].revisao, salvoEm: Date.now(), ...(antes === jogadas && { pendente: false }) });
    return true;
  }

  // Troca de propósito o jogo da nuvem por este, seja qual for a revisão de lá. Devolve false se o de lá é de um app mais novo.
  async function substituir(pet) {
    const { revisao } = conta;
    try {
      for (let vez = 0; vez < 3; vez++) { // outro aparelho pode gravar entre a leitura e a gravação
        const linha = await ler();
        if (linha?.pet.versao > PD.VERSAO_SALVO) return false;
        guardar({ revisao: linha?.revisao ?? 0 });
        if (await gravar(pet)) return true;
      }
      throw falha('servidor');
    } catch (e) {
      guardar({ revisao }); // nada mudou aqui: o jogo deste aparelho não pode passar por cima do que ele não viu
      throw e;
    }
  }

  // O que fazer com o que veio da nuvem: 'subir', 'igual', 'atualizar' (o app), 'adotar' ou 'perguntar'.
  function comparar(linha, petNovo) {
    if (!linha) { guardar({ revisao: 0 }); return 'subir'; }
    if (linha.revisao === conta.revisao) return 'igual';
    if (linha.pet.gravacao && linha.pet.gravacao === conta.tentativa) { aceitar(linha, conta.pendente); return 'igual'; }
    if (linha.pet.versao > PD.VERSAO_SALVO) return 'atualizar';
    return !conta.pendente || petNovo ? 'adotar' : 'perguntar';
  }
  const aceitar = (linha, pendente = false) => guardar({ revisao: linha.revisao, salvoEm: Date.parse(linha.salvo_em), pendente });

  PD.nuvem = {
    conta: () => conta, entrar, sair, excluir, funcao, ler, gravar, substituir, comparar, aceitar,
    jogou: () => { jogadas++; if (conta && !conta.pendente) guardar({ pendente: true }); },
  };

  // ---------- versão nova ----------
  const numeros = (v) => v.replace(/^v/, '').split('.').map(Number);
  PD.maisNova = (a, b) => {
    const [x, y] = [numeros(a), numeros(b)];
    for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) > (y[i] ?? 0);
    return false;
  };
  // Devolve { versao, link } se a última release é mais nova e já tem o APK anexado.
  PD.procurarVersao = async (atual) => {
    if (!atual) return null;
    try {
      const r = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { signal: AbortSignal.timeout(8000) });
      const { tag_name: tag, assets } = await r.json();
      const apk = assets.find((a) => a.name === 'petdigital.apk');
      return apk && PD.maisNova(tag, atual) ? { versao: tag.replace(/^v/, ''), link: apk.browser_download_url } : null;
    } catch { return null; }
  };
})((globalThis.PD ??= {}));
