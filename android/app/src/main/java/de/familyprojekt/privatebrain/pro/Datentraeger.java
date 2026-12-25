package de.familyprojekt.privatebrain.pro;

import android.content.Context;
import android.net.Uri;
import android.os.Build;
import android.os.storage.StorageManager;
import android.os.storage.StorageVolume;
import android.provider.DocumentsContract;

/** Wie heißt der Datenträger? So, wie Android ihn nennt („Extreme SSD“, „SanDisk SD-Karte“). Der Name wird gemerkt und gilt auch,
 *  solange der Datenträger nicht steckt; gemerkt werden nur Kennung und Name, kein Ordner. */
final class Datentraeger {
    private Datentraeger() { }
    /** Kennung des Datenträgers aus einer Ordner-Freigabe; leer bei anderen Anbietern (Cloud). */
    static String kennung(Uri baum) {
        try {
            if (baum == null || !"com.android.externalstorage.documents".equals(baum.getAuthority())) return "";
            String id = DocumentsContract.getTreeDocumentId(baum); int p = id.indexOf(':'); return p < 0 ? id : id.substring(0, p);
        } catch (Exception ohne) { return ""; }
    }
    /** Name, oder leer (Gerätespeicher, unbekannt). */
    static String name(Context ctx, String kennung) {
        if (kennung == null || kennung.isEmpty() || "primary".equalsIgnoreCase(kennung)) return "";
        android.content.SharedPreferences gemerkt = ctx.getSharedPreferences("pb-datentraeger-v1", Context.MODE_PRIVATE);
        String schluessel = kennung.toUpperCase(java.util.Locale.ROOT), alt = gemerkt.getString(schluessel, "");
        try {
            StorageManager storage = (StorageManager) ctx.getSystemService(Context.STORAGE_SERVICE);
            if (Build.VERSION.SDK_INT >= 24 && storage != null) for (StorageVolume v : storage.getStorageVolumes()) {
                if (!kennung.equalsIgnoreCase(v.getUuid())) continue;
                String n = v.getDescription(ctx); if (n == null || n.trim().isEmpty()) continue;
                if (!n.trim().equals(alt)) gemerkt.edit().putString(schluessel, n.trim()).apply();
                return n.trim();
            }
        } catch (Exception ohne) { /* dann der gemerkte */ }
        return alt;
    }
    static String name(Context ctx, Uri baum) { return name(ctx, kennung(baum)); }
}
