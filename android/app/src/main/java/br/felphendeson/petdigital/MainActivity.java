package br.felphendeson.petdigital;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.WebView;

/** Abre o jogo, que vai inteiro dentro do APK e funciona sem internet. */
public class MainActivity extends Activity {
    private WebView web;

    @Override
    protected void onCreate(Bundle estado) {
        super.onCreate(estado);
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.casca));
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true); // onde o pet fica salvo
        web.getSettings().setTextZoom(100);
        setContentView(web);
        web.loadUrl("file:///android_asset/petdigital.html");
    }

    @Override
    protected void onPause() {
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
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
}
