# petDigital

Pet virtual de bolso com criaturas originais, no espírito dos bichinhos de monstro digital dos anos 90. Choque o ovo, alimente, limpe, treine, batalhe e descubra as 12 formas. Roda como app Android, sem internet, e também em qualquer navegador.

## Instalar no Android

Cada execução do fluxo **APK**, na aba Actions, gera o arquivo `petdigital-apk`. Baixe, extraia e abra o `petdigital.apk` no celular (o Android pede para permitir a instalação por essa fonte).

## Como se joga

- **Ovo**: toque nele para chocar. A dieta do bebê decide qual novato ele vira.
- **Cuidados**: barras zeradas por 20 minutos contam como descuido. Doença sem remédio por 48 horas acordado faz o pet partir.
- **Batalha**: fogo vence planta, planta vence raio, raio vence fogo. Quanto mais perto do centro da barra, mais forte o golpe.
- **Sono**: das 22h às 7h, pelo relógio do aparelho, a fome para e a energia volta.
- **Ritmo**: na Ficha, o modo Rápido faz o tempo correr 12 vezes mais.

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
- `js/sprites.js`: desenhos em código
- `js/app.js`: tela e animação

### Trocar um sprite por PNG

Salve em `assets/sprites/<id>.png` as três poses lado a lado (normal, olhos fechados, boca aberta), em quadros quadrados de fundo transparente, olhando para a esquerda. Depois registre em `PD.FOLHAS`, em `js/sprites.js`:

```js
PD.FOLHAS = { brasalto: 'assets/sprites/brasalto.png' };
```

A fonte Jersey 10 é distribuída sob a licença OFL (`assets/fonts/OFL.txt`).
