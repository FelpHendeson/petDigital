# petDigital

Pet virtual de bolso com criaturas originais, no espírito dos bichinhos de monstro digital dos anos 90. Choque o ovo, alimente, limpe, treine, batalhe e descubra as 177 formas. Roda como app Android e também em qualquer navegador. Funciona sem internet; a conta, opcional, salva o pet na nuvem.

## Instalar no Android

Abra a [última release](https://github.com/FelpHendeson/petDigital/releases/latest) no celular, baixe o `petdigital.apk` e instale (o Android pede para permitir a instalação por essa fonte). Instalar por cima da versão anterior mantém o pet.

Quando sai uma versão nova, o app avisa e o botão de baixar aparece em Ajustes.

O APK é anexado sozinho alguns minutos depois de uma release ser publicada. Cada execução do fluxo **APK**, na aba Actions, também gera um, para testar antes de publicar.

## Como se joga

- **Ovo**: você escolhe o elemento, e o inicial é sorteado entre os três dele. Cada toque aquece: quentinho ele choca em 5 minutos, frio em 9 ou 10.
- **Time**: até cinco pets vivem juntos na tela e são cuidados ao mesmo tempo. Tocar em um seleciona, e as barras e os botões passam a ser dele. Outro ovo custa 40 moedas, ou sai de graça do Ninho.
- **Evolução**: são 18 famílias. O atributo mais treinado escolhe o caminho; vitórias, atributo e amizade abrem os estágios seguintes, até o Lendário, com aura. Evoluções mostra em que o pet pode virar e o que falta para cada forma. Nas formas raras os requisitos começam em segredo, e vitórias e treinos perfeitos dão pistas.
- **Objetivo**: em Evoluções, marque a forma que você quer. O pet passa a esperar por ela, e o jogo diz como cumprir cada requisito.
- **O que fazer agora**: uma barra na tela inicial sugere o próximo passo e leva direto a ele.
- **Achados**: acordado, o pet acha moedas e itens no chão ao longo do dia, mesmo com o jogo fechado.
- **Treinos**: quatro, um para cada atributo (Força, Defesa, Agilidade e Mente). A soma deles é o poder treinado, com limite por estágio.
- **Mutação**: dar uma essência de outro elemento muda o corpo, o nome e um golpe do pet. Um lobo de Fogo com a Essência do Abismo vira um lobo das Chamas Negras.
- **Amizade**: sobe com carinho e cuidado, cai com descuidos e abre evoluções.
- **Cuidados**: barras zeradas por 20 minutos contam como descuido. O remédio pede 30 minutos de repouso.
- **Vida**: bem cuidado, o pet é imortal. Só parte se você vir a doença e deixá-lo 48 horas acordado sem remédio, ou se passar mais de 7 dias sem abrir o jogo.
- **Batalha**: em tempo real, numa arena. Ande com o direcional, solte até quatro golpes (cada um com a sua recarga) e se esquive do que aparece em vermelho no chão. Tocar num golpe mira sozinho; segurar e arrastar escolhe a direção. Esquivar na hora certa deixa o próximo golpe mais forte, e o atributo mais treinado também conta. No computador: setas ou WASD, números para os golpes e espaço para a esquiva. Fogo vence planta, planta vence raio, raio vence água, água vence fogo; luz e sombra se ferem mais. Os tipos Guardião, Glitch e Fera formam outro triângulo.
- **Troca na luta**: a batalha é um contra um, mas dá para trocar de pet no meio. Se um cai, outro entra.
- **Aventura**: seis regiões, cada uma com cinco rivais, um chefe e um treinador com o próprio time. O avanço passa de um pet para o outro.
- **Mini games**: Chuva de comida, Subida, Memória e Junta iguais. Não gastam energia e rendem moedas, ânimo e, no jogo do dia, uma fruta de energia.
- **Aliados**: na Aventura, um rival com metade da vida aceita conversa ou presentes e pode ser recrutado. Um aliado vai junto e ataca uma vez por luta.
- **Ninho**: os chefes, e às vezes os rivais, dão ovos de elemento e raros. Eles não custam moedas.
- **Expedições**: os pets do time, menos o selecionado, saem por 1, 4 ou 8 horas e voltam com moedas, itens e, com sorte, um ovo.
- **Filhotes**: dois pets, de Campeão para cima, têm um ovo que mistura as cores e os golpes dos dois.
- **Fusão**: dois Supremos ou Lendários de elementos diferentes viram uma de seis formas exclusivas. Não dá para desfazer.
- **Variantes**: alguns ovos nascem com cores raras, que ficam por toda a vida.
- **Guia**: o botão "?" explica tudo com os números de verdade.
- **Sono**: das 22h às 7h, pelo relógio do aparelho, a fome para e a energia volta.
- **Moedas**: vêm de batalhas, treinos perfeitos e das três missões do dia, com bônus por cumprir todas. Na Loja viram itens e cenários.
- **Prêmios**: um presente por dia, em Missões, e conquistas que somam todas as gerações.
- **Conta e nuvem**: em Ajustes, entre com o Google para salvar o pet na nuvem e continuar em outro celular.
- **Avisos e widgets**: em Ajustes, ligue as notificações e coloque o pet na tela inicial.
- **Online**: com conta e um apelido, adicione amigos por código, lute com os pets deles, troque pets, ovos e itens e dispute o ranking.
- **Torneio**: três lutas por dia, de segunda a domingo. O ranque da semana rende moedas e um troféu.
- **Passos**: no Android, cada 500 passos viram 1 de energia, mesmo com o jogo fechado.
- **Ritmo**: em Ajustes, o modo Rápido faz o tempo correr 12 vezes mais.
- **Recomeçar**: em Ajustes, Apagar progresso limpa o jogo do celular e o da nuvem e volta à escolha do primeiro ovo. Conta, amigos e troféus continuam.

O tempo passa também com o app fechado.

## Desenvolver

| Comando | O que faz |
| --- | --- |
| abrir `index.html` | roda o jogo direto, sem servidor |
| `npm test` | testa as regras |
| `npm run regras` | cria a migração com os números das batalhas online |
| `npm run build` | gera `dist/petdigital.html`, um arquivo único |
| `cd android && ./gradlew assembleDebug` | gera o APK (depois do build; precisa do Android SDK) |

- `js/creatures.js`: criaturas, rotas de evolução, variantes, ovos, regiões da Aventura e todos os números das regras (o Guia lê daqui)
- `js/engine.js`: regras do jogo, sem tela
- `js/equipe.js`: o time vivo, fusão, filhotes e expedições, também sem tela
- `js/online.js`: amigos, trocas, batalha online, torneio, correio e passos, também sem tela
- `js/jogos.js`: mini games, com prêmios e simulação, também sem tela
- `js/arcade.js`: tela dos mini games
- `js/rumo.js`: sugestões do que fazer agora, dicas do objetivo e resumo da ausência, sem tela
- `js/sprites.js`: carregamento dos desenhos, cores, mutações e auras
- `js/arena.js`: a luta em tempo real, em passos fixos de 1/60 s, e o comportamento do rival, sem tela
- `js/palco.js`: desenho da luta
- `js/controles.js`: direcional, botões de golpe e teclado
- `js/app.js`: tela e animação
- `js/som.js`: efeitos sonoros
- `js/nuvem.js`: conta, jogo salvo na nuvem e aviso de versão nova
- `js/aparelho.js`: ponte com o Android
- `android/`: app que abre o jogo, com os widgets e as notificações. O jogo calcula a previsão do pet (`PD.prever`) e o Android só a exibe, então as regras existem em um lugar só

### Conta e nuvem

O servidor é um projeto Supabase. `supabase/migrations/` guarda a estrutura do banco: uma tabela com um jogo por conta, em que cada pessoa só lê e grava o próprio. A chave em `js/nuvem.js` é pública, feita para ir dentro do app; a chave secreta nunca entra no repositório.

- **Gravação**: a cada 2 minutos de jogo e ao sair. O app só grava por cima da revisão que conhece.
- **Conflito**: se outro aparelho salvou e aqui ninguém jogou desde a última gravação, vale o da nuvem. Se houve jogo nos dois, o jogador escolhe.
- **Login**: o Android entrega um token do Google e o Supabase o troca por uma sessão. `PD.GOOGLE_ID` é o ID do cliente "Web" no Google Cloud; o cliente "Android" usa o pacote `br.felphendeson.petdigital` e o SHA-1 de `debug.keystore`.
- **Privacidade**: o que é guardado está em [PRIVACIDADE.md](PRIVACIDADE.md), que a tela de login do Google também cita.

### Online

Tudo fica no esquema `interno` do banco, que a API não expõe. O app só chama funções (`luta_abrir`, `troca_oferecer`...), que agem em nome de quem está na conta.

- **Batalha conferida**: `luta_abrir` escolhe os dois lutadores a partir dos jogos salvos. A luta roda no aparelho, e `luta_fechar` recebe a lista de acertos (quando, de quem, qual golpe). `interno.conferir` refaz as contas de dano e recusa golpe que a criatura não tem, que saiu antes da recarga ou luta mais longa que o relógio. O que ele não consegue saber é se o app deixou de contar um golpe recebido. Quem não termina em 30 minutos perde.
- **O que não dá para conferir**: como o pet foi criado, porque isso acontece no aparelho e sem internet. O servidor só limita o poder ao máximo da espécie.
- **Trocas**: o que é oferecido sai do jogo e fica no servidor até a troca fechar. O envio leva um id criado no aparelho, então repetir não duplica.
- **Correio**: prêmios e trocas chegam em cartas numeradas, e o jogo salvo guarda o número da última que aplicou.
- **Regras em dois lugares**: as contas da luta existem em `js/engine.js` e em `interno.conferir` e `interno.atacar`. Os números vêm de uma tabela só: ao mudar criaturas ou golpes, aumente `PD.ONLINE.versao`, rode `npm run regras` e aplique a migração. Um app com regras antigas é avisado para atualizar.
- **Testes**: `PG_TESTE=postgres://postgres@localhost/postgres npm test` aplica as migrações num Postgres local e compara 600 lutas dos dois lados. Sem `PG_TESTE`, essa parte é pulada.

### Sprites

Os desenhos foram gerados no ChatGPT e reduzidos para a grade de pixels do jogo. Cada `assets/sprites/<id>.png` tem 192x64, com três quadros de 64x64 (normal, olhos fechados, boca aberta), fundo transparente, olhando para a esquerda e com os pés na última linha. Ao trocar um deles, atualize também a largura e a altura do desenho em `js/sprites.js`.

A fonte Jersey 10 é distribuída sob a licença OFL (`assets/fonts/OFL.txt`).
