package com.archerytrack.games;

import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/**
 * Actualización del APK instalado a mano (descargado de GitHub, no de Google Play): dice de dónde se
 * instaló la app, descarga el APK nuevo y abre el instalador de Android. Instalar paquetes necesita el
 * permiso REQUEST_INSTALL_PACKAGES, que solo lleva el APK debug (src/debug/AndroidManifest.xml): la
 * versión de Google Play se actualiza con Google Play.
 */
@CapacitorPlugin(name = "Instalador")
public class InstaladorPlugin extends Plugin {

    /** Paquete de la tienda desde la que se instaló (com.android.vending = Google Play) o null. */
    @PluginMethod
    public void origen(PluginCall call) {
        String instalador = null;
        try {
            PackageManager pm = getContext().getPackageManager();
            String paquete = getContext().getPackageName();
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                instalador = pm.getInstallSourceInfo(paquete).getInstallingPackageName();
            } else {
                instalador = pm.getInstallerPackageName(paquete);
            }
        } catch (Exception e) {
            // Sin datos: se trata como instalada a mano
        }
        JSObject r = new JSObject();
        r.put("instalador", instalador);
        call.resolve(r);
    }

    /**
     * Descarga el APK de {@code url} y abre el instalador. Si Android aún no deja a la app instalar
     * paquetes, abre el ajuste para permitirlo y falla con el código PERMISO.
     */
    @PluginMethod
    public void instalar(PluginCall call) {
        String url = call.getString("url");
        if (url == null || !url.startsWith("https://")) {
            call.reject("Falta la dirección del APK", "URL");
            return;
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !getContext().getPackageManager().canRequestPackageInstalls()) {
            Intent ajustes = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getContext().getPackageName()));
            ajustes.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(ajustes);
            call.reject("Permite instalar aplicaciones desde Archery Games y vuelve a pulsar Actualizar", "PERMISO");
            return;
        }
        new Thread(() -> {
            try {
                File apk = new File(getContext().getCacheDir(), "actualizacion.apk");
                descargar(url, apk);
                Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", apk);
                Intent instalar = new Intent(Intent.ACTION_VIEW);
                instalar.setDataAndType(uri, "application/vnd.android.package-archive");
                instalar.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(instalar);
                call.resolve();
            } catch (Exception e) {
                call.reject("No se pudo descargar la versión nueva: " + e.getMessage(), "DESCARGA");
            }
        }).start();
    }

    private static void descargar(String url, File destino) throws Exception {
        String actual = url;
        for (int saltos = 0; saltos < 5; saltos++) {
            HttpURLConnection c = (HttpURLConnection) new URL(actual).openConnection();
            c.setInstanceFollowRedirects(false);
            c.setConnectTimeout(15000);
            c.setReadTimeout(60000);
            int codigo = c.getResponseCode();
            if (codigo >= 300 && codigo < 400) {
                actual = c.getHeaderField("Location");
                c.disconnect();
                continue;
            }
            if (codigo != 200) throw new Exception("HTTP " + codigo);
            try (InputStream in = c.getInputStream(); OutputStream out = new FileOutputStream(destino)) {
                byte[] b = new byte[64 * 1024];
                int n;
                while ((n = in.read(b)) > 0) out.write(b, 0, n);
            } finally {
                c.disconnect();
            }
            return;
        }
        throw new Exception("demasiadas redirecciones");
    }
}
