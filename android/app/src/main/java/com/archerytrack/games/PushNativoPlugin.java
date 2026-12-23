package com.archerytrack.games;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Dice si la app se compiló con google-services.json (el plugin de Google lo convierte en el recurso
 * google_app_id). Sin él, pedir el token de Firebase cerraría la app, así que entonces no se piden avisos.
 * Copiado de ArcheryTrack.
 */
@CapacitorPlugin(name = "PushNativo")
public class PushNativoPlugin extends Plugin {

    @PluginMethod
    public void disponible(PluginCall call) {
        int id = getContext().getResources().getIdentifier("google_app_id", "string", getContext().getPackageName());
        JSObject r = new JSObject();
        r.put("disponible", id != 0);
        call.resolve(r);
    }
}
