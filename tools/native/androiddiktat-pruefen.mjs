// Pin der Vorlage AndroidDiktatPlugin (byte-gleich aus Familienbüro Pro, Klaus 02.12.2026) und daraus erzeugte Java-Datei.
// Nie von Hand ändern: Quelle ändern, Vorlage neu kopieren, SHA-256 in tools/native/vorlagen/HERKUNFT.json nachtragen.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const pin = JSON.parse(readFileSync('tools/native/vorlagen/HERKUNFT.json', 'utf8'))['AndroidDiktatPlugin.java.vorlage'];
const vorlage = readFileSync('tools/native/vorlagen/AndroidDiktatPlugin.java.vorlage');
const java = readFileSync('android/app/src/main/java/de/familyprojekt/privatebrain/pro/AndroidDiktatPlugin.java', 'utf8');
const main = readFileSync('android/app/src/main/java/de/familyprojekt/privatebrain/pro/MainActivity.java', 'utf8');
const manifest = readFileSync('android/app/src/main/AndroidManifest.xml', 'utf8');
const fehler = [];
if (createHash('sha256').update(vorlage).digest('hex') !== pin.sha256) fehler.push('Vorlage weicht vom Pin ab');
if (java !== vorlage.toString('utf8').replaceAll('{appId}', 'de.familyprojekt.privatebrain.pro')) fehler.push('AndroidDiktatPlugin.java ist nicht die Vorlage');
if (!main.includes('registerPlugin(AndroidDiktatPlugin.class);')) fehler.push('AndroidDiktat nicht angemeldet');
if (!manifest.includes('android.speech.RecognitionService')) fehler.push('Abfrage RecognitionService fehlt im Manifest');
if (!manifest.includes('android.permission.RECORD_AUDIO')) fehler.push('RECORD_AUDIO fehlt');
if (fehler.length) { console.error('✗ AndroidDiktat: ' + fehler.join(' · ')); process.exit(1); }
console.log('✓ AndroidDiktat: Vorlage nach Pin, Java daraus, angemeldet, Manifest');
