package com.archerytrack.games;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // Los plugins propios de la app se registran antes de que Capacitor arranque el puente
        registerPlugin(FirmaPlugin.class);
        registerPlugin(InstaladorPlugin.class);
        registerPlugin(PushNativoPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
