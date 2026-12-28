package br.felphendeson.petdigital;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;

public class WidgetBarras extends AppWidgetProvider {
    @Override
    public void onUpdate(Context c, AppWidgetManager gerente, int[] ids) {
        Widgets.atualizar(c);
    }
}
