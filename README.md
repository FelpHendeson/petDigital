# petDigital

Pet virtual de bolso com criaturas originais, no espírito dos bichinhos de monstro digital dos anos 90. Choque o ovo, alimente, limpe, treine, batalhe e descubra as 36 formas. Roda como app Android, sem internet, e também em qualquer navegador.

## Instalar no Android

Abra a [última release](https://github.com/FelpHendeson/petDigital/releases/latest) no celular, baixe o `petdigital.apk` e instale (o Android pede para permitir a instalação por essa fonte). Instalar por cima da versão anterior mantém o pet.

O APK é anexado sozinho alguns minutos depois de uma release ser publicada. Cada execução do fluxo **APK**, na aba Actions, também gera um, para testar antes de publicar.

## Como se joga

- **Ovo**: cada toque aquece. Quentinho ele choca em 5 minutos, frio em 9 ou 10, e o bebê é sorteado entre três.
- **Evolução**: dieta, vitórias, treinos e descuidos escolhem entre os caminhos. O mapa fica em Evoluções.
- **Cuidados**: barras zeradas por 20 minutos contam como descuido. O remédio pede 30 minutos de repouso.
- **Vida**: bem cuidado, o pet é imortal. Só parte se você vir a doença e deixá-lo 48 horas acordado sem remédio, ou se passar mais de 7 dias sem abrir o jogo.
- **Batalha**: quatro ataques, movidos a carga. Fogo vence planta, planta vence raio, raio vence água, água vence fogo; luz e sombra se ferem mais. Os tipos Guardião, Glitch e Fera formam outro triângulo.
- **Variantes**: alguns ovos nascem com cores raras, que ficam por toda a vida.
- **Guia**: o botão "?" explica tudo com os números de verdade.
- **Sono**: das 22h às 7h, pelo relógio do aparelho, a fome para e a energia volta.
- **Moedas**: vêm de batalhas, treinos perfeitos e das três missões do dia. Na Loja viram itens e cenários.
- **Avisos e widgets**: em Ajustes, ligue as notificações e coloque o pet na tela inicial.
- **Ritmo**: em Ajustes, o modo Rápido faz o tempo correr 12 vezes mais.

O tempo passa também com o app fechado.

## Desenvolver

| Comando | O que faz |
| --- | --- |
| abrir `index.html` | roda o jogo direto, sem servidor |
| `npm test` | testa as regras |
| `npm run build` | gera `dist/petdigital.html`, um arquivo único |
| `cd android && ./gradlew assembleDebug` | gera o APK (depois do build; precisa do Android SDK) |

- `js/creatures.js`: criaturas, rotas de evolução, variantes e todos os números das regras (o Guia lê daqui)
- `js/engine.js`: regras do jogo, sem tela
- `js/sprites.js`: carregamento dos desenhos
- `js/app.js`: tela e animação
- `js/som.js`: efeitos sonoros
- `js/aparelho.js`: ponte com o Android
- `android/`: app que abre o jogo, com os widgets e as notificações. O jogo calcula a previsão do pet (`PD.prever`) e o Android só a exibe, então as regras existem em um lugar só

### Sprites

Os desenhos foram gerados no ChatGPT e reduzidos para a grade de pixels do jogo. Cada `assets/sprites/<id>.png` tem 192x64, com três quadros de 64x64 (normal, olhos fechados, boca aberta), fundo transparente, olhando para a esquerda e com os pés na última linha. Ao trocar um deles, atualize também a largura e a altura do desenho em `js/sprites.js`.

A fonte Jersey 10 é distribuída sob a licença OFL (`assets/fonts/OFL.txt`).
