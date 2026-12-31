#!/usr/bin/env bash
# No emulador: instala a versão anterior (se houver), choca o ovo, atualiza para a nova e confere que o
# pet continua lá. Depois liga os avisos, coloca um widget e adianta o relógio até a fome chegar.
set -euo pipefail
APP=br.felphendeson.petdigital
XML=/tmp/tela.xml
ler() { adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1 || true; adb shell cat /sdcard/ui.xml >$XML 2>/dev/null || true; }
foto() { adb exec-out screencap -p >"tela-$1.png"; }
falhou() {
  echo "FALHOU: $1"; foto erro
  grep -oE '(text|content-desc)="[^"]+"' $XML || true
  adb logcat -d -s chromium AndroidRuntime AppWidgetServiceImpl | tail -40
  exit 1
}
tem() { ler; grep -qiE "$1" $XML; }
espera() { for _ in $(seq 1 30); do if tem "$1"; then echo "ok: $1"; return; fi; sleep 1; done; falhou "não apareceu: $1"; }
# Toca no centro do elemento cujo texto ou descrição casa com a expressão (o segundo argumento escolhe qual, a partir de 0).
toca() {
  espera "(text|content-desc)=\"($1)\""
  read -r X Y < <(python3 -I - "$1" $XML "${2:-0}" <<'PY'
import re, sys
achados = []
for no in re.findall(r'<node [^>]*>', open(sys.argv[2], encoding='utf8').read()):
    if re.search(r'(?:text|content-desc)="(?:%s)"' % sys.argv[1], no, re.I):
        a, b, c, d = map(int, re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', no).groups())
        achados.append(((a + c) // 2, (b + d) // 2))
print(*achados[int(sys.argv[3])])
PY
)
  adb shell input tap "$X" "$Y"
}
adiantar() { # segundos
  adb root >/dev/null; sleep 3; adb wait-for-device
  adb shell settings put global auto_time 0
  adb shell "date @$(($(adb shell date +%s | tr -d '\r') + $1))" >/dev/null
}
abrir() { adb shell am start -W -n $APP/.MainActivity >/dev/null; }

BEBE='Fagulim|Gotim|Nevim|Sombrim|Cranim|Morcim' # os três da 11.0 e os do ovo de Sombra
chocar() { # quentinho no começo, o ovo choca em 6 minutos
  abrir; espera 'Toque no ovo|Vamos lá|Qual é o elemento'; sleep 2
  if tem 'Qual é o elemento'; then toca 'Sombra.*'; sleep 1; fi # desde a 12.0
  if tem 'Vamos lá'; then toca 'Vamos lá'; sleep 1; fi # tutorial, desde a 4.0
  for _ in $(seq 1 4); do adb shell input tap 540 940; sleep 0.5; done
  adiantar 420
  espera Pronto; sleep 5 # o teclado sobe junto com a janela e muda os botões de lugar
  toca Pronto; espera "$BEBE"
}

# Começa sempre às 10h: das 22h às 7h o pet dorme, não sente fome e o teste não teria o que ver.
H=$(adb shell date +%H | tr -d '\r'); adiantar $(((10 - 10#$H) * 3600))
if [ -f anterior.apk ]; then
  adb install -r anterior.apk
  chocar; sleep 3
  foto 1-versao-anterior
  adb shell input keyevent HOME; sleep 2
  adb install -r petdigital.apk
  abrir
else
  adb install -r petdigital.apk
  chocar
fi

espera "$BEBE"
foto 2-atualizado
dispensar_tutorial() { sleep 3; if tem 'text="Entendi"'; then toca Entendi; sleep 1; fi; } # aparece quando nenhuma outra janela está aberta
dispensar_tutorial
if tem 'Ativar avisos'; then toca 'Ativar avisos'; toca 'Allow|Permitir'
else # a versão anterior já tinha oferecido: liga em Ajustes, depois de som e vibração
  toca Ajustes; toca Ligado 2; toca 'Allow|Permitir'; sleep 1; adb shell input keyevent BACK; sleep 1
fi
dispensar_tutorial
espera 'Loja'
adb shell dumpsys package $APP | grep -q 'POST_NOTIFICATIONS: granted=true' || falhou 'permissão de avisos'

for W in 'Widget do pet' 'Widget com barras'; do
  toca Ajustes; toca "$W"; toca 'Add to home screen|Add automatically|ADD AUTOMATICALLY'; sleep 2
  abrir; espera 'Versão '; adb shell input keyevent BACK; sleep 1 # o Fechar pode ficar abaixo da dobra
done
foto 3-jogo
toca Guia; toca 'Tempo de vida e morte'; espera 'imortal'; foto 3-guia; adb shell input keyevent BACK; sleep 1 # o Fechar fica abaixo da dobra
toca Missões; toca 'Abrir o presente.*'; espera 'Ganhou '; foto 3-missoes; toca 'Conquistas: .*'; espera 'Olá, mundo'; foto 3-conquistas; adb shell input keyevent BACK; sleep 1
toca Ajustes; toca 'Conta: .*'; espera 'opcional'; foto 3-conta; adb shell input keyevent BACK; sleep 1
toca Evoluções; espera 'Próximas evoluções'; foto 3-proximas; adb shell input keyevent BACK; sleep 1
toca Evoluções; toca 'Ver o mapa inteiro'; espera 'Evoluções: '; foto 3-evolucoes; adb shell input keyevent BACK; sleep 1
toca Aventura; espera 'Bosque Sussurrante'; foto 3-aventura; adb shell input keyevent BACK; sleep 1
toca Time; espera 'Time: 1 de 5'; foto 3-time; adb shell input keyevent BACK; sleep 1
toca Jogos; toca 'Jogar Memória'; toca 'Toque para começar.*'; toca 'Carta 1, virada para baixo'; toca 'Carta 2, virada para baixo'; espera '1 jogada'; foto 3-jogo-memoria
adb shell input keyevent BACK; toca 'Jogar Chuva de comida'; toca 'Toque para começar.*'; sleep 4; foto 3-jogo-chuva; adb shell input keyevent BACK; sleep 1; adb shell input keyevent BACK; sleep 1
toca Online; espera 'Com uma conta'; foto 3-online; adb shell input keyevent BACK; sleep 1
if tem 'text="Passos"'; then # só com sensor e Google Play Services
  toca Passos; toca 'Contar meus passos'; toca 'Allow|Permitir'; sleep 3; foto 3-passos; adb shell input keyevent BACK; sleep 1
fi
adb shell input keyevent HOME; sleep 3
foto 4-widgets
espera 'Tudo bem'
adb shell dumpsys alarm | grep -q "$APP/.Despertador" || falhou 'nenhum alarme agendado'

# Meia hora à frente, com o jogo fechado: o bebê já está com fome.
adiantar 1800
for _ in $(seq 1 30); do adb shell dumpsys notification --noredact | grep -qE "android.text=.*($BEBE)" && break; sleep 1; done
adb shell dumpsys notification --noredact | grep -E "android.text=.*($BEBE)" || falhou 'a notificação não chegou'
espera 'Está brilhando' # a nova forma continua surpresa até abrir o jogo
if tem 'Breuzim|Faisquito|Brasalto|Musgoto|Marulho|Lumico|Ossito|Morcegui'; then falhou 'o jogo seguiu rodando fora da tela'; fi
foto 5-widgets-depois
adb shell cmd statusbar expand-notifications; sleep 2
foto 6-notificacao
adb shell cmd statusbar collapse; sleep 1
abrir; sleep 4; foto 7-de-volta
adb logcat -d -b crash | tee /tmp/quebras.txt | head -60 # as de outros apps do emulador só aparecem no log
if grep -q "Process: $APP" /tmp/quebras.txt; then falhou 'o app quebrou'; fi
echo 'APK atualiza sem perder o pet, avisa e mostra os widgets.'
