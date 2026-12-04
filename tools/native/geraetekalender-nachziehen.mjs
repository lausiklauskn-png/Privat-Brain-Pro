#!/usr/bin/env node
// Gerätekalender für den Kalender-Rahmen (Klaus 04.12.2026, Brief „Kalender wie Familienakte“ Punkt 4: in der Android-App „Kalender auf
// diesem Gerät“): das Plugin FamilienakteKalender der Familienakte BYTE-GLEICH, nur die erste Zeile (Paket) auf diese App gesetzt –
// wie beim Diktat-Plugin aus dem Familienbüro. Der Name des Plugins bleibt „FamilienakteKalender“, denn so sucht ihn der Code der
// Familienakte im Rahmen. NIE von Hand ändern – Verbesserungen in der Familienakte, dann hier nachziehen.
//   node tools/native/geraetekalender-nachziehen.mjs --pruefen
//   node tools/native/geraetekalender-nachziehen.mjs --quelle ../Meine-Familienakte [--commit <ref>]
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
const W = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const QUELLE_PFAD = 'android/app/src/main/java/de/familyprojekt/familienakte/FamilienakteKalenderPlugin.java';
const VORLAGE = join(W, 'native/geraetekalender/FamilienakteKalenderPlugin.java.vorlage');
const JAVA = join(W, 'android/app/src/main/java/de/familyprojekt/privatebrain/pro/FamilienakteKalenderPlugin.java');
const PIN = join(W, 'native/geraetekalender/HERKUNFT.json');
const sha = (b) => createHash('sha256').update(b).digest('hex');
const arg = (n) => { const i = process.argv.indexOf('--' + n); return i < 0 ? null : process.argv[i + 1]; };
export function java(vorlage) {
  const s = String(vorlage), alt = 'package de.familyprojekt.familienakte;';
  if (!s.startsWith(alt)) throw new Error('Erste Zeile der Vorlage ist nicht „' + alt + '“ – Familienakte geändert? Werkzeug anpassen.');
  return 'package de.familyprojekt.privatebrain.pro;' + s.slice(alt.length);
}
function pruefen() {
  if (!existsSync(PIN)) return ['Pin fehlt (native/geraetekalender/HERKUNFT.json)'];
  const pin = JSON.parse(readFileSync(PIN, 'utf8')), f = [];
  if (!existsSync(VORLAGE) || sha(readFileSync(VORLAGE)) !== pin.vorlage) return ['Vorlage von Hand geändert oder fehlt'];
  if (!existsSync(JAVA) || readFileSync(JAVA, 'utf8') !== java(readFileSync(VORLAGE, 'utf8'))) f.push('FamilienakteKalenderPlugin.java weicht von der Vorlage ab (nur die Paketzeile darf anders sein)');
  return f;
}
const quelle = arg('quelle');
if (!quelle) { const f = pruefen(); if (f.length) { console.error('Gerätekalender (Familienakte) stimmt NICHT mit dem Pin:\n - ' + f.join('\n - ')); process.exit(1); } console.log('Gerätekalender (Familienakte) stimmt mit dem Pin überein.'); process.exit(0); }
const commit = execFileSync('git', ['-C', quelle, 'rev-parse', arg('commit') || 'HEAD'], { encoding: 'utf8' }).trim();
const v = execFileSync('git', ['-C', quelle, 'show', `${commit}:${QUELLE_PFAD}`]);
writeFileSync(VORLAGE, v); writeFileSync(JAVA, java(v));
writeFileSync(PIN, JSON.stringify({ quelle: 'lausiklauskn-png/Meine-Familienakte', commit, datei: QUELLE_PFAD, vorlage: sha(v) }, null, 1) + '\n');
console.log('Gerätekalender nachgezogen aus der Familienakte @ ' + commit.slice(0, 7));
