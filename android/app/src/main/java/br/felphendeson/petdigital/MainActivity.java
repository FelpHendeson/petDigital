package br.felphendeson.petdigital;

import android.Manifest;
import android.app.Activity;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.provider.Settings;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

/** Abre o jogo, que vai inteiro dentro do APK e funciona sem internet. */
public class MainActivity extends Activity {
    private static final int PEDIDO_AVISOS = 1;
    /** Com o jogo na tela, os avisos ficam calados. */
    static volatile boolean naTela;

    private WebView web;
    private boolean voltandoDosAjustes;

    @Override
    protected void onCreate(Bundle estado) {
        super.onCreate(estado);
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.casca));
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true); // onde o pet fica salvo
        web.getSettings().setMediaPlaybackRequiresUserGesture(false);
        web.getSettings().setTextZoom(100);
        web.addJavascriptInterface(new Ponte(), "Aparelho");
        setContentView(web);
        web.loadUrl("file:///android_asset/petdigital.html");
    }

    @Override
    protected void onPause() {
        naTela = false;
        js("PD.pausar()");
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        naTela = true;
        web.onResume();
        js("PD.retomar && PD.retomar()");
        Avisos.limpar(this);
        if (voltandoDosAjustes) {
            voltandoDosAjustes = false;
            js("PD.avisosMudaram()");
        }
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        // Fecha a janela aberta no jogo; se não houver nenhuma, sai do app.
        web.evaluateJavascript("PD.voltar()", fechou -> {
            if (!"true".equals(fechou)) finish();
        });
    }

    @Override
    public void onRequestPermissionsResult(int pedido, String[] permissoes, int[] respostas) {
        if (pedido == PEDIDO_AVISOS) js("PD.avisosMudaram()");
    }

    private void js(String codigo) {
        web.evaluateJavascript("globalThis.PD && " + codigo, null);
    }

    /** O que o jogo pode pedir ao aparelho (js/aparelho.js). Roda fora da thread da tela. */
    private class Ponte {
        private final Context app = getApplicationContext();

        @JavascriptInterface
        public void sincronizar(String previsao) {
            Previsao.guardar(app, previsao);
        }

        @JavascriptInterface
        public void vibrar(int ms) {
            Vibrator v = app.getSystemService(Vibrator.class);
            if (v != null && ms > 0) {
                v.vibrate(VibrationEffect.createOneShot(Math.min(ms, 1000), VibrationEffect.DEFAULT_AMPLITUDE));
            }
        }

        @JavascriptInterface
        public boolean avisosPermitidos() {
            return Avisos.permitidos(app);
        }

        @JavascriptInterface
        public void pedirAvisos() {
            runOnUiThread(() -> {
                boolean jaPediu = getPreferences(MODE_PRIVATE).getBoolean("pediu", false);
                boolean precisa = Build.VERSION.SDK_INT >= 33
                        && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED;
                if (precisa && (!jaPediu || shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS))) {
                    getPreferences(MODE_PRIVATE).edit().putBoolean("pediu", true).apply();
                    requestPermissions(new String[] {Manifest.permission.POST_NOTIFICATIONS}, PEDIDO_AVISOS);
                } else {
                    // O Android não pergunta de novo: só a pessoa pode liberar, na tela do sistema.
                    voltandoDosAjustes = true;
                    startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                            .putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName()));
                }
            });
        }

        @JavascriptInterface
        public boolean podeFixarWidget() {
            return AppWidgetManager.getInstance(app).isRequestPinAppWidgetSupported();
        }

        @JavascriptInterface
        public void fixarWidget(String tipo) {
            Class<?> qual = "barras".equals(tipo) ? WidgetBarras.class : WidgetPet.class;
            runOnUiThread(() -> AppWidgetManager.getInstance(app)
                    .requestPinAppWidget(new ComponentName(app, qual), null, null));
        }
    }
}
