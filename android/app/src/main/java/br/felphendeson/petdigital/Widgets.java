package br.felphendeson.petdigital;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.widget.RemoteViews;
import java.io.IOException;
import java.io.InputStream;
import org.json.JSONObject;

final class Widgets {
    private static final int QUADRO = 64;

    private Widgets() {}

    static void atualizar(Context c) {
        AppWidgetManager gerente = AppWidgetManager.getInstance(c);
        JSONObject pet = Previsao.agora(c);
        pintar(c, gerente, WidgetPet.class, R.layout.widget_pet, pet);
        pintar(c, gerente, WidgetBarras.class, R.layout.widget_barras, pet);
    }

    private static void pintar(Context c, AppWidgetManager gerente, Class<?> tipo, int layout, JSONObject pet) {
        ComponentName quem = new ComponentName(c, tipo);
        if (gerente.getAppWidgetIds(quem).length == 0) return;
        RemoteViews tela = new RemoteViews(c.getPackageName(), layout);
        tela.setOnClickPendingIntent(android.R.id.background, Avisos.abrirJogo(c));
        if (pet != null) {
            tela.setTextViewText(R.id.nome, pet.optString("nome"));
            tela.setTextViewText(R.id.frase, pet.optString("frase"));
            tela.setImageViewBitmap(R.id.pet, retrato(c, pet));
            if (layout == R.layout.widget_barras) {
                tela.setProgressBar(R.id.fome, 4, pet.optInt("fome"), false);
                tela.setProgressBar(R.id.animo, 4, pet.optInt("animo"), false);
                tela.setProgressBar(R.id.energia, 5, pet.optInt("energia"), false);
            }
        }
        gerente.updateAppWidget(quem, tela);
    }

    /** Recorta o desenho do pet na folha de sprites e amplia sem borrar os pixels. */
    static Bitmap retrato(Context c, JSONObject pet) {
        try (InputStream arquivo = c.getAssets().open("sprites/" + pet.optString("id") + ".png")) {
            BitmapFactory.Options semEscala = new BitmapFactory.Options();
            semEscala.inScaled = false;
            Bitmap folha = BitmapFactory.decodeStream(arquivo, null, semEscala);
            int x0 = pet.optBoolean("dorme") ? QUADRO : 0;
            int esq = QUADRO, dir = -1, topo = QUADRO;
            for (int y = 0; y < QUADRO; y++) {
                for (int x = 0; x < QUADRO; x++) {
                    if (folha.getPixel(x0 + x, y) >>> 24 == 0) continue;
                    esq = Math.min(esq, x);
                    dir = Math.max(dir, x);
                    topo = Math.min(topo, y);
                }
            }
            int largura = dir - esq + 1, altura = QUADRO - topo;
            int zoom = Math.max(1, 256 / Math.max(largura, altura));
            Bitmap recorte = Bitmap.createBitmap(folha, x0 + esq, topo, largura, altura);
            return Bitmap.createScaledBitmap(recorte, largura * zoom, altura * zoom, false);
        } catch (IOException e) {
            throw new IllegalStateException("Sprite ausente no APK: " + pet.optString("id"), e);
        }
    }
}
