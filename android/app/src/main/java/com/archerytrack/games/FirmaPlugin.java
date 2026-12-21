package com.archerytrack.games;

import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.os.Build;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.security.MessageDigest;

/**
 * Paquete y huella SHA-1 de la firma con la que está instalada la app. Se enseñan cuando falla
 * «Continuar con Google»: son los dos datos que tiene que tener el ID de cliente Android de Google
 * Cloud (instalada desde Play, la firma es la de «Firma de apps de Google Play»).
 */
@CapacitorPlugin(name = "Firma")
public class FirmaPlugin extends Plugin {

    @PluginMethod
    public void leer(PluginCall call) {
        try {
            String paquete = getContext().getPackageName();
            PackageManager pm = getContext().getPackageManager();
            Signature[] firmas;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                PackageInfo info = pm.getPackageInfo(paquete, PackageManager.GET_SIGNING_CERTIFICATES);
                firmas = info.signingInfo.hasMultipleSigners()
                    ? info.signingInfo.getApkContentsSigners()
                    : info.signingInfo.getSigningCertificateHistory();
            } else {
                PackageInfo info = pm.getPackageInfo(paquete, PackageManager.GET_SIGNATURES);
                firmas = info.signatures;
            }
            StringBuilder sha1 = new StringBuilder();
            if (firmas != null && firmas.length > 0) {
                // La firma actual es la última del historial
                byte[] huella = MessageDigest.getInstance("SHA-1").digest(firmas[firmas.length - 1].toByteArray());
                for (int i = 0; i < huella.length; i++) {
                    if (i > 0) sha1.append(':');
                    sha1.append(String.format("%02X", huella[i]));
                }
            }
            JSObject r = new JSObject();
            r.put("paquete", paquete);
            r.put("sha1", sha1.toString());
            call.resolve(r);
        } catch (Exception e) {
            call.reject("No se pudo leer la firma: " + e.getMessage());
        }
    }
}
