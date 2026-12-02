#!/usr/bin/env node
// Spracheingabe „Android ohne Fenster“ byte-gleich aus dem Familienbüro Pro (Klaus 02.12.2026, Bauanleitung
// Familienbuero-Pro/docs/BAUANLEITUNG_SPRACHEINGABE.md). NIE von Hand ändern – Verbesserungen im Familienbüro, dann hier nachziehen.
//   node tools/native/diktat-nachziehen.mjs --pruefen
//   node tools/native/diktat-nachziehen.mjs --quelle ../Familienbuero-Pro [--commit <ref>]
// Übernommen: die Plugin-Vorlage (unter native/diktat/ unverändert, daraus AndroidDiktatPlugin.java mit dem Paket dieser App)
// und lib/sprache/android-diktat.ts (unverändert unter native/diktat/; daraus native/pb-android-diktat.js: Typen entfernt mit
// node:module stripTypeScriptTypes, die Exporte als window.PBAndroidDiktat). mikrofon.ts wird NICHT übernommen: Private Brain
// Pro hat seine eigene Mikrofon-Wahl (native-microphone.js, pb_microphone_v1); native-speech.js reicht deren Wahl weiter.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { stripTypeScriptTypes } from 'node:module';
const W = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const PIN = join(W, 'tools', 'native', 'diktat-herkunft.json');
const PAKET = 'de.familyprojekt.privatebrain.pro';
const VORLAGE = 'handy/vorlagen/AndroidDiktatPlugin.java.vorlage', TS = 'lib/sprache/android-diktat.ts';
const HIER_VORLAGE = join(W, 'native/diktat/AndroidDiktatPlugin.java.vorlage'), HIER_TS = join(W, 'native/diktat/android-diktat.ts');
const JAVA = join(W, 'android/app/src/main/java/de/familyprojekt/privatebrain/pro/AndroidDiktatPlugin.java');
const JS = join(W, 'native/pb-android-diktat.js');
const sha = (b) => createHash('sha256').update(b).digest('hex');
const arg = (n) => { const i = process.argv.indexOf('--' + n); return i < 0 ? null : process.argv[i + 1]; };
export const java = (vorlage) => String(vorlage).replaceAll('{appId}', PAKET);
export function js(ts) {
  const ohne = stripTypeScriptTypes(String(ts), { mode: 'strip' }).replace(/^export /gm, '');
  return '/* ERZEUGT von tools/native/diktat-nachziehen.mjs aus native/diktat/android-diktat.ts (Familienbüro Pro). Nicht von Hand ändern. */\n'
    + '(() => {\n\'use strict\';\n' + ohne + '\nwindow.PBAndroidDiktat = Object.freeze({ androidDiktat, androidMoeglich, androidHoeren });\n})();\n';
}
export function pruefen() {
  if (!existsSync(PIN)) return ['diktat-herkunft.json fehlt'];
  const pin = JSON.parse(readFileSync(PIN, 'utf8')), f = [];
  for (const [p, d] of [[HIER_VORLAGE, pin.vorlage], [HIER_TS, pin.ts]]) if (!existsSync(p) || sha(readFileSync(p)) !== d) f.push('von Hand geändert oder fehlt: ' + p.slice(W.length + 1));
  if (f.length) return f;
  if (!existsSync(JAVA) || readFileSync(JAVA, 'utf8') !== java(readFileSync(HIER_VORLAGE, 'utf8'))) f.push('AndroidDiktatPlugin.java weicht von der Vorlage ab');
  if (!existsSync(JS) || readFileSync(JS, 'utf8') !== js(readFileSync(HIER_TS, 'utf8'))) f.push('native/pb-android-diktat.js weicht von android-diktat.ts ab');
  return f;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const quelle = arg('quelle');
  if (!quelle) { const f = pruefen(); if (f.length) { console.error('Spracheingabe (Familienbüro) stimmt NICHT mit dem Pin:\n - ' + f.join('\n - ')); process.exit(1); } console.log('Spracheingabe (Familienbüro) stimmt mit dem Pin überein.'); process.exit(0); }
  const commit = execFileSync('git', ['-C', quelle, 'rev-parse', arg('commit') || 'HEAD'], { encoding: 'utf8' }).trim();
  const v = execFileSync('git', ['-C', quelle, 'show', `${commit}:${VORLAGE}`]), t = execFileSync('git', ['-C', quelle, 'show', `${commit}:${TS}`]);
  writeFileSync(HIER_VORLAGE, v); writeFileSync(HIER_TS, t);
  writeFileSync(JAVA, java(v)); writeFileSync(JS, js(t));
  writeFileSync(PIN, JSON.stringify({ quelle: 'lausiklauskn-png/Familienbuero-Pro', commit, dateien: { [VORLAGE]: 'native/diktat/AndroidDiktatPlugin.java.vorlage', [TS]: 'native/diktat/android-diktat.ts' }, vorlage: sha(v), ts: sha(t) }, null, 1) + '\n');
  console.log('Spracheingabe nachgezogen aus Familienbüro @ ' + commit.slice(0, 7));
}
