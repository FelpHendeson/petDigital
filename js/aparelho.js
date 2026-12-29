// Ponte com o app Android (MainActivity.Ponte). No navegador ela não existe e tudo aqui vira "sem suporte".
(function (PD) {
  const ponte = globalThis.Aparelho;
  PD.aparelho = {
    existe: !!ponte,
    vibrar: (ms) => (ponte ? ponte.vibrar(ms) : navigator.vibrate?.(ms)),
    // Entrega a previsão: o app usa para os widgets e as notificações com o jogo fechado.
    sincronizar: (pet) => ponte?.sincronizar(JSON.stringify({ avisos: pet.opcoes.avisos, linha: PD.prever(pet, Date.now()) })),
    avisosPermitidos: () => !!ponte?.avisosPermitidos(),
    pedirAvisos: () => ponte?.pedirAvisos(),
    podeFixarWidget: () => !!ponte?.podeFixarWidget(),
    fixarWidget: (tipo) => ponte?.fixarWidget(tipo),
    versao: ponte?.versao() ?? '',
    baixar: (link) => ponte?.baixar(link),
    podeCompartilhar: !!ponte?.compartilhar,
    compartilhar: (texto) => ponte?.compartilhar(texto),
    // Passos: as respostas chegam em PD.passosMudaram(deu) e PD.passosChegaram({ 'aaaa-mm-dd': total }).
    temPassos: !!ponte?.temPassos?.(),
    passosLigados: () => !!ponte?.passosLigados?.(),
    ligarPassos: () => ponte?.ligarPassos(),
    desligarPassos: () => ponte?.desligarPassos(),
    lerPassos: () => ponte?.lerPassos(),
    // A resposta chega em PD.googleEntrou(token, nonce) ou PD.googleFalhou(motivo).
    temGoogle: !!ponte && !!PD.GOOGLE_ID,
    entrarGoogle: () => ponte?.entrarGoogle(PD.GOOGLE_ID),
  };
})((globalThis.PD ??= {}));
