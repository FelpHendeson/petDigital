package br.felphendeson.petdigital;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Linha do tempo calculada pelo jogo (PD.prever): como o pet estará em cada momento e o que avisar.
 * As regras ficam só no JavaScript; aqui um alarme por vez acorda o app no próximo item.
 */
final class Previsao {
    private Previsao() {}

    private static SharedPreferences dados(Context c) {
        return c.getSharedPreferences("previsao", Context.MODE_PRIVATE);
    }

    static synchronized void guardar(Context c, String json) {
        dados(c).edit().putString("json", json).putLong("visto", System.currentTimeMillis()).commit();
        aplicar(c);
    }

    /** Estado previsto para agora, ou null se o jogo nunca foi aberto. */
    static JSONObject agora(Context c) {
        try {
            JSONArray linha = linha(c);
            JSONObject atual = linha.optJSONObject(0);
            for (int i = 1; i < linha.length(); i++) {
                JSONObject item = linha.getJSONObject(i);
                if (item.getLong("t") > System.currentTimeMillis()) break;
                atual = item;
            }
            return atual;
        } catch (JSONException e) {
            return null;
        }
    }

    private static JSONArray linha(Context c) throws JSONException {
        JSONArray linha = new JSONObject(dados(c).getString("json", "{}")).optJSONArray("linha");
        return linha == null ? new JSONArray() : linha;
    }

    /** Atualiza os widgets, mostra o aviso mais recente ainda não visto e agenda o próximo item. */
    static synchronized void aplicar(Context c) {
        long agora = System.currentTimeMillis();
        long visto = dados(c).getLong("visto", agora);
        try {
            JSONArray linha = linha(c);
            boolean querAvisos = new JSONObject(dados(c).getString("json", "{}")).optBoolean("avisos");
            JSONObject aviso = null;
            long proximo = 0;
            for (int i = 0; i < linha.length(); i++) {
                JSONObject item = linha.getJSONObject(i);
                long t = item.getLong("t");
                if (t > agora) {
                    proximo = t;
                    break;
                }
                if (t > visto && item.has("aviso")) aviso = item;
            }
            dados(c).edit().putLong("visto", Math.max(visto, agora)).commit();
            if (aviso != null && querAvisos && !MainActivity.naTela) Avisos.mostrar(c, aviso);
            agendar(c, proximo);
        } catch (JSONException e) {
            agendar(c, 0);
        }
        Widgets.atualizar(c);
    }

    private static void agendar(Context c, long quando) {
        PendingIntent acordar = PendingIntent.getBroadcast(c, 0, new Intent(c, Despertador.class),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        AlarmManager alarmes = c.getSystemService(AlarmManager.class);
        if (quando == 0) alarmes.cancel(acordar);
        else alarmes.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, quando, acordar);
    }
}
