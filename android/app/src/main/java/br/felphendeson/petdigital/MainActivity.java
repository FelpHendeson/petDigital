package br.felphendeson.petdigital;

import android.Manifest;
import android.app.Activity;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.provider.Settings;
import android.util.Log;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.GetCredentialCancellationException;
import androidx.credentials.exceptions.GetCredentialException;
import androidx.credentials.exceptions.NoCredentialException;

import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.UUID;

import org.json.JSONObject;

/** Abre o jogo, que vai inteiro dentro do APK e funciona sem internet. */
public class MainActivity extends Activity {
    private static final int PEDIDO_AVISOS = 1;
    private static final int PEDIDO_PASSOS = 2;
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
        if (pedido == PEDIDO_PASSOS) comecarPassos();
    }

    /** Abre a escolha de conta do Google e entrega ao jogo o token, que só vale junto com o nonce sorteado aqui. */
    private void entrarGoogle(String cliente) {
        String nonce = UUID.randomUUID().toString() + UUID.randomUUID();
        GetCredentialRequest pedido = new GetCredentialRequest.Builder()
                .addCredentialOption(new GetSignInWithGoogleOption.Builder(cliente).setNonce(sha256(nonce)).build())
                .build();
        CredentialManager.create(this).getCredentialAsync(this, pedido, null, getMainExecutor(),
                new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                    @Override
                    public void onResult(GetCredentialResponse resposta) {
                        Credential c = resposta.getCredential();
                        if (!GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL.equals(c.getType())) {
                            js("PD.googleFalhou('erro')");
                            return;
                        }
                        String token = GoogleIdTokenCredential.createFrom(c.getData()).getIdToken();
                        js("PD.googleEntrou(" + JSONObject.quote(token) + "," + JSONObject.quote(nonce) + ")");
                    }

                    @Override
                    public void onError(GetCredentialException e) {
                        Log.w("petDigital", "Login com Google: " + e.getType(), e);
                        js("PD.googleFalhou('" + (e instanceof GetCredentialCancellationException ? "cancelou"
                                : e instanceof NoCredentialException ? "semconta" : "erro") + "')");
                    }
                });
    }

    private void comecarPassos() {
        if (Passos.permitidos(this)) Passos.ligar(this, deu -> js("PD.passosMudaram(" + deu + ")"));
        else js("PD.passosMudaram(false)");
    }

    private static String sha256(String texto) {
        try {
            StringBuilder hex = new StringBuilder();
            for (byte b : MessageDigest.getInstance("SHA-256").digest(texto.getBytes(StandardCharsets.UTF_8))) {
                hex.append(String.format("%02x", b));
            }
            return hex.toString();
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e); // todo Android tem SHA-256
        }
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
        public String versao() {
            try {
                return app.getPackageManager().getPackageInfo(app.getPackageName(), 0).versionName;
            } catch (PackageManager.NameNotFoundException e) {
                throw new IllegalStateException(e);
            }
        }

        /** Só abre downloads do próprio jogo. */
        @JavascriptInterface
        public void baixar(String link) {
            if (!link.startsWith("https://github.com/FelpHendeson/petDigital/releases/")) return;
            runOnUiThread(() -> startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(link))));
        }

        @JavascriptInterface
        public void entrarGoogle(String cliente) {
            runOnUiThread(() -> MainActivity.this.entrarGoogle(cliente));
        }

        /** Abre a lista de apps do Android para mandar um texto a alguém. */
        @JavascriptInterface
        public void compartilhar(String texto) {
            Intent mandar = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, texto);
            runOnUiThread(() -> startActivity(Intent.createChooser(mandar, null)));
        }

        @JavascriptInterface
        public boolean temPassos() {
            return Passos.existem(app);
        }

        @JavascriptInterface
        public boolean passosLigados() {
            return Passos.ligados(app);
        }

        @JavascriptInterface
        public void ligarPassos() {
            runOnUiThread(() -> {
                boolean jaPediu = getPreferences(MODE_PRIVATE).getBoolean("pediuPassos", false);
                if (Passos.permitidos(app)) {
                    comecarPassos();
                } else if (!jaPediu || shouldShowRequestPermissionRationale(Manifest.permission.ACTIVITY_RECOGNITION)) {
                    getPreferences(MODE_PRIVATE).edit().putBoolean("pediuPassos", true).apply();
                    requestPermissions(new String[] {Manifest.permission.ACTIVITY_RECOGNITION}, PEDIDO_PASSOS);
                } else {
                    // O Android não pergunta de novo: só a pessoa pode liberar, na tela do sistema.
                    startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", getPackageName(), null)));
                }
            });
        }

        @JavascriptInterface
        public void desligarPassos() {
            Passos.desligar(app);
        }

        @JavascriptInterface
        public void lerPassos() {
            Passos.ler(app, dias -> js("PD.passosChegaram(" + dias + ")"));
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
