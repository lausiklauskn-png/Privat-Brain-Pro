package de.familyprojekt.privatebrain.pro;

import android.os.Bundle;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private GmailAuthorization google;
    GmailAuthorization google() { return google; }
    // Bildschirmtastatur, die nach dem Antippen selten nicht aufgeht (WPP 1.0.33): gemeinsame Klasse TastaturHilfe (tools/native/fenster-nachziehen.mjs),
    // per Reflexion wie FensterRaender. Familienakte und Private Akte erben diese Klasse; dort bleibt sie leer.
    private Object tastaturHilfe;
    private java.lang.reflect.Method tastaturBeruehrt;
    @Override public boolean dispatchTouchEvent(android.view.MotionEvent e) {
        if (tastaturBeruehrt != null) {
            try { tastaturBeruehrt.invoke(tastaturHilfe, e); }
            catch (ReflectiveOperationException fehler) { tastaturBeruehrt = null; android.util.Log.w("PrivateBrainPro", "TastaturHilfe aus", fehler); }
        }
        return super.dispatchTouchEvent(e);
    }
    /** Android 15 mit dunklem System: Streifen hinter den drei Tasten (gemeinsame Klasse TastenStreifen), beim Start und beim Umschalten. */
    private void tastenStreifen() {
        try { Class.forName("de.familyprojekt.fenster.TastenStreifen").getMethod("anwenden", android.app.Activity.class).invoke(null, this); }
        catch (ReflectiveOperationException e) { throw new IllegalStateException("TastenStreifen fehlt im Paket", e); }
    }
    @Override public void onConfigurationChanged(android.content.res.Configuration neu) {
        super.onConfigurationChanged(neu); // Capacitor setzt hier den Stil der Leisten neu, darum danach
        if (getClass() == MainActivity.class) tastenStreifen();
    }
    @Override public void onCreate(Bundle state) {
        KlartextKopien.beimStart(getCacheDir()); // lesbare Zwischenkopien vom Teilen und Reste nach einem Absturz
        AppNetwork.initialize(this);
        registerPlugin(ProNetworkPlugin.class);
        registerPlugin(ProDevicePlugin.class);
        registerPlugin(ProUpdatesPlugin.class);
        registerPlugin(ProMailPlugin.class);
        registerPlugin(ProFilesPlugin.class);
        registerPlugin(ProFoldersPlugin.class);
        registerPlugin(ProVaultPlugin.class);
        registerPlugin(ProSicherungPlugin.class);
        registerPlugin(ProProtectPlugin.class);
        registerPlugin(ProLinksPlugin.class);
        registerPlugin(ProDuplicatesPlugin.class);
        registerPlugin(ProSpeechPlugin.class);
        // Klaus 02.12.2026: Spracheingabe „Android“ ohne Fenster, byte-gleich aus dem Familienbüro (tools/native/diktat-nachziehen.mjs).
        registerPlugin(AndroidDiktatPlugin.class);
        // Kalender (Klaus 04.12.2026): „Kalender auf diesem Gerät“ für die Ansichten der Familienakte im Kalender-Rahmen; das Plugin der
        // Familienakte byte-gleich (tools/native/geraetekalender-nachziehen.mjs). Nur in Private Brain Pro selbst – die Familienakte erbt
        // diese Klasse und meldet ihr eigenes FamilienakteKalender an (gleicher Name, sonst doppelt).
        if (getClass() == MainActivity.class) registerPlugin(FamilienakteKalenderPlugin.class);
        registerPlugin(ProSharePlugin.class);
        registerPlugin(ProSemanticPlugin.class);
        registerPlugin(ProCaptionPlugin.class);
        registerPlugin(ProMeaningPlugin.class);
        registerPlugin(ProTranslationPlugin.class);
        registerPlugin(de.familyprojekt.hintergrund.ProHintergrundPlugin.class);
        // Gemeinsame Ablage der Modelle (Whisper, Bedeutungsmodell), nur wenn die Klasse in der App steckt (ModellAblageZugang).
        Class<? extends com.getcapacitor.Plugin> ablage = ModellAblageZugang.plugin();
        if (ablage != null) registerPlugin(ablage);
        // Update-Fähnchen über family-projekt.de (DoUpdates, byte-gleich aus dem Datei-Organizer). Nur in Private Brain Pro selbst:
        // Familienakte und Private Akte erben diese Klasse und bringen ihren eigenen Update-Teil mit (Private Akte meldet DoUpdates selbst an).
        if (getClass() == MainActivity.class) {
            try {
                @SuppressWarnings("unchecked") Class<? extends com.getcapacitor.Plugin> upd =
                    (Class<? extends com.getcapacitor.Plugin>) Class.forName("de.familyprojekt.dateiorganizer.DoUpdatesPlugin");
                registerPlugin(upd);
            } catch (Throwable e) { /* ohne den Update-Teil bleibt der GitHub-Weg */ }
        }
        super.onCreate(state);
        // Statusleiste, Handy-Tasten, Fensterleiste, Tastatur: gemeinsame Klasse aller Pro-Apps (tools/native/fenster-nachziehen.mjs), Capacitors
        // eigener Weg ist aus (capacitor.config.json). Per Reflexion: Familienakte und Private Akte übernehmen dieses Paket ohne die Klasse
        // und setzen ihre Ränder selbst.
        if (getClass() == MainActivity.class) {
            try { Class.forName("de.familyprojekt.fenster.FensterRaender").getMethod("anInhalt", android.app.Activity.class).invoke(null, this); }
            catch (ReflectiveOperationException e) { throw new IllegalStateException("FensterRaender fehlt im Paket", e); }
            tastenStreifen();
            try {
                Class<?> hilfe = Class.forName("de.familyprojekt.fenster.TastaturHilfe");
                tastaturHilfe = hilfe.getConstructor(android.app.Activity.class, android.webkit.WebView.class).newInstance(this, bridge.getWebView());
                tastaturBeruehrt = hilfe.getMethod("beruehrt", android.view.MotionEvent.class);
            } catch (ReflectiveOperationException e) { throw new IllegalStateException("TastaturHilfe fehlt im Paket", e); }
        }
        google = new GmailAuthorization(this);
        // Leitfaden § 1.8 (Klaus 2026-10-29, wie BookLedgerPro): die WebView übernimmt sonst Androids Systemschrift (textZoom) und
        // startet größer als die PWA. Die App startet bei 100 %; größer macht man sie mit „A··A“ im Kopf (nur die Schrift wächst).
        bridge.getWebView().getSettings().setTextZoom(100);
        bridge.getWebView().getSettings().setBlockNetworkLoads(AppNetwork.isOffline());
        bridge.getWebView().setNetworkAvailable(!AppNetwork.isOffline());
        bridge.setWebViewClient(new com.getcapacitor.BridgeWebViewClient(bridge) {
            @Override public boolean shouldOverrideUrlLoading(android.webkit.WebView view, android.webkit.WebResourceRequest request) {
                if (request.getUrl().getPath() != null && request.getUrl().getPath().startsWith(BrowserLinks.PREFIX)) {
                    String link = BrowserLinks.resolve(request.getUrl());
                    if (request.hasGesture() && link != null) {
                        try { BrowserLinks.open(MainActivity.this, link); }
                        catch (Exception error) { android.widget.Toast.makeText(MainActivity.this, "Browser nicht verfügbar / Browser unavailable", android.widget.Toast.LENGTH_SHORT).show(); }
                    }
                    return true;
                }
                return super.shouldOverrideUrlLoading(view, request);
            }
            @Override public android.webkit.WebResourceResponse shouldInterceptRequest(android.webkit.WebView view, android.webkit.WebResourceRequest request) {
                android.webkit.WebResourceResponse local = interceptAppRequest(request);
                if (local != null) return local;
                android.webkit.WebResourceResponse w = super.shouldInterceptRequest(view, request);
                // Whisper auf mehreren Kernen (Nachtsitzung 01.12.2026): COOP/COEP credentialless auf der Hauptseite, nur wenn die Seite es
                // bei der Wahl „Auf dem Gerät“ eingeschaltet hat (ModellAblage.isolation). Sonst bleibt alles wie bisher.
                if (w != null && request.isForMainFrame() && "localhost".equals(request.getUrl().getHost()) && ModellAblageZugang.isolation(MainActivity.this)) {
                    java.util.Map<String, String> k = w.getResponseHeaders() == null ? new java.util.HashMap<>() : new java.util.HashMap<>(w.getResponseHeaders());
                    k.put("Cross-Origin-Opener-Policy", "same-origin"); k.put("Cross-Origin-Embedder-Policy", "credentialless");
                    w.setResponseHeaders(k);
                }
                return w;
            }
            // Android calls this only from 8.0 (API 26) on; older devices keep the old behaviour.
            @android.annotation.TargetApi(android.os.Build.VERSION_CODES.O)
            @Override public boolean onRenderProcessGone(android.webkit.WebView view, android.webkit.RenderProcessGoneDetail detail) {
                // The view's process ended (for example out of memory while the meaning model starts).
                // Remember it and open the app again instead of letting Android close it.
                ProSemanticPlugin.rendererGone(MainActivity.this, detail.didCrash(), detail.rendererPriorityAtExit());
                ProCaptionPlugin.rendererGone(MainActivity.this, detail.didCrash(), detail.rendererPriorityAtExit());
                ProMeaningPlugin.rendererGone(MainActivity.this, detail.didCrash(), detail.rendererPriorityAtExit());
                ProTranslationPlugin.rendererGone(MainActivity.this, detail.didCrash(), detail.rendererPriorityAtExit());
                android.util.Log.w("PrivateBrainPro", "WebView renderer gone: crash=" + detail.didCrash() + " priority=" + detail.rendererPriorityAtExit());
                if (view.getParent() instanceof android.view.ViewGroup) ((android.view.ViewGroup) view.getParent()).removeView(view);
                view.destroy();
                MainActivity.this.recreate();
                return true;
            }
        });
        if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.N) installWorkerClient();
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override public void handleOnBackPressed() {
                if (bridge == null) { moveTaskToBack(true); return; }
                bridge.getWebView().evaluateJavascript(
                    "window.PBNavigation ? (PBNavigation.back() ? 'handled' : 'root') : null", result -> {
                        if ("\"handled\"".equals(result)) return;
                        if (!"\"root\"".equals(result) && bridge.getWebView().canGoBack()) bridge.getWebView().goBack();
                        else moveTaskToBack(true);
                    });
            }
        });
    }

    /** The document and worker contexts must see the same checked files and internet gate. */
    private android.webkit.WebResourceResponse interceptAppRequest(android.webkit.WebResourceRequest request) {
        String address = request.getUrl().toString();
        android.webkit.WebResourceResponse ablage = ModellAblageZugang.antwort(this, request.getUrl());
        if (ablage != null) return ablage;
        // Bedeutungsmodell: hat die App selbst keins geladen, liegt es aber geprüft in der gemeinsamen Ablage, kommt es von dort.
        if (BundledLibrary.coversModel(address) && !ProSemanticPlugin.model(this).installed()) {
            String rest = BundledLibrary.modelPath(address);
            android.webkit.WebResourceResponse geteilt = rest == null ? null : ModellAblageZugang.bedeutung(this, rest.substring("model/".length()));
            if (geteilt != null) return geteilt;
        }
        if (TranslationModels.covers(address)) return TranslationAssets.respond(this, address);
        if (BundledLibrary.covers(address)) return BundledLibrary.respond(getAssets(), address, ProSemanticPlugin.model(this), ProCaptionPlugin.model(this),
            ProMeaningPlugin.model(this, "mittel"), ProMeaningPlugin.model(this, "gross"), ProMeaningPlugin.lib(this));
        if (BundledLibrary.coversModel(address)) return BundledLibrary.respondModel(ProSemanticPlugin.model(this), address);
        if (BundledLibrary.coversCaptionModel(address)) return BundledLibrary.respondCaptionModel(ProCaptionPlugin.model(this), address);
        String meaning = BundledLibrary.meaningStage(address);
        // Mittel/Groß aus der gemeinsamen Ablage (Brief 02.12.2026): nur wenn die App die Stufe selbst nicht hat und sie dort geprüft liegt.
        if (meaning != null && ProMeaningPlugin.ueberAblage(this, meaning)) {
            String rest = "gross".equals(meaning) ? BundledLibrary.meaningGrossPath(address) : BundledLibrary.meaningMittelPath(address);
            try { return BundledLibrary.stream(rest, GeteilteStufe.datei(ModellAblageZugang.quelle(this), ProMeaningPlugin.id(meaning), ProMeaningPlugin.model(this, meaning).entries(), rest)); }
            catch (Exception notThere) { return BundledLibrary.missing(); }
        }
        if (meaning != null) return BundledLibrary.respondMeaningModel(ProMeaningPlugin.model(this, meaning), address);
        if (BundledLibrary.remoteModel(address)) return BundledLibrary.missing();
        if (AppNetwork.isOffline() && AppNetwork.external(address))
            return new android.webkit.WebResourceResponse("text/plain", "UTF-8", 503, "App offline",
                java.util.Collections.emptyMap(), new java.io.ByteArrayInputStream(new byte[0]));
        if (request.getUrl().getPath() != null && request.getUrl().getPath().startsWith(BrowserLinks.PREFIX))
            return new android.webkit.WebResourceResponse("text/plain", "UTF-8", new java.io.ByteArrayInputStream(new byte[0]));
        return null;
    }

    @android.annotation.TargetApi(android.os.Build.VERSION_CODES.N)
    private void installWorkerClient() {
        // Chromium routes dedicated-worker subresources through the service-worker
        // client too. Capacitor's default client only knows APK assets, not our
        // downloaded models. Keep its local-server fallback for all other files.
        android.webkit.ServiceWorkerController controller = android.webkit.ServiceWorkerController.getInstance();
        controller.getServiceWorkerWebSettings().setBlockNetworkLoads(AppNetwork.isOffline());
        controller.setServiceWorkerClient(new android.webkit.ServiceWorkerClient() {
            @Override public android.webkit.WebResourceResponse shouldInterceptRequest(android.webkit.WebResourceRequest request) {
                android.webkit.WebResourceResponse local = interceptAppRequest(request);
                return local != null ? local : bridge.getLocalServer().shouldInterceptRequest(request);
            }
        });
    }
    @Override public void onDestroy() { if (google != null) google.close();super.onDestroy(); }
}
