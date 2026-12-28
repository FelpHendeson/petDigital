# petDigital

Pet virtual de bolso com criaturas originais, no espírito dos bichinhos de monstro digital dos anos 90. Choque o ovo, alimente, limpe, treine, batalhe e descubra as 12 formas. Roda como app Android, sem internet, e também em qualquer navegador.

## Instalar no Android

Cada execução do fluxo **APK**, na aba Actions, gera o arquivo `petdigital-apk`. Baixe, extraia e abra o `petdigital.apk` no celular (o Android pede para permitir a instalação por essa fonte).

## Como se joga

- **Ovo**: toque nele para chocar. A dieta do bebê decide qual novato ele vira.
- **Cuidados**: barras zeradas por 20 minutos contam como descuido. Doença sem remédio por 48 horas acordado faz o pet partir.
- **Batalha**: fogo vence planta, planta vence raio, raio vence fogo. Quanto mais perto do centro da barra, mais forte o golpe.
- **Sono**: das 22h às 7h, pelo relógio do aparelho, a fome para e a energia volta.
- **Moedas**: vêm de batalhas, treinos perfeitos e das três missões do dia. Na Loja viram itens e cenários.
- **Avisos e widgets**: em Ajustes, ligue as notificações e coloque o pet na tela inicial.
- **Ritmo**: em Ajustes, o modo Rápido faz o tempo correr 12 vezes mais.

O tempo passa também com o app fechado, até no máximo 7 dias por ausência.

## Desenvolver

| Comando | O que faz |
| --- | --- |
| abrir `index.html` | roda o jogo direto, sem servidor |
| `npm test` | testa as regras |
| `npm run build` | gera `dist/petdigital.html`, um arquivo único |
| `cd android && ./gradlew assembleDebug` | gera o APK (depois do build; precisa do Android SDK) |

- `js/creatures.js`: criaturas, tempos e regras de evolução
- `js/engine.js`: regras do jogo, sem tela
- `js/sprites.js`: carregamento dos desenhos
- `js/app.js`: tela e animação
- `js/som.js`: efeitos sonoros
- `js/aparelho.js`: ponte com o Android
- `android/`: app que abre o jogo, com os widgets e as notificações. O jogo calcula a previsão do pet (`PD.prever`) e o Android só a exibe, então as regras existem em um lugar só

### Sprites

Os desenhos foram gerados no ChatGPT e reduzidos para a grade de pixels do jogo. Cada `assets/sprites/<id>.png` tem 192x64, com três quadros de 64x64 (normal, olhos fechados, boca aberta), fundo transparente, olhando para a esquerda e com os pés na última linha. Ao trocar um deles, atualize também a largura e a altura do desenho em `js/sprites.js`.

A fonte Jersey 10 é distribuída sob a licença OFL (`assets/fonts/OFL.txt`).
