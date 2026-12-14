// Injiziert die Android-Härtung idempotent in das (regenerierbare) android/-Projekt.
// Läuft in build-apk.sh nach `npx cap sync` — überlebt damit auch ein frisches `npx cap add android`.
//   1) AndroidManifest: allowBackup=false (keine ADB-/Cloud-Backups der Tresor-Daten)
//   2) AndroidManifest: INTERNET-Permission ENTFERNEN (App kann nachweisbar nicht funken)
//   3) MainActivity: FLAG_SECURE (kein Screenshot/Recording, keine Recents-Vorschau) + WebView vom Android-Autofill-Framework
//      ausgenommen (v1.12: fremde Autofill-Dienste wie ein anderer Passwort-Manager sehen die Passphrase-Felder sonst und bieten
//      an, sie zu speichern; autocomplete="off" im HTML hält das nicht auf); seit v1.25 meldet sie die uhrfeste Wegzeit (onStop → onStart,
//      elapsedRealtime) als Fensterereignis 'aiaway' an app.js
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { inflateRawSync, crc32 } from 'node:zlib';
import { createHash } from 'node:crypto';

// ── Prüfmodi der Endkontrolle (v1.25, Release-Audit run-14, Querfund #10 aus Ausgaben-Tracker run-3) ──────────────────────────────────────────────────────
// build-apk.sh (gepinnte Kopie dieser Datei, node per Hash gepinnt, env -i) und make-release.sh (Fassung AUS DEM TAG) lesen die APK NUR hierüber, nie mit unzip:
// Info-ZIP (Debian, UNICODE_SUPPORT) nimmt beim Auflisten, Entpacken und bei Mustern den UTF-8-Namen aus dem Zusatzfeld 0x7075, Android/libziparchive, aapt
// und apksigner den Rohnamen — eine präparierte APK zeigte der Endkontrolle das Original-classes.dex, dem Gerät ein anderes (gemessen run-14 zip/tausch.zip).
// Mit einem Schalter --… läuft nur der Prüfmodus und endet; ohne Schalter die Härtung wie bisher (build-apk.sh: `node patch-hardening.mjs`).
// readZip wortgleich Ausgaben-Tracker v2.0 apk/patch-hardening.mjs (AUDIT-INVARIANTEN run-3 #3) — Ablehnregeln: kein Zusatzfeld und kein Kommentar im Central
// Directory, Local Header = CD (Name, Methode, Flags, CRC, Größen), Flags nur Bit 11, Methode 0/8, kein ZIP64 und nicht mehrteilig, Namen [A-Za-z0-9._-/] ohne
// //, ./, ../, führenden / und Ordner-Einträge, keine doppelten Namen, lückenlos in CD-Reihenfolge ab 0 bis zum Signing Block, Länge, CRC und Deflate-Verbrauch
// jedes Eintrags. Zusätzlich hier: das lokale Zusatzfeld darf nur Null-Füllung (Ausrichtung) tragen — die v1.24 hat lokal nur Nullen (213×), kein Leser kann dort
// dann einen anderen Namen finden. Gemessen 13.12.2026: die veröffentlichte v1.24 besteht unverändert (519 Einträge).
function readZip(apk) {
  const b = readFileSync(apk), e = b.length - 22, bad = (m) => { throw new Error(`ZIP-Aufbau: ${m}`); };
  if (e < 0 || b.readUInt32LE(e) !== 0x06054b50 || b.readUInt16LE(e + 20) !== 0) bad('EOCD nicht am Dateiende');
  const n = b.readUInt16LE(e + 10), cdSize = b.readUInt32LE(e + 12), cdOff = b.readUInt32LE(e + 16);
  if (b.readUInt16LE(e + 4) || b.readUInt16LE(e + 6) || b.readUInt16LE(e + 8) !== n || n === 0xffff || cdOff === 0xffffffff) bad('mehrteilig/ZIP64');
  if (cdOff + cdSize !== e) bad('Central Directory endet nicht an der EOCD');
  let dataEnd = cdOff;   // Ende der Einträge = Beginn des Signing Blocks (falls vorhanden), sonst des Central Directory
  if (cdOff >= 32 && b.toString('latin1', cdOff - 16, cdOff) === 'APK Sig Block 42') {
    const sz = Number(b.readBigUInt64LE(cdOff - 24)); dataEnd = cdOff - sz - 8;
    if (dataEnd < 0 || Number(b.readBigUInt64LE(dataEnd)) !== sz) bad('Kopf des Signing Blocks');
  }
  const entries = [], seen = new Set();
  let p = cdOff, next = 0;
  for (let i = 0; i < n; i++) {
    if (p + 46 > e || b.readUInt32LE(p) !== 0x02014b50) bad(`Central-Directory-Eintrag ${i}`);
    const flags = b.readUInt16LE(p + 8), meth = b.readUInt16LE(p + 10), crc = b.readUInt32LE(p + 16), csz = b.readUInt32LE(p + 20), usz = b.readUInt32LE(p + 24);
    const nl = b.readUInt16LE(p + 28), xl = b.readUInt16LE(p + 30), cl = b.readUInt16LE(p + 32), lho = b.readUInt32LE(p + 42);
    const name = b.toString('latin1', p + 46, p + 46 + nl);
    if (xl || cl) bad(`Zusatzfeld/Kommentar im Central Directory (${name})`);
    if (flags & ~0x0800) bad(`Flags ${flags} (${name}; verschlüsselt, Data Descriptor …)`);   // nur Bit 11 (UTF-8-Name) erlaubt — Namen sind ohnehin ASCII
    if (meth !== 0 && meth !== 8) bad(`Methode ${meth} (${name})`);
    if (!/^[A-Za-z0-9._-]+(\/[A-Za-z0-9._-]+)*$/.test(name) || /(^|\/)\.{1,2}(\/|$)/.test(name)) bad(`Eintragsname nicht eindeutig lesbar oder Ordner-Eintrag (${JSON.stringify(name)})`);
    const key = name.replace(/\/$/, '');
    if (seen.has(key)) bad(`Eintragsname doppelt (${name})`);
    seen.add(key);
    if (lho + 30 > cdOff || b.readUInt32LE(lho) !== 0x04034b50) bad(`Local Header (${name})`);
    const lnl = b.readUInt16LE(lho + 26), lxl = b.readUInt16LE(lho + 28), start = lho + 30 + lnl + lxl;
    if (b.toString('latin1', lho + 30, lho + 30 + lnl) !== name || b.readUInt16LE(lho + 8) !== meth || b.readUInt16LE(lho + 6) !== flags
      || b.readUInt32LE(lho + 14) !== crc || b.readUInt32LE(lho + 18) !== csz || b.readUInt32LE(lho + 22) !== usz) bad(`Local Header ≠ Central Directory (${name})`);
    if (b.subarray(lho + 30 + lnl, start).some((x) => x !== 0)) bad(`lokales Zusatzfeld ist nicht nur Null-Füllung (${name})`);
    if (lho !== next) bad(`Eintrag nicht lückenlos in CD-Reihenfolge (${name})`);
    next = start + csz;
    if (next > dataEnd) bad(`Daten im Signing Block oder Central Directory (${name})`);
    entries.push({ name, meth, crc, csz, usz, start });
    p += 46 + nl;
  }
  if (p !== cdOff + cdSize) bad('Länge des Central Directory');
  if (next !== dataEnd) bad('Lücke zwischen dem letzten Eintrag und dem Signing Block');
  const data = (en) => {
    const raw = b.subarray(en.start, en.start + en.csz);
    let out = raw;
    if (en.meth === 8) { const r = inflateRawSync(raw, { info: true }); out = r.buffer;
      if (r.engine.bytesWritten !== en.csz) throw new Error(`ZIP-Aufbau: Deflate-Strom von ${en.name} verbraucht nicht genau ${en.csz} Bytes`); }
    if (out.length !== en.usz || (crc32(out) >>> 0) !== en.crc) throw new Error(`ZIP-Aufbau: Inhalt von ${en.name} (Länge/CRC)`);
    return out;
  };
  const inhalt = entries.map((en) => data(en));   // JEDEN Eintrag sofort prüfen (Länge, CRC, Deflate-Verbrauch), nicht erst beim Lesen
  return { names: entries.map((x) => x.name), get: (name) => { const i = entries.findIndex((x) => x.name === name); return i < 0 ? null : inhalt[i]; } };
}
// APK Signing Block (v1.25, run-14 A18/A19, Vorlage Tracker sigBlockIds / Notes sig_block): IDs der Paare in Dateireihenfolge, „kein“ ohne Block. Längen und Ende
// müssen aufgehen; die Füllung (0x42726577) trägt nur Nullen und rundet den Block auf ein Vielfaches von 4096 (v1.24: 8192 B, 2280 B Nullen) — sonst Abbruch.
function sigBlock(apk) {
  const b = readFileSync(apk), e = b.length - 22;
  if (e < 0 || b.readUInt32LE(e) !== 0x06054b50 || b.readUInt16LE(e + 20) !== 0) throw new Error('EOCD nicht am Dateiende');
  const cd = b.readUInt32LE(e + 16);
  if (cd > e) throw new Error('Central Directory hinter der EOCD');
  if (cd < 32 || b.toString('latin1', cd - 16, cd) !== 'APK Sig Block 42') return ['kein'];
  const sz = Number(b.readBigUInt64LE(cd - 24)), st = cd - sz - 8;
  if (st < 0 || Number(b.readBigUInt64LE(st)) !== sz) throw new Error('Kopf des Signing Blocks');
  const ids = [];
  let p = st + 8;
  while (p < cd - 24) {
    const len = Number(b.readBigUInt64LE(p));
    if (len < 4 || p + 8 + len > cd - 24) throw new Error('Paar im Signing Block');
    const id = b.readUInt32LE(p + 8).toString(16).padStart(8, '0');
    if (id === '42726577' && (b.subarray(p + 12, p + 8 + len).some((x) => x !== 0) || (sz + 8) % 4096 !== 0)) throw new Error('Füllung des Signing Blocks nicht nur Nullen bzw. nicht auf 4096 gerundet');
    ids.push(id); p += 8 + len;
  }
  if (p !== cd - 24) throw new Error('Ende des Signing Blocks');
  return ids;
}
// Manifest als aapt2-Baum (v1.25, run-14 A7/A14, wortgleich Tracker MAN_LINE / Privat-Projekt apk-check.mjs manifest): jede Zeile streng nach Grammatik — aapt2 gibt
// Zeilenumbrüche in Attribut-Strings roh aus, ein String hätte sonst folgende Attribute oder Kind-Elemente „vorspielen“ können; gequotete Werte müssen ihrem
// Raw-Teil gleichen. versionCode/versionName je genau einmal, gleich VERSION, dann maskiert (der Pin in build-apk.sh gilt über Versionen hinweg).
const MAN_LINE = [/^ *N: [a-z]+=http:\/\/schemas\.android\.com\/apk\/res\/android( \(line=\d+\))?$/, /^ *E: [a-z][a-z-]* \(line=\d+\)$/,
  /^ *A: [A-Za-z][A-Za-z0-9:\/._-]*(\(0x[0-9a-f]{8}\))?=(?:"([^"\x00-\x1f]*)" \(Raw: "\2"\)|[^\s"]+)$/];
function manifestMaske(text, vc, vn) {
  const zeilen = text.split('\n').filter((l) => l !== ''), bad = zeilen.filter((l) => !MAN_LINE.some((r) => r.test(l)));
  if (bad.length) throw new Error(`Manifest-Zeile außerhalb der Grammatik: ${JSON.stringify(bad[0].slice(0, 160))}`);
  const VCR = /^( *A: http:\/\/schemas\.android\.com\/apk\/res\/android:versionCode\(0x0101021b\)=)(.*)$/, VNR = /^( *A: http:\/\/schemas\.android\.com\/apk\/res\/android:versionName\(0x0101021c\)=)(.*)$/;
  const c = zeilen.filter((l) => VCR.test(l)), v = zeilen.filter((l) => VNR.test(l));
  if (c.length !== 1 || v.length !== 1 || c[0].replace(VCR, '$2') !== String(vc) || v[0].replace(VNR, '$2') !== `"${vn}" (Raw: "${vn}")`) throw new Error(`versionCode/versionName ≠ VERSION (${vn}/${vc})`);
  return zeilen.map((l) => l.replace(VCR, '$1VC').replace(VNR, '$1VN')).join('\n');
}
const MODUS = process.argv[2] || '';
if (MODUS.startsWith('--')) {
  const a = process.argv.slice(3), leer = (d) => { if (!existsSync(d) || readdirSync(d).length) throw new Error(`Zielordner fehlt oder ist nicht leer: ${d}`); };
  try {
    if (MODUS === '--zip-liste' && a.length === 1) process.stdout.write(readZip(a[0]).names.join('\n') + '\n');
    else if (MODUS === '--zip-summen' && a.length === 1) {   // „sha256  Name“ je Eintrag, nach Namen sortiert (Bytefolge wie LC_ALL=C sort)
      const z = readZip(a[0]);
      process.stdout.write([...z.names].sort((x, y) => (x < y ? -1 : x > y ? 1 : 0)).map((nm) => createHash('sha256').update(z.get(nm)).digest('hex') + '  ' + nm).join('\n') + '\n');
    } else if (MODUS === '--zip-cat' && a.length === 2) {
      const d = readZip(a[0]).get(a[1]); if (!d) throw new Error(`Eintrag fehlt: ${a[1]}`); process.stdout.write(d);
    } else if ((MODUS === '--zip-dex' || MODUS === '--zip-assets') && a.length === 2) {   // dex der Wurzel bzw. alles unter assets/ in einen leeren Ordner
      const z = readZip(a[0]), re = MODUS === '--zip-dex' ? /^classes\d*\.dex$/ : /^assets\//, out = [];
      leer(a[1]);
      for (const nm of z.names.filter((x) => re.test(x))) { const f = a[1] + '/' + nm; mkdirSync(f.slice(0, f.lastIndexOf('/')), { recursive: true }); writeFileSync(f, z.get(nm), { flag: 'wx' }); out.push(nm); }
      process.stdout.write(out.sort().join('\n') + (out.length ? '\n' : ''));
    } else if (MODUS === '--sig-block' && a.length === 1) { readZip(a[0]); process.stdout.write(sigBlock(a[0]).join('\n') + '\n'); }
    else if (MODUS === '--manifest' && a.length === 2) process.stdout.write(manifestMaske(readFileSync(0, 'utf8'), a[0], a[1]) + '\n');
    else throw new Error(`unbekannter Prüfmodus oder falsche Argumente: ${process.argv.slice(2).join(' ')}`);
  } catch (err) { process.stderr.write(`FEHLER: ${err.message}\n`); process.exit(1); }
  process.exit(0);
}

const MANIFEST = 'android/app/src/main/AndroidManifest.xml';
let m = readFileSync(MANIFEST, 'utf8');
const before = m;
m = m.replace(/android:allowBackup="true"/g, 'android:allowBackup="false"');
m = m.replace(/^\s*<uses-permission android:name="android\.permission\.INTERNET"\s*\/>\s*$/gm, '');
// 1b) Backup-Regeln: allowBackup=false greift seit targetSdk 31 NICHT mehr für Gerät-zu-Gerät-Transfer/Seedvault
//     (IGNORE_ALLOW_BACKUP_IN_D2D) — ohne dataExtractionRules würde app_webview (localStorage-Tresor) mitkopiert.
const XML_DIR = 'android/app/src/main/res/xml';
const RULES = `<?xml version="1.0" encoding="utf-8"?>
<!-- Alien Pass: nichts sichern — weder Cloud-Backup noch Geraet-zu-Geraet-Transfer (auch nicht verschluesselt). -->
<data-extraction-rules>
    <cloud-backup disableIfNoEncryptionCapabilities="true">
        <exclude domain="root"/><exclude domain="file"/><exclude domain="database"/><exclude domain="sharedpref"/><exclude domain="external"/>
    </cloud-backup>
    <device-transfer>
        <exclude domain="root"/><exclude domain="file"/><exclude domain="database"/><exclude domain="sharedpref"/><exclude domain="external"/>
    </device-transfer>
</data-extraction-rules>
`;
if (!existsSync(XML_DIR)) mkdirSync(XML_DIR, { recursive: true });
writeFileSync(XML_DIR + '/data_extraction_rules.xml', RULES);
if (!/android:dataExtractionRules=/.test(m)) m = m.replace(/<application\b/, '<application android:dataExtractionRules="@xml/data_extraction_rules"');
// 1c) Einzige erlaubte Berechtigung: USE_BIOMETRIC (Fingerabdruck-Entsperren, v1.2) — normale Permission, kein Netz, kein Dateizugriff.
//     build-apk.sh prüft an der fertigen APK, dass NUR USE_BIOMETRIC (+ das von androidx.biometric gemergte USE_FINGERPRINT für API < 28) vorkommt.
if (!/android\.permission\.USE_BIOMETRIC/.test(m)) m = m.replace(/<\/manifest>\s*$/, '    <uses-permission android:name="android.permission.USE_BIOMETRIC" />\n</manifest>\n');
// USE_FINGERPRINT bringt androidx.biometric ohne maxSdkVersion mit; wir ersetzen es per tools:node="replace" durch die Variante bis API 27
// (nur dort nutzt die Bibliothek FingerprintManager) — so trägt die APK auf aktuellen Androids nur USE_BIOMETRIC (Audit run-3 #7).
if (!/xmlns:tools=/.test(m)) m = m.replace(/<manifest\b/, '<manifest xmlns:tools="http://schemas.android.com/tools"');
if (!/android\.permission\.USE_FINGERPRINT/.test(m)) m = m.replace(/<\/manifest>\s*$/, '    <uses-permission android:name="android.permission.USE_FINGERPRINT" android:maxSdkVersion="27" tools:node="replace" />\n</manifest>\n');
if (m !== before) writeFileSync(MANIFEST, m);
// Invarianten IMMER prüfen (nicht nur im No-op-Zweig) — sonst könnte ein gedriftetes Template
// still un-gehärtet durchrutschen: fehlt allowBackup ganz, defaultet Android auf true.
if (!/android:allowBackup="false"/.test(m) || /android\.permission\.INTERNET/.test(m) || !/android:dataExtractionRules="@xml\/data_extraction_rules"/.test(m) || !existsSync(XML_DIR + '/data_extraction_rules.xml') || !/android\.permission\.USE_BIOMETRIC/.test(m)) {
  console.error('FEHLER: Manifest-Härtung unvollständig (allowBackup!=false, INTERNET vorhanden, dataExtractionRules oder USE_BIOMETRIC fehlen) — Build abgebrochen!');
  process.exit(1);
}
// Datensicherungs-Regeln INHALTLICH (v1.25, run-14 A14, wortgleich Alien Notes v1.15 RULES_PIN): bis v1.24 prüfte keine Schicht den Inhalt der geschriebenen Datei
// (build-apk.sh: zwei root-Zeilen), ein <include domain="root"/> statt <exclude> bestand (Probe run-14 manifest/probe-manifest). Zweitkopie als JSON-String, kein
// <include, je fünf exclude in cloud-backup UND device-transfer. Am Bytecode bindet build-apk.sh den Baum der referenzierten Ressource (PIN_RULES).
const RULES_PIN = "<?xml version=\"1.0\" encoding=\"utf-8\"?>\n<!-- Alien Pass: nichts sichern — weder Cloud-Backup noch Geraet-zu-Geraet-Transfer (auch nicht verschluesselt). -->\n<data-extraction-rules>\n    <cloud-backup disableIfNoEncryptionCapabilities=\"true\">\n        <exclude domain=\"root\"/><exclude domain=\"file\"/><exclude domain=\"database\"/><exclude domain=\"sharedpref\"/><exclude domain=\"external\"/>\n    </cloud-backup>\n    <device-transfer>\n        <exclude domain=\"root\"/><exclude domain=\"file\"/><exclude domain=\"database\"/><exclude domain=\"sharedpref\"/><exclude domain=\"external\"/>\n    </device-transfer>\n</data-extraction-rules>\n";
{ const r = readFileSync(XML_DIR + '/data_extraction_rules.xml', 'utf8');
  if (r !== RULES_PIN || /<include\b/i.test(r) || (r.match(/<exclude domain="(root|file|database|sharedpref|external)"\/>/g) || []).length !== 10) {
    console.error('FEHLER: Datensicherungs-Regeln ≠ Zweitkopie (nur exclude, je fünf Bereiche in cloud-backup und device-transfer) — Build abgebrochen!'); process.exit(1); } }
console.log(m !== before ? 'Manifest gehärtet (allowBackup=false, INTERNET entfernt, dataExtractionRules gesetzt, USE_BIOMETRIC).' : 'Manifest bereits gehärtet.');

// 2) Gradle: androidx.biometric für BiometricPrompt (System-Dialog + Keystore-Bindung). Einzige zusätzliche Abhängigkeit, idempotent.
const GRADLE = 'android/app/build.gradle';
const BIO_DEP = '    implementation "androidx.biometric:biometric:1.1.0"   // Alien Pass: Fingerabdruck-Entsperren (patch-hardening.mjs)\n';
let g = readFileSync(GRADLE, 'utf8');
if (!g.includes('androidx.biometric:biometric')) { g = g.replace(/^dependencies \{\n/m, 'dependencies {\n' + BIO_DEP); writeFileSync(GRADLE, g); console.log('build.gradle: androidx.biometric ergänzt.'); }
if (!readFileSync(GRADLE, 'utf8').includes('androidx.biometric:biometric:1.1.0')) { console.error('FEHLER: androidx.biometric fehlt in build.gradle — Build abgebrochen!'); process.exit(1); }
// v1.25 (run-14 A18, wortgleich Alien Notes v1.15 Runde 3 H-1): AGP legt einen DEPENDENCY_INFO-Block (0x504b4453, Abhängigkeitsliste, mit Googles öffentlichem
// Schlüssel verschlüsselt, nur für Google lesbar; in der v1.24: 3300 Byte) in den Signing Block der APK — Daten in der eigenen APK, die man selbst nicht prüfen
// kann. Abgeschaltet per dependenciesInfo (Wortlaut der AGP-Doku), genau einmal und nur hier; build-apk.sh prüft am Signing Block der FERTIGEN APK, dass nur
// v2 (+ Füllung) darin steht. Die Einträge der APK (PIN_EINTRAEGE) ändert das nicht.
const DEPINFO = '    dependenciesInfo {\n        // Alien Pass: keine verschlüsselte Abhängigkeitsliste im Signing Block (patch-hardening.mjs)\n        includeInApk = false\n        includeInBundle = false\n    }\n';
g = readFileSync(GRADLE, 'utf8');
if (!g.includes(DEPINFO)) { g = g.replace(/^android \{\n/m, () => 'android {\n' + DEPINFO); writeFileSync(GRADLE, g); console.log('build.gradle: dependenciesInfo abgeschaltet.'); }
{ const g2 = readFileSync(GRADLE, 'utf8'), TOK = /dependenciesInfo|includeInApk|includeInBundle/g, fremd = [];
  const lauf = (d) => { for (const e of readdirSync(d, { withFileTypes: true })) { const f = d + '/' + e.name;
    if (e.isDirectory()) { if (e.name !== 'build' && e.name !== '.gradle') lauf(f); }
    else if (/\.gradle(\.kts)?$|\.properties$/.test(e.name) && f !== GRADLE && TOK.test(readFileSync(f, 'utf8'))) fremd.push(f); TOK.lastIndex = 0; } };
  lauf('android');
  if (g2.split(DEPINFO).length !== 2 || (g2.match(TOK) || []).length !== 3 || (g2.match(/^android \{$/gm) || []).length !== 1 || fremd.length) {
    console.error('FEHLER: dependenciesInfo nicht genau einmal abgeschaltet' + (fremd.length ? ' (auch in ' + fremd.join(', ') + ')' : '') + ' — Build abgebrochen!'); process.exit(1); } }

//   4) SecureClip-Plugin: Zwischenablage nativ schreiben/leeren, Inhalt als „sensibel“ markiert (keine System-Vorschau, API 33+)
const JAVA_DIR = 'android/app/src/main/java/org/alieninvestor/pass';
const MAIN = JAVA_DIR + '/MainActivity.java';
const MAIN_SRC = `package org.alieninvestor.pass;

import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.View;
import android.view.WindowManager;
import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    // Kein Android-Autofill, zweiter Hebel (v1.13): Chromiums WebView-Autofill holt sich den AutofillManager über den Context der
    // WebView — das ist diese Activity. Bekommt es keinen, legt es keine Autofill-Sitzung an und meldet kein Feld an den
    // systemweiten Dienst. setImportantForAutofill allein reichte nicht: Chromiums Provider prüft das Flag nicht, und der
    // Framework-Pfad für virtuelle Felder fragt die Wichtigkeit nicht ab (Gerätetest GrapheneOS 26.09.2026, Proton Pass bot sich
    // in v1.12 weiter an). Eigene Views nutzen den Manager nicht; ohne ihn verhalten sie sich wie ohne Autofill-Dienst.
    @Override
    public Object getSystemService(String name) {
        if ("autofill".equals(name)) return null;   // Dienstname des AutofillManager (API 26+, Konstante ist nicht öffentlich)
        return super.getSystemService(name);
    }

    // Gegenstück zum Hebel oben (v1.15, Diff-Review): Activity.restoreAutofillSaveUi() ruft getAutofillManager() OHNE Null-Prüfung, ausgelöst
    // allein durch diese Intent-Extras (finish/onBackPressed/onStop, Android 9+). Jede App könnte Alien Pass mit ihnen starten und beim Schließen
    // abstürzen lassen (NullPointerException) — deshalb vor super.onCreate/onNewIntent entfernen.
    private static void dropAutofillRestore(Intent i) {
        if (i == null) return;
        i.removeExtra("android.view.autofill.extra.RESTORE_SESSION_TOKEN");
        i.removeExtra("android.view.autofill.extra.RESTORE_CROSS_ACTIVITY");
    }

    @Override
    protected void onNewIntent(Intent intent) {
        dropAutofillRestore(intent);
        super.onNewIntent(intent);
    }

    @Override
    public void onCreate(Bundle savedInstanceState) {
        dropAutofillRestore(getIntent());
        registerPlugin(SecureClipPlugin.class);
        registerPlugin(BiometricPlugin.class);
        super.onCreate(savedInstanceState);
        // Kein Screenshot/Screen-Recording, keine Vorschau im App-Switcher (Recents)
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        // Kein Android-Autofill (API 26+): Die WebView meldet sonst jedes Passwortfeld an den systemweiten Autofill-Dienst — eine
        // fremde App, die den Inhalt zum Speichern anbieten könnte. autocomplete="off" im HTML hält das nicht auf. Die App hat
        // bewusst keinen eigenen Autofill-Dienst, darum braucht sie das Framework auch nicht.
        if (Build.VERSION.SDK_INT >= 26) {
            View webView = getBridge().getWebView();
            webView.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
        }
    }

    // Uhrfeste Wegzeit (v1.25, Querfund Ausgaben-Tracker run-3 #5 / run-2 Q2): app.js maß die Zeit im Hintergrund nur mit Date.now — eine zurückgestellte
    // Systemuhr hielt die App damit offen. Hier zählt die Zeit seit dem Gerätestart (elapsedRealtime: läuft im Tiefschlaf weiter, ohne Root nicht verstellbar);
    // app.js sperrt, wenn die gemeldete Wegzeit länger als die Auto-Sperre ist. Nur eine Zahl, kein Inhalt; ohne Meldung (Desktop, Browser) gilt Date.now.
    private long stoppedAt = 0L;

    @Override
    public void onStop() {
        stoppedAt = SystemClock.elapsedRealtime();
        super.onStop();
    }

    @Override
    public void onStart() {
        super.onStart();
        Bridge b = getBridge();
        if (stoppedAt > 0L && b != null) {
            long away = Math.max(0L, SystemClock.elapsedRealtime() - stoppedAt);
            stoppedAt = 0L;
            b.triggerWindowJSEvent("aiaway", "{\\"ms\\":" + away + "}");
        }
    }
}
`;
const CLIP = JAVA_DIR + '/SecureClipPlugin.java';
const CLIP_SRC = `package org.alieninvestor.pass;

import android.content.ClipData;
import android.content.ClipDescription;
import android.content.ClipboardManager;
import android.content.Context;
import android.os.Build;
import android.os.PersistableBundle;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Zwischenablage ohne System-Vorschau: EXTRA_IS_SENSITIVE (Android 13+) maskiert den Inhalt im Clipboard-Overlay.
 *  Kein Lesen der Zwischenablage, keine weiteren Berechtigungen. */
@CapacitorPlugin(name = "SecureClip")
public class SecureClipPlugin extends Plugin {
    private ClipboardManager cm() { return (ClipboardManager) getContext().getSystemService(Context.CLIPBOARD_SERVICE); }

    @PluginMethod
    public void write(PluginCall call) {
        String text = call.getString("text", "");
        try {
            ClipData clip = ClipData.newPlainText("", text);
            if (Build.VERSION.SDK_INT >= 33) {
                PersistableBundle extras = new PersistableBundle();
                extras.putBoolean(ClipDescription.EXTRA_IS_SENSITIVE, true);
                clip.getDescription().setExtras(extras);
            }
            cm().setPrimaryClip(clip);
            call.resolve();
        } catch (Exception e) { call.reject("clip"); }
    }

    @PluginMethod
    public void clear(PluginCall call) {
        try {
            if (Build.VERSION.SDK_INT >= 28) cm().clearPrimaryClip();
            else cm().setPrimaryClip(ClipData.newPlainText("", " "));
            call.resolve();
        } catch (Exception e) { call.reject("clip"); }
    }
}
`;
//   5) Biometric-Plugin (v1.2): verwahrt 32 Byte Zufall aus dem JS im Android-Keystore, freigegeben nur nach starker Biometrie mit Bestätigung
//      (Android kennt keine „nur Fingerabdruck“-Bindung; ein Fingerabdrucksensor wird vorausgesetzt). Der Keystore-Schlüssel ist pro Nutzung
//      gebunden, wird bei neuem Fingerabdruck ungültig und liegt in der StrongBox, wenn vorhanden. Nach einem Neustart (Boot-Kennung, als AAD
//      mitauthentisiert) meldet status() „reboot“ und löscht Datei + Schlüssel → Passphrase-Pflicht (Regel im Code, keine Krypto-Garantie).
const BIO = JAVA_DIR + '/BiometricPlugin.java';
const BIO_SRC = `package org.alieninvestor.pass;

import android.content.pm.PackageManager;
import android.os.Build;
import android.os.SystemClock;
import android.provider.Settings;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyPermanentlyInvalidatedException;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import androidx.biometric.BiometricManager;
import androidx.biometric.BiometricPrompt;
import androidx.core.content.ContextCompat;
import androidx.fragment.app.FragmentActivity;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.BufferedReader;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.FileReader;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.util.Arrays;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import org.json.JSONObject;

/** Fingerabdruck-Slot: 32 Byte Zufall (vom JS erzeugt, dort als Wrap-Schlüssel für den DEK benutzt) liegen AES-GCM-verschlüsselt
 *  unter einem Android-Keystore-Schlüssel, der nur nach einem starken Fingerabdruck nutzbar ist (Freigabe pro Nutzung, ungültig bei
 *  neu eingerichtetem Fingerabdruck, StrongBox falls vorhanden; Bestätigung im Prompt verlangt, Fingerabdrucksensor vorausgesetzt).
 *  Die Boot-Kennung ist als GCM-AAD mitauthentisiert; nach einem Neustart meldet status() "reboot" und löscht Datei + Schlüssel.
 *  Ausnahme seit v1.8: Wurde der Slot mit keep=true angelegt (Kästchen beim Aktivieren, ab Werk aus), gilt er über den Neustart hinaus;
 *  dann lautet die AAD boot+"|keep" statt boot — die Wahl ist damit mitauthentisiert und nur durch Neu-Aktivieren änderbar.
 *  Liest keine fremden Daten, braucht nur USE_BIOMETRIC (+ USE_FINGERPRINT bis API 27).
 *  Fehlercodes an JS: cancel | lockout | reboot | invalidated | tampered | none | unavailable | error. */
@CapacitorPlugin(name = "Biometric")
public class BiometricPlugin extends Plugin {
    private static final String ALIAS = "alien-pass-bio";
    /** Kanarien-Schlüssel (Tresor-Audit run-5 #1, identisch hier): gleiche Flags wie der Slot-Schlüssel, wird NIE benutzt und beim Neustart
     *  NICHT gelöscht. Er entsteht nur beim bewussten Aktivieren und wird ungültig, sobald ein Fingerabdruck neu registriert wird — so bleibt
     *  der Nachweis einer neuen Registrierung über den Neustart erhalten, obwohl der Slot selbst dort gelöscht wird. */
    private static final String CANARY = "alien-pass-bio-canary";
    private static final String FILE = "alien-pass-bio.json";
    private static final int AUTH = BiometricManager.Authenticators.BIOMETRIC_STRONG;

    private File file() { return new File(getContext().getFilesDir(), FILE); }
    /** Merker „Kanarie angelegt“ (v1.25, Querfund Privat-Projekt run-2 Runde 2): Fehlt die Kanarie, obwohl der Merker da ist, hat das System sie gelöscht
     *  (Bildschirmsperre entfernt: keystore2 löscht dann alle an die Authentifizierung gebundenen Schlüssel) → gilt als ungültig, auch wenn der Fingerabdruck
     *  gerade aus ist. Kanarien von ≤ v1.24 haben keinen Merker: status() trägt ihn im Gutfall nach (Slot und Kanarie dort nachweislich gültig). */
    private File canaryFlag() { return new File(getContext().getFilesDir(), "alien-pass-bio-canary.flag"); }
    private void flagCanary() throws Exception {
        try (FileOutputStream out = new FileOutputStream(canaryFlag())) { out.write('1'); }
    }
    private void newCanary() throws Exception { canaryFlag().delete(); deleteKey(CANARY); createKey(CANARY); flagCanary(); }   // Merker zuerst (natives Review run-14 B2): Prozess-Ende dazwischen ist sonst falscher Alarm

    /** Boot-Kennung, immer in der GCM-AAD des Slots (Audit run-8 #4). Seit v1.25 (Querfund Privat-Projekt run-2 #4) zuerst die Kernel-Zufallszahl
     *  /proc/sys/kernel/random/boot_id ("id:", je Boot neu, auch für root nicht schreibbar; SELinux proc_random ist für jede Domain lesbar), ersatzweise
     *  Settings.Global.BOOT_COUNT ("b:<n>", API 24+), zuletzt die Boot-Zeit in Sekunden ("t:", Toleranz beim Vergleich). BOOT_COUNT allein ließ sich per adb
     *  (settings put global boot_count, braucht nur die Geräte-PIN) auf den Wert vor dem Neustart zurückstellen, dann galt der Slot weiter. Slots ohne keep
     *  von ≤ v1.24 tragen "b:" und melden nach dem Update einmal reboot → Neu-Bewaffnung nach der Passphrase; keep-Slots bleiben lesbar (AAD = gespeicherter Wert). */
    private String bootTag() {
        try (BufferedReader r = new BufferedReader(new FileReader("/proc/sys/kernel/random/boot_id"))) {
            String s = r.readLine();
            if (s != null && s.trim().length() >= 8) return "id:" + s.trim();
        } catch (Exception ignored) {}
        try { int n = Settings.Global.getInt(getContext().getContentResolver(), Settings.Global.BOOT_COUNT); if (n > 0) return "b:" + n; } catch (Exception ignored) {}
        return "t:" + ((System.currentTimeMillis() - SystemClock.elapsedRealtime()) / 1000L);
    }
    private boolean sameBoot(String stored) {
        if (stored == null || stored.length() < 3) return false;
        String now = bootTag();
        if (!stored.startsWith("t:") || !now.startsWith("t:")) return stored.equals(now);
        try { return Math.abs(Long.parseLong(stored.substring(2)) - Long.parseLong(now.substring(2))) <= 120; }
        catch (Exception e) { return false; }
    }

    private JSONObject readState() {
        File f = file();
        if (!f.exists()) return null;
        try (BufferedReader r = new BufferedReader(new InputStreamReader(new FileInputStream(f), StandardCharsets.UTF_8))) {
            StringBuilder sb = new StringBuilder(); String line;
            while ((line = r.readLine()) != null) sb.append(line);
            JSONObject o = new JSONObject(sb.toString());
            if (!o.has("iv") || !o.has("ct") || !o.has("boot")) return null;
            return o;
        } catch (Exception e) { return null; }
    }
    private void writeState(JSONObject o) throws Exception {
        try (FileOutputStream out = new FileOutputStream(file())) { out.write(o.toString().getBytes(StandardCharsets.UTF_8)); }
    }
    private void wipe() {
        try { file().delete(); } catch (Exception ignored) {}
        deleteKey(ALIAS);
    }
    /** Slot, Kanarie UND Merker verwerfen: ungültige Registrierung, vom System gelöschte Schlüssel, vollständiger Neuanfang (forget). Bewusstes Deaktivieren
     *  behält die Kanarie (v1.25, Querfund Privat-Projekt run-2 #5). */
    private void wipeAll() { wipe(); deleteKey(CANARY); try { canaryFlag().delete(); } catch (Exception ignored) {} }
    private static void deleteKey(String alias) {
        try { KeyStore ks = KeyStore.getInstance("AndroidKeyStore"); ks.load(null); if (ks.containsAlias(alias)) ks.deleteEntry(alias); } catch (Exception ignored) {}
    }
    /** ok | invalidated (seit dem Anlegen wurde ein Fingerabdruck registriert, oder die Kanarie fehlt trotz Merker: vom System gelöscht) | missing
     *  (nie angelegt; oder ohne Merker, also von ≤ v1.24, nicht mehr da) | error (Keystore vorübergehend) */
    private String canaryState() {
        try {
            KeyStore ks = KeyStore.getInstance("AndroidKeyStore"); ks.load(null);
            SecretKey k = (SecretKey) ks.getKey(CANARY, null);
            if (k == null) return canaryFlag().exists() ? "invalidated" : "missing";
            Cipher.getInstance("AES/GCM/NoPadding").init(Cipher.ENCRYPT_MODE, k);   // nur init: prüft die Gültigkeit, braucht keinen Fingerabdruck
            return "ok";
        } catch (KeyPermanentlyInvalidatedException e) { return "invalidated"; }
        catch (Exception e) { return "error"; }
    }

    private String availability() {
        if (Build.VERSION.SDK_INT < 23) return "noHardware";
        // Fingerabdrucksensor vorausgesetzt (Audit run-3 #2): der Keystore-Schlüssel gilt zwar für jede starke Biometrie, aber ein reines
        // Gesichtserkennungs-Gerät darf den „Fingerabdruck“-Slot nicht anlegen
        if (!getContext().getPackageManager().hasSystemFeature(PackageManager.FEATURE_FINGERPRINT)) return "noHardware";
        switch (BiometricManager.from(getContext()).canAuthenticate(AUTH)) {
            case BiometricManager.BIOMETRIC_SUCCESS: return "ok";
            case BiometricManager.BIOMETRIC_ERROR_NO_HARDWARE: return "noHardware";
            case BiometricManager.BIOMETRIC_ERROR_NONE_ENROLLED: return "noneEnrolled";
            case BiometricManager.BIOMETRIC_ERROR_UNSUPPORTED: return "noStrong";
            default: return "unavailable";
        }
    }

    private void createKey() throws Exception { createKey(ALIAS); }
    private void createKey(String alias) throws Exception {
        KeyGenerator kg = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        boolean strongBox = Build.VERSION.SDK_INT >= 28 && getContext().getPackageManager().hasSystemFeature("android.hardware.strongbox_keystore");
        for (int attempt = 0; attempt < 2; attempt++) {
            KeyGenParameterSpec.Builder b = new KeyGenParameterSpec.Builder(alias, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).setKeySize(256)
                .setRandomizedEncryptionRequired(true).setUserAuthenticationRequired(true);
            if (Build.VERSION.SDK_INT >= 24) b.setInvalidatedByBiometricEnrollment(true);
            if (Build.VERSION.SDK_INT >= 28 && strongBox && attempt == 0) b.setIsStrongBoxBacked(true);
            if (Build.VERSION.SDK_INT >= 30) b.setUserAuthenticationParameters(0, KeyProperties.AUTH_BIOMETRIC_STRONG);
            try { kg.init(b.build()); kg.generateKey(); return; }
            catch (Exception e) { if (attempt == 0 && strongBox) continue; throw e; }   // StrongBox nicht nutzbar → TEE-Schlüssel
        }
    }
    private Cipher cipherFor(int mode, byte[] iv) throws Exception {
        KeyStore ks = KeyStore.getInstance("AndroidKeyStore"); ks.load(null);
        SecretKey k = (SecretKey) ks.getKey(ALIAS, null);
        if (k == null) throw new IllegalStateException("nokey");
        Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
        if (mode == Cipher.ENCRYPT_MODE) c.init(mode, k); else c.init(mode, k, new GCMParameterSpec(128, iv));
        return c;
    }

    @PluginMethod
    public void available(PluginCall call) {
        String a = availability(); JSObject o = new JSObject(); o.put("ok", "ok".equals(a)); o.put("reason", a); call.resolve(o);
    }

    /** enabled = Slot vorhanden, gleicher Boot (oder keep gesetzt), Schlüssel gültig. reason: ok | none | reboot | invalidated | unavailable;
     *  bei enabled zusätzlich keep = gilt der Slot über einen Neustart hinaus (nur zur Anzeige im JS).
     *  Neustart löscht Datei + Schlüssel SOFORT (Audit run-3 #6; das JS merkt sich nur einen Marker und bewaffnet nach der Passphrase neu);
     *  ein ungültiger Schlüssel (neuer Fingerabdruck) wird gelöscht; ein vorübergehender Keystore-Fehler löscht NICHT (unavailable). */
    @PluginMethod
    public void status(PluginCall call) {
        JSObject o = new JSObject();
        // Neue Registrierung schlägt Neustart (Tresor-Audit run-5 #1): Kanarie VOR der Boot-Prüfung und auch ohne Slot-Datei prüfen
        if ("invalidated".equals(canaryState())) { wipeAll(); o.put("enabled", false); o.put("reason", "invalidated"); call.resolve(o); return; }
        JSONObject st = readState();
        if (st == null) { o.put("enabled", false); o.put("reason", "none"); call.resolve(o); return; }
        final boolean keep = st.optBoolean("keep", false);   // v1.8: beim Aktivieren gewählt, in der AAD mitauthentisiert — der Neustart-Zwang entfällt nur dann
        if (!keep && !sameBoot(st.optString("boot", null))) { wipe(); o.put("enabled", false); o.put("reason", "reboot"); call.resolve(o); return; }
        try { cipherFor(Cipher.DECRYPT_MODE, Base64.decode(st.getString("iv"), Base64.NO_WRAP)); }
        catch (KeyPermanentlyInvalidatedException e) { wipe(); o.put("enabled", false); o.put("reason", "invalidated"); call.resolve(o); return; }
        catch (IllegalStateException e) {   // Datei ohne Schlüssel. Fehlt auch die Kanarie, hat das System beide gelöscht (Bildschirmsperre entfernt): wie ein
            // neuer Finger behandeln, mit Warnung (v1.25, Querfund Privat-Projekt run-2 #6; vorher still "none"). NUR die eigene Meldung "nokey" aus cipherFor —
            // eine IllegalStateException des Keystore/GateKeeper bei kurzem Dienstausfall ist vorübergehend: nichts löschen (natives Review run-14 B3)
            if (!"nokey".equals(e.getMessage())) { o.put("enabled", false); o.put("reason", "unavailable"); call.resolve(o); return; }
            if ("missing".equals(canaryState())) { wipeAll(); o.put("enabled", false); o.put("reason", "invalidated"); call.resolve(o); return; }
            wipe(); o.put("enabled", false); o.put("reason", "none"); call.resolve(o); return; }
        catch (Exception e) { o.put("enabled", false); o.put("reason", "unavailable"); call.resolve(o); return; }
        // Slot-Schlüssel gültig = seit dem Einrichten kein Finger registriert. Fehlt die Kanarie (Übergang von ≤ v1.6, Review v1.6.1 H2), ist eine jetzt
        // angelegte gleichwertig; fehlt nur ihr Merker (Kanarie von ≤ v1.24), wird er nachgetragen (v1.25) — erst dann gilt eine vom System gelöschte Kanarie als ungültig.
        String cs = canaryState();
        try { if ("missing".equals(cs)) newCanary(); else if ("ok".equals(cs) && !canaryFlag().exists()) flagCanary(); } catch (Exception ignored) {}
        o.put("enabled", true); o.put("reason", "ok"); o.put("keep", keep); call.resolve(o);
    }

    /** Deaktivieren (Einstellungen, Passphrasenwechsel, verworfener Slot): nur der Slot. Die Kanarie samt Merker bleibt — ein danach registrierter Finger meldet
     *  sich weiter, auch beim nächsten bewussten Aktivieren (v1.25, Querfund Privat-Projekt run-2 #5; vorher wipeAll). */
    @PluginMethod
    public void disable(PluginCall call) { wipe(); call.resolve(); }

    /** Vollständiger Neuanfang (v1.25, Entscheidung Nutzer 13.12.2026): „Tresor auf diesem Gerät löschen“ und die Einrichtung ohne Tresor verwerfen Slot,
     *  Kanarie und Merker. */
    @PluginMethod
    public void forget(PluginCall call) { wipeAll(); call.resolve(); }

    /** Frischen Keystore-Schlüssel anlegen, Fingerabdruck abfragen, Zufall verschlüsselt ablegen. Alter Slot wird vorher verworfen. */
    @PluginMethod
    public void enroll(PluginCall call) {
        byte[] secret;
        try { secret = Base64.decode(call.getString("secret", ""), Base64.NO_WRAP); } catch (Exception e) { secret = null; }
        if (secret == null || secret.length != 32) { call.reject("invalid"); return; }
        if (!"ok".equals(availability())) { call.reject("unavailable"); return; }
        final boolean rearm = Boolean.TRUE.equals(call.getBoolean("rearm", false));
        // v1.8: „Fingerabdruck auch nach Neustart“ (Kästchen beim Aktivieren, ab Werk aus). Eine automatische Neu-Einrichtung nach dem
        // Neustart gibt es nur für Slots OHNE keep — deshalb schließen sich rearm und keep aus.
        final boolean keep = Boolean.TRUE.equals(call.getBoolean("keep", false)) && !rearm;
        if (rearm) {
            // Automatische Neu-Einrichtung nach Neustart NUR mit gültiger Kanarie: sonst wurde seit dem bewussten Aktivieren ein
            // Fingerabdruck registriert (oder es gab nie ein bewusstes Aktivieren) → der Nutzer muss es in den Einstellungen selbst tun.
            String cs = canaryState();
            // missing = Slot aus der Zeit vor der Kanarie (Update von ≤ v1.6) oder nie bewusst aktiviert: ebenfalls nichts einrichten,
            // aber eigener Code — kein Alarm „fremder Finger“, nur die Bitte, bewusst neu zu aktivieren (Alien-Pass-Besonderheit)
            if (!"ok".equals(cs)) { if ("error".equals(cs)) { call.reject("unavailable"); } else { wipeAll(); call.reject("missing".equals(cs) ? "nocanary" : "invalidated"); } return; }
        } else if ("invalidated".equals(canaryState())) {
            // Bewusstes Aktivieren (v1.25, Querfund Privat-Projekt run-2 #5): Die Kanarie überlebt das Deaktivieren; ist sie ungültig (oder trotz Merker weg), wurde
            // seither ein Finger registriert. Einmal ablehnen, damit die Warnung erscheint; beim nächsten Versuch fehlen Kanarie und Merker, dann frisch anlegen.
            wipeAll(); call.reject("invalidated"); return;
        }
        wipe();
        final Cipher c;
        try { if (!rearm) newCanary(); createKey(); c = cipherFor(Cipher.ENCRYPT_MODE, null); }   // bewusstes Aktivieren: frische Kanarie samt Merker
        catch (Exception e) { if (rearm) wipe(); else wipeAll(); call.reject("error"); return; }   // rearm: Kanarie + Merker behalten (natives Review run-14 B1, seit Privat-Projekt #5 wichtig)
        final byte[] sec = secret;
        final String boot = bootTag();
        final String ad = keep ? boot + "|keep" : boot;                           // ohne keep exakt wie bisher → Slots von ≤ v1.7 laufen unverändert weiter
        prompt(call, c, cipher -> {
            aad(cipher, ad);                                                      // Boot-Kennung (+ keep-Wahl) mitauthentisiert (Audit run-3, v1.8)
            byte[] ct = cipher.doFinal(sec); Arrays.fill(sec, (byte) 0);
            JSONObject st = new JSONObject();
            st.put("iv", Base64.encodeToString(cipher.getIV(), Base64.NO_WRAP));
            st.put("ct", Base64.encodeToString(ct, Base64.NO_WRAP));
            st.put("boot", boot);
            if (keep) st.put("keep", true);
            writeState(st);
            return new JSObject();
        }, true);
    }

    /** Fingerabdruck abfragen, Zufall entschlüsselt zurückgeben (JS packt damit den DEK aus und nullt die Bytes). */
    @PluginMethod
    public void unlock(PluginCall call) {
        if ("invalidated".equals(canaryState())) { wipeAll(); call.reject("invalidated"); return; }   // Tresor-Audit run-5 #1
        JSONObject st = readState();
        if (st == null) { call.reject("none"); return; }
        final boolean keep = st.optBoolean("keep", false);   // v1.8: nur ein mit keep angelegter Slot überlebt den Neustart
        if (!keep && !sameBoot(st.optString("boot", null))) { wipe(); call.reject("reboot"); return; }
        final byte[] ct; final Cipher c;
        try { ct = Base64.decode(st.getString("ct"), Base64.NO_WRAP); c = cipherFor(Cipher.DECRYPT_MODE, Base64.decode(st.getString("iv"), Base64.NO_WRAP)); }
        catch (KeyPermanentlyInvalidatedException e) { wipe(); call.reject("invalidated"); return; }
        catch (IllegalStateException e) { if (!"nokey".equals(e.getMessage())) { call.reject("error"); return; }   // nur die eigene Meldung (B3), sonst vorübergehend
            if ("missing".equals(canaryState())) { wipeAll(); call.reject("invalidated"); return; } wipe(); call.reject("none"); return; }   // Datei ohne Schlüssel (wie status(), v1.25 Privat-Projekt run-2 #6)
        catch (Exception e) { call.reject("error"); return; }   // vorübergehend (Keystore beschäftigt): Slot BEHALTEN wie status() und JS-Regel N1 (v1.25, Querfund Tracker run-3 #3)
        final String boot = st.optString("boot", "");
        final String ad = keep ? boot + "|keep" : boot;
        prompt(call, c, cipher -> {
            aad(cipher, ad);                                                      // gleiche AAD wie beim Anlegen; Klartext-Feld (boot ODER keep) manipuliert → GCM-Fehler
            byte[] pt = cipher.doFinal(ct);
            String s = Base64.encodeToString(pt, Base64.NO_WRAP); Arrays.fill(pt, (byte) 0);
            JSObject o = new JSObject(); o.put("secret", s); return o;
        }, false);
    }

    /** Boot-Kennung (+ keep) als GCM-AAD, IMMER — auch die Zeit-Rückfallform: unlock() nimmt den GESPEICHERTEN Wert, die Toleranz gilt nur
     *  in sameBoot, darum bricht die AAD nie an der Abweichung. Ohne AAD wäre keep im Klartext frei setzbar (Audit run-8 #4). */
    private static void aad(Cipher c, String boot) {
        if (boot != null && !boot.isEmpty()) c.updateAAD(boot.getBytes(StandardCharsets.UTF_8));
    }

    private interface Work { JSObject run(Cipher c) throws Exception; }
    private void prompt(final PluginCall call, final Cipher c, final Work work, final boolean wipeOnFail) {
        final FragmentActivity act = getActivity();
        if (act == null) { if (wipeOnFail) wipe(); call.reject("error"); return; }
        act.runOnUiThread(() -> {
            // v1.25 (Querfund Ausgaben-Tracker run-3 #2): androidx.biometric 1.1.0 kehrt in authenticate() STILL zurück, wenn der FragmentManager schon gestoppt
            // ist (isStateSaved = mStateSaved || mStopped) — kein Rückruf, der Aufruf in JS bliebe für immer offen (Aktivieren/Entsperren hingen bis zum Neustart).
            // Dieselbe Bedingung am selben Objekt, im selben Thread und Durchlauf vorher prüfen und ehrlich mit "cancel" antworten.
            if (act.isFinishing() || act.getSupportFragmentManager().isStateSaved()) { if (wipeOnFail) wipe(); call.reject("cancel"); return; }
            try {
                BiometricPrompt.PromptInfo.Builder pb = new BiometricPrompt.PromptInfo.Builder()
                    .setTitle(call.getString("title", "Alien Pass")).setNegativeButtonText(call.getString("negative", "Cancel"))
                    .setAllowedAuthenticators(AUTH).setConfirmationRequired(true);   // passive Biometrie (Gesicht) braucht einen bewussten Tipp; Fingerabdruck unberührt (Audit run-3 #2)
                String sub = call.getString("subtitle", "");
                if (sub != null && !sub.isEmpty()) pb.setSubtitle(sub);
                BiometricPrompt bp = new BiometricPrompt(act, ContextCompat.getMainExecutor(act), new BiometricPrompt.AuthenticationCallback() {
                    @Override public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult r) {
                        try {
                            Cipher cc = r.getCryptoObject() != null ? r.getCryptoObject().getCipher() : null;
                            if (cc == null) throw new IllegalStateException("nocrypto");
                            call.resolve(work.run(cc));
                        } catch (javax.crypto.AEADBadTagException e) { call.reject("tampered"); }   // Klartext-Feld (boot/keep) der Slot-Datei verändert: nie „vorübergehend“, kein automatisches Wipe (Audit run-8 #16)
                        catch (Exception e) { if (wipeOnFail) wipe(); call.reject("error"); }
                    }
                    @Override public void onAuthenticationError(int code, CharSequence msg) {
                        if (wipeOnFail) wipe();
                        boolean cancel = code == BiometricPrompt.ERROR_USER_CANCELED || code == BiometricPrompt.ERROR_NEGATIVE_BUTTON || code == BiometricPrompt.ERROR_CANCELED;
                        boolean lockout = code == BiometricPrompt.ERROR_LOCKOUT || code == BiometricPrompt.ERROR_LOCKOUT_PERMANENT;
                        call.reject(cancel ? "cancel" : lockout ? "lockout" : "error");
                    }
                    // onAuthenticationFailed: einzelner Fehlversuch — der Prompt bleibt offen, das System zählt und sperrt selbst
                });
                bp.authenticate(pb.build(), new BiometricPrompt.CryptoObject(c));
            } catch (Exception e) { if (wipeOnFail) wipe(); call.reject("error"); }
        });
    }
}
`;
//   6) Tastatur-Bitte (v1.22, Vorlage Alien Notes 1.13; Entscheidung Nutzer 13.10.2026, alle drei Apps, ohne Schalter): jedes Eingabefeld bittet die Tastatur-App,
//      nichts daraus zu lernen (IME_FLAG_NO_PERSONALIZED_LEARNING, API 26; Gboard zeigt dann sein Inkognito-Symbol). Nur eine BITTE — mitlesen kann
//      die Tastatur trotzdem, und nicht jede beachtet sie. Chromium setzt das Flag nur für Inkognito-Profile, eine WebView ist nie eines; darum
//      ODER-t eine eigene Unterklasse es NACH super in die EditorInfo (vorher gesetzt würde es überschrieben). Eingehängt über ein App-Layout
//      gleichen Namens, das das Bibliotheks-Layout bridge_layout_main ersetzt (BridgeActivity.setContentView; Bridge sucht R.id.webview und
//      prüft instanceof CapacitorWebView → setBridge bleibt gültig). Die Konstante setzt javac als Zahl ein: unter API 26 ignoriert die Tastatur das Bit.
const WV = JAVA_DIR + '/NoLearnWebView.java';
const WV_SRC = `package org.alieninvestor.pass;

import android.content.Context;
import android.util.AttributeSet;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputConnection;
import com.getcapacitor.CapacitorWebView;

// Alien Pass (v1.22): bittet die Tastatur-App, aus keinem Feld der App zu lernen (patch-hardening.mjs, Abschnitt 6).
public class NoLearnWebView extends CapacitorWebView {

    public NoLearnWebView(Context context, AttributeSet attrs) {
        super(context, attrs);
    }

    @Override
    public InputConnection onCreateInputConnection(EditorInfo outAttrs) {
        InputConnection ic = super.onCreateInputConnection(outAttrs);
        outAttrs.imeOptions |= EditorInfo.IME_FLAG_NO_PERSONALIZED_LEARNING;
        return ic;
    }
}
`;
const LAYOUT_DIR = 'android/app/src/main/res/layout';
const LAYOUT = LAYOUT_DIR + '/bridge_layout_main.xml';
const LAYOUT_SRC = `<?xml version="1.0" encoding="utf-8"?>
<!-- Alien Pass (v1.22, patch-hardening.mjs): ersetzt das gleichnamige Layout aus Capacitor; einzige Abweichung ist die eigene WebView-Klasse (Tastatur-Bitte). -->
<androidx.coordinatorlayout.widget.CoordinatorLayout xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:app="http://schemas.android.com/apk/res-auto"
    xmlns:tools="http://schemas.android.com/tools"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    tools:context="com.getcapacitor.BridgeActivity"
    >

    <org.alieninvestor.pass.NoLearnWebView
        android:id="@+id/webview"
        android:layout_width="fill_parent"
        android:layout_height="fill_parent" />

</androidx.coordinatorlayout.widget.CoordinatorLayout>
`;
if (!existsSync(LAYOUT_DIR)) mkdirSync(LAYOUT_DIR, { recursive: true });

let changed = false;
for (const [file, src, label] of [[MAIN, MAIN_SRC, 'MainActivity (FLAG_SECURE + kein Autofill + Plugin-Registrierung)'], [CLIP, CLIP_SRC, 'SecureClipPlugin'], [BIO, BIO_SRC, 'BiometricPlugin'], [WV, WV_SRC, 'NoLearnWebView (Tastatur-Bitte)'], [LAYOUT, LAYOUT_SRC, 'bridge_layout_main.xml (eigene WebView)']]) {
  const cur = existsSync(file) ? readFileSync(file, 'utf8') : '';
  if (cur !== src) { writeFileSync(file, src); changed = true; console.log(label + ': geschrieben.'); }
}
if (!changed) console.log('MainActivity + SecureClipPlugin + BiometricPlugin + NoLearnWebView + Layout bereits aktuell.');
// v1.23 (17.10.2026, Querfund Sachwert-Tresor v3.11 run-11 b-1 + Alien Notes v1.14 run-12 c-1/c2-1/c3-1/c3-2, gemessen run-13 B1/B3–B6): onCreate-Rumpf,
// dropAutofillRestore, Fingerabdruck-Schlüssel, Abfrage-Dialog und SecureClip WÖRTLICH als zweite, unabhängige Kopie (nicht aus MAIN_SRC/BIO_SRC/CLIP_SRC
// abgeleitet) — bis v1.22 genügte das bloße Wort: ein `//` vor addFlags/registerPlugin, clearFlags danach, if/return davor, eine umgedrehte Null-Prüfung, ein
// auskommentiertes setUserAuthenticationRequired(true), Frist 300 s + Geräte-PIN, ein zweites setConfirmationRequired(false) oder eine gelöschte
// EXTRA_IS_SENSITIVE-Zeile (das Wort steht auch im Klassenkommentar) blieben grün (run-13 f1–f7, d1, k1–k4, p1/p2, w1, c1, r1). Abweichung zu Notes: zwei
// Plugins (SecureClip vor Biometric) und kein Laufzeit-Schalter (kein SecureScreen/VaultStore) — clearFlags/setFlags/setAttributes in KEINER Datei.
const ONCREATE_SRC = "    @Override\n    public void onCreate(Bundle savedInstanceState) {\n        dropAutofillRestore(getIntent());\n        registerPlugin(SecureClipPlugin.class);\n        registerPlugin(BiometricPlugin.class);\n        super.onCreate(savedInstanceState);\n        // Kein Screenshot/Screen-Recording, keine Vorschau im App-Switcher (Recents)\n        getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);\n        // Kein Android-Autofill (API 26+): Die WebView meldet sonst jedes Passwortfeld an den systemweiten Autofill-Dienst — eine\n        // fremde App, die den Inhalt zum Speichern anbieten könnte. autocomplete=\"off\" im HTML hält das nicht auf. Die App hat\n        // bewusst keinen eigenen Autofill-Dienst, darum braucht sie das Framework auch nicht.\n        if (Build.VERSION.SDK_INT >= 26) {\n            View webView = getBridge().getWebView();\n            webView.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);\n        }\n    }\n";
const DROP_SRC = "    private static void dropAutofillRestore(Intent i) {\n        if (i == null) return;\n        i.removeExtra(\"android.view.autofill.extra.RESTORE_SESSION_TOKEN\");\n        i.removeExtra(\"android.view.autofill.extra.RESTORE_CROSS_ACTIVITY\");\n    }\n";
const CREATEKEY_SRC = "    private void createKey(String alias) throws Exception {\n        KeyGenerator kg = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, \"AndroidKeyStore\");\n        boolean strongBox = Build.VERSION.SDK_INT >= 28 && getContext().getPackageManager().hasSystemFeature(\"android.hardware.strongbox_keystore\");\n        for (int attempt = 0; attempt < 2; attempt++) {\n            KeyGenParameterSpec.Builder b = new KeyGenParameterSpec.Builder(alias, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)\n                .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).setKeySize(256)\n                .setRandomizedEncryptionRequired(true).setUserAuthenticationRequired(true);\n            if (Build.VERSION.SDK_INT >= 24) b.setInvalidatedByBiometricEnrollment(true);\n            if (Build.VERSION.SDK_INT >= 28 && strongBox && attempt == 0) b.setIsStrongBoxBacked(true);\n            if (Build.VERSION.SDK_INT >= 30) b.setUserAuthenticationParameters(0, KeyProperties.AUTH_BIOMETRIC_STRONG);\n            try { kg.init(b.build()); kg.generateKey(); return; }\n            catch (Exception e) { if (attempt == 0 && strongBox) continue; throw e; }   // StrongBox nicht nutzbar → TEE-Schlüssel\n        }\n    }\n";
const PROMPT_SRC = "                BiometricPrompt.PromptInfo.Builder pb = new BiometricPrompt.PromptInfo.Builder()\n                    .setTitle(call.getString(\"title\", \"Alien Pass\")).setNegativeButtonText(call.getString(\"negative\", \"Cancel\"))\n                    .setAllowedAuthenticators(AUTH).setConfirmationRequired(true);   // passive Biometrie (Gesicht) braucht einen bewussten Tipp; Fingerabdruck unberührt (Audit run-3 #2)\n";
const CLIPWRITE_SRC = "    @PluginMethod\n    public void write(PluginCall call) {\n        String text = call.getString(\"text\", \"\");\n        try {\n            ClipData clip = ClipData.newPlainText(\"\", text);\n            if (Build.VERSION.SDK_INT >= 33) {\n                PersistableBundle extras = new PersistableBundle();\n                extras.putBoolean(ClipDescription.EXTRA_IS_SENSITIVE, true);\n                clip.getDescription().setExtras(extras);\n            }\n            cm().setPrimaryClip(clip);\n            call.resolve();\n        } catch (Exception e) { call.reject(\"clip\"); }\n    }\n";
const CLEAR_SRC = "    @PluginMethod\n    public void clear(PluginCall call) {\n        try {\n            if (Build.VERSION.SDK_INT >= 28) cm().clearPrimaryClip();\n            else cm().setPrimaryClip(ClipData.newPlainText(\"\", \" \"));\n            call.resolve();\n        } catch (Exception e) { call.reject(\"clip\"); }\n    }\n";
// Kommentare in EINEM Durchlauf von links nach rechts wie javac (v1.23, Querfund Notes run-12 c3-3, run-13 B7 s1/s2): bis v1.22 prüfte jb den Rohtext, schon ein
// einfaches `//` vor der sameBoot-Zeile blieb grün; erst Block-, dann Zeilenkommentare zu entfernen läse `//*…*/ code` falsch. Zeichenketten und Zeichen bleiben stehen.
// Einzige Abweichung von javac: noComments kennt nur LF als Zeilenende, javac auch ein einzelnes CR (JLS 3.4) — `// x<CR> code` verbärge Code. Darum ist
// rohes CR in allen vier Java-Dateien verboten (unten, run-13 d-5), statt noComments umzubauen.
const noComments = (t) => t.replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, (m) => (m[0] === '/' ? '' : m));
const jm = readFileSync(MAIN, 'utf8'), jb = readFileSync(BIO, 'utf8'), jc = readFileSync(CLIP, 'utf8'), jwr = readFileSync(WV, 'utf8');
const jbc = noComments(jb), jcc = noComments(jc);
if (!jm.includes('FLAG_SECURE') || !jm.includes('registerPlugin(SecureClipPlugin.class)') || !jm.includes('registerPlugin(BiometricPlugin.class)')
  || !jm.includes('setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS)')
  || !jm.includes('if ("autofill".equals(name)) return null;')
  || !jm.includes('dropAutofillRestore(getIntent());') || !jm.includes('dropAutofillRestore(intent);') || !jm.includes('i.removeExtra("android.view.autofill.extra.RESTORE_SESSION_TOKEN");')
  || /\/\/[^\n]*if \("autofill"\.equals/.test(jm) || !jm.includes('return super.getSystemService(name);')
  // v1.22 (Release-Audit run-12 b-2, Rückport Alien Notes): kein auskommentierter dropAutofillRestore-Aufruf, keine Blockkommentare, beide Restore-Extras
  || /\/\/[^\n]*dropAutofillRestore\(|\/\*|\*\//.test(jm) || !jm.includes('i.removeExtra("android.view.autofill.extra.RESTORE_CROSS_ACTIVITY");')
  // v1.23 (run-13 B1): FLAG_SECURE und beide Plugin-Registrierungen wörtlich und an ihrer Stelle, nichts davon hinter //, genau zwei registerPlugin, der ganze
  // onCreate-Rumpf wie ONCREATE_SRC und genau eine onCreate-Methode (auch `protected`/ohne Leerzeichen gezählt). setImportantForAutofill nur mit Klammer:
  // Pass nennt das Wort im Kommentar über getSystemService.
  || !jm.includes('\n        getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);\n') || /clearFlags|setFlags|setAttributes/.test(jm)
  || /\/\/[^\n]*(FLAG_SECURE|registerPlugin\(|addFlags|setImportantForAutofill\()/.test(jm) || (jm.match(/registerPlugin\s*\(/g) || []).length !== 2
  || !jm.includes(ONCREATE_SRC) || (jm.match(/\bvoid\s+onCreate\s*\(/g) || []).length !== 1
  // v1.23 (run-13 B3): dropAutofillRestore wörtlich und genau einmal — eine umgedrehte Null-Prüfung öffnete den Absturz-Hebel aus v1.15 wieder
  || !jm.includes(DROP_SRC) || (jm.match(/\bvoid\s+dropAutofillRestore\s*\(/g) || []).length !== 1
  // v1.23 (run-13 B6): SecureClip write/clear wörtlich und je genau einmal, roh UND ohne Kommentare (EXTRA_IS_SENSITIVE steht auch im Javadoc, w1)
  || !readFileSync(CLIP, 'utf8').includes('EXTRA_IS_SENSITIVE')
  || !jcc.includes('extras.putBoolean(ClipDescription.EXTRA_IS_SENSITIVE, true);') || !jcc.includes('clip.getDescription().setExtras(extras);')
  || !jc.includes(CLIPWRITE_SRC) || [jc, jcc].some((t) => (t.match(/public\s+void\s+write\s*\(/g) || []).length !== 1)
  || !jc.includes(CLEAR_SRC) || [jc, jcc].some((t) => (t.match(/public\s+void\s+clear\s*\(/g) || []).length !== 1)
  // v1.23 (run-13 B4/B5, Notes r4-3): Zählungen auf dem Rohtext UND ohne Kommentare je genau 1 — sonst bestand eine wörtliche Kopie in /* … */ über einer
  // geänderten Methode; Bestätigung und Authenticator genau einmal (ein zweiter Setter NACH der Kette hob die Bestätigung auf, p2)
  || !jb.includes(CREATEKEY_SRC) || [jb, jbc].some((t) => (t.match(/KeyGenParameterSpec\.Builder\s*\(/g) || []).length !== 1 || (t.match(/void\s+createKey\s*\(\s*String\s/g) || []).length !== 1)
  || !jbc.includes('b.setUserAuthenticationParameters(0, KeyProperties.AUTH_BIOMETRIC_STRONG);')
  || [jb, jbc].some((t) => (t.match(/setConfirmationRequired\s*\(/g) || []).length !== 1 || (t.match(/setAllowedAuthenticators\s*\(/g) || []).length !== 1)
  || !jb.includes(PROMPT_SRC) || [jb, jbc].some((t) => (t.match(/PromptInfo\.Builder\(\)/g) || []).length !== 1)   // roh UND ohne Kommentare (run-13 d-7: vorher nur roh)
  // v1.23 (run-13 B7): keine Unicode-Escapes (auch \\uu…, JLS 3.3) und keine Textblöcke (noComments kennt sie nicht) in KEINER Java-Datei, auch NoLearnWebView;
  // FLAG_SECURE auch nicht über die LayoutParams (lp.flags &= ~FLAG_SECURE + updateViewLayout braucht kein clearFlags), nirgends clearFlags/setFlags/setAttributes
  || [jm, jb, jc, jwr].some((t) => /\\u+[0-9a-fA-F]{4}/.test(t) || t.includes('"""'))
  || [jm, jb, jc, jwr].some((t) => /updateViewLayout|\.flags\b|getAttributes\s*\(|onWindowAttributesChanged|LayoutParams\s*\(/.test(noComments(t)))
  || [jm, jb, jc, jwr].some((t) => /clearFlags|setFlags|setAttributes/.test(noComments(t)))
  // ab hier (bis v1.22 auf dem Rohtext jb) ohne Kommentare: ein `//` vor einer gepinnten Zeile ließ sie sonst weiter „gefunden“ (run-13 s2)
  || !jbc.includes('setUserAuthenticationRequired(true)') || !jbc.includes('setInvalidatedByBiometricEnrollment(true)') || !jbc.includes('BIOMETRIC_STRONG') || !jbc.includes('sameBoot(')
  || !jbc.includes('setConfirmationRequired(true)') || !jbc.includes('FEATURE_FINGERPRINT')
  // AAD wirklich ANGEWENDET (der private Helfer allein genügt nicht — Audit run-8 #5): beide Aufrufe in enroll() und unlock() zählen
  || (jbc.match(/aad\(cipher, ad\);/g) || []).length !== 2 || !jbc.includes('c.updateAAD(boot.getBytes(') || !jbc.includes('Settings.Global.BOOT_COUNT')
  // v1.25 (run-14, Querfund Privat-Projekt run-2 #5): drei Kanarien-Prüfungen — status(), unlock() und das bewusste Aktivieren in enroll()
  || !jbc.includes('canaryState()') || !/if \("invalidated"\.equals\(canaryState\(\)\)\) \{ wipeAll\(\); o\.put/.test(jbc) || (jbc.match(/"invalidated"\.equals\(canaryState\(\)\)/g) || []).length !== 3
  || !jbc.includes('call.getBoolean("rearm", false)') || !jbc.includes('"nocanary"')
  // v1.8 „Fingerabdruck auch nach Neustart“: die Wahl kommt vom JS, steht im Slot und hängt in der AAD; der Neustart-Zweig gilt nur
  // ohne keep — und zwar in status() UND unlock(), darum beide Vorkommen zählen; Default false und der Rearm-Riegel sind gepinnt (run-8 #5)
  || !jbc.includes('call.getBoolean("keep", false)) && !rearm') || (jbc.match(/boot \+ "\|keep"/g) || []).length !== 2 || !jbc.includes('st.put("keep", true)')
  || (jbc.match(/optBoolean\("keep", false\)/g) || []).length !== 2
  || (jbc.match(/!keep && !sameBoot\(/g) || []).length !== 2 || !jbc.includes('AEADBadTagException e) { call.reject("tampered")')
  // sameBoot: nur wenn BEIDE Kennungen die Zeit-Form haben, gilt die Toleranz — fiele die Zeile auf die alte id:-Form zurück, liefe b:5 gegen b:6
  // per parseLong in die ±120-s-Toleranz und die Neustart-Regel wäre still aus (Tresor-Diff-Review v3.2 N1)
  || !jbc.includes('if (!stored.startsWith("t:") || !now.startsWith("t:")) return stored.equals(now);')
  // Kanarie VOR dem keep-/Boot-Zweig, in status() UND unlock(): bei einem keep-Slot hängt die Warnung „neuer Finger“ allein daran (Tresor-Diff-Review v3.2 H1)
  || !(() => { const before = (from) => { const c = jbc.indexOf('"invalidated".equals(canaryState())', from), k = jbc.indexOf('!keep && !sameBoot(', from); return c > 0 && k > 0 && c < k; };
       return before(jbc.indexOf('public void status(')) && before(jbc.indexOf('public void unlock(')); })()
  || !/USE_FINGERPRINT"\s+android:maxSdkVersion="27"\s+tools:node="replace"/.test(readFileSync(MANIFEST, 'utf8'))) {   // cap sync bricht die Zeile um
  console.error('FEHLER: Java-Härtung unvollständig — Build abgebrochen!'); process.exit(1);
}
// v1.23 Runde 1 (17.10.2026, Release-Audit run-13 d-1…d-6, Nachweis run-13/w5): auch die übrigen Hebel WÖRTLICH als unabhängige Zweitkopie — bis dahin
// blieben eine Versionsweiche um den getSystemService-Hebel, eine Bedingung vor dropAutofillRestore in onNewIntent, ein fester Boot-Zähler, beide aad()-Aufrufe
// als Zeichenkette, ein drittes Plugin über getBridge().registerPlugin*/registerPluginInstance, ein umbenannter Plugin-Name (app.js fiele STILL auf
// navigator.clipboard ohne IS_SENSITIVE zurück), ein `// x<CR>`-Versteck und Reflection grün. Mit den Bytecode-Pins in build-apk.sh nachziehen.
const GETSYS_SRC = "    @Override\n    public Object getSystemService(String name) {\n        if (\"autofill\".equals(name)) return null;   // Dienstname des AutofillManager (API 26+, Konstante ist nicht öffentlich)\n        return super.getSystemService(name);\n    }\n";
const NEWINTENT_SRC = "    @Override\n    protected void onNewIntent(Intent intent) {\n        dropAutofillRestore(intent);\n        super.onNewIntent(intent);\n    }\n";
const BOOTTAG_SRC = "    private String bootTag() {\n        try (BufferedReader r = new BufferedReader(new FileReader(\"/proc/sys/kernel/random/boot_id\"))) {\n            String s = r.readLine();\n            if (s != null && s.trim().length() >= 8) return \"id:\" + s.trim();\n        } catch (Exception ignored) {}\n        try { int n = Settings.Global.getInt(getContext().getContentResolver(), Settings.Global.BOOT_COUNT); if (n > 0) return \"b:\" + n; } catch (Exception ignored) {}\n        return \"t:\" + ((System.currentTimeMillis() - SystemClock.elapsedRealtime()) / 1000L);\n    }\n";
const SAMEBOOT_SRC = "    private boolean sameBoot(String stored) {\n        if (stored == null || stored.length() < 3) return false;\n        String now = bootTag();\n        if (!stored.startsWith(\"t:\") || !now.startsWith(\"t:\")) return stored.equals(now);\n        try { return Math.abs(Long.parseLong(stored.substring(2)) - Long.parseLong(now.substring(2))) <= 120; }\n        catch (Exception e) { return false; }\n    }\n";
const AAD_SRC = "    private static void aad(Cipher c, String boot) {\n        if (boot != null && !boot.isEmpty()) c.updateAAD(boot.getBytes(StandardCharsets.UTF_8));\n    }\n";
const CLIPHEAD_SRC = "@CapacitorPlugin(name = \"SecureClip\")\npublic class SecureClipPlugin extends Plugin {\n";
const BIOHEAD_SRC = "@CapacitorPlugin(name = \"Biometric\")\npublic class BiometricPlugin extends Plugin {\n";
// v1.23 Runde 2 (17.10.2026, Release-Audit run-13 r2d-1, Nachweis run-13/w6): auch die AUSWERTUNG der Neustart-Regel und der Kanarie wörtlich — status(),
// enroll() und unlock() ab der Kopfzeile (die @PluginMethod-Zeile davor prüft pm() unten). Bis dahin zählte die Selbstprüfung nur `!keep && !sameBoot(` 2×:
// eine stets falsche Bedingung (`… && keep`) ließ einen Slot ohne keep den Neustart überleben, ein `&& !rearm` machte die Kanarie bei der Neu-Einrichtung
// wirkungslos — grün in Selbstprüfung UND Endkontrolle (run-13 r2d r1/r1b/r2). Mit den Bytecode-Pins PIN_STATUS/PIN_ENROLL/PIN_UNLOCK in build-apk.sh nachziehen.
const STATUS_SRC = "    public void status(PluginCall call) {\n        JSObject o = new JSObject();\n        // Neue Registrierung schlägt Neustart (Tresor-Audit run-5 #1): Kanarie VOR der Boot-Prüfung und auch ohne Slot-Datei prüfen\n        if (\"invalidated\".equals(canaryState())) { wipeAll(); o.put(\"enabled\", false); o.put(\"reason\", \"invalidated\"); call.resolve(o); return; }\n        JSONObject st = readState();\n        if (st == null) { o.put(\"enabled\", false); o.put(\"reason\", \"none\"); call.resolve(o); return; }\n        final boolean keep = st.optBoolean(\"keep\", false);   // v1.8: beim Aktivieren gewählt, in der AAD mitauthentisiert — der Neustart-Zwang entfällt nur dann\n        if (!keep && !sameBoot(st.optString(\"boot\", null))) { wipe(); o.put(\"enabled\", false); o.put(\"reason\", \"reboot\"); call.resolve(o); return; }\n        try { cipherFor(Cipher.DECRYPT_MODE, Base64.decode(st.getString(\"iv\"), Base64.NO_WRAP)); }\n        catch (KeyPermanentlyInvalidatedException e) { wipe(); o.put(\"enabled\", false); o.put(\"reason\", \"invalidated\"); call.resolve(o); return; }\n        catch (IllegalStateException e) {   // Datei ohne Schlüssel. Fehlt auch die Kanarie, hat das System beide gelöscht (Bildschirmsperre entfernt): wie ein\n            // neuer Finger behandeln, mit Warnung (v1.25, Querfund Privat-Projekt run-2 #6; vorher still \"none\"). NUR die eigene Meldung \"nokey\" aus cipherFor —\n            // eine IllegalStateException des Keystore/GateKeeper bei kurzem Dienstausfall ist vorübergehend: nichts löschen (natives Review run-14 B3)\n            if (!\"nokey\".equals(e.getMessage())) { o.put(\"enabled\", false); o.put(\"reason\", \"unavailable\"); call.resolve(o); return; }\n            if (\"missing\".equals(canaryState())) { wipeAll(); o.put(\"enabled\", false); o.put(\"reason\", \"invalidated\"); call.resolve(o); return; }\n            wipe(); o.put(\"enabled\", false); o.put(\"reason\", \"none\"); call.resolve(o); return; }\n        catch (Exception e) { o.put(\"enabled\", false); o.put(\"reason\", \"unavailable\"); call.resolve(o); return; }\n        // Slot-Schlüssel gültig = seit dem Einrichten kein Finger registriert. Fehlt die Kanarie (Übergang von ≤ v1.6, Review v1.6.1 H2), ist eine jetzt\n        // angelegte gleichwertig; fehlt nur ihr Merker (Kanarie von ≤ v1.24), wird er nachgetragen (v1.25) — erst dann gilt eine vom System gelöschte Kanarie als ungültig.\n        String cs = canaryState();\n        try { if (\"missing\".equals(cs)) newCanary(); else if (\"ok\".equals(cs) && !canaryFlag().exists()) flagCanary(); } catch (Exception ignored) {}\n        o.put(\"enabled\", true); o.put(\"reason\", \"ok\"); o.put(\"keep\", keep); call.resolve(o);\n    }\n";
const ENROLL_SRC = "    public void enroll(PluginCall call) {\n        byte[] secret;\n        try { secret = Base64.decode(call.getString(\"secret\", \"\"), Base64.NO_WRAP); } catch (Exception e) { secret = null; }\n        if (secret == null || secret.length != 32) { call.reject(\"invalid\"); return; }\n        if (!\"ok\".equals(availability())) { call.reject(\"unavailable\"); return; }\n        final boolean rearm = Boolean.TRUE.equals(call.getBoolean(\"rearm\", false));\n        // v1.8: „Fingerabdruck auch nach Neustart“ (Kästchen beim Aktivieren, ab Werk aus). Eine automatische Neu-Einrichtung nach dem\n        // Neustart gibt es nur für Slots OHNE keep — deshalb schließen sich rearm und keep aus.\n        final boolean keep = Boolean.TRUE.equals(call.getBoolean(\"keep\", false)) && !rearm;\n        if (rearm) {\n            // Automatische Neu-Einrichtung nach Neustart NUR mit gültiger Kanarie: sonst wurde seit dem bewussten Aktivieren ein\n            // Fingerabdruck registriert (oder es gab nie ein bewusstes Aktivieren) → der Nutzer muss es in den Einstellungen selbst tun.\n            String cs = canaryState();\n            // missing = Slot aus der Zeit vor der Kanarie (Update von ≤ v1.6) oder nie bewusst aktiviert: ebenfalls nichts einrichten,\n            // aber eigener Code — kein Alarm „fremder Finger“, nur die Bitte, bewusst neu zu aktivieren (Alien-Pass-Besonderheit)\n            if (!\"ok\".equals(cs)) { if (\"error\".equals(cs)) { call.reject(\"unavailable\"); } else { wipeAll(); call.reject(\"missing\".equals(cs) ? \"nocanary\" : \"invalidated\"); } return; }\n        } else if (\"invalidated\".equals(canaryState())) {\n            // Bewusstes Aktivieren (v1.25, Querfund Privat-Projekt run-2 #5): Die Kanarie überlebt das Deaktivieren; ist sie ungültig (oder trotz Merker weg), wurde\n            // seither ein Finger registriert. Einmal ablehnen, damit die Warnung erscheint; beim nächsten Versuch fehlen Kanarie und Merker, dann frisch anlegen.\n            wipeAll(); call.reject(\"invalidated\"); return;\n        }\n        wipe();\n        final Cipher c;\n        try { if (!rearm) newCanary(); createKey(); c = cipherFor(Cipher.ENCRYPT_MODE, null); }   // bewusstes Aktivieren: frische Kanarie samt Merker\n        catch (Exception e) { if (rearm) wipe(); else wipeAll(); call.reject(\"error\"); return; }   // rearm: Kanarie + Merker behalten (natives Review run-14 B1, seit Privat-Projekt #5 wichtig)\n        final byte[] sec = secret;\n        final String boot = bootTag();\n        final String ad = keep ? boot + \"|keep\" : boot;                           // ohne keep exakt wie bisher → Slots von ≤ v1.7 laufen unverändert weiter\n        prompt(call, c, cipher -> {\n            aad(cipher, ad);                                                      // Boot-Kennung (+ keep-Wahl) mitauthentisiert (Audit run-3, v1.8)\n            byte[] ct = cipher.doFinal(sec); Arrays.fill(sec, (byte) 0);\n            JSONObject st = new JSONObject();\n            st.put(\"iv\", Base64.encodeToString(cipher.getIV(), Base64.NO_WRAP));\n            st.put(\"ct\", Base64.encodeToString(ct, Base64.NO_WRAP));\n            st.put(\"boot\", boot);\n            if (keep) st.put(\"keep\", true);\n            writeState(st);\n            return new JSObject();\n        }, true);\n    }\n";
const UNLOCK_SRC = "    public void unlock(PluginCall call) {\n        if (\"invalidated\".equals(canaryState())) { wipeAll(); call.reject(\"invalidated\"); return; }   // Tresor-Audit run-5 #1\n        JSONObject st = readState();\n        if (st == null) { call.reject(\"none\"); return; }\n        final boolean keep = st.optBoolean(\"keep\", false);   // v1.8: nur ein mit keep angelegter Slot überlebt den Neustart\n        if (!keep && !sameBoot(st.optString(\"boot\", null))) { wipe(); call.reject(\"reboot\"); return; }\n        final byte[] ct; final Cipher c;\n        try { ct = Base64.decode(st.getString(\"ct\"), Base64.NO_WRAP); c = cipherFor(Cipher.DECRYPT_MODE, Base64.decode(st.getString(\"iv\"), Base64.NO_WRAP)); }\n        catch (KeyPermanentlyInvalidatedException e) { wipe(); call.reject(\"invalidated\"); return; }\n        catch (IllegalStateException e) { if (!\"nokey\".equals(e.getMessage())) { call.reject(\"error\"); return; }   // nur die eigene Meldung (B3), sonst vorübergehend\n            if (\"missing\".equals(canaryState())) { wipeAll(); call.reject(\"invalidated\"); return; } wipe(); call.reject(\"none\"); return; }   // Datei ohne Schlüssel (wie status(), v1.25 Privat-Projekt run-2 #6)\n        catch (Exception e) { call.reject(\"error\"); return; }   // vorübergehend (Keystore beschäftigt): Slot BEHALTEN wie status() und JS-Regel N1 (v1.25, Querfund Tracker run-3 #3)\n        final String boot = st.optString(\"boot\", \"\");\n        final String ad = keep ? boot + \"|keep\" : boot;\n        prompt(call, c, cipher -> {\n            aad(cipher, ad);                                                      // gleiche AAD wie beim Anlegen; Klartext-Feld (boot ODER keep) manipuliert → GCM-Fehler\n            byte[] pt = cipher.doFinal(ct);\n            String s = Base64.encodeToString(pt, Base64.NO_WRAP); Arrays.fill(pt, (byte) 0);\n            JSObject o = new JSObject(); o.put(\"secret\", s); return o;\n        }, false);\n    }\n";
// v1.23 Nachprüfung nach Runde 2 (18.10.2026, Release-Audit run-13 nb-1, Nachweis run-13/w7): r2d-1 band, WIE status/enroll/unlock das Ergebnis der Kanarie
// auswerten, aber nicht, WOHER es kommt. Ein canaryState(), das bei KeyPermanentlyInvalidatedException oder fehlender Kanarie "ok" liefert, schaltete die Kanarie
// ab (Neu-Einrichtung nach dem Neustart trotz neu registriertem Finger, die "invalidated"-Zweige in status/unlock tot), ein wipe() ohne File.delete() ließ die
// Slot-Datei liegen — grün in Selbstprüfung UND Endkontrolle (run-13 nb j01–j03, b01/b02/b09). Darum auch canaryState(), wipe(), wipeAll() und deleteKey() wörtlich
// ab der Kopfzeile. Mit den Bytecode-Pins PIN_CANARY/PIN_WIPE/PIN_WIPEALL/PIN_DELKEY in build-apk.sh nachziehen.
const CANARY_SRC = "    private String canaryState() {\n        try {\n            KeyStore ks = KeyStore.getInstance(\"AndroidKeyStore\"); ks.load(null);\n            SecretKey k = (SecretKey) ks.getKey(CANARY, null);\n            if (k == null) return canaryFlag().exists() ? \"invalidated\" : \"missing\";\n            Cipher.getInstance(\"AES/GCM/NoPadding\").init(Cipher.ENCRYPT_MODE, k);   // nur init: prüft die Gültigkeit, braucht keinen Fingerabdruck\n            return \"ok\";\n        } catch (KeyPermanentlyInvalidatedException e) { return \"invalidated\"; }\n        catch (Exception e) { return \"error\"; }\n    }\n";
const WIPE_SRC = "    private void wipe() {\n        try { file().delete(); } catch (Exception ignored) {}\n        deleteKey(ALIAS);\n    }\n";
const WIPEALL_SRC = "    private void wipeAll() { wipe(); deleteKey(CANARY); try { canaryFlag().delete(); } catch (Exception ignored) {} }\n";
const DELKEY_SRC = "    private static void deleteKey(String alias) {\n        try { KeyStore ks = KeyStore.getInstance(\"AndroidKeyStore\"); ks.load(null); if (ks.containsAlias(alias)) ks.deleteEntry(alias); } catch (Exception ignored) {}\n    }\n";
// v1.25 (13.12.2026, Release-Audit run-14 Gruppe D, Messung run-14/mess-bio, Fix run-14/fix-bio): Querfunde Ausgaben-Tracker run-3 #2/#3/#5 und Privat-Projekt
// run-2 #4/#5/#6 + Kanarien-Merker. Bis v1.24 blieben grün: ein authenticate() nach onStop (androidx kehrt still zurück, JS hing bis zum Neustart), unlock()
// löschte den Slot bei jedem vorübergehenden Fehler, BOOT_COUNT vor boot_id (per adb zurückstellbar), disable() löschte die Kanarie (ein danach registrierter
// Finger blieb beim nächsten Aktivieren unbemerkt; disable war weder als Quelltext noch im Bytecode gepinnt), vom System gelöschte Schlüssel meldeten „none“
// statt „invalidated“, und die Wegzeit hing allein an der Systemuhr. Neu wörtlich: Merker der Kanarie, disable/forget, Riegel vor authenticate, Wegzeit in
// MainActivity — mit den Bytecode-Pins PIN_CANFLAG/PIN_FLAGCANARY/PIN_NEWCANARY/PIN_DISABLE/PIN_FORGET/PIN_ONSTOP/PIN_ONSTART in build-apk.sh nachziehen.
const CANFLAG_SRC = "    private File canaryFlag() { return new File(getContext().getFilesDir(), \"alien-pass-bio-canary.flag\"); }\n    private void flagCanary() throws Exception {\n        try (FileOutputStream out = new FileOutputStream(canaryFlag())) { out.write('1'); }\n    }\n    private void newCanary() throws Exception { canaryFlag().delete(); deleteKey(CANARY); createKey(CANARY); flagCanary(); }   // Merker zuerst (natives Review run-14 B2): Prozess-Ende dazwischen ist sonst falscher Alarm\n";
const DISABLE_SRC = "    @PluginMethod\n    public void disable(PluginCall call) { wipe(); call.resolve(); }\n";
const FORGET_SRC = "    @PluginMethod\n    public void forget(PluginCall call) { wipeAll(); call.resolve(); }\n";
const RIEGEL_SRC = "        act.runOnUiThread(() -> {\n            // v1.25 (Querfund Ausgaben-Tracker run-3 #2): androidx.biometric 1.1.0 kehrt in authenticate() STILL zurück, wenn der FragmentManager schon gestoppt\n            // ist (isStateSaved = mStateSaved || mStopped) — kein Rückruf, der Aufruf in JS bliebe für immer offen (Aktivieren/Entsperren hingen bis zum Neustart).\n            // Dieselbe Bedingung am selben Objekt, im selben Thread und Durchlauf vorher prüfen und ehrlich mit \"cancel\" antworten.\n            if (act.isFinishing() || act.getSupportFragmentManager().isStateSaved()) { if (wipeOnFail) wipe(); call.reject(\"cancel\"); return; }\n            try {\n";
const STOPPED_SRC = "    private long stoppedAt = 0L;\n";
const ONSTOP_SRC = "    @Override\n    public void onStop() {\n        stoppedAt = SystemClock.elapsedRealtime();\n        super.onStop();\n    }\n";
const ONSTART_SRC = "    @Override\n    public void onStart() {\n        super.onStart();\n        Bridge b = getBridge();\n        if (stoppedAt > 0L && b != null) {\n            long away = Math.max(0L, SystemClock.elapsedRealtime() - stoppedAt);\n            stoppedAt = 0L;\n            b.triggerWindowJSEvent(\"aiaway\", \"{\\\"ms\\\":\" + away + \"}\");\n        }\n    }\n";
// b-3 (run-14 R1): availability() und prompt() samt Rückruf WÖRTLICH als zweite Kopie (erzeugt aus BIO_SRC, unabhängig davon geprüft). Vorher deckten nur die
// Bytecode-Pins PIN_AVAIL/PIN_APPMETH sie — und `./build-apk.sh --pins` leitet alle Pins in einem Zug neu ab (ERROR_CANCELED als "error", Wipe ohne wipeOnFail,
// LOCKOUT als "cancel", keine Activity als "cancel", Gesichtserkennung ohne Fingerabdruck-Pflicht bestanden die Selbstprüfung).
const AVAIL_SRC = "    private String availability() {\n        if (Build.VERSION.SDK_INT < 23) return \"noHardware\";\n        // Fingerabdrucksensor vorausgesetzt (Audit run-3 #2): der Keystore-Schlüssel gilt zwar für jede starke Biometrie, aber ein reines\n        // Gesichtserkennungs-Gerät darf den „Fingerabdruck“-Slot nicht anlegen\n        if (!getContext().getPackageManager().hasSystemFeature(PackageManager.FEATURE_FINGERPRINT)) return \"noHardware\";\n        switch (BiometricManager.from(getContext()).canAuthenticate(AUTH)) {\n            case BiometricManager.BIOMETRIC_SUCCESS: return \"ok\";\n            case BiometricManager.BIOMETRIC_ERROR_NO_HARDWARE: return \"noHardware\";\n            case BiometricManager.BIOMETRIC_ERROR_NONE_ENROLLED: return \"noneEnrolled\";\n            case BiometricManager.BIOMETRIC_ERROR_UNSUPPORTED: return \"noStrong\";\n            default: return \"unavailable\";\n        }\n    }\n";
const AUTH_SRC = "    private static final int AUTH = BiometricManager.Authenticators.BIOMETRIC_STRONG;\n";   // r2d-7: Wert der Konstante, wörtlich
const PROMPTFN_SRC = "    private void prompt(final PluginCall call, final Cipher c, final Work work, final boolean wipeOnFail) {\n        final FragmentActivity act = getActivity();\n        if (act == null) { if (wipeOnFail) wipe(); call.reject(\"error\"); return; }\n        act.runOnUiThread(() -> {\n            // v1.25 (Querfund Ausgaben-Tracker run-3 #2): androidx.biometric 1.1.0 kehrt in authenticate() STILL zurück, wenn der FragmentManager schon gestoppt\n            // ist (isStateSaved = mStateSaved || mStopped) — kein Rückruf, der Aufruf in JS bliebe für immer offen (Aktivieren/Entsperren hingen bis zum Neustart).\n            // Dieselbe Bedingung am selben Objekt, im selben Thread und Durchlauf vorher prüfen und ehrlich mit \"cancel\" antworten.\n            if (act.isFinishing() || act.getSupportFragmentManager().isStateSaved()) { if (wipeOnFail) wipe(); call.reject(\"cancel\"); return; }\n            try {\n                BiometricPrompt.PromptInfo.Builder pb = new BiometricPrompt.PromptInfo.Builder()\n                    .setTitle(call.getString(\"title\", \"Alien Pass\")).setNegativeButtonText(call.getString(\"negative\", \"Cancel\"))\n                    .setAllowedAuthenticators(AUTH).setConfirmationRequired(true);   // passive Biometrie (Gesicht) braucht einen bewussten Tipp; Fingerabdruck unberührt (Audit run-3 #2)\n                String sub = call.getString(\"subtitle\", \"\");\n                if (sub != null && !sub.isEmpty()) pb.setSubtitle(sub);\n                BiometricPrompt bp = new BiometricPrompt(act, ContextCompat.getMainExecutor(act), new BiometricPrompt.AuthenticationCallback() {\n                    @Override public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult r) {\n                        try {\n                            Cipher cc = r.getCryptoObject() != null ? r.getCryptoObject().getCipher() : null;\n                            if (cc == null) throw new IllegalStateException(\"nocrypto\");\n                            call.resolve(work.run(cc));\n                        } catch (javax.crypto.AEADBadTagException e) { call.reject(\"tampered\"); }   // Klartext-Feld (boot/keep) der Slot-Datei verändert: nie „vorübergehend“, kein automatisches Wipe (Audit run-8 #16)\n                        catch (Exception e) { if (wipeOnFail) wipe(); call.reject(\"error\"); }\n                    }\n                    @Override public void onAuthenticationError(int code, CharSequence msg) {\n                        if (wipeOnFail) wipe();\n                        boolean cancel = code == BiometricPrompt.ERROR_USER_CANCELED || code == BiometricPrompt.ERROR_NEGATIVE_BUTTON || code == BiometricPrompt.ERROR_CANCELED;\n                        boolean lockout = code == BiometricPrompt.ERROR_LOCKOUT || code == BiometricPrompt.ERROR_LOCKOUT_PERMANENT;\n                        call.reject(cancel ? \"cancel\" : lockout ? \"lockout\" : \"error\");\n                    }\n                    // onAuthenticationFailed: einzelner Fehlversuch — der Prompt bleibt offen, das System zählt und sperrt selbst\n                });\n                bp.authenticate(pb.build(), new BiometricPrompt.CryptoObject(c));\n            } catch (Exception e) { if (wipeOnFail) wipe(); call.reject(\"error\"); }\n        });\n    }\n";
{
  const bad = [], cnt = (t, re) => (t.match(re) || []).length, all = [jm, jc, jb, jwr], jmc = noComments(jm);
  // Zeichenketteninhalt weg (auf dem Text ohne Kommentare): dort zählt nur noch Code — `String a = "aad(cipher, ad);";` erfüllte sonst die Zählung (d-4)
  const noStr = (t) => t.replace(/"(?:[^"\\\n]|\\.)*"/g, '""'), jbs = noStr(jbc);
  // d-5: rohes CR (javac: Zeilenende, noComments nicht) und Reflection (javac faltet "clear" + "Flags" zur Konstante, kein Methodenverweis im Bytecode)
  if (all.some((t) => t.includes('\r'))) bad.push('rohes CR');
  if (all.some((t) => /\bget(Declared)?(Method|Field|Constructor)s?\s*\(|\bforName\s*\(|java\.lang\.(reflect|invoke)|MethodHandle/.test(t))) bad.push('Reflection');
  // d-3: genau die vier Java-Dateien unter src/main/java (rekursiv, ein Symlink zählt als Datei), keine weitere .java/.kt unter src/main
  const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(d + '/' + e.name) : [d + '/' + e.name]));
  const want = [MAIN, CLIP, BIO, WV].sort().join('\n');
  if (walk('android/app/src/main/java').sort().join('\n') !== want || walk('android/app/src/main').filter((f) => /\.(java|kts?)$/.test(f)).sort().join('\n') !== want) bad.push('Java-Dateien');
  // v1.25 (run-14 A11, wortgleich Alien Notes v1.15 F2): Quellen NUR die vier Pass-Dateien — in ALLEN Quellordnern von app (src/<beliebig>, nicht nur src/main),
  // in app/libs und im Modul capacitor-cordova-android-plugins (ohne dessen build/): kein weiteres .java/.kt/.jar/.aar/.so/.dex/.class/.aidl/C-Quelle, keine
  // Symlinks (Gradle folgt ihnen, walk sähe nur einen Namen). Eine Hilfsklasse unter src/release/java (baut AGP für assembleRelease mit) oder eine .so unter
  // src/main/jniLibs blieb vorher grün. build-apk.sh entfernt Capacitors Beispiel-Tests (src/test, src/androidTest) nach cap add. Gegenstück am Bytecode:
  // Klassenliste, Erlaubnislisten über alle Klassen und APK-Einträge in build-apk.sh.
  { const lauf = (d, aus = []) => (existsSync(d) ? readdirSync(d, { withFileTypes: true }).flatMap((e) => { const p = d + '/' + e.name;
        if (aus.includes(p)) return []; if (e.isSymbolicLink()) return [p + ' (Symlink)']; return e.isDirectory() ? lauf(p, aus) : [p]; }) : []);
    const code = /\.(java|kt|kts|jar|aar|so|dex|class|aidl|c|cc|cpp)$|\(Symlink\)$/, vier = [MAIN, CLIP, BIO, WV];
    const ist = [...lauf('android/app/src'), ...lauf('android/app/libs'), ...lauf('android/capacitor-cordova-android-plugins', ['android/capacitor-cordova-android-plugins/build'])].filter((f) => code.test(f));
    if (ist.sort().join('\n') !== [...vier].sort().join('\n')) bad.push('Quellen außerhalb der vier Java-Dateien: ' + (ist.filter((f) => !vier.includes(f)).slice(0, 3).join(', ') || 'eine fehlt')); }
  // d-3: Plugins nur über die zwei registerPlugin in onCreate (ONCREATE_SRC) — kein registerPluginInstance/registerPlugins/addPlugin*, keine dritte Plugin-Klasse
  if (cnt(jm, /registerPlugin\w*\s*\(/g) !== 2 || [jc, jb, jwr].some((t) => /registerPlugin\w*\s*\(/.test(t)) || all.some((t) => /addPlugin|NativePlugin|PluginHandle/.test(t))) bad.push('Plugin-Registrierung');
  if ([jc, jb].some((t) => cnt(t, /@CapacitorPlugin\b/g) !== 1 || cnt(t, /\bextends\s+Plugin\b/g) !== 1) || /@CapacitorPlugin\b|\bextends\s+Plugin\b/.test(jm + jwr)) bad.push('Plugin-Klassen');
  // d-6: Plugin-Name und Klassenkopf wörtlich (app.js sucht CAP.Plugins.SecureClip/Biometric), @PluginMethod genau an write/clear bzw. den sechs Biometric-Methoden
  // (seit v1.25 mit forget, run-14 Gruppe D)
  if (!jc.includes(CLIPHEAD_SRC) || !jb.includes(BIOHEAD_SRC)) bad.push('Plugin-Name');
  const pm = (t, names) => [t, noComments(t)].every((x) => cnt(x, /@PluginMethod\b/g) === names.length) && names.every((n) => t.includes('    @PluginMethod\n    public void ' + n + '(PluginCall call) {'));
  if (!pm(jc, ['write', 'clear']) || !pm(jb, ['available', 'status', 'disable', 'forget', 'enroll', 'unlock']) || /@PluginMethod\b/.test(jm + jwr)) bad.push('@PluginMethod');
  // d-1: Autofill-Hebel getSystemService und onNewIntent wörtlich, je genau eine Methode; d-2: setImportantForAutofill( genau einmal (eine Rücknahme in
  // onResume blieb sonst grün), genau fünf @Override (getSystemService, onNewIntent, onCreate und seit v1.25 onStop/onStart der Wegzeit)
  if (!jm.includes(GETSYS_SRC) || [jm, jmc].some((t) => cnt(t, /\bgetSystemService\s*\(\s*String\b/g) !== 1)) bad.push('getSystemService');
  if (!jm.includes(NEWINTENT_SRC) || [jm, jmc].some((t) => cnt(t, /\bvoid\s+onNewIntent\s*\(/g) !== 1)) bad.push('onNewIntent');
  if ([jm, jmc].some((t) => cnt(t, /setImportantForAutofill\s*\(/g) !== 1 || cnt(t, /@Override\b/g) !== 5)) bad.push('Autofill/Override');
  // d-4: Neustart-Regel — bootTag, sameBoot und aad wörtlich, je genau eine Methode; die Code-Zählungen zusätzlich ohne Zeichenketteninhalt
  if (!jb.includes(BOOTTAG_SRC) || !jb.includes(SAMEBOOT_SRC) || !jb.includes(AAD_SRC)
      || [jb, jbc].some((t) => cnt(t, /\bString\s+bootTag\s*\(/g) !== 1 || cnt(t, /\bboolean\s+sameBoot\s*\(/g) !== 1 || cnt(t, /\bvoid\s+aad\s*\(/g) !== 1)) bad.push('Neustart-Regel');
  if (cnt(jbs, /\baad\(cipher, ad\);/g) !== 2 || cnt(jbs, /!keep && !sameBoot\(/g) !== 2 || cnt(jbs, /\bsameBoot\(/g) !== 3 || cnt(jbs, /\bbootTag\(\)/g) !== 3
      || cnt(jbs, /optBoolean\("", false\)/g) !== 2 || cnt(jbs, /\bboot \+ ""/g) !== 2 || !jbs.includes('c.updateAAD(boot.getBytes(') || !jbs.includes('Settings.Global.BOOT_COUNT')
      || !['setUserAuthenticationRequired(true)', 'setInvalidatedByBiometricEnrollment(true)', 'setConfirmationRequired(true)', 'FEATURE_FINGERPRINT', 'canaryState()'].every((s) => jbs.includes(s))
      || cnt(jbs, /\bBIOMETRIC_STRONG\b/g) !== 1)   // r2d-7: als ganzes Wort (die Teilzeichenkette erfüllte schon AUTH_BIOMETRIC_STRONG aus createKey)
    bad.push('Neustart-Regel/AAD ohne Zeichenketten');
  // r2d-1 (Runde 2): status/enroll/unlock wörtlich und je genau einmal — roh als void-Methode (eine Kopie im Kommentar über einer geänderten Methode zählte
  // sonst mit) und ohne Kommentare/Zeichenketten jeder Name genau einmal (keine Überladung, kein zweiter Aufrufweg)
  if (!jb.includes(STATUS_SRC) || !jb.includes(ENROLL_SRC) || !jb.includes(UNLOCK_SRC)
      || ['status', 'enroll', 'unlock'].some((n) => cnt(jb, new RegExp('\\bvoid\\s+' + n + '\\s*\\(', 'g')) !== 1 || cnt(jbs, new RegExp('\\b' + n + '\\s*\\(', 'g')) !== 1))
    bad.push('Neustart-/Kanarien-Auswertung (status/enroll/unlock)');
  // nb-1: canaryState wörtlich und genau einmal — roh UND ohne Kommentare genau eine `String canaryState(` (eine Kopie im Kommentar über einer geänderten Methode
  // zählte sonst mit), ohne Kommentare/Zeichenketten `canaryState(` genau 8× (seit v1.25: die Methode + drei Aufrufe in status, zwei in enroll, zwei in unlock —
  // keine Überladung, kein zweiter Weg); wipe/wipeAll/deleteKey (verwerfen Slot und Kanarie) wörtlich, je genau eine Methode
  if (!jb.includes(CANARY_SRC) || [jb, jbc].some((t) => cnt(t, /\bString\s+canaryState\s*\(/g) !== 1) || cnt(jbs, /\bcanaryState\s*\(/g) !== 8)
    bad.push('Kanarie (canaryState)');
  if (!jb.includes(WIPE_SRC) || !jb.includes(WIPEALL_SRC) || !jb.includes(DELKEY_SRC)
      || ['wipe', 'wipeAll', 'deleteKey'].some((n) => [jb, jbc].some((t) => cnt(t, new RegExp('\\bvoid\\s+' + n + '\\s*\\(', 'g')) !== 1)))
    bad.push('Slot/Kanarie verwerfen (wipe/wipeAll/deleteKey)');
  // ── v1.25 (run-14 Gruppe D, Fix run-14/fix-bio): Querfunde Tracker run-3 #2/#3/#5, Privat-Projekt run-2 #4/#5/#6, Kanarien-Merker ──
  // Merker: genau ein Weg zur Kanarie (newCanary legt an UND setzt den Merker; createKey(CANARY) genau einmal), der Alias CANARY genau an fünf Stellen (Feld,
  // getKey in canaryState, createKey/deleteKey in newCanary, deleteKey in wipeAll) — ein zusätzliches deleteKey(CANARY), etwa in disable, fiele auf. Der Merker
  // wird an genau zwei Stellen gelöscht (wipeAll, newCanary) und in newCanary ZUERST (natives Review run-14 B2), siehe die Prüfung „Review B1–B3“ unten
  if (!jb.includes(CANFLAG_SRC) || ['File\\s+canaryFlag', 'void\\s+flagCanary', 'void\\s+newCanary'].some((n) => [jb, jbc].some((t) => cnt(t, new RegExp('\\b' + n + '\\s*\\(', 'g')) !== 1))
      || cnt(jbs, /\bcanaryFlag\(\)/g) !== 6 || cnt(jbs, /\bflagCanary\(\);/g) !== 2 || cnt(jbs, /\bnewCanary\(\);/g) !== 2 || cnt(jbs, /\bcreateKey\(CANARY\)/g) !== 1
      || cnt(jbs, /\bCANARY\b/g) !== 5 || cnt(jbc, /"alien-pass-bio-canary\.flag"/g) !== 1 || cnt(jbs, /new FileOutputStream\(canaryFlag\(\)\)/g) !== 1 || cnt(jbs, /canaryFlag\(\)\.delete\(\)/g) !== 2
      || !jbc.includes('if (k == null) return canaryFlag().exists() ? "invalidated" : "missing";'))
    bad.push('Kanarien-Merker');
  // Privat-Projekt #5: Deaktivieren behält die Kanarie, nur forget (vollständiger Neuanfang) verwirft sie; bewusstes Aktivieren lehnt bei ungültiger Kanarie einmal ab.
  // Privat-Projekt #6: Slot-Datei ohne Schlüssel und ohne Kanarie = vom System gelöscht → invalidated (status UND unlock). Tracker #3: unlock() löscht bei einem
  // vorübergehenden Fehler nicht mehr (kein `catch (Exception e) { wipe(); call.reject("error")`).
  if (!jb.includes(DISABLE_SRC) || !jb.includes(FORGET_SRC) || cnt(jbs, /\bdisable\s*\(/g) !== 1 || cnt(jbs, /\bforget\s*\(/g) !== 1 || cnt(jbs, /\bwipeAll\(\);/g) !== 8
      || !jbc.includes('} else if ("invalidated".equals(canaryState())) {\n') || cnt(jbc, /"missing"\.equals\(canaryState\(\)\)\) \{ wipeAll\(\);/g) !== 2
      || cnt(jbc, /catch \(Exception e\) \{ wipe\(\); call\.reject\("error"\)/g) !== 0)
    bad.push('Deaktivieren/Kanarie/unlock-Fehler (Privat-Projekt #5/#6, Tracker #3)');
  // Natives Review run-14 (B1–B3): B1 eine gescheiterte automatische Neu-Einrichtung (rearm) verwirft nur den Slot, nie Kanarie und Merker; B2 newCanary löscht
  // den alten Merker VOR der alten Kanarie; B3 nur die eigene Meldung "nokey" (genau ein throw, in cipherFor) führt in den Kanarien-Zweig, jede andere
  // IllegalStateException (Keystore/GateKeeper kurz weg) gilt als vorübergehend: status() → unavailable, unlock() → error, beide ohne zu löschen
  { const cf0 = jbc.indexOf('private Cipher cipherFor('), cf1 = jbc.indexOf('\n    }\n', cf0), th = jbc.indexOf('throw new IllegalStateException("nokey");');
    const gSt = /catch \(IllegalStateException e\) \{\s*if \(!"nokey"\.equals\(e\.getMessage\(\)\)\) \{ o\.put\("enabled", false\); o\.put\("reason", "unavailable"\); call\.resolve\(o\); return; \}/g;
    const gUl = /catch \(IllegalStateException e\) \{\s*if \(!"nokey"\.equals\(e\.getMessage\(\)\)\) \{ call\.reject\("error"\); return; \}/g;
    if (cnt(jbc, /catch \(Exception e\) \{ if \(rearm\) wipe\(\); else wipeAll\(\); call\.reject\("error"\); return; \}/g) !== 1 || cnt(jbc, /catch \(Exception e\) \{ wipeAll\(\); call\.reject\("error"\)/g) !== 0
        || !jbc.includes('private void newCanary() throws Exception { canaryFlag().delete(); deleteKey(CANARY); createKey(CANARY); flagCanary(); }')
        || cnt(jbc, /"nokey"/g) !== 3 || cnt(jbc, /throw new IllegalStateException\("nokey"\);/g) !== 1 || !(cf0 > 0 && cf0 < th && th < cf1)
        || cnt(jbc, /catch \(IllegalStateException e\)/g) !== 2 || cnt(jbc, gSt) !== 1 || cnt(jbc, gUl) !== 1)
      bad.push('Review B1–B3 (rearm behält Kanarie, Merker zuerst, nur nokey)'); }
  // Privat-Projekt #4: Boot-Kennung zuerst aus boot_id, BOOT_COUNT nur ersatzweise — beide genau einmal, in dieser Reihenfolge innerhalb von bootTag()
  { const t0 = jbc.indexOf('private String bootTag() {'), t1 = jbc.indexOf('private boolean sameBoot('), bi = jbc.indexOf('"/proc/sys/kernel/random/boot_id"'), bc = jbc.indexOf('Settings.Global.BOOT_COUNT');
    if (!(t0 > 0 && t0 < bi && bi < bc && bc < t1) || cnt(jbc, /boot_id/g) !== 1 || cnt(jbc, /BOOT_COUNT/g) !== 1) bad.push('Boot-Kennung (boot_id vor BOOT_COUNT)'); }
  // Tracker #2: Riegel isStateSaved VOR authenticate, genau einmal, im Rumpf von runOnUiThread (androidx.biometric 1.1.0 kehrt sonst still zurück)
  { const g = jbc.indexOf('if (act.isFinishing() || act.getSupportFragmentManager().isStateSaved()) { if (wipeOnFail) wipe(); call.reject("cancel"); return; }');
    if (!jb.includes(RIEGEL_SRC) || cnt(jbc, /isStateSaved\s*\(/g) !== 1 || cnt(jbc, /isFinishing\s*\(/g) !== 1 || !(g > jbc.indexOf('act.runOnUiThread(() -> {') && g < jbc.indexOf('bp.authenticate(')))
      bad.push('Riegel vor authenticate (isStateSaved)'); }
  // Tracker #5: uhrfeste Wegzeit — Stempel in onStop VOR super, Meldung in onStart NACH super, genau ein Fensterereignis (nur eine Zahl), kein anderer Weg in
  // die WebView (triggerJSEvent/evaluateJavascript/eval/loadUrl) in KEINER Java-Datei
  { const js = /triggerWindowJSEvent|triggerJSEvent|triggerDocumentJSEvent|evaluateJavascript|\.eval\s*\(|loadUrl/g;
    if (!jm.includes(STOPPED_SRC) || !jm.includes(ONSTOP_SRC) || !jm.includes(ONSTART_SRC) || ['onStop', 'onStart'].some((n) => [jm, jmc].some((t) => cnt(t, new RegExp('\\bvoid\\s+' + n + '\\s*\\(', 'g')) !== 1))
        || cnt(jmc, /SystemClock\.elapsedRealtime\(\)/g) !== 2 || cnt(jmc, /triggerWindowJSEvent\("aiaway"/g) !== 1 || cnt(jmc, /\bstoppedAt\b/g) !== 5 || cnt(jmc, js) !== 1
        || [jbc, jcc, noComments(jwr)].some((t) => cnt(t, js) !== 0))
      bad.push('Wegzeit (onStop/onStart, aiaway)'); }
  // b-3: je genau eine Methode bzw. ein Rückruf (roh UND ohne Kommentare), Aufrufe ohne Zeichenketten gezählt (availability: Definition, available, enroll;
  // prompt: Definition, enroll, unlock), wipeOnFail genau sechsmal (Parameter + fünf Zweige), Fingerabdruck-Pflicht genau einmal
  if (!jb.includes(AVAIL_SRC) || !jb.includes(PROMPTFN_SRC)
      || [jb, jbc].some((t) => cnt(t, /\bString\s+availability\s*\(/g) !== 1 || cnt(t, /\bvoid\s+prompt\s*\(/g) !== 1 || cnt(t, /\bonAuthenticationSucceeded\s*\(/g) !== 1
        || cnt(t, /\bonAuthenticationError\s*\(/g) !== 1 || cnt(t, /AuthenticationCallback\b/g) !== 1 || cnt(t, /\.authenticate\s*\(/g) !== 1)
      || cnt(jbs, /\bavailability\s*\(/g) !== 3 || cnt(jbs, /\bprompt\s*\(/g) !== 3 || cnt(jbs, /\bwipeOnFail\b/g) !== 6 || cnt(jbc, /FEATURE_FINGERPRINT/g) !== 1)
    bad.push('Rückruf prompt()/availability() (run-14 b-3)');
  // r2d-7 (run-14 Runde 2): der WERT von AUTH steuert canAuthenticate(AUTH) in availability() und setAllowedAuthenticators(AUTH) in prompt(); die Zweitkopien
  // oben enthalten nur den Namen. AUTH_SRC wörtlich, AUTH ohne Kommentare/Zeichenketten genau 3× (Definition + die zwei Stellen) — „| BIOMETRIC_WEAK“,
  // „| DEVICE_CREDENTIAL“ oder „BIOMETRIC_WEAK; // BIOMETRIC_STRONG“ bestanden vorher (Probe run-14 r2d/b3, Fix run-14/fix-r2-build/b3)
  if (!jb.includes(AUTH_SRC) || cnt(jbs, /\bAUTH\b/g) !== 3) bad.push('AUTH-Wert (run-14 r2d-7)');
  if (bad.length) { console.error('FEHLER: Java-Härtung unvollständig (' + bad.join(', ') + ') — Build abgebrochen!'); process.exit(1); }
}

// Tastatur-Bitte (v1.22, wortgleich Alien Notes 1.13): Reihenfolge und Form gepinnt — das ODER muss NACH super stehen (vorher gesetzt überschriebe Chromium es), darf nicht zur
// Zuweisung werden (löschte die Optionen des Feldes) und nicht auskommentiert sein; das Layout muss die eigene Klasse unter der ID webview tragen.
// Dazu Wächter gegen ein Capacitor-Update: ändert sich Layout-Name, ID, setContentView oder die Signatur, fiele die Bitte sonst STILL weg.
{
  const jw = readFileSync(WV, 'utf8'), lw = readFileSync(LAYOUT, 'utf8');
  const CAP_SRC = 'node_modules/@capacitor/android/capacitor/src/main';
  const capRead = (f) => { try { return readFileSync(CAP_SRC + '/' + f, 'utf8'); } catch (_) { return ''; } };
  const capLayout = capRead('res/layout/bridge_layout_main.xml'), capAct = capRead('java/com/getcapacitor/BridgeActivity.java');
  const capBridge = capRead('java/com/getcapacitor/Bridge.java'), capWv = capRead('java/com/getcapacitor/CapacitorWebView.java');
  const iSuper = jw.indexOf('InputConnection ic = super.onCreateInputConnection(outAttrs);'), iOr = jw.indexOf('outAttrs.imeOptions |= EditorInfo.IME_FLAG_NO_PERSONALIZED_LEARNING;');
  const bad = [];
  if (!jw.includes('public class NoLearnWebView extends CapacitorWebView {')) bad.push('Klasse');
  if (!jw.includes('public NoLearnWebView(Context context, AttributeSet attrs) {\n        super(context, attrs);')) bad.push('Konstruktor');
  if (iSuper < 0 || iOr < 0 || iOr < iSuper) bad.push('ODER nicht nach super');
  if (!/outAttrs\.imeOptions \|= EditorInfo\.IME_FLAG_NO_PERSONALIZED_LEARNING;\n        return ic;/.test(jw)) bad.push('return ic');
  // ganzer Methodenrumpf wörtlich (Release-Audit v1.13 b: eine Bedingung vor dem ODER kam sonst durch) und genau eine solche Methode
  if (!jw.includes('    @Override\n    public InputConnection onCreateInputConnection(EditorInfo outAttrs) {\n        InputConnection ic = super.onCreateInputConnection(outAttrs);\n        outAttrs.imeOptions |= EditorInfo.IME_FLAG_NO_PERSONALIZED_LEARNING;\n        return ic;\n    }\n')
      || (jw.match(/onCreateInputConnection\(/g) || []).length !== 2 || /\b(if|else|switch|try|for|while|return null)\b/.test(jw.replace(/\/\/[^\n]*/g, ''))) bad.push('Methodenrumpf');
  if (/imeOptions\s*=[^=]/.test(jw) || /\/\*/.test(jw) || /\/\/[^\n]*(imeOptions|onCreateInputConnection|return ic)/.test(jw)) bad.push('Zuweisung oder auskommentiert');
  if ((jw.match(/imeOptions/g) || []).length !== 1) bad.push('imeOptions mehrfach');
  const lwCode = lw.replace(/<!--[\s\S]*?-->/g, '');   // nur Markup außerhalb von Kommentaren zählt
  if (!lwCode.includes('<org.alieninvestor.pass.NoLearnWebView\n        android:id="@+id/webview"') || /CapacitorWebView/.test(lwCode) || (lwCode.match(/[\w-]+:id\s*=/g) || []).length !== 1 || (lwCode.match(/<[A-Za-z]/g) || []).length !== 2) bad.push('Layout');
  if (!capLayout.includes('<com.getcapacitor.CapacitorWebView\n        android:id="@+id/webview"')) bad.push('Capacitor: Bibliotheks-Layout geändert');
  if (!capAct.includes('setContentView(R.layout.bridge_layout_main);')) bad.push('Capacitor: setContentView geändert');
  if (!capBridge.includes('findViewById(R.id.webview)') || !capBridge.includes('webView instanceof CapacitorWebView')) bad.push('Capacitor: Bridge sucht die WebView anders');
  if (!capWv.includes('public InputConnection onCreateInputConnection(EditorInfo outAttrs) {') || !capWv.includes('public CapacitorWebView(Context context, AttributeSet attrs) {')) bad.push('Capacitor: CapacitorWebView geändert');
  // captureInput: CapacitorWebView gäbe eine leere BaseInputConnection (TYPE_NULL) zurück und reichte Tastaturtext per evaluateJavascript weiter — nie setzen.
  // Geprüft wird die von `cap sync` ERZEUGTE Konfiguration im Asset (die CLI liest .ts/.js VOR .json; Release-Audit v1.13 b2), dazu keine .ts/.js-Konfiguration.
  // Seit v1.23 Runde 2 (run-13 r2d-2) GENAUE Schlüsselmenge statt nur captureInput: android.webContentsDebuggingEnabled (chrome://inspect über adb, ganzer
  // Tresor lesbar) und loggingBehavior "production" (Capacitor schreibt die Daten jedes Plugin-Aufrufs nach logcat, auch das Geheimnis aus enroll) liefen sonst
  // durch; ebenso server.url, plugins, useLegacyBridge … (Capacitor 6.2.2 CapConfig). Erlaubt: appId/appName/webDir/android.allowMixedContent=false wie heute,
  // dazu nur loggingBehavior bzw. android.loggingBehavior = "none" und android.webContentsDebuggingEnabled = false (Release-Default: beide aus, weil nicht
  // debuggable). Wortgleich an der fertigen APK in build-apk.sh (jq).
  { let cfg = null; try { cfg = JSON.parse(readFileSync('android/app/src/main/assets/capacitor.config.json', 'utf8')); } catch (_) { cfg = null; }
    const obj = (o) => !!o && typeof o === 'object' && !Array.isArray(o), nur = (o, ks) => Object.keys(o).every((k) => ks.includes(k));
    const cfgOk = obj(cfg) && obj(cfg.android) && nur(cfg, ['appId', 'appName', 'webDir', 'android', 'loggingBehavior'])
      && nur(cfg.android, ['allowMixedContent', 'webContentsDebuggingEnabled', 'loggingBehavior']) && cfg.appId === 'org.alieninvestor.pass' && cfg.webDir === 'www'
      && typeof cfg.appName === 'string' && cfg.appName !== '' && cfg.android.allowMixedContent === false
      && (!('webContentsDebuggingEnabled' in cfg.android) || cfg.android.webContentsDebuggingEnabled === false)
      && [cfg, cfg.android].every((o) => !('loggingBehavior' in o) || o.loggingBehavior === 'none');
    if (!cfgOk || (cfg.android && 'captureInput' in cfg.android) || 'captureInput' in cfg || existsSync('capacitor.config.ts') || existsSync('capacitor.config.js')) bad.push('Konfiguration: captureInput/Schlüsselmenge'); }
  // Java ohne Kommentare und ohne Unicode-Escapes (javac löst \uXXXX VOR dem Parsen auf — ein \u000a beendete sonst einen Kommentar), genau eine Klasse;
  // seit v1.23 auch \uu…XXXX (JLS 3.3, wie Notes 1.14; run-13 B7 — vorher nur mit einem u)
  { const code = jw.replace(/\/\/[^\n]*/g, '');
    if (/\\u+[0-9a-fA-F]{4}/.test(jw) || (code.match(/\bclass\b/g) || []).length !== 1 || !code.includes('public class NoLearnWebView extends CapacitorWebView {')
        || !code.includes('outAttrs.imeOptions |= EditorInfo.IME_FLAG_NO_PERSONALIZED_LEARNING;') || /\bEditorInfo\s+[A-Za-z_]\w*\s*[=;]|\bint\s+EditorInfo\b/.test(code)) bad.push('Java-Form'); }
  if (bad.length) { console.error('FEHLER: Tastatur-Bitte unvollständig (' + bad.join(', ') + ') — Build abgebrochen!'); process.exit(1); }
  console.log('Tastatur-Bitte (NoLearnWebView + Layout) geprüft.');
}

// 7) @capacitor/share ohne exportierten Receiver und ohne Rückruf (v1.24, Querfund Alien Fitness v2.9 Audit run-2 A1, 08.11.2026; in Pass an der
//    ausgelieferten v1.23-APK gemessen): load() registriert beim App-Start einen EXPORTIERTEN Broadcast-Receiver (Aktion
//    android.intent.extra.CHOSEN_COMPONENT, onReceive ohne Fehlerbehandlung) — jede andere App auf dem Gerät hätte Alien Pass damit abstürzen lassen
//    können (laut Android-Quelltext, am Gerät nicht ausgelöst); der Rückruf (implizite, veränderbare PendingIntent im Teilen-Dialog) konnte außerdem
//    anderen Apps das gewählte Teilen-Ziel verraten. app.js liest das Ergebnis (activityType) nie (Backup und Aegis-QR teilen nur). Darum fliegen Receiver
//    und Rückruf raus: der Teilen-Dialog startet ohne IntentSender, Share.share() hängt weiter am Activity-Ergebnis, handleOnDestroy prüft
//    broadcastReceiver != null. Upstream bis 8.0.3 weiter exportiert (8.0.3 prüft im Receiver nur eine Nonce, der Absturzweg bleibt).
//    Exakter Textersatz in node_modules (Gradle baut das Plugin direkt von dort, im Abbild frisch aus npm ci); passen Version oder Text nicht, bricht der
//    Build ab statt still ungepatcht zu bauen. Idempotent. Ersatztexte wortgleich Alien Fitness `apk/patch-hardening.mjs` (nur die Marke unterscheidet sich).
//    Beweis am Bytecode der FERTIGEN APK: `share_ok` in build-apk.sh.
{
  const SHARE_DIR = 'node_modules/@capacitor/share';
  const SHARE_SRC = `${SHARE_DIR}/android/src/main/java/com/capacitorjs/plugins/share/SharePlugin.java`;
  const SHARE_MARK = '// alien-pass: Receiver und Rueckruf entfernt (patch-hardening.mjs, Querfund Alien Fitness v2.9 A1)';
  const shareVer = JSON.parse(readFileSync(`${SHARE_DIR}/package.json`, 'utf8')).version;
  if (shareVer !== '6.0.4') {
    console.error(`FEHLER: @capacitor/share ist ${shareVer}, der Patch kennt nur 6.0.4 — erst Review (Skill app-release, Schritt 0)!`);
    process.exit(1);
  }
  let sp = readFileSync(SHARE_SRC, 'utf8');
  if (!sp.includes(SHARE_MARK)) {
    const LOAD_OLD = `    @Override
    public void load() {
        broadcastReceiver =
            new BroadcastReceiver() {
                @Override
                public void onReceive(Context context, Intent intent) {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                        chosenComponent = intent.getParcelableExtra(Intent.EXTRA_CHOSEN_COMPONENT, ComponentName.class);
                    } else {
                        chosenComponent = getParcelableExtraLegacy(intent, Intent.EXTRA_CHOSEN_COMPONENT);
                    }
                }
            };
        ContextCompat.registerReceiver(
            getContext(),
            broadcastReceiver,
            new IntentFilter(Intent.EXTRA_CHOSEN_COMPONENT),
            ContextCompat.RECEIVER_EXPORTED
        );
    }
`;
    const LOAD_NEW = `    ${SHARE_MARK}
    @Override
    public void load() {}
`;
    const PI_OLD = `            int flags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                flags = flags | PendingIntent.FLAG_MUTABLE;
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                flags = flags | PendingIntent.FLAG_ALLOW_UNSAFE_IMPLICIT_INTENT;
            }

            // requestCode parameter is not used. Providing 0
            PendingIntent pi = PendingIntent.getBroadcast(getContext(), 0, new Intent(Intent.EXTRA_CHOSEN_COMPONENT), flags);
            Intent chooser = Intent.createChooser(intent, dialogTitle, pi.getIntentSender());
`;
    const PI_NEW = `            Intent chooser = Intent.createChooser(intent, dialogTitle);
`;
    if (sp.split(LOAD_OLD).length !== 2 || sp.split(PI_OLD).length !== 2) {
      console.error(`FEHLER: ${SHARE_SRC} passt nicht zum erwarteten 6.0.4-Text — Patch nicht anwendbar, Build abgebrochen!`);
      process.exit(1);
    }
    sp = sp.replace(LOAD_OLD, LOAD_NEW).replace(PI_OLD, PI_NEW);
    writeFileSync(SHARE_SRC, sp);
    console.log('Share-Plugin gepatcht (kein exportierter Receiver, kein Rückruf).');
  } else console.log('Share-Plugin bereits gepatcht.');
  // Immer prüfen, auch auf dem „bereits gepatcht“-Weg (eine Marke allein beweist nichts). \b: unregisterReceiver (Aufräumen, mit Null-Prüfung) bleibt erlaubt.
  sp = readFileSync(SHARE_SRC, 'utf8');
  // seit den Diff-Reviews (08.11.2026): jede PendingIntent-Fabrik, createPendingResult, ChooserAction, ResultReceiver, CHOOSER_-Extras, die
  // CHOSEN_COMPONENT-Zeichenkette in jeder Form und Reflection ebenfalls verboten. Vorprüfung am Text — der Beweis ist share_ok am Bytecode (build-apk.sh).
  if (/\bregisterReceiver|RECEIVER_EXPORTED|PendingIntent\.[A-Za-z]+\(|getIntentSender|createPendingResult|ChooserAction|ResultReceiver|\.getMethod\(|Class\.forName|CHOSEN_COMPONENT|CHOOSER_|getDeclared(Method|Constructor|Field)|getConstructor|java\.lang\.(reflect|invoke)|MethodHandle|\\u+[0-9a-fA-F]{4}/.test(sp)
      || (sp.match(/Intent\.createChooser\(/g) || []).length !== 1 || !sp.includes('            Intent chooser = Intent.createChooser(intent, dialogTitle);\n')
      || (sp.match(/public void load\(\)/g) || []).length !== 1 || !sp.includes('    @Override\n    public void load() {}\n')) {
    console.error('FEHLER: Share-Plugin enthält nach dem Patch noch Receiver/Rückruf (oder abweichende Form) — Build abgebrochen!');
    process.exit(1);
  }
}
