package de.familyprojekt.privatebrain.pro;

import static org.junit.Assert.assertEquals;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.Test;

/** Nach dem Schließen des Fensters darf ein später Aufruf die App nicht abstürzen lassen (vorher RejectedExecutionException). */
public final class StillerFadenTest {
    @Test public void spaeterAufrufFaelltStillWeg() throws Exception {
        AtomicInteger n = new AtomicInteger(); ExecutorService f = StillerFaden.neu();
        f.execute(n::incrementAndGet); f.execute(n::incrementAndGet); f.shutdown();
        f.execute(n::incrementAndGet);
        f.awaitTermination(5, TimeUnit.SECONDS);
        assertEquals("angenommene Arbeit läuft zu Ende, spätere fällt weg", 2, n.get());
    }
}
