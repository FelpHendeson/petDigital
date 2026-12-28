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

if [ -f anterior.apk ]; then
  adb install -r anterior.apk
  abrir; espera 'Toque no ovo'; sleep 2
  for _ in $(seq 1 14); do adb shell input tap 540 900; sleep 0.3; done
  espera Gotim; sleep 5
  if tem 'text="Pronto"'; then toca Pronto; fi
  foto 1-versao-anterior
  adb shell input keyevent HOME; sleep 2
  adb install -r petdigital.apk
  abrir
else
  adb install -r petdigital.apk
  abrir; espera 'Toque no ovo'; sleep 2
  for _ in $(seq 1 4); do adb shell input tap 540 900; sleep 0.5; done
  adiantar 420 # o ovo quentinho no começo choca em 6 minutos e vira Gotim
  espera Pronto; sleep 5 # o teclado sobe junto com a janela e muda os botões de lugar
  toca Pronto
fi

espera Gotim
foto 2-atualizado
if tem 'Ativar avisos'; then toca 'Ativar avisos'; toca 'Allow|Permitir'
else # a versão anterior já tinha oferecido: liga em Ajustes, depois de som e vibração
  toca Ajustes; toca Ligado 2; toca 'Allow|Permitir'; toca Fechar
fi
espera 'Loja'
adb shell dumpsys package $APP | grep -q 'POST_NOTIFICATIONS: granted=true' || falhou 'permissão de avisos'

for W in 'Widget do pet' 'Widget com barras'; do
  toca Ajustes; toca "$W"; toca 'Add to home screen|Add automatically|ADD AUTOMATICALLY'; sleep 2
  abrir; toca Fechar
done
foto 3-jogo
toca Guia; toca 'Tempo de vida e morte'; espera 'imortal'; foto 3-guia; adb shell input keyevent BACK; sleep 1 # o Fechar fica abaixo da dobra
toca Evoluções; espera 'Evoluções: '; foto 3-evolucoes; adb shell input keyevent BACK; sleep 1
adb shell input keyevent HOME; sleep 3
foto 4-widgets
espera 'Tudo bem'
adb shell dumpsys alarm | grep -q "$APP/.Despertador" || falhou 'nenhum alarme agendado'

# Meia hora à frente, com o jogo fechado: o bebê já está com fome.
adiantar 1800
for _ in $(seq 1 30); do adb shell dumpsys notification --noredact | grep -q "android.text=.*Gotim" && break; sleep 1; done
adb shell dumpsys notification --noredact | grep "android.text=.*Gotim" || falhou 'a notificação não chegou'
espera 'Está brilhando' # a nova forma continua surpresa até abrir o jogo
if tem 'Breuzim|Brasalto|Marulho'; then falhou 'o jogo seguiu rodando fora da tela'; fi
foto 5-widgets-depois
adb shell cmd statusbar expand-notifications; sleep 2
foto 6-notificacao
adb shell cmd statusbar collapse; sleep 1
abrir; sleep 4; foto 7-de-volta
adb logcat -d -b crash | tee /tmp/quebras.txt | head -60 # as de outros apps do emulador só aparecem no log
if grep -q "Process: $APP" /tmp/quebras.txt; then falhou 'o app quebrou'; fi
echo 'APK atualiza sem perder o pet, avisa e mostra os widgets.'
