package br.felphendeson.petdigital;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Acorda no próximo momento previsto e também depois de reiniciar, atualizar o app ou acertar o relógio. */
public class Despertador extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        Previsao.aplicar(c);
    }
}
