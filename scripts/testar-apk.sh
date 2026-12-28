#!/usr/bin/env bash
# Instala o APK no emulador, choca o ovo com toques, reabre e confere se o pet ficou salvo.
set -euo pipefail
APP=br.felphendeson.petdigital
adb install -r petdigital.apk
# A WebView informa os textos da tela pela árvore de acessibilidade.
tela() { adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1 || true; adb shell cat /sdcard/ui.xml 2>/dev/null || true; }
espera() {
  for _ in $(seq 1 30); do
    if tela | grep -q "$1"; then echo "ok: $1"; return; fi
    sleep 2
  done
  echo "não apareceu na tela: $1"; tela | head -c 4000; adb exec-out screencap -p > tela-erro.png
  adb logcat -d -s chromium AndroidRuntime | tail -40
  exit 1
}
adb shell am start -W -n $APP/.MainActivity
espera 'Toque no ovo\|geração 1'
sleep 3
adb exec-out screencap -p > tela-1-ovo.png
for _ in $(seq 1 14); do adb shell input tap 540 1000; sleep 0.4; done
espera Gotim
sleep 6
adb exec-out screencap -p > tela-2-gotim.png
adb shell input keyevent HOME
sleep 3
adb shell am force-stop $APP
adb shell am start -W -n $APP/.MainActivity
espera Gotim
adb exec-out screencap -p > tela-3-reaberto.png
echo 'APK abre, joga e salva.'
