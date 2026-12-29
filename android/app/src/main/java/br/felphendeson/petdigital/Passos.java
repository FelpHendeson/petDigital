package br.felphendeson.petdigital;

import android.Manifest;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import android.util.Log;

import com.google.android.gms.common.ConnectionResult;
import com.google.android.gms.common.GoogleApiAvailability;
import com.google.android.gms.fitness.FitnessLocal;
import com.google.android.gms.fitness.LocalRecordingClient;
import com.google.android.gms.fitness.data.LocalBucket;
import com.google.android.gms.fitness.data.LocalDataPoint;
import com.google.android.gms.fitness.data.LocalDataSet;
import com.google.android.gms.fitness.data.LocalDataType;
import com.google.android.gms.fitness.data.LocalField;
import com.google.android.gms.fitness.request.LocalDataReadRequest;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.concurrent.TimeUnit;
import java.util.function.Consumer;

import org.json.JSONException;
import org.json.JSONObject;

/**
 * Passos contados pelo próprio aparelho, sem conta e com o jogo fechado (Recording API do Google Play Services).
 * Ela guarda até 10 dias; o jogo lê ao abrir e anota o que já contou.
 */
final class Passos {
    private static final int DIAS = 9;

    private Passos() {}

    static boolean existem(Context c) {
        return c.getPackageManager().hasSystemFeature(PackageManager.FEATURE_SENSOR_STEP_COUNTER)
                && GoogleApiAvailability.getInstance().isGooglePlayServicesAvailable(c,
                        LocalRecordingClient.LOCAL_RECORDING_CLIENT_MIN_VERSION_CODE) == ConnectionResult.SUCCESS;
    }

    static boolean permitidos(Context c) {
        return Build.VERSION.SDK_INT < 29
                || c.checkSelfPermission(Manifest.permission.ACTIVITY_RECOGNITION) == PackageManager.PERMISSION_GRANTED;
    }

    static boolean ligados(Context c) {
        return permitidos(c) && gaveta(c).getBoolean("ligados", false);
    }

    /** Assinar de novo descarta o que foi contado antes, então isto só acontece quando a pessoa liga. */
    static void ligar(Context c, Consumer<Boolean> fim) {
        FitnessLocal.getLocalRecordingClient(c).subscribe(LocalDataType.TYPE_STEP_COUNT_DELTA).addOnCompleteListener(t -> {
            if (!t.isSuccessful()) Log.w("petDigital", "Passos: não deu para assinar", t.getException());
            gaveta(c).edit().putBoolean("ligados", t.isSuccessful()).apply();
            fim.accept(t.isSuccessful());
        });
    }

    static void desligar(Context c) {
        gaveta(c).edit().putBoolean("ligados", false).apply();
        FitnessLocal.getLocalRecordingClient(c).unsubscribe(LocalDataType.TYPE_STEP_COUNT_DELTA);
    }

    /** Entrega {"aaaa-mm-dd": total} dos últimos dias, na thread da tela. */
    static void ler(Context c, Consumer<JSONObject> fim) {
        if (!ligados(c)) return;
        ZoneId fuso = ZoneId.systemDefault();
        long inicio = LocalDate.now(fuso).minusDays(DIAS - 1).atStartOfDay(fuso).toEpochSecond();
        LocalDataReadRequest pedido = new LocalDataReadRequest.Builder()
                .aggregate(LocalDataType.TYPE_STEP_COUNT_DELTA)
                .bucketByTime(1, TimeUnit.DAYS)
                .setTimeRange(inicio, Instant.now().getEpochSecond(), TimeUnit.SECONDS)
                .build();
        FitnessLocal.getLocalRecordingClient(c).readData(pedido).addOnSuccessListener(resposta -> {
            JSONObject dias = new JSONObject();
            try {
                for (LocalBucket balde : resposta.getBuckets()) {
                    int total = 0;
                    for (LocalDataSet conjunto : balde.getDataSets()) {
                        for (LocalDataPoint ponto : conjunto.getDataPoints()) total += ponto.getValue(LocalField.FIELD_STEPS).asInt();
                    }
                    // O meio-dia do balde cai no dia certo mesmo quando o horário de verão muda.
                    long meio = balde.getStartTime(TimeUnit.SECONDS) + 12 * 3600;
                    if (total > 0) dias.put(Instant.ofEpochSecond(meio).atZone(fuso).toLocalDate().toString(), total);
                }
            } catch (JSONException e) {
                throw new IllegalStateException(e); // só acontece com chave nula ou número infinito
            }
            fim.accept(dias);
        }).addOnFailureListener(e -> Log.w("petDigital", "Passos: não deu para ler", e));
    }

    private static SharedPreferences gaveta(Context c) {
        return c.getSharedPreferences("passos", Context.MODE_PRIVATE);
    }
}
