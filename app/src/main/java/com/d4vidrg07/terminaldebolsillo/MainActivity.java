package com.d4vidrg07.terminaldebolsillo;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Collections;

/**
 * Enseña la página que viaja dentro de la app (assets/web). La app no tiene permiso de internet:
 * todo lo que pide la página sale de los archivos de la propia app.
 */
public class MainActivity extends Activity {
    /** Dominio reservado por Android para servir archivos de la app. No llega a salir a la red. */
    private static final String HOST = "appassets.androidplatform.net";
    private static final int FONDO = Color.rgb(0x1c, 0x04, 0x16);

    private WebView web;

    @Override
    protected void onCreate(Bundle estado) {
        super.onCreate(estado);
        web = new WebView(this);
        web.setBackgroundColor(FONDO);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true); // aquí se guarda el progreso
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        web.setWebViewClient(new Cliente());
        web.addJavascriptInterface(new Puente(), "Movil"); // solo carga páginas de la propia app

        FrameLayout caja = new FrameLayout(this);
        caja.setBackgroundColor(FONDO);
        caja.addView(web, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        setContentView(caja);
        dejaSitio(caja);

        web.loadUrl("https://" + HOST + "/index.html");

        Recordatorio.programa(this);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU
                && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 1);
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        Recordatorio.quita(this); // ya ha entrado: el aviso sobra
    }

    /** Lo que la página le cuenta a la app: la racha y el idioma, para escribir el recordatorio. */
    private class Puente {
        @JavascriptInterface
        public void racha(int dias, double vence) {
            Recordatorio.guardaRacha(MainActivity.this, dias, (long) vence);
        }

        @JavascriptInterface
        public void idioma(String cual) {
            Recordatorio.guardaIdioma(MainActivity.this, cual);
        }
    }

    /** Que ni las barras del sistema ni el teclado tapen la terminal. */
    private void dejaSitio(View caja) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) return; // lo hace adjustResize
        getWindow().setDecorFitsSystemWindows(false);
        caja.setOnApplyWindowInsetsListener((v, i) -> {
            Insets b = i.getInsets(WindowInsets.Type.systemBars()
                    | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
            v.setPadding(b.left, b.top, b.right, b.bottom);
            return WindowInsets.CONSUMED;
        });
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        web.evaluateJavascript("window.atras ? atras() : false", r -> {
            if (!"true".equals(r)) moveTaskToBack(true);
        });
    }

    private class Cliente extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest p) {
            Uri u = p.getUrl();
            if (HOST.equals(u.getHost()) && u.getPath() != null && !u.getPath().contains("..")) {
                try {
                    return new WebResourceResponse(tipo(u.getPath()), "utf-8",
                            getAssets().open("web" + u.getPath()));
                } catch (IOException e) {
                    // no existe: cae en el 404 de abajo
                }
            }
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found",
                    Collections.<String, String>emptyMap(), new ByteArrayInputStream(new byte[0]));
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest p) {
            Uri u = p.getUrl();
            if (HOST.equals(u.getHost())) return false;
            if ("https".equals(u.getScheme())) { // los enlaces se abren en el navegador
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, u));
                } catch (ActivityNotFoundException e) {
                    // sin navegador no hay nada que abrir
                }
            }
            return true;
        }

        private String tipo(String ruta) {
            if (ruta.endsWith(".html")) return "text/html";
            if (ruta.endsWith(".js")) return "text/javascript";
            if (ruta.endsWith(".woff2")) return "font/woff2";
            return "text/plain";
        }
    }
}
