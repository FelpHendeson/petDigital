package br.felphendeson.petdigital;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import org.json.JSONObject;

final class Avisos {
    private static final String CANAL = "cuidados";
    private static final int ID = 1; // um aviso só: o novo toma o lugar do anterior

    private Avisos() {}

    static boolean permitidos(Context c) {
        return c.getSystemService(NotificationManager.class).areNotificationsEnabled();
    }

    static void mostrar(Context c, JSONObject item) {
        if (!permitidos(c)) return;
        NotificationManager gerente = c.getSystemService(NotificationManager.class);
        NotificationChannel canal = new NotificationChannel(CANAL, "Cuidados com o pet", NotificationManager.IMPORTANCE_DEFAULT);
        canal.setDescription("Fome, tristeza, sujeira, doença e evolução");
        gerente.createNotificationChannel(canal);
        String texto = item.optString("aviso");
        gerente.notify(ID, new Notification.Builder(c, CANAL)
                .setSmallIcon(R.drawable.ic_aviso)
                .setColor(c.getColor(R.color.casca))
                .setLargeIcon(Widgets.retrato(c, item))
                .setContentTitle(item.optString("nome"))
                .setContentText(texto)
                .setStyle(new Notification.BigTextStyle().bigText(texto))
                .setContentIntent(abrirJogo(c))
                .setAutoCancel(true)
                .build());
    }

    static void limpar(Context c) {
        c.getSystemService(NotificationManager.class).cancel(ID);
    }

    static PendingIntent abrirJogo(Context c) {
        Intent abrir = new Intent(c, MainActivity.class).setAction(Intent.ACTION_MAIN)
                .addCategory(Intent.CATEGORY_LAUNCHER).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return PendingIntent.getActivity(c, 0, abrir, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}
