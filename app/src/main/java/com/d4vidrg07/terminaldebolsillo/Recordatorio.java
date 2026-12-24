package com.d4vidrg07.terminaldebolsillo;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;

/** Notificación diaria a las 15:00, hora canaria. Cada alarma, al sonar, deja puesta la del día siguiente. */
public class Recordatorio extends BroadcastReceiver {
    private static final ZoneId CANARIAS = ZoneId.of("Atlantic/Canary");
    private static final int HORA = 15;
    private static final String SUENA = "com.d4vidrg07.terminaldebolsillo.RECORDATORIO";
    private static final String CANAL = "recordatorio";
    private static final int ID = 1;

    @Override
    public void onReceive(Context c, Intent i) {
        programa(c); // también tras reiniciar el móvil, actualizar la app o cambiar la hora
        if (SUENA.equals(i.getAction())) avisa(c);
    }

    static void programa(Context c) {
        ZonedDateTime ahora = ZonedDateTime.now(CANARIAS);
        ZonedDateTime toca = ahora.toLocalDate().atTime(HORA, 0).atZone(CANARIAS);
        if (!toca.isAfter(ahora)) toca = ahora.toLocalDate().plusDays(1).atTime(HORA, 0).atZone(CANARIAS);
        long t = toca.toInstant().toEpochMilli();

        AlarmManager am = c.getSystemService(AlarmManager.class);
        PendingIntent p = PendingIntent.getBroadcast(c, 0, new Intent(c, Recordatorio.class).setAction(SUENA),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S || am.canScheduleExactAlarms()) {
            am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t, p);
        } else {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t, p); // puede llegar unos minutos tarde
        }
    }

    static void guardaRacha(Context c, int dias, long vence) {
        datos(c).edit().putInt("dias", dias).putLong("vence", vence).apply();
    }

    static void guardaIdioma(Context c, String cual) {
        datos(c).edit().putBoolean("ingles", "en".equals(cual)).apply();
    }

    static void quita(Context c) {
        c.getSystemService(NotificationManager.class).cancel(ID);
    }

    private static SharedPreferences datos(Context c) {
        return c.getSharedPreferences("racha", Context.MODE_PRIVATE);
    }

    private static void avisa(Context c) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        boolean en = datos(c).getBoolean("ingles", false);
        nm.createNotificationChannel(new NotificationChannel(CANAL, en ? "Daily reminder" : "Recordatorio diario",
                NotificationManager.IMPORTANCE_HIGH));

        int dias = datos(c).getInt("dias", 0);
        long vence = datos(c).getLong("vence", 0);
        String titulo = en ? "Time to practise" : "Toca practicar";
        String texto = en ? "Come in for a few minutes and start a new streak."
                : "Entra unos minutos y empieza una racha nueva.";
        if (dias > 0 && vence > System.currentTimeMillis()) {
            ZonedDateTime v = Instant.ofEpochMilli(vence).atZone(ZoneId.systemDefault());
            boolean hoy = v.toLocalDate().equals(LocalDate.now());
            String hora = v.format(DateTimeFormatter.ofPattern("HH:mm"));
            titulo = en ? "🔥 Streak: " + dias + (dias == 1 ? " day" : " days")
                    : "🔥 Racha: " + dias + (dias == 1 ? " día" : " días");
            texto = en ? "Practise before " + (hoy ? "today" : "tomorrow") + " at " + hora + " to keep it."
                    : "Practica antes de " + (hoy ? "hoy" : "mañana") + " a las " + hora + " para no perderla.";
        }

        PendingIntent abre = PendingIntent.getActivity(c, 0, new Intent(c, MainActivity.class),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        nm.notify(ID, new Notification.Builder(c, CANAL)
                .setSmallIcon(R.drawable.ic_launcher_fg)
                .setColor(c.getColor(R.color.berenjena))
                .setContentTitle(titulo)
                .setContentText(texto)
                .setContentIntent(abre)
                .setAutoCancel(true)
                .build());
    }
}
