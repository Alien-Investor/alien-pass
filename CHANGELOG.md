# Changelog — Alien Pass

## v1.25 — 2026-12-15

Wartungs- und Härtungs-Release mit Korrekturen aus den internen Prüfungen der Schwester-Apps (Ausgaben-Tracker, Sachwert-Tresor,
Alien Notes), jeweils erst an Alien Pass gemessen, und aus einem internen Release-Audit dieser Version in mehreren Runden. Keine Änderung an der
Verschlüsselung oder am Dateiformat; weiterhin keine Internet-Berechtigung (nur Fingerabdruck).
- **Android — Fingerabdruck nach dem Update:** Hast du den Fingerabdruck ohne den Haken bei „Auch nach einem Neustart des Handys mit Fingerabdruck
  entsperren“ eingerichtet, meldet die App nach dem Update einmal „Nach dem Neustart einmal die Passphrase eingeben — danach gilt der Fingerabdruck
  wieder.“, auch ohne echten Neustart. Nach der Passphrase richtet sie den Fingerabdruck wie nach jedem Neustart selbst neu ein, du bestätigst einmal
  mit dem Finger. Grund: Die App erkennt einen Neustart jetzt an der Boot-Kennung des Systems statt am Boot-Zähler von Android, den man per
  USB-Debugging zurückstellen konnte. Einrichtungen mit Haken laufen ohne Meldung weiter.
- **Android — Fingerabdruck, Abläufe:** Ging die App beim Aktivieren während der Prüfung in den Hintergrund (Home), hing der Vorgang bis zum nächsten
  Start der App, Aktivieren und Passphrase-Wechsel blieben gesperrt; beim Entsperren konnte derselbe Moment den Knopf lahmlegen. Jetzt bricht der Vorgang
  ab, beim Aktivieren mit einer Meldung. Unterbrach Home oder der Ein/Aus-Knopf die automatische Neu-Einrichtung nach einem Neustart, schaltete die App den Fingerabdruck
  ganz ab; jetzt bleibt er eingerichtet, und das nächste Entsperren per Passphrase bietet die Neu-Einrichtung wieder an („Abbrechen“ im Dialog schaltet wie
  bisher ab). Meldete Android den Fingerabdruck gerade als nicht verfügbar, zeigten die Einstellungen „aus“, obwohl er weiter entsperrte, und Deaktivieren
  ging nicht; jetzt zeigt die Karte ihn als aktiv, Deaktivieren wirkt. Sperren und erneutes Entsperren während einer offenen Neu-Einrichtung konnte
  einen zweiten Fingerabdruck-Dialog öffnen; jetzt läuft immer nur einer.
- **Android — neu registrierte Finger:** Deaktivieren löscht jetzt nur die Einrichtung, nicht mehr den Prüfschlüssel, an dem die App einen neu
  registrierten Finger erkennt. Kam seither in Android ein Finger dazu, zeigt die App die Warnung am nächsten Sperrbildschirm oder, war sie bis dahin
  nicht gesperrt, beim nächsten Aktivieren: Das lehnt dann einmal ab („Fingerabdruck NICHT aktiviert: …“), ein zweiter Versuch aktiviert. „Tresor auf diesem Gerät löschen“ löscht auch den Prüfschlüssel, ein neuer Tresor beginnt frisch.
  Entfernt man die Displaysperre, löscht Android die Schlüssel der App; bisher meldete die App danach nur „zurückgesetzt“, jetzt warnt sie wie bei einem
  neuen Finger, samt Warnkarte. Kam die Antwort des Systems beim Start erst nach der Passphrase an, ging die Warnung vor einem neuen Finger verloren;
  jetzt erscheint sie auch dann.
- **Android — Fehler und späte Antworten:** Ein vorübergehender Fehler im Schlüsselspeicher von Android beim Entsperren per Fingerabdruck löschte die
  Einrichtung; jetzt bleibt sie, und ein späterer Versuch kann wieder gelingen. Traf eine verspätete Antwort des Fingerabdrucks ein, während die
  Passphrase geprüft wurde, konnte sie eine richtige Passphrase still verwerfen: Der Sperrbildschirm blieb ohne Meldung stehen. Jetzt öffnet der Tresor.
- **Automatische Sperre:** Die Android-App misst die Zeit im Hintergrund jetzt mit einer Uhr des Systems, die im Tiefschlaf weiterläuft und sich nicht
  verstellen lässt. Wer die Uhr zurückstellt, auch nur teilweise bei schlafendem Gerät, hält die App nicht mehr offen; Hintergrund- und
  Inaktivitäts-Sperre greifen nach der echten Wegzeit. Auch am Desktop sperrt die App, wenn die Uhr während der Abwesenheit hinter den Zeitpunkt des
  Verlassens zurückgestellt wurde. Warst du weg, während die App nach Passphrase oder Fingerabdruck noch entschlüsselte (App im Hintergrund, Bildschirm
  aus), und länger als die Hintergrund-Sperre, höchstens 60 Sekunden, sperrt sie danach gleich wieder mit „Automatisch gesperrt“, statt den Tresor oder
  die Aegis-Hürde zu öffnen. Bei „Sperren im Hintergrund: sofort“ genügt jede Abwesenheit.
- **Fehlversuchs-Bremse:** Die App zählt einen Versuch mit Passphrase oder Aegis-Code jetzt schon vor der Prüfung und speichert ihn; das Ergebnis
  berichtigt den Zähler danach. Bei der Passphrase geht so ein Fehlversuch seltener verloren, wenn die App mitten in der Prüfung beendet wird.
  Gab es Fehlversuche bei weit vorgestellter Uhr und wurde sie danach zurückgestellt, verlangte die App absurde Wartezeiten, etwa ein Jahr; jetzt kappt sie auf höchstens 30 Sekunden und
  speichert die gekappte Zeit. Ein leeres Passphrase-Feld zählt nicht mehr als Fehlversuch (bisher brachte dreimal Enter die Wartezeit), die App meldet
  „Bitte die Passphrase eingeben.“ Dieselbe Meldung kommt jetzt auch beim Passphrase-Wechsel, beim Import eines Backups und beim Aktivieren von
  Fingerabdruck (Android) und PIN (Desktop), statt „falsch“.
- **Rückfragen:** Ein Tipp auf OK zählt erst 0,4 Sekunden nach dem Öffnen der Rückfrage. Bisher lag OK an manchen Rollstellen genau dort, wo eben noch
  „Endgültig löschen“ oder „Tresor auf diesem Gerät löschen“ stand, und ein Doppeltipp löschte ohne echte Rückfrage. „Abbrechen“ und Escape wirken
  sofort. Enter im Eingabefeld einer Rückfrage wartet ebenso, die Wiederholung einer gehaltenen Taste bestätigt nie.
- **Beschädigte Tresordatei:** Stimmte der Schlüssel, fehlte im Inhalt aber die Eintragsliste, öffneten Passphrase, Fingerabdruck und PIN einen leeren
  Tresor, und schon die nächste Änderung einer Einstellung überschrieb die Datei damit. Jetzt meldet die App „Die Datei ließ sich öffnen, ihr Inhalt ist
  aber beschädigt oder ungültig. Nichts wurde geändert.“ und zählt keinen Fehlversuch; auch der Import nimmt eine solche Datei nicht mehr an. Scheiterte
  das Öffnen an zu vielen Einträgen, blieb ein TOTP-Schlüssel aus dem Tresor im Text der letzten Textsuche der Skript-Engine stehen; den leert die App
  jetzt auch dann. Bei unzulässigen Argon2-Parametern der eigenen Tresordatei sagt der Sperrbildschirm jetzt „… nicht geöffnet, nichts wurde
  geändert.“ statt „Import abgelehnt“.
- **Meldungen unten am Bildschirm:** Die Regel aus v1.24 ließ einen Tipp auf eine Meldung bei offener Auswahl-Liste zu allem durch, was darunter lag,
  auch zu OK der Rückfrage „Kategorie…“, zu Kästchen im Formular oder zu „Jetzt sperren“. Jetzt erreicht ein Tipp auf die Meldung nur einen Eintrag der
  offenen Auswahl-Liste genau darunter, sonst fängt die Meldung ihn ab; „Rückgängig“ geht wie bisher. In der Mehrfachauswahl steht die Meldung über der
  Leiste unten, auch wenn diese mehrzeilig wird, und der letzte Eintrag lässt sich ganz darüber rollen. Der Knopf heißt in
  Detailansicht und Auswahlleiste jetzt einheitlich „Favorit entfernen“ (vorher „Kein Favorit“ bzw. „Favorit weg“).
- **Desktop — Markieren mit der Maus:** Hieltest du eine Markierung in der Passphrase am Sperrbildschirm mit gedrückter Maustaste, während die App das
  Feld nach der Prüfung leerte, blieb der markierte Teil in der Mittelklick-Auswahl, auch nach Ablauf der Zeit und nach dem Sperren. Jetzt löscht die
  App ihn.
- **Handbuch:** Der Abschnitt zur PIN (Desktop) sagte seit v1.24, veränderte Kopfdaten verwerfen die PIN. Das galt nicht pauschal: Verworfen wird sie bei
  einer getauschten Tresordatei oder einem veränderten Schlüsselbereich; ist die Datei nur beschädigt oder nicht lesbar, meldet die App das und behält die
  PIN. Am Desktop zeigte das offene Handbuch zwei Bildlaufleisten (Seite und Handbuch); jetzt nur seine eigene, die Seite dahinter rollt nicht mit und
  steht nach dem Schließen, wo sie war.
- **Darstellung:** Grauer Hinweistext ist in beiden Darstellungen heller, in der Soft-Darstellung auch das Rot, gerade auf den roten Löschen-Knöpfen;
  alle gemessenen Stellen erreichen jetzt ein Kontrastverhältnis von mindestens 4,5:1. Warnzeichen, Haken, Sterne (Favorit), Schließen-X, das Symbol der
  Mehrfachauswahl, der Pfeil an den Auswahlfeldern und die Stärke-Balken sind jetzt eigene Grafiken statt Unicode-Zeichen, denn alte Samsung-Geräte
  färben solche Zeichen teils als Emoji ein. In Menüpfaden stehen Worte oder „›“ statt Pfeilen, die Trenner-Auswahl im Generator zeigt „Leerzeichen“ und
  „keiner“. Das Papierkorb-Symbol neben der Suche sitzt auch bei leerem Papierkorb mittig in seinem Knopf.
- **Build und Veröffentlichung:** Die Endkontrolle der fertigen APK liest das Archiv jetzt mit einem eigenen, strengen Leser statt mit unzip, das
  Dateinamen in einem Sonderfall anders las als Android: Eine präparierte APK hätte der Prüfung andere Programmdateien zeigen können als dem Gerät. Ein
  mehrdeutig lesbares Archiv lehnt sie ab, und mehr Teile der APK, darunter das ganze Manifest und die Backup-Regeln, prüft sie gegen feste Werte. Die
  Abhängigkeitsliste, die das Android-Build-Werkzeug verschlüsselt und nur für Google lesbar in den Signaturbereich legte, ist abgeschaltet; Zertifikat und
  Signatur-Fingerprint bleiben gleich. Build und Veröffentlichung laufen in einer bereinigten Umgebung mit gepinnten Prüfwerkzeugen, prüfen vorher die
  Git-Daten des Repos, verlangen genau einen Signierer und gleichen die Dateien vor und nach dem Hochladen mit den geprüften ab.
- **Desktop — Electron** bleibt bei 44.7.2.

## v1.24 — 2026-11-08

Kleines Release: eigenes App-Symbol, eine Korrektur beim Teilen auf Android aus dem internen Audit der Schwester-App Alien Fitness, an Alien Pass
nachgemessen, und eine Korrektur der Meldungen unten am Bildschirm. Keine Änderung an der Verschlüsselung oder am Dateiformat; weiterhin keine
Internet-Berechtigung (nur Fingerabdruck).
- **Neues App-Symbol:** Der Kopf im Symbol ist jetzt das eigene Alien-Investor-Logo, ohne Mund. Das bisherige Symbol beruhte auf dem Emoji „Alien“ aus
  Twemoji.
- **Android — Teilen:** Das Teilen-Plugin von Capacitor meldete beim Start der App einen Empfänger an, den jede andere App auf dem Gerät ansprechen
  konnte, und das ohne Fehlerbehandlung: Eine präparierte Nachricht hätte Alien Pass beenden können, an die Daten kam sie nicht heran. Außerdem gab es dem
  Teilen-Dialog einen Rückruf mit, über den andere Apps erfahren konnten, welches Ziel du gewählt hast. Beides ist entfernt. Backup und Aegis-QR teilst du
  wie bisher.
- **Meldungen unten am Bildschirm:** Lag eine aufgeklappte Auswahl, etwa die Kategorie im Formular oder „Sperren nach Inaktivität“, hinter einer Meldung,
  kam ein Tipp darauf nicht an. Jetzt kommt er an.
- **Handbuch, Desktop:** Der Abschnitt zur PIN sagt jetzt, wie es nach dem Verwerfen der PIN weitergeht: Danach öffnet nur die Passphrase den Tresor, eine
  neue PIN richtest du in den Einstellungen ein. Außerdem nennt er genauer, was die PIN verwirft: eine getauschte Tresordatei oder veränderte Kopfdaten.
  Ist nur der Inhalt beschädigt, meldet die App das und behält die PIN (so schon seit v1.23).

## v1.23 — 2026-10-18

Härtungs-Release mit Korrekturen aus den internen Prüfungen der Schwester-Apps (Sachwert-Tresor, Alien Notes, BTC Steuertool), jeweils erst an
Alien Pass geprüft, und aus einem internen Release-Audit dieser Version in zwei Runden. Keine Änderung an der Verschlüsselung; weiterhin keine
Internet-Berechtigung (nur Fingerabdruck).
- **Veränderte oder beschädigte Tresordatei:** Stimmt die Passphrase, der Fingerabdruck (Android) oder die PIN (Desktop), ist aber der Inhalt der Datei
  verändert oder beschädigt, sagt die App das jetzt so. Sie zählt keinen Fehlversuch, Fingerabdruck und PIN bleiben eingerichtet. Bisher galt das als
  falsche Eingabe: Die Wartezeit traf danach auch die heile Datei, der Fingerabdruck wurde mit einer irreführenden Meldung zurückgesetzt, die PIN nach
  drei Versuchen verworfen.
- **Android — Fingerabdruck:** Sind die Schlüsselparameter der Datei verändert, verweigert der Fingerabdruck wie bisher, bleibt aber eingerichtet. Nach dem
  Zurückspielen des Backups funktioniert er wieder, und die Einstellungen zeigen ihn wieder als aktiv. Bestehende Einrichtungen ergänzt die App dafür
  beim nächsten Entsperren selbst.
- **Dateien aus einer neueren Version:** Trägt eine Tresordatei oder ein Backup Einträge mit Feldern oder Typen, die diese Version nicht kennt, öffnet
  die App sie nicht und meldet, dass sie aus einer neueren App-Version stammt, statt die unbekannten Teile still zu entfernen. Das schützt die Daten,
  sobald eine künftige Version neue Eintragsfelder einführt. Alle bisherigen Dateien und Backups öffnen weiter. Dieselbe Prüfung läuft auch beim
  Speichern, damit ein Programmfehler die eigene Datei nicht auf diesem Weg sperrt.
- **Android — Backup:** Mit „Sperren im Hintergrund: sofort“ sperrte das Teilen-Blatt die App, bevor sie den Zeitpunkt des Backups eintrug — „Letztes
  Backup“ blieb alt, und die Erinnerung kam immer wieder, obwohl die Datei gespeichert war. Die App trägt ihn jetzt ein, sobald die Datei im Ordner Dokumente liegt.
- **Rückfrage-Dialog:** Strg+Z und Strg+Y machen bei offener Rückfrage auch einen mit der Maus abgelegten Text nicht mehr rückgängig.
- **Passphrase und PIN:** Die Skript-Engine bewahrt den Text der letzten Textsuche auf. Die App leert ihn jetzt sofort nach dem Einrichten und nach einem
  Wechsel der Passphrase, bei der Stärke-Anzeige während der Eingabe und nach der PIN-Eingabe am Desktop (bisher teils erst beim Sperren). Wird gesperrt,
  während eine Entsperrung noch läuft, bereitet die App die Datei danach nicht mehr auf. Die Stärke-Anzeige wechselt beim Umschalten der Sprache mit.
- **Desktop — Markieren mit der Maus:** Zog man eine Markierung bis an den Rand und ließ die Maus ruhen, rollte die Ansicht nach; die Mittelklick-Auswahl
  behielt dabei einen älteren Stand, den die App weder nach Ablauf der Zeit noch beim Sperren löschte. Jetzt trägt die Auswahl den Endstand und wird
  gelöscht. Sperrt die App, während die Maustaste noch gedrückt ist (Strg+L, Zeitgeber, Minimieren bei „sofort“), löscht sie diese Markierung ebenfalls.
  Zieht man eine Markierung bei gedrückter Maustaste wieder bis zum Anfang zurück, löscht die App auch den zuletzt markierten Text aus der
  Mittelklick-Auswahl. Wechselt man bei gedrückter Maustaste das Fenster oder minimiert die App, löscht sie auch eine Markierung in einem
  Passphrase- oder PIN-Feld.
- **Build und Veröffentlichung:** Die Endkontrolle der fertigen APK prüft jetzt auch Bildschirmschutz, Fingerabdruck-Schlüssel samt Neustart-Regel und
  die Liste der Plugins; Autofill-Sperre und App-Konfiguration prüft sie strenger als bisher. Gebaut wird nur aus einem sauberen, eingecheckten Stand;
  APK und Flatpak-Paket sind an den Versions-Tag gebunden, und die Signatur des Desktop-Pakets wird gegen den Release-Schlüssel im Repo geprüft (ein
  fremder oder widerrufener Schlüssel scheitert).
- **Desktop — Electron** bleibt bei 44.7.2.

## v1.22 — 2026-10-15

Pflege-Release mit Korrekturen aus den internen Prüfungen der Schwester-Apps und aus einem internen Release-Audit dieser Version in zwei Runden.
Keine Änderung an Tresor-Format, Verschlüsselung oder Daten; weiterhin keine Internet-Berechtigung (nur Fingerabdruck).
- **Android — Kopieren über die Auswahlleiste:** Wer Text markiert und über die Leiste von Android kopiert oder ausschneidet (zum Beispiel ein
  aufgedecktes Passwort oder den TOTP-Code), bekommt jetzt denselben Schutz wie mit den Kopier-Knöpfen: Der Inhalt ist als sensibel markiert
  (ab Android 13) und wird nach der eingestellten Zeit und beim Sperren geleert. Bisher übernahm die WebView diese Kopie selbst, ohne Markierung
  und ohne Frist. Einträge wie „Teilen“, „Websuche“ oder „Übersetzen“ in dieser Leiste geben den Text weiterhin direkt an eine andere App, ohne
  Zwischenablage; das Handbuch nennt diese Grenze.
- **Android — Tastatur:** Die App bittet die Tastatur-App, aus ihren Feldern nichts zu lernen (Gboard zeigt dann sein Inkognito-Symbol). Das ist nur
  eine Bitte: Nicht jede Tastatur hält sich daran, und mitlesen kann sie trotzdem.
- **Import:** Sperrt die App, während ein Backup oder ein Proton-Export entschlüsselt wird, bereitet sie dessen Einträge nicht mehr auf.
- **Sperren:** Die App leert dabei (und beim Abbrechen an der Aegis-Hürde) zusätzlich den Text der letzten Textsuche samt Treffer, den die
  Skript-Engine für die Skripte der App aufbewahrt. Dort hätte ein geheimer Wert stehen können; in Alien Pass ließ sich das nicht nachweisen, die
  Korrektur ist vorsorglich.
- **Rückfrage-Dialog:** Strg+Z macht bei offener Rückfrage nichts mehr rückgängig (bisher traf es Getipptes im Eintrag dahinter). Wer im Dialog drückt
  und erst über dem Hintergrund loslässt, bricht die Rückfrage nicht mehr ab.
- **Sprache:** Die Beschriftungen für Bildschirmleser und einige Tooltips folgen jetzt der eingestellten Sprache.
- **Desktop — Backup:** Eine Fehlermeldung beim Speichern nennt nur noch den Fehler, nicht mehr den vollen Pfad. Die Zwischendatei beim Speichern
  (Tresor und Backup) trägt einen zufälligen Namen und folgt keinem symbolischen Link. Vor dem Überschreiben einer vorhandenen Datei verlangt die App
  die Rückfrage jetzt auch selbst (im Flatpak fragt der Dialog des Systems ohnehin).
- **Desktop — Tastatur und Markierungen:** Strg+L sperrt auch bei kyrillischer Tastaturbelegung. Nach Ablauf der Zeit und beim Sperren löscht die App jetzt
  auch diese Markierungen aus der Mittelklick-Auswahl: den Suchtext, den Strg+F im schon aktiven Suchfeld markiert; eine Markierung, die
  Strg+Z oder Strg+Y in einem Feld erst nach Ablauf der Zeit zurückholt (etwa eine überschriebene); den Aegis-Schlüssel beim Einrichten, wenn man ihn mit der Maus zieht.
- **Desktop — Electron 44.7.2** (vorher 44.7.0): enthält die seither nachgereichten Sicherheitskorrekturen aus Chromium, V8, ANGLE und PDFium.

## v1.21 — 2026-10-10

Sicherheitskorrektur für die Desktop-Fassung (Linux). Keine Änderung an Tresor-Format, Verschlüsselung, Berechtigungen oder Daten; auf Android
ändert sich am Verhalten nichts (nur die Versionsnummer). Das Netz war nie beteiligt, die App hat weiterhin keinen Netzzugang: Betroffen war die
Mittelklick-Auswahl, die unter X11 jedes laufende Programm lesen kann. Wer in Klipper Markierungen in den Verlauf übernehmen lässt (nicht die
Voreinstellung), sollte diesen Verlauf leeren.
- **Desktop — Strg+A außerhalb eines Feldes:** Bei geöffnetem Tresor markierte Strg+A ohne Fokus in einem Textfeld (oder in einem leeren Textfeld) die
  ganze Seite, samt Eintragsliste, Benutzernamen, Notizen, TOTP-Code und einem gerade aufgedeckten Passwort. Unter Linux landet jede Markierung in der
  Mittelklick-Auswahl, und genau diese Markierung löschte die App weder nach Ablauf der Zeit noch beim Sperren. Jetzt übernimmt die App Strg+A selbst:
  In einem gefüllten Feld markiert Strg+A wie gewohnt dessen Inhalt, sonst nichts, auch bei nicht-lateinischer Tastaturbelegung. Auch diese Markierung
  löscht die App nach Ablauf der Zeit und beim Sperren, selbst wenn man Strg vor dem A loslässt.
- **Desktop — Markierung mit der Maus:** Reichte eine Markierung über Knöpfe oder Felder hinweg oder enthielt sie geschützte Leerzeichen, blieb sie
  bisher ebenfalls stehen. Jetzt löscht die App auch sie nach Ablauf der Zeit und beim Sperren.

## v1.20 — 2026-10-09

Komfort bei der Mehrfachauswahl und letzte Korrekturen an der Zwischenablage der Desktop-Fassung. Keine Änderung an Tresor-Format,
Verschlüsselung, Berechtigungen oder Daten.
- **Kategorie für mehrere Einträge:** Wer mit ☑ mehrere Einträge wählt und „Kategorie…“ tippt, sieht die vorhandenen Kategorien jetzt gleich
  als Liste, wie beim Bearbeiten eines Eintrags. Ein Tipp trägt sie ein, Tippen filtert die Liste, der Pfeil ▾ rechts klappt die Liste mit allen
  Kategorien auf und zu. Eine neue Kategorie lässt sich wie bisher einfach eintippen. Am Desktop wirken im Feld jetzt auch Strg+V, Strg+A und Strg+Z.
- **Scrollbalken:** Der Neon-Balken gilt jetzt nur noch bei Maus oder Trackpad (Desktop). Auf Touch-Geräten gilt überall, auch in Menüs
  und Dialogen, der schmale Balken des Systems.
- **Desktop — Beenden:** Scheitert das letzte Löschen beim Beenden einmal (etwa weil ein anderes Programm die Zwischenablage kurz blockiert)
  oder kommt eine Kopie erst während des Beendens an, fasst die App jetzt direkt nach — zusammen höchstens etwa 5 Sekunden.
- **Desktop — Fensterwechsel:** Eine markierte Passphrase in den Einstellungen (Passphrase ändern, PIN) oder beim Import (Backup) verschwindet beim
  Wechsel in ein anderes Fenster jetzt auch bei geöffnetem Tresor sofort aus der Mittelklick-Auswahl, so wie gesperrt schon seit v1.19 — außer es
  läuft gerade die Frist einer Kopie. Markierter Text in einem Eintrag bleibt bis zum Ablauf der Zeit per Mittelklick einfügbar.
- **Desktop — Aegis-Abfrage:** Eine Kopie, die man beim Entsperren in der Abfrage des Aegis-Codes macht, bekommt jetzt immer die Vorgabe-Frist
  von 30 Sekunden — auch wenn in den Einstellungen eine andere Zeit oder „nur beim Sperren“ gewählt ist.
- **Desktop — Electron 44.7.0** (vorher 44.5.1): enthält die seither nachgereichten Sicherheitskorrekturen aus Chromium und V8.

## v1.19 — 2026-10-03

Kleine Korrekturen an der Zwischenablage der Desktop-Fassung. Keine Änderung an Tresor-Format, Verschlüsselung, Berechtigungen oder Daten;
auf Android ändert sich am Verhalten nichts (nur die Versionsnummer).
- **Desktop — kopiertes Passwort per Mittelklick:** Unter KDE kann Klipper jede Kopie zusätzlich in die Auswahl für den Mittelklick spiegeln
  (Einstellung „Auswahl und Zwischenablage synchronisieren“, auf dem Testgerät der Fall). Die App löschte dort bisher nur, was man markiert hatte — ein kopiertes Passwort blieb nach Ablauf der Zeit, nach dem Sperren und nach dem Beenden
  per Mittelklick einfügbar. Jetzt wird es auch dort gelöscht (nur, solange es noch von der App stammt).
- **Desktop — Markierung nach einem Klick neben ein anderes Feld:** Stand in einem anderen Feld noch eine alte Markierung, konnte ein Klick
  links neben oder knapp über dieses Feld die App dazu bringen, dessen Inhalt statt des markierten Passworts zu melden — das Passwort blieb dann
  in der Mittelklick-Auswahl liegen. Die Hülle merkt sich jetzt die letzten acht Markierungen statt nur einer.
- **Desktop — markieren und sofort sperren:** Wer ein Feld markierte und gleich danach auf „Jetzt sperren“ klickte, ließ die Markierung bis zum
  Ablauf der Zeit in der Mittelklick-Auswahl. Jetzt löscht die Sperre sie sofort.
- **Desktop — Sofort-Sperre beim Minimieren:** Steht „Sperren im Hintergrund“ auf „sofort“, bleibt wie seit v1.11 nur eine echte Kopie bis zum
  Ablauf der Zeit stehen (zum Einfügen in eine andere App). Eine bloße Markierung, etwa nach Tab in das gefüllte Passwortfeld, wird jetzt beim
  Sperren sofort gelöscht — außer es läuft gerade die Frist einer Kopie, dann gilt diese eine Frist für beides.
- **Desktop — kleinere Härtungen:** Kopieren, Melden und Löschen laufen in der Hülle streng nacheinander, sodass eine Markierung, die während
  eines Löschens ankommt, nicht mehr verloren geht; beim Beenden wird das letzte Löschen abgewartet (höchstens etwa 5 Sekunden). Auch eine sehr
  lange Markierung (etwa die ganze Eintragsliste) wird gemeldet und gelöscht. Strg+X mit Fokus auf einem Kästchen kopiert nur und wirft keinen
  Fehler mehr.
- **Desktop — gesperrt:** Eine auf dem Sperr- oder Einrichtungsbildschirm markierte Passphrase verschwindet jetzt auch beim Wechsel in ein
  anderes Fenster sofort aus der Mittelklick-Auswahl. Wer dort mit Strg+C kopiert (etwa eine neue Passphrase zum Sichern), behält die Kopie
  jetzt mit einer Frist von 30 Sekunden (gesperrt gilt die Vorgabe; zur Aegis-Abfrage siehe v1.20), statt dass sie still sofort gelöscht wird; beim Entsperren
  und beim Abschluss der Einrichtung wird sie gelöscht — also vorher einfügen.

## v1.18 — 2026-10-03

Kleine Verbesserungen an der Desktop-Fassung. Keine Änderung an Tresor-Format, Verschlüsselung, Berechtigungen oder Daten.
- **Desktop — Spendenlink:** Der Link „Energie aufladen · Spenden“ im Fuß öffnet jetzt die Spendenseite im System-Browser, je nach
  Sprache auf Deutsch oder Englisch. Bisher passierte am Desktop nichts. Die Hülle lässt dafür genau diese zwei Adressen nach außen, höchstens
  eine je Sekunde; jede andere Adresse wird weiterhin verworfen. Das Flatpak bekommt dafür keine neue Berechtigung.
- **Desktop — Auge bei markiertem Passwort:** War ein Passwort im Feld markiert und wurde dann aufgedeckt, stand es als markierter Klartext da.
  Jetzt fällt die Markierung beim Aufdecken weg, der Cursor steht am Ende.
- **Desktop — Tab ins Passwortfeld:** Springt man mit Tab in ein gefülltes Passwortfeld, markiert der Browser den Inhalt, und unter X11
  landet er in der Auswahl für den Mittelklick. Die App meldet das jetzt der Hülle (auch bei gehaltener Tab-Taste), die die Auswahl wie bei der Maus mit der Kopier-Frist
  bzw. beim Sperren wieder löscht.
- **Desktop — markiertes Passwort nach einem Klick:** War ein Passwort im Feld markiert (per Maus, Strg+A oder Tab) und klickte man danach woanders hin,
  zum Beispiel auf „Einstellungen“, blieb es in der Mittelklick-Auswahl liegen: Weder die Kopier-Frist noch das Sperren löschten es. Jetzt wird es wie
  vorgesehen gelöscht. Strg+C auf einer solchen Markierung läuft weiter über die geschützte Zwischenablage.
- **Desktop — Scrollbalken** im Neon-Look statt grauer Standardbalken.
- **Einrichtung — „Passphrase vorschlagen“:** zeigt wieder Stärke-Balken und Hinweis an, und das Auge steht richtig auf „aufgedeckt“.

## v1.17 — 2026-09-30

Kleiner Fix für die Desktop-Fassung und eine neuere Engine. Keine Änderung an Tresor-Format, Verschlüsselung, Berechtigungen oder Daten.
- **Desktop — Cursor beim Auge:** Wer beim Tippen eines Passworts aufs Auge klickte, um es kurz anzusehen, fand den Cursor danach am
  Zeilenanfang, und die nächsten Zeichen landeten vorne. Cursor und Markierung bleiben jetzt beim Aufdecken und Verdecken stehen.
- **Desktop — Electron 44.5.1** (vorher 44.4.3): enthält die seither nachgereichten Sicherheitskorrekturen aus Chromium und V8.
  Das Archiv ist wie bisher per Hash gepinnt.

## v1.16 — 2026-09-29

Kleine Verbesserungen an Oberfläche, Import und Handbuch. Keine Änderung an Tresor-Format, Verschlüsselung, Berechtigungen oder Daten.
- **Desktop — Eintrag bleibt stehen:** In der zweispaltigen Ansicht scrollt jetzt nur die Liste links, der geöffnete Eintrag rechts bleibt
  oben stehen. Bisher rutschte er mit der Liste weg, und bei vielen Einträgen musste man zum Ansehen wieder hochscrollen.
- **Import:** Eine CSV-Zeile oder ein Proton-Eintrag, dessen Titel nur aus unsichtbaren Steuerzeichen besteht, wird als unbrauchbar
  übersprungen, statt als Eintrag ohne Titel anzukommen (gefunden durch einen neuen Zufallstest der Import-Prüfungen).
- **Handbuch — Backup & Sync:** Syncthing als Empfehlung für mehrere Geräte (kein Konto, kein Cloud-Speicher; Kabel oder Stick gehen
  genauso), Schritt für Schritt mit Handy und Desktop, eigener Dateiname am Desktop, alte Backups nach einem Passphrase-Wechsel aufräumen.
- **Handbuch — Passwort ändern ohne Risiko:** das neue Passwort erst als Zusatzfeld speichern und nach erfolgreicher Anmeldung übernehmen.

## v1.15 — 2026-09-26

Nacharbeit aus dem internen Audit run-9 (nachgeholter Import) und dem internen Diff-Review davor. v1.14 wurde nie veröffentlicht, ihr Inhalt steckt hier mit drin. Keine Änderung an Tresor-Format, Verschlüsselung oder Daten.
- **Import hält die Sitzung fest.** Sperrte die App, während eine Datei noch gelesen wurde, stand nach dem nächsten Entsperren die
  Passphrase-Abfrage eines .vault-Imports aus der alten Sitzung offen; eine CSV- oder Proton-Datei konnte in die nächste Sitzung laufen.
  Jetzt verfällt ein Import, dessen Sitzung inzwischen gesperrt wurde — Datei einfach neu wählen.
- **Zurückgestellte Uhr** verlängert die fünf Minuten nicht mehr, in denen eine bei gesperrter App gewählte Datei nachgeholt wird.
- **Neuer Tresor** übernimmt keine vorher gewählte Datei mehr.
- **.vault-Import:** Wurde die App während der Entschlüsselung gesperrt und gleich wieder entsperrt, lief der Import in der neuen Sitzung
  weiter. Jetzt bricht er ab.
- **Android — Absturz verhindert:** Seit v1.13 bekommt die WebView keinen Autofill-Dienst. Eine andere App konnte Alien Pass mit
  bestimmten Zusatzangaben starten, und Android stürzte dann beim Schließen der App ab (keine Daten betroffen). Die App entfernt diese
  Angaben jetzt beim Start.
- **Handbuch und README:** „bei ‚sofort‘ sperrt die App, während der Datei-Picker offen ist“ gilt nur für Android — am Desktop zählt der
  Dateidialog nicht als Hintergrund. Beim nachgeholten Import von .vault und PGP-Export folgt nach dem Entsperren noch die Passphrase-Abfrage.

## v1.13 — 2026-09-26

- **Behoben:** Der Autofill-Ausschluss aus v1.12 wirkte nicht. Ein als Autofill-Dienst eingerichteter Passwort-Manager bot sich im
  Passphrase-Feld weiter an. Grund: Die WebView (Chromium) beachtet die Android-Markierung „nicht wichtig für Autofill“ nicht. Jetzt
  bekommt die WebView gar keinen Zugang zum Autofill-Dienst mehr, damit schaltet sich ihr Autofill vollständig ab (am Gerät geprüft).
  Die Markierung aus v1.12 bleibt als zweite Schicht.

## v1.12 — 2026-09-26

Härtung ohne Änderung an Oberfläche, Tresor-Format oder Daten.
- **Neu:** Die App nimmt ihre Felder vom Android-Autofill-Framework aus. Bisher meldete die WebView jedes Passwortfeld an den
  systemweiten Autofill-Dienst — ist dort ein anderer Passwort-Manager eingerichtet, bot er sich in den Passphrase-Feldern von Alien Pass
  an und konnte anbieten, die Passphrase zu speichern. Das Attribut `autocomplete="off"` im HTML hält das nicht auf, darum jetzt nativ
  (eine Zeile in der MainActivity, Quelltext wie bisher in `patch-hardening.mjs`). Alien Pass hat weiterhin keinen eigenen Autofill-Dienst.

## v1.11 — 2026-09-26

Kleine Korrektur aus dem Alltag. Am Tresor-Format, an der Verschlüsselung und an deinen Daten ändert sich nichts.
- **Behoben:** Stand „Sperren im Hintergrund“ auf „sofort“, ließ sich ein kopiertes Passwort nie in eine andere App einfügen — der
  App-Wechsel sperrte Alien Pass und leerte dabei sofort die Zwischenablage (im Ziel-Feld gab es dann nur „Autofill“, kein „Einfügen“).
  Jetzt bleibt das Kopierte bei der Sofort-Sperre bis zum Ablauf der eingestellten Zeit stehen (Standard 30 s) und wird wie bisher auch im
  Hintergrund gelöscht. Der Schlüssel im Speicher geht weiterhin sofort weg. Steht „Zwischenablage leeren“ auf „nie“, leert die Sperre
  wie bisher sofort. Handbuch entsprechend ergänzt.

## v1.10 — 2026-09-26

Umzug aus den großen Passwort-Managern per CSV. Am Tresor-Format, an der Verschlüsselung und an deinen Daten ändert sich nichts;
Android und Linux-Desktop bekommen dieselbe App.
- **CSV-Import erkennt jetzt auch Google Passwortmanager / Chrome, Apple Passwörter, Firefox, LastPass, 1Password und NordPass** an der
  Kopfzeile und nennt das Format im Ergebnis. Bisher liefen diese Exporte als „generisches CSV“ durch — und niemand wusste, dass das
  für ihn gilt. Ordner (LastPass, NordPass), Tags (1Password, erstes Tag) und Favoriten (LastPass, 1Password) kommen mit; sichere
  Notizen aus LastPass werden zu Notizen, Karten und Identitäten aus NordPass werden übersprungen. Firefox speichert keine Titel,
  darum wird der Hostname der Adresse zum Titel.
- **Behoben:** Ein Apple-Export (und ein KeePassXC-Export mit Spalte „OTPAuth“) fiel bisher in den KeePassXC-Zweig und verlor dabei
  die Einmal-Codes. Ein NordPass-Export wäre als Proton Pass gelesen worden und hätte alle Logins verworfen.
- **Generischer Zweig:** erkennt zusätzlich Ordner/Gruppen/Kategorien/Tags und Favoriten am Spaltennamen, „otpUrl“ als TOTP und die
  Spalten des klassischen KeePass („Login Name“, „Comments“). Fehlt die Titelspalte, wird der Hostname der URL zum Titel statt der
  ganzen Adresse.
- **Handbuch und README:** Export-Weg für jeden der neun Manager (Menüpfade gegen die Hilfeseiten und Quelltexte der Hersteller geprüft),
  Hinweis auf die Klartext-Datei im Downloads-Ordner.
- **Gerätetest-Fund: Import bei „Sperren im Hintergrund: sofort“ war unmöglich.** Der Datei-Picker ist eine eigene Android-Ansicht, die App
  sperrte beim Öffnen und verwarf die gewählte Datei still. Jetzt merkt sie sich die Datei (nur den Verweis, gelesen wird nichts, solange die
  App zu ist), zeigt auf dem Sperrbildschirm „Datei gewählt — zum Importieren entsperren“ und importiert nach dem Entsperren genau diese
  Datei. Gilt für CSV, Proton-Export und .vault. Die Sperre selbst bleibt, wie sie ist: kein Schlüssel im Speicher, während die App im
  Hintergrund liegt.
- **Nach dem internen Diff-Review vor dem Gerätetest:** Zugangsdaten in einer Adresse (`https://nutzer:passwort@host/`) landen nicht mehr im
  Titel, wenn der Export keinen Titel liefert (Firefox, Google ohne Namen). Eine LastPass-Zeile mit `http://sn`, die trotzdem Nutzer und
  Passwort trägt, bleibt ein Login ohne Adresse, statt beide still zu verlieren. Eine KeePassXC-Datei mit Spalte „OTPAuth“ behält Gruppe und
  Datum. Eine CSV mit mehr als 40.000 Zeilen wird sofort abgewiesen, statt erst minutenlang geparst zu werden.

## v1.9 — 2026-09-26

Rückfragen im eigenen Look, „Rückgängig“ nach dem Löschen und eine Mehrfachauswahl. Am Tresor-Format, an der Verschlüsselung und an deinen Daten
ändert sich nichts; Android und Linux-Desktop bekommen dieselbe App.
- **Rückfragen erscheinen als eigener Dialog in der App, nicht mehr als Android-Systemdialog (intern gefunden beim Gerätetest der Schwester-App
  Alien Notes).** Der Systemdialog erbt den Screenshot-Schutz der App nicht: Ein Screenshot bei offener Löschnachfrage zeigte den Titel des
  Eintrags, während die App dahinter schwarz blieb. Jetzt liegt jede Rückfrage (Löschen, endgültig löschen, Papierkorb leeren, Typwechsel,
  vorhersagbare Passphrase, großer Import, Aegis/Fingerabdruck/PIN abschalten, Tresor löschen) im Fenster der App und wird wie alles andere
  geschützt. Jeder Dialog trägt seinen eigenen Knopf („In den Papierkorb“, „Endgültig löschen“, „Typ wechseln“ …) statt eines nackten „OK“;
  Escape oder ein Tipp daneben bricht ab, eine Sperre während der Frage lässt die Antwort verfallen.
- **„Rückgängig“ nach dem Löschen.** Der Hinweis „In den Papierkorb gelegt“ bekommt für sechs Sekunden einen Knopf, der den Eintrag sofort
  zurückholt. Für „Endgültig löschen“ und „Papierkorb leeren“ gibt es das bewusst nicht — dort bleibt die Rückfrage.
- **Mehrfachauswahl.** Das Symbol ☑ neben dem + in der Suchzeile schaltet Kästchen an jeder Zeile ein; die Leiste unten legt die gewählten
  Einträge in den Papierkorb (mit einem gemeinsamen „Rückgängig“), gibt ihnen eine Kategorie oder markiert sie als Favorit. „Alle“ nimmt nur,
  was gerade zu sehen ist — Suche und Kategorie-Chips wirken also weiter. Höchstens 200 Einträge auf einmal in den Papierkorb, mehr fasst er nicht;
  bei vollem Papierkorb sagt die Rückfrage, wie viele alte Einträge dabei vernichtet würden. Die Auswahl lebt nur bis zum Sperren, Tab-Wechsel
  oder „Abbrechen“.
- **Kleinigkeiten:** Ein Auswahlfeld (Auto-Sperre, Zwischenablage, Trennzeichen) speichert nicht mehr, wenn man den schon gewählten Wert noch einmal
  antippt, und nimmt keine Werte an, die es nicht kennt. Die Speicher-Nachprüfung übernimmt nach dem Schreiben nur noch den eigenen Stand (heute
  ohne Folgen, Vorsorge für einen späteren Sync-Ordner). Der Leuchtschein hinter dem Logo passt sich schmalen Fenstern an. Handbuch DE/EN ergänzt.

## v1.8 — 2026-09-23

**Desktop-Neubau `1.8-r2` (23.09.2026, nur die Linux-Hülle, gleiche App):** Das minimierte Fenster zeigte in der Taskleiste ein Standard-Icon,
weil die Zuordnung zum Starter am Fensternamen scheiterte; jetzt trägt das Fenster ein eigenes Icon und ist dem Starter zugeordnet (Nutzerfund,
Korrektur wie im Sachwert-Tresor v3.3). Android-APK und Tresor-Format unverändert.
Alltagstauglichkeit: Fingerabdruck über den Neustart hinaus (Android) und eine PIN nach der Sperre (Desktop). Am Tresor-Format, an der
Verschlüsselung und an deinen Daten ändert sich nichts.
- **Android: Schalter „Auch nach einem Neustart des Handys mit Fingerabdruck entsperren“** (ab Werk aus). Bisher verlangte die App nach jedem
  Neustart einmal die Passphrase — GrapheneOS startet ab Werk nach 18 Stunden Sperre von selbst neu, wer den Zähler kürzer stellt, tippte sie
  entsprechend oft. Der Haken lässt sich nur beim Aktivieren des Fingerabdrucks setzen; die Wahl steckt im Fingerabdruck-Slot selbst, ist dort
  mitauthentisiert und nur durch Deaktivieren und erneutes Aktivieren änderbar. Unverändert: Passphrase nach einem Passphrase-Wechsel, Warnung
  bei neuem Fingerabdruck im System, „Jetzt sperren“ als Riegel. Die Einstellungen und das Handbuch erklären, wovor der Neustart-Zwang schützt
  und was der Haken davon aufgibt.
  **Nach dem Update** verlangt die App einmal die Passphrase, als wäre das Handy neu gestartet worden, und richtet den Fingerabdruck danach
  von selbst wieder ein: Die Neustart-Erkennung nutzt jetzt den Boot-Zähler von Android statt der Kernel-Kennung, die nicht auf jedem Gerät
  lesbar ist. Ein bestehender Slot passt darum einmalig nicht mehr.
- **Desktop: Schnell-Entsperren mit PIN (bis zum Beenden, höchstens 24 Stunden).** Nach einer Sperre durch Inaktivität oder Hintergrund genügt
  eine PIN mit 6 bis 12 Ziffern statt der Passphrase. Die PIN schützt nie die Tresordatei, sondern nur eine Kopie des Datenschlüssels, die beim
  Sperren im Arbeitsspeicher bleibt; nichts davon wird gespeichert. Drei Fehlversuche, ein Passphrase-Wechsel, eine veränderte Tresordatei,
  der Ablauf der 24 Stunden und das Beenden der App verwerfen die PIN. „Jetzt sperren“ (Strg+L) ist der Riegel: danach einmal die Passphrase,
  dann gilt die PIN wieder. Ehrliche Grenzen stehen in der Karte, im Handbuch und in der README.
- **Desktop: Fensterwechsel leert getippte Eingaben.** Wer mit Alt+Tab in ein anderes Fenster wechselt, sperrt die App nicht (das tut nur
  Minimieren oder Verstecken), aber eine halb getippte Passphrase oder PIN bleibt nicht stehen. Handbuch und README sagen jetzt, was
  „Hintergrund“ am Desktop bedeutet.
- **Fingerabdruck und PIN prüfen die Tresordatei vollständiger (intern gefunden, niedrig).** Beide Schnell-Pforten sind an den Passphrase-Slot
  der Datei gebunden; bisher deckte der Abgleich nur den verschlüsselten Teil, nicht den Zufallswert daneben und nicht die Kopfdaten. Eine an
  diesen Stellen veränderte Datei konnte die Schnell-Pforte still öffnen und wurde beim nächsten Speichern so zurückgeschrieben, bis die
  Passphrase nicht mehr passte. Jetzt meldet die App „Datei geändert“. Auf Android braucht das Zugriff auf die App-Daten, am Desktop auf
  deinen Benutzer — ein Backup von davor stellt alles wieder her.
- Desktop: bei einem Tippfehler beim Einrichten der PIN oder beim Passphrase-Wechsel bleibt die alte Passphrase nicht mehr sichtbar im Feld
  stehen; ein Fehlversuch-Hinweis überlebt das Minimieren nicht.
- Android: eine von Hand veränderte Fingerabdruck-Slot-Datei meldet sich als Manipulation mit bleibender Warnung statt als „Sensor
  vorübergehend nicht verfügbar“.
- Desktop: zwei veraltete Kommentare zur Bildschirmsperre im Quelltext berichtigt (im Flatpak erfährt die App davon nichts).
- Internes Audit run-8 (PIN-Slot im Arbeitsspeicher, Zusammenspiel der drei Pforten, Neustart-Schalter, Wortlaut gegen Code): keine
  mittleren oder schweren Funde, alle niedrigen und Hinweise behoben.

## v1.7 — 2026-09-22
Erste Fassung für den **Linux-Desktop**, als Flatpak — gleichzeitig mit Android 1.7. Am Tresor-Format, an der Verschlüsselung und an
deinen Daten ändert sich nichts. Ein Backup vom Handy lässt sich am Desktop importieren und umgekehrt.
**Android:** Einzige Änderung ist die Korrektur „Sperren im Hintergrund“ unten.
- **Alien Pass Desktop (Linux, Flatpak).** Derselbe Code wie auf dem Handy, dazu eine kleine Hülle aus Electron. Das System nimmt der App
  das Netz: Das Flatpak hat keine Netzwerk-Berechtigung und keinen Zugriff auf deine Dateien. Backup und Import laufen über den
  Dateidialog des Systems. Ab etwa 1000 Pixeln Fensterbreite stehen Liste und Eintrag nebeneinander. Tastatur: Strg+F, Strg+N, Strg+L, Esc.
- **Zwischenablage am Desktop:** Kopiertes ist für KDE als Passwort markiert, Klipper übernimmt es nicht in den Verlauf. Die App löscht
  es nach der eingestellten Zeit, beim Sperren und beim Beenden. Das gilt auch für Strg+C, Strg+X und für Text, den du nur mit der Maus
  markierst (Mittelklick unter Linux).
- **Sperren im Hintergrund, Android und Desktop:** Wurde die App schon während des Entsperrens in den Hintergrund geschickt, blieb der Tresor
  bei „sofort sperren“ danach offen. Jetzt sperrt er.
- **Ehrliche Grenzen am Desktop:** kein Schutz vor Bildschirmfotos; die Browser-Engine liefert die App selbst mit (Updates nur mit neuer
  App-Version); bei Bildschirmsperre und Ruhezustand sperrt die App nicht von selbst, darum die Systemsperre und eine kurze
  Inaktivitäts-Sperre nutzen; kein Fingerabdruck.
- Zwei interne Audits der Desktop-Hülle (run-6, run-7), alle Funde behoben.

## v1.6.2 — 2026-09-21
Reine Darstellungskorrektur. Am Tresor-Format, an der Verschlüsselung und an deinen Daten ändert sich nichts.
- **Passwortfeld bleibt dunkel, wenn ein anderer Passwortmanager es ausfüllt.** Füllte ein Passwortmanager (z.B. Proton Pass) die
  Passphrase per Autofill ein, legte das System ein helles Feld darüber. Das Feld behält jetzt Hintergrund und Schriftfarbe der
  gewählten Darstellung.

## v1.6.1 — 2026-09-19
Zwei Sicherheits-Korrekturen, gefunden im internen Audit der Schwester-App Sachwert-Tresor. Deren Fingerabdruck-Code und
Fehlversuchs-Bremse stammen aus Alien Pass und hatten dieselben Fehler.
- **Fingerabdruck: ein neu registrierter Finger bleibt nach einem Neustart nicht mehr unbemerkt (mittel).** Bisher meldete die App nach
  einem Neustart immer „Neustart“ und richtete den Fingerabdruck nach der Passphrase automatisch wieder ein — auch dann, wenn jemand
  inzwischen einen eigenen Finger in Android registriert hatte. Der hätte danach den Tresor öffnen können. Jetzt merkt sich ein zweiter,
  nie benutzter Schlüssel im Android-Keystore jede neue Registrierung über den Neustart hinweg. In diesem Fall richtet die App nichts
  automatisch ein, sondern zeigt eine **bleibende Warnung** in der Liste und in den Einstellungen, bis du sie liest oder den Fingerabdruck
  bewusst neu aktivierst. Passphrase und Tresor-Format sind nicht betroffen.
  **Nach dem Update:** Öffnest du die App einmal, bevor du das Handy neu startest, legt sie den neuen Schlüssel selbst an — du merkst nichts.
  Startest du das Handy vorher neu, richtet sie den Fingerabdruck einmalig nicht automatisch wieder ein und bittet dich, ihn in den
  Einstellungen bewusst neu zu aktivieren.
- Ein abgebrochener Fingerabdruck-Dialog (Zeitüberschreitung, Sensor kurz nicht bereit) setzt den Fingerabdruck nicht mehr zurück.
- **Fehlversuchs-Bremse zählt über App-Neustarts weiter (niedrig).** Bisher begann jeder Neustart der App nach abgelaufener Wartezeit wieder
  bei null — die Wartezeit wuchs so nie über 2 Sekunden. Das betraf vor allem das Durchprobieren des Aegis-Codes durch jemanden, der die
  Passphrase kennt. Jetzt zählt die Bremse bis zum nächsten Erfolg weiter, die Wartezeit wächst wie vorgesehen bis 30 Sekunden.

## v1.6 — 2026-09-19
- **Ehrlichere Stärke-Anzeige:** Der Balken hat bisher nur Länge und Wortzahl gezählt — `Sommer2024Sommer` hieß „stark“. Jetzt erkennt er
  typische Muster: Wiederholungen, Zeichen- und Tastaturfolgen (`abcd`, `12345`, `qwertz`), Jahreszahlen, häufige Wörter (auch als
  `P4ssw0rt`), nur Ziffern und sehr wenige verschiedene Zeichen. Wird ein Muster gefunden, sagt der Balken **„vorhersagbar“** und nennt den
  Grund. Sonst heißt die Anzeige ausdrücklich **„Schätzung“** — sie erkennt Muster, aber nicht, ob ein Passwort zu dir passt (Name, Geburtstag).
  Wirklich stark ist ein Passwort aus dem Generator.
- **Neues Kennzeichen „vorhersagbar“** in der Liste und in der Gesundheitszeile, auch für bestehende Einträge. Das Häkchen „Dienst erlaubt kein
  längeres Passwort“ schaltet „kurz“ ab, bei einer reinen Ziffern-PIN auch „vorhersagbar“ (`123456` bleibt markiert).
- **Rückfrage bei der Tresor-Passphrase:** Beim Einrichten und beim Wechseln fragt die App nach, wenn die Passphrase vorhersagbar ist — sie
  schützt auch jedes Backup, und eine gestohlene Backup-Datei lässt sich offline beliebig oft durchprobieren. Verboten wird nichts.
- Im Eintragsformular läuft der Balken jetzt beim Tippen mit (bisher nur nach „Generieren“ und beim Bearbeiten).
- Alles lokal, eigener kleiner Code ohne Wörterbuch-Bibliothek. Tresor-Format, Verschlüsselung, Import und Berechtigungen sind unverändert.

## v1.5.1 — 2026-09-16
- **Auge im Passwortfeld:** Statt des Kästchens „Passwort anzeigen“ sitzt jetzt rechts in jedem Passwortfeld ein Auge — beim Einrichten,
  Entsperren, im Eintrag (Passwort, Kartendaten, PIN), bei Fingerabdruck und Passphrase-Wechsel und neu auch bei den Passphrasen für den
  Backup- und Proton-Import. Das Auge zeigt nur sein eigenes Feld; Tastatur und Cursor bleiben beim Antippen im Feld.
  **Zusatzfelder** haben je Wert ein eigenes Auge statt eines gemeinsamen Schalters; eine neue Zeile ist immer verdeckt.
  Beim Sperren und im Hintergrund gehen wie bisher alle Felder wieder zu.
- **Kästchen im Neon-Look:** Die übrigen Kästchen (Generator-Optionen, Favorit, „kein längeres Passwort“) waren weiß mit blauem Haken
  im Android-Standard. Jetzt: leer dunkel mit Cyan-Rand, angehakt Cyan mit dunklem Haken — in beiden Darstellungen.
- Nur Oberfläche: Tresor-Format, Verschlüsselung, Import und Berechtigungen sind unverändert.

## v1.5 — 2026-09-15
- **Sicherheits-Audit run-5 (15.09.2026) vor der Auslieferung:** Drei Funde mittleren Schweregrads, alle behoben. (1) Eine untergeschobene
  `.vault` von 79 KB konnte den **kompletten eigenen Papierkorb** verdrängen — die Einträge einer fremden Datei bekommen beim Einlesen
  immer den jüngsten Löschzeitpunkt und drängten die eigenen aus dem 200er-Deckel. (2) Dieselbe Mechanik eine Ebene höher verdrängte die
  **Löschmarken**; ohne Marke holte das nächste Einspielen eines älteren eigenen Backups gelöschte Einträge **wieder lebendig zurück**,
  auch solche, die über „Endgültig löschen“ vernichtet worden waren — dieser Teil betraf auch v1.4 und früher. (3) Ein Backup, das direkt
  nach dem Entsperren erstellt wurde, enthielt noch Papierkorb-Inhalte, die die App im selben Moment als geräumt anzeigte.
  **Die Folge für dich:** der Papierkorb ist jetzt **gerätelokal** — beim Zusammenführen wandert die Löschung auf deine anderen Geräte,
  der Inhalt nicht. Wiederherstellen geht nur dort, wo du gelöscht hast. Außerdem nennt die App den 200er-Deckel jetzt überall, wo sie
  vorher nur „30 Tage“ versprach, und die Rückfrage sagt dir, welcher Eintrag bei vollem Papierkorb vernichtet wird.
  Dazu drei Funde niedrigen Schweregrads (heute nicht auslösbar oder nur ungenaue Zähler beim Zusammenführen), ebenfalls behoben.
- **Papierkorb:** Gelöschte Einträge landen für **30 Tage** im Papierkorb und lassen sich vollständig zurückholen — bisher war Löschen
  sofort und unwiderruflich. Der Papierkorb hängt am Symbol rechts neben dem `+` in der Suchzeile; die Zahl daneben sagt, wie viel drin ist.
  Er zeigt **nur Titel, Typ und Löschdatum** — kein Aufdecken, kein Kopieren. Wer den Inhalt braucht, stellt erst wieder her.
  „Endgültig löschen“ und „Papierkorb leeren“ vernichten sofort. Nach 30 Tagen räumt die App beim nächsten Entsperren selbst auf;
  danach bleibt wie bisher ein Jahr lang nur die Löschmarke für den Abgleich zwischen Geräten.
  **Ehrlich dazu:** Solange ein Eintrag im Papierkorb liegt, steht er auch in jedem Backup dieses Geräts. Wer etwas wirklich sofort
  loswerden will, nutzt „Endgültig löschen“. Mehr als 200 Einträge fasst der Papierkorb nicht. Ein Gerät mit v1.4 oder älter leert den Papierkorb beim Zusammenführen — dort bleiben die Einträge gelöscht,
  sie tauchen nie wieder auf.
- **Eigene Auswahl- und Vorschlagsfelder:** Die Kategorie-Vorschläge beim Bearbeiten und die sechs Auswahlfelder (Schlüsselableitung,
  Trenner, Auto-Sperre, Hintergrund, Zwischenablage) klappten bisher als graue Systemliste auf. Jetzt öffnen sie im Stil der App, mit
  Filter beim Tippen im Kategoriefeld. Escape oder ein Klick daneben schließt. Auch das Löschen-X im Suchfeld ist jetzt Cyan statt
  System-Blau.
- **Anzahl der Einträge:** Am Ende der Liste steht dezent, wie viele Einträge der Tresor hat. Mit Kategorie oder Suche heißt es
  „12 von 42 Einträgen“, damit sichtbar ist, wie viel der Filter ausblendet. Einträge im Papierkorb zählen nicht mit.
- **Speichern abgesichert:** Wird der Tresor gesperrt oder die Passphrase gewechselt, während gerade gespeichert wird, schreibt der
  angefangene Vorgang nicht mehr über den neuen Stand. Querfund aus dem Sachwert-Tresor; im Alltag kaum erreichbar, jetzt ausgeschlossen.

## v1.4.1 — 2026-09-13
- **Versionsanzeige korrigiert:** Die Einstellungen zeigten seit v1.3 weiterhin „v1.2“. Die Anzeige kommt jetzt aus derselben Quelle wie
  die Versionsnummer der App und wird beim Bauen und im Test gegengeprüft. Sonst keine Änderung; Tresor-Format und Daten bleiben gleich.

## v1.4 — 2026-09-13
- **Zusatzfelder (immer geheim):** Jeder Eintrag — Login, Notiz, Karte, Konto — kann bis zu acht frei benannte Zusatzfelder tragen
  (App-PIN, Telefon-Kennwort, Sicherheitsfrage, Auszahlungs-PIN …). Der Wert ist grundsätzlich geheim: im Formular maskiert (ein Schalter
  zeigt alle), im Detail nur nach „Anzeigen“, mit eigenem Kopier-Button (Auto-Löschen wie beim Passwort). Bisher landete so etwas im Klartext
  in den Notizen. Die Bezeichnung ist durchsuchbar, der Wert nie; die Liste zeigt nichts davon. Ein Typwechsel lässt die Zusatzfelder stehen.
  Beim **Proton-Import** werden versteckte Zusatzfelder („Hidden“) zu Zusatzfeldern statt zu Notizzeilen (die ersten acht; Text-Felder
  bleiben Notizzeilen). Ein Gerät mit v1.3 oder älter verwirft die Zusatzfelder beim Zusammenführen still: erst alle Geräte aktualisieren.
- **E-Mail-Feld (optional) beim Login:** für Konten, die Nutzername UND E-Mail-Adresse brauchen. Klartext im Detail mit eigenem Kopier-Button,
  durchsuchbar; die Liste zeigt weiter den Nutzernamen (die E-Mail nur, wenn kein Nutzername gesetzt ist). Proton-Importe (ZIP/PGP/JSON und CSV)
  legen eine zweite Adresse jetzt in dieses Feld statt als Zeile „E-Mail: …“ in die Notizen. Auch dieses Feld geht auf älteren Geräten beim
  Zusammenführen verloren.
- **Audit run-4 (Diff-Durchsicht, 13.09.2026):** keine ausnutzbare Lücke. Behoben: „Zusatzfelder anzeigen“ blieb nach dem Entfernen der letzten
  Zeile aktiv (nächste Zeile wäre unmaskiert gewesen); das Generator-Panel hob ein manuelles Verbergen des Passworts bei jeder Regleränderung
  wieder auf. Neu: der Proton-Import meldet, wenn versteckte Felder über dem Deckel von acht im Klartext in den Notizen gelandet sind.
- **Generator direkt im Eintragsformular:** „Generieren“ klappt unter dem Passwortfeld ein Panel auf — Zeichen oder Würfelwörter, Länge bzw.
  Wortzahl, Zeichensätze, Trenner, Großschreibung, „+ Ziffer“ — und schreibt bei jeder Änderung sofort ein neues Passwort ins Feld, mit
  Entropie-Anzeige. Kein Wechsel in den Generator-Tab mehr nötig. Beide Stellen teilen sich dieselben Einstellungen (nur für die Sitzung,
  nichts davon liegt im Tresor). „Fertig“ schließt das Panel und maskiert das Feld wieder.

## v1.3 — 2026-09-12
- **Neuer Eintragstyp „Konto“** (Bankkonto): Kontoinhaber, IBAN/Kontonummer, BIC/SWIFT, Bank, optional PIN. IBAN und BIC stehen im Detail
  im Klartext (werden zum Überweisen gebraucht), die PIN nur nach „Anzeigen“; die Liste zeigt die IBAN nur als `•••• 1234`. IBAN/BIC werden
  beim Speichern normalisiert (Großschreibung, nur Buchstaben/Ziffern, IBAN mit Leerzeichen). Importe (Proton, CSV) bleiben unverändert —
  sie kennen keinen Kontotyp. Ein Gerät mit v1.2 oder älter stuft einen Konto-Eintrag beim Zusammenführen zu einem leeren Login zurück:
  erst alle Geräte aktualisieren, dann Konten anlegen.
- **Alters-Markierung entfernt:** „seit über zwei Jahren unverändert“ gibt es nicht mehr. Ein starkes Zufallspasswort wird mit der Zeit
  nicht schwächer; Zwangsrotation ist ein Anti-Muster (NIST SP 800-63B, BSI). Gewechselt wird, wenn ein Passwort geleakt sein könnte.
  „wiederverwendet“ und „kurz“ bleiben.
- **Ehrliche Entropie-Anzeige im Zeichen-Modus:** Die Vorgabe „jeder gewählte Zeichensatz kommt mindestens einmal vor“ verwirft Kandidaten
  und kostet Entropie — das wird jetzt abgezogen (8 Zeichen/4 Sätze: 50 statt 51 Bit; ab 16 Zeichen unter 0,25 Bit). Wörter-Modus unverändert.

## v1.2 — 2026-09-12
- **Fingerabdruck-Entsperren (Android, optional):** Der Datenschlüssel wird zusätzlich unter einem 32-Byte-Zufallsschlüssel verpackt,
  den der Android-Keystore nur nach einem starken Fingerabdruck herausgibt (Freigabe pro Nutzung, StrongBox falls vorhanden, ungültig bei
  neu eingerichtetem Fingerabdruck). Slot liegt außerhalb der `.vault`-Datei — Backups tragen nichts davon mit. Aktivieren verlangt die
  Passphrase. **Passphrase-Pflicht nach jedem Neustart** (Slot wird verworfen und nach der Passphrase neu bewaffnet), nach Passphrase-Wechsel
  und bei neuem Fingerabdruck im System; ehrlich als Regel im Code dokumentiert, nicht als kryptografische Garantie. Aegis-Hürde bleibt davor.
- Berechtigungen der APK: genau `USE_BIOMETRIC` und `USE_FINGERPRINT` (letztere nur bis Android 8.1, von AndroidX mitgebracht) — beide
  normal, kein Netz; die Build-Endkontrolle erlaubt genau diese zwei und bricht bei jeder anderen ab.
- **„Jetzt sperren“ ist der bewusste Riegel:** Der nächste Start verlangt die Passphrase (kein Fingerabdruck-Knopf, kein Prompt); danach gilt
  der Fingerabdruck wieder ohne Neu-Aktivierung. Sperren durch Timer/Hintergrund fragt beim Zurückkehren weiter automatisch nach dem Finger.
- **Security-Audit run-3** (9 Funde, alle behoben): Passphrase-Pfad überschreibt keine bereits per Fingerabdruck geöffnete Sitzung mehr
  (Datenverlust-Wettlauf); Fingerabdruck-Slot ist an den Passphrase-Slot der Datei gebunden (manipulierter `wrap` wird nie übernommen);
  Biometrie-Prompt verlangt Bestätigung, Fingerabdrucksensor vorausgesetzt, Doku nennt ehrlich „jede starke Biometrie“; Slot wird nach
  Neustart beim nächsten Start wirklich verworfen (Marker statt Schlüsselmaterial); Passphrase-Wechsel lässt auch ein laufendes Aktivieren
  verfallen; OpenPGP-Partial-Body-Bombe abgewiesen (erste Teillänge ≥ 512, max. 4096 Teilstücke); MDC-Fehler als Manipulation gemeldet;
  Doku (Berechtigungen, eigene AES statt „AES in WebCrypto“, Klartext-Quellen des nativen Codes im Repo) berichtigt.

## v1.1 — 2026-09-12
- **Eintragstypen:** Login, Notiz (nur verschlüsselter Text) und Karte (Inhaber, Nummer, Ablauf, CVV, PIN — maskiert, kopierbar)
- **Kategorien** wie Ordner: frei eintippen, Vorschläge aus vorhandenen, Filter-Chips über der Liste, Suche findet auch die Kategorie
- **Proton-Pass-Import direkt aus dem Export** — PGP-verschlüsselt (empfohlen), ZIP oder JSON: eigener minimaler OpenPGP-Leser
  (symmetrisch, MDC-Prüfung; AES anfangs in WebCrypto, seit Audit run-2 eigene AES-Blockchiffre, siehe unten), ZIP-Leser; Logins inkl. TOTP/Extra-Felder, Notizen, Kreditkarten, Aliase, WLAN,
  Identitäten, SSH-Schlüssel; Proton-Tresore → Kategorien, angepinnt → Favorit; Papierkorb und Anhänge bleiben außen vor
- **CSV:** KeePassXC-Gruppen, Bitwarden-Ordner und Proton-Tresore werden zu Kategorien; Notizen kommen als Notiz-Typ
- **Aegis-Hürde** beim Entsperren (optional, TOTP): ehrlich als Hürde benannt — kein kryptografischer Zweitfaktor
- **Kurz-Passwort-Schalter** pro Login-Eintrag, wenn ein Dienst kein längeres Passwort erlaubt
- **Zwischenablage (Android):** natives Mini-Plugin markiert Kopiertes als „sensibel“ — keine System-Vorschau des Inhalts (Android 13+),
  Leeren per clearPrimaryClip; weiterhin keine Berechtigungen
- Tresorformat unverändert (AIPV1); neue Felder sind additiv. Ein v1.0-Gerät verwirft sie beim Zusammenführen still.
- **Security-Audit run-2** (13 Funde, alle gefixt): Sperrbildschirm behält keine getippte Passphrase mehr (Fehlversuch, Verstecken);
  Typwechsel beim Bearbeiten fragt nach und nennt die Felder, die verloren gehen; Passwort-Anzeige-Schalter setzt sich je Eintrag zurück;
  Idle-Sperre gilt auch auf dem Aegis-Code-Bildschirm; Fehlversuchs-Bremse überlebt Neustart; OpenPGP-Leser mit eigener AES-Blockchiffre
  (20 MB in < 1 s statt 5 s/900 MB), Quick-Check vor der Volltext-Entschlüsselung, max. 4 SKESK-Pakete, streamendes Inflate mit Abbruch
  (Deflate-Bombe); Import-Dubletten nur bei wirklich gleichem Inhalt (TOTP/URL/Notizen/Kartendaten zählen), Notiz-Kürzung wird gemeldet,
  Geheimnisse vor dem Freitext; Clipboard-Leeren nativ auch im Hintergrund (bis Android die App einfriert), Doku zur 1-h-Systemlöschung
  auf Android 13+ präzisiert; Aegis-QR-PNG wird aus dem Cache gelöscht; Kategorien/Titel ohne Steuer- und Nullbreiten-Zeichen,
  „Alle“-Chip ohne Sentinel, hängender Filter behoben; APK-Endkontrolle prüft allowBackup verankert; qr.js + Test-Fixtures im Repo im Klartext.

## v1.0 — 2026-09-11
Erstes Release. Offline-Passwort-Manager für Android/GrapheneOS im Alien-Investor-Stil.

- Einträge mit Titel, Nutzername, Passwort, URL, Notizen, TOTP, Favorit; Suche; Detailansicht mit Kopier-Buttons
- Argon2id (32/64/128 MiB, Selbstmessung beim Einrichten) + AES-256-GCM; Datenschlüssel per Passphrase verpackt, Kopfdaten als AAD authentisiert
- Auto-Lock nach Inaktivität und im Hintergrund (sofort bis 5 min); Zwischenablage mit Auto-Löschen (15/30/60 s)
- Passwort-Generator: Zeichen (8–64) und Diceware (EFF Large Wordlist), Entropie-Anzeige
- TOTP pro Eintrag (SHA-1/256/512, 6–8 Stellen), Passwort-Gesundheit (doppelt / kurz / alt)
- Verschlüsseltes `.vault`-Backup und Zusammenführen zwischen Geräten (neuere Änderung gewinnt, Löschungen ein Jahr mitgeführt)
- CSV-Import aus Proton Pass, KeePassXC, Bitwarden und generischen Exporten
- Härtung: keine Berechtigungen (kein INTERNET), FLAG_SECURE, allowBackup=false, CSP ohne unsafe-inline und mit connect-src 'none', Import-Grenzen für Argon2-Parameter, Feld-Whitelist auch beim Entsperren, Vendor-Hash-Prüfung im Build
- Deutsch/Englisch, Handbuch in der App, zwei Farbschemata
