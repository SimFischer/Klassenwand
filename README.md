# Klassenwand

## [→ Klassenwand jetzt öffnen](https://klassenwand.vercel.app/)

**Für den Unterricht: https://klassenwand.vercel.app/** – Werkzeug auswählen, Aktivität erstellen und den QR-Code zeigen. Kein Konto für Lehrkraft oder Klasse erforderlich.

Eine deutschsprachige Unterrichts-App mit **Wortwolke**, **Text-Pinnwand**, **Umfrage**, **Quiz**, **Gruppen einteilen** und **Glücksrad**. Die Klasse nimmt über einen QR-Code ohne Konto teil. Die Karte „Datei-Pinnwand“ verlinkt in einem neuen Tab auf die separate Pinnwand-App https://pinnwand-bn.vercel.app/ (Fotos und PDFs per QR-Code hochladen). `/b/...` und `/api/boards/...` sind reserviert.

## Hosting und eigene Bereitstellung

Die App läuft auf Vercel mit einer Neon-Datenbank in Frankfurt. Die folgenden Hinweise beschreiben die Einrichtung einer eigenen Instanz. Die GitHub-Repositoryseite zeigt den Quellcode und diese README. Die GitHub-Pages-Adresse leitet über `index.html` zur laufenden App weiter; sie betreibt selbst keinen Next.js-Server und keine Datenbank.

### Kostenlos: Vercel Hobby und Neon Free

Die App kann mit Vercel Hobby und einer PostgreSQL-Datenbank im Neon-Free-Tarif betrieben werden. Gratislimits und die Bedingungen für persönliche, nichtkommerzielle Nutzung beachten. Keine Pro-Testphase und keinen kostenpflichtigen Neon-Tarif aktivieren. Bei ausgeschöpften Limits können Dienste pausieren; es gibt keine Verfügbarkeitsgarantie.

1. Das GitHub-Repository in Vercel importieren und im Hobby-Tarif belassen.
2. Im Projekt unter **Storage** eine **Neon-PostgreSQL-Datenbank im Free-Tarif** verbinden. Als Datenbankregion Frankfurt auswählen. Die gepoolte Verbindungsadresse als `DATABASE_URL` hinterlegen und für Produktion verfügbar machen. Keine Verbindungsdaten in Git einchecken.
3. Ein zufälliges `CRON_SECRET` mit mindestens 32 Zeichen als geschützte Produktionsvariable hinzufügen. `NEXT_TELEMETRY_DISABLED=1` setzen.
4. Erneut bereitstellen. `vercel.json` legt die Funktionsregion Frankfurt fest und führt vor dem Build die Datenbankmigration aus. Ein fehlendes `DATABASE_URL` führt bewusst zu einem fehlgeschlagenen Build, statt eine unvollständige App freizugeben. Vorschauen brauchen eine eigene isolierte Datenbank; Produktionszugangsdaten nicht für fremde Vorschau-Branches freigeben.
5. Die von Vercel angezeigte Produktionsadresse öffnen. Lehrkraft und Klasse verwenden dieselbe Adresse; die Klasse benötigt kein Vercel-Konto. Die Produktionsadresse muss öffentlich erreichbar sein.

Der kostenlose Vercel-Cron ruft den geschützten GET-Endpunkt täglich gegen 03:00 UTC auf. Aktivitäten sind trotzdem exakt ab sieben Tagen nicht mehr erreichbar; die physische Löschung erfolgt beim nächsten erfolgreichen täglichen Lauf. Die Ausführung kann im Hobby-Tarif innerhalb der geplanten Stunde variieren. POST bleibt für andere Cron-Anbieter verfügbar. In Vercel steht kein separater kostenpflichtiger Cron-Dienst an.

### Optional: Render (kostenpflichtig)

Die Datei `render.yaml` ist eine alternative, **kostenpflichtige** Bereitstellungsvorlage für Web-App, PostgreSQL 17 und Aufräum-Cron in Frankfurt. Sie wird für den kostenlosen Vercel-Betrieb nicht benötigt:

**[Klassenwand auf Render bereitstellen](https://render.com/deploy?repo=https%3A%2F%2Fgithub.com%2FSimFischer%2FKlassenwand)**

1. Mit einem Render-Konto öffnen und das Repository freigeben.
2. Den Blueprint prüfen. Er enthält **kostenpflichtige** Ressourcen: einen Webdienst mit 512 MB RAM, eine PostgreSQL-Instanz mit 256 MB RAM und 1 GB Speicher sowie einen Cron-Dienst. Die verbindlichen aktuellen Preise werden vor dem Bestätigen im Render-Dashboard angezeigt. Durch das Einchecken der Datei allein entstehen keine Ressourcen oder Kosten.
3. Bereitstellung erst nach Prüfung von Preisen, Vertrags-/Datenschutzbedingungen und Protokollierung bestätigen. Frankfurt legt den Ausführungsort fest; eine vollständige Datenschutzprüfung des Anbieters ersetzt diese Einstellung nicht. Insbesondere die Anforderung, keine IP-Adressen zu speichern, muss auch für die Infrastruktur erfüllt sein.
4. Render setzt `DATABASE_URL` automatisch und erzeugt ein zufälliges `CRON_SECRET`. Migrationen laufen vor jedem Deploy. Tests und Produktionsbuild laufen während des Builds. Die Datenbank ist nur über das private Netzwerk erreichbar.
5. Nach erfolgreichem Deploy die **von Render angezeigte Webdienst-URL** öffnen und teilen – nicht den GitHub-Link. Die konkrete URL ist erst nach Bereitstellung bekannt.

Der Cron ruft alle 15 Minuten den geschützten Aufräum-Endpunkt über das private Netzwerk auf. Neue Commits auf `main` lösen nach der ersten Einrichtung automatische Deployments aus. Die Vorlage ist aktuell vorbereitet, sie weist noch keine laufende Bereitstellung nach.

## Lokal starten

Voraussetzungen: Node.js **24 LTS**, npm und PostgreSQL 17 (oder eine kompatible aktuelle PostgreSQL-Version). Optional Docker Compose für die lokale Datenbank. Die Hauptversion ist in `package.json` und `.node-version` festgelegt.

```sh
npm ci
cp .env.example .env.local
docker compose up -d db
npm run db:migrate
npm run dev
```

Unter Windows statt `cp`: `Copy-Item .env.example .env.local`. Ohne Docker die Datenbank selbst anlegen und `DATABASE_URL` anpassen. Öffne [localhost:3000](http://localhost:3000). Die App verwendet Webpack, damit auch Windows-Umgebungen ohne Berechtigung für Turbopack-Junctions funktionieren.

Für Tests mit echten Handys muss der Entwicklungsrechner im lokalen Netz erreichbar sein. Öffne die App bereits vor dem Erstellen über dessen Netzwerkadresse: Der QR-Code verwendet die aktuelle Seitenadresse. Für den produktiven Einsatz HTTPS verwenden; für anonyme Gerätekennungen ist die Web-Crypto-API erforderlich.

## Umgebungsvariablen

| Variable       | Bedeutung                                                                                                                                                                                       |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL` | PostgreSQL-Verbindung, z. B. `postgresql://user:password@host:5432/klassenwand`. Bei verwalteten Datenbanken TLS nach Vorgabe des Anbieters konfigurieren; Zertifikatsprüfung nicht abschalten. |
| `CRON_SECRET`  | Zufälliges Secret mit mindestens 32 Zeichen, ausschließlich serverseitig.                                                                                                                       |

Ein Secret lässt sich mit `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` erzeugen. Keine Secrets in Git einchecken. Es gibt keine `NEXT_PUBLIC_`-Secrets.

## Datenbank und Migrationen

`lib/db/schema.ts` definiert das Drizzle-Schema. `lib/db/repository.ts` kapselt Erstellung, Lesen, transaktionale Änderung und Löschung. Nur diese Schicht kennt die Datenhaltung. Jeder Aktivitätsdatensatz enthält den typsicheren Zustand als JSONB. Änderungen sperren seine Zeile mittels `SELECT … FOR UPDATE` und erhöhen die Revision atomar. Das verhindert verlorene Änderungen sowie das Umgehen von Limits durch parallele Requests. Dieser Ansatz ist für Unterrichtsgruppen ausgelegt; sehr große öffentliche Veranstaltungen benötigen eine stärker aufgeteilte Datenhaltung.

```sh
npm run db:generate  # nach Schemaänderungen; DATABASE_URL bei Bedarf als Umgebung setzen
npm run db:migrate  # liest .env.local; bereits angewandte Migrationen werden übersprungen
```

Die initiale SQL-Migration und das Drizzle-Journal sind eingecheckt. In Produktion Migrationen einmal vor dem Start der neuen Version ausführen, nicht in jedem Request. PostgreSQL mit persistentem Speicher betreiben.

## Bedienung

- Startseite: Werkzeug wählen, Frage bzw. Titel und Spalten eingeben, Aktivität erstellen. Der geheime Lehrkraft-Link wird lokal in „Deine Aktivitäten“ gemerkt. Er ist eine Zugangsberechtigung: nur den **Teilnahmelink oder QR-Code** weitergeben.
- Wortwolke: standardmäßig drei Begriffe pro Person, maximal 30 Zeichen. Randzeichen, Leerzeichen und Groß-/Kleinschreibung werden normalisiert. Die häufigste Schreibweise wird angezeigt. Ein Klick oder Enter/Leertaste auf ein Wort blendet es dauerhaft aus. „Ausgeblendete Wörter“ erlaubt Wiederherstellen. Blockierte neue Begriffe erhalten die gleiche Bestätigung wie andere Eingaben und zählen zum persönlichen Limit. Sie werden nicht gespeichert. Beim Zurücksetzen werden Begriffe, Blacklist und persönliche Begriffsbudgets zurückgesetzt; das kurzfristige Rate-Limit bleibt bestehen. PNG-Export enthält die sichtbare Wolke. Unter „Wörter zusammenfassen“ hakt die Lehrkraft ähnliche Begriffe an (z. B. „Freunde“, „Freund“, „Freundschaft“); sie zählen dann als ein Wort, angezeigt wird der häufigste. Gruppen lassen sich wieder trennen; Zurücksetzen löscht sie.
- Umfrage: 2 bis 10 vorgegebene Antworten, wahlweise Einfach- oder Mehrfachauswahl. Jedes Gerät hat genau eine Stimme (bzw. einen Stimmzettel bei Mehrfachauswahl) und kann sie ändern, solange die Abstimmung offen ist. Die Lehrkraft sieht das Ergebnis live als Balken- oder Tortendiagramm, kann jederzeit zwischen beiden wechseln, mit „Nur Diagramm“ groß an der Tafel zeigen, die Abstimmung schließen und die Stimmen zurücksetzen. Für Schüler ist das Ergebnis zunächst verborgen und wird erst über „Ergebnis für Schüler zeigen“ freigegeben. Balken zeigen den Anteil der Personen, die Torte den Anteil aller Stimmen. „Zweite Runde starten“ sichert das Ergebnis der ersten Runde (nur Summen, keine Zuordnung zu Geräten), alle stimmen erneut ab, und das Diagramm zeigt beide Runden im Vergleich (Balken: Anteile mit Veränderung in Prozentpunkten, Torte: zwei Diagramme nebeneinander). Zusätzliche Datenbankmigrationen sind nicht nötig; die Umfragedaten liegen im vorhandenen JSONB-Zustand.
- Umfrage, Modus „Bewertung 1–10“: Die Lehrkraft legt 1 bis 30 Einträge an (Text, Bild oder beides; Bilder wie beim Quiz verkleinert und in `quiz_images` gespeichert) und blendet sie mit „Nächster Eintrag“ nacheinander ein. Schüler sehen nur den aktuellen Eintrag und bewerten ihn von 1 (gar nicht) bis 10 (voll und ganz); die Bewertung lässt sich ändern, solange die Umfrage offen ist. Angezeigt werden Durchschnitt, Anzahl und Verteilung je Eintrag sowie eine Übersicht aller Einträge nach Durchschnitt.
- Quiz: 1 bis 30 Fragen, entweder Auswahlfragen mit 2 bis 4 Antworten (A–D) oder Wahr/Falsch-Fragen (✓/✗), jeweils mit einer richtigen Antwort und 10 bis 90 Sekunden Zeit. Zu jeder Frage kann ein Bild (JPG/PNG/WebP) hinzugefügt werden; es wird im Browser auf höchstens 1.200 px und ca. 400 KB verkleinert, nach dem Erstellen hochgeladen, getrennt vom Aktivitätszustand in der Tabelle `quiz_images` gespeichert, erst ausgeliefert, wenn die Frage an der Reihe ist, und mit der Aktivität gelöscht. Serien-Multiplikator: ab der zweiten richtigen Antwort in Folge ×1,1, dann ×1,2 bis höchstens ×1,5; eine falsche oder fehlende Antwort beendet die Serie. Nach jeder Frage zeigt die Tafel die schnellste richtige Antwort und den Zwischenstand mit Serien, das Handy Punkte, Antwortzeit, Multiplikator, Platz und Abstand zum Platz davor. Schüler treten mit einem selbst gewählten Spitznamen bei (Hinweis: keinen echten Namen verwenden; Zufallsnamen möglich), es gibt kein Konto. Die Lehrkraft startet das Quiz, die Handys zeigen farbige Antwortkacheln. Die Frage wird automatisch aufgelöst, wenn die Zeit abläuft oder alle geantwortet haben. Richtige Antworten bringen 500 bis 1.000 Punkte je nach Schnelligkeit (die ersten zwei Sekunden zählen wegen der Abfrageverzögerung voll). Nach jeder Frage: Verteilung, Lösung und Top 5; am Ende Siegertreppchen. Unpassende Spitznamen kann die Lehrkraft entfernen. Spitznamen und Punkte liegen nur im Aktivitätsdatensatz und werden mit ihm gelöscht; andere sehen nie Gerätekennungen.
- Gruppen einteilen (`/gruppen`): Namen eintragen (einer pro Zeile, mehrere Klassen speicherbar), Anzahl Gruppen oder Personen pro Gruppe wählen und „Tafelansicht öffnen“. Die Tafelansicht (feste 1920×1080-Bühne) legt alle Namen als Stapel in die Mitte; erst nach Klick auf „Gruppen zuweisen“ (oder Leertaste) teilt sie sie reihum mit Flug-Animation in die farbigen Gruppenkarten aus; „Neu mischen“ und „Bunt“ sind dort umschaltbar. Unter „Feinabstimmung“ legt die Lehrkraft vorher unsichtbar für die Klasse fest, wer getrennt bzw. zusammen arbeiten soll, und bewertet Stärken im Thema von 1 bis 5. Die Einteilung (`lib/groups.ts`) sucht per Zufallsstart und Tauschverfahren eine Verteilung, die alle Regeln einhält und Stärken ausgleicht (Summen sowie Anzahl starker/schwacher Personen je Gruppe); nicht erfüllbare Regeln werden nur der Lehrkraft gemeldet. Für die Klasse sieht alles nach Zufall aus.
- Glücksrad (`/rad`, aus der TafelArena übernommen): Namen oder Nummern 1–99 auf das Rad, fair über `crypto.getRandomValues` ziehen, das Rad dreht genau auf das gezogene Feld. Gezogene können vom Rad genommen werden; Namen lassen sich aus einer Klasse der Gruppeneinteilung übernehmen.
- Gruppen einteilen und Glücksrad laufen vollständig im Browser: Namen, Regeln und Stärken liegen nur im localStorage (`klassenwand-klassen`, `klassenwand-gruppen`, `klassenwand-rad`) und werden nie an den Server geschickt.
- Pinnwand: Spalten bearbeiten, schließen, umsortieren oder löschen. Beiträge mit optionalem Kürzel, Antworten und Querverweisen verfassen. Antworten auf Antworten werden in einer Ebene mit Bezugsangabe geführt. Eigene Texte können zehn Minuten lang geändert oder gelöscht werden. Ein gelöschter Hauptbeitrag entfernt auch seine Antworten. Gelöschte Bezüge zeigen einen neutralen Hinweis.
- Moderation: Beiträge und Antworten ein- oder ausblenden, freigeben oder löschen. Im Freigabe-Modus bleiben neue Beiträge und spätere Schüleränderungen bis zur Freigabe für andere unsichtbar. Eigene wartende Beiträge sind für das jeweilige Gerät sichtbar. Ausgeblendete Beiträge bleiben für die Lehrkraft blass sichtbar. Hauptbeiträge lassen sich per Drag & Drop oder über „Verschieben“ samt Antworten in andere Spalten und vor andere Beiträge verschieben.
- Export: „Drucken / PDF“ verwendet ein eigenes Print-Stylesheet. In der Lehrkraft-Ansicht enthält der Druck alle Spalten, Beiträge und Antworten, einschließlich als ausgeblendet oder wartend markierter Inhalte. Im Browser „Als PDF speichern“ wählen. Vollbild und QR-Anzeige stehen in beiden Host-Ansichten bereit.

## Rechte, Datenschutz und Grenzen

- Zufällige Aktivitäts-ID mit 64 Bit Entropie; unabhängiger Host-Schlüssel mit 256 Bit, serverseitig nur als SHA-256-Hash gespeichert. API-Übertragung im Header `x-host-key`, Prüfung mit `timingSafeEqual` gegen gleich lange Hashes.
- Zufällige Gerätekennung als UUID in `localStorage` und Header `x-participant-id`; keine Namen, Konten oder IP-Adressen als Identifikator. Fremde Gerätekennungen, Host-Hashes und Rohdaten werden nicht in API-Snapshots ausgegeben. Benutzertexte werden ausschließlich als React-Text gerendert.
- Pro Gerät/Aktivität maximal 20 Schreibaktionen pro Minute und bei Pinnwänden 100 Beiträge einschließlich Antworten. Wortwolkenbudget konfigurierbar von 1 bis 20. Maximal 1.000 Geräte, 10.000 gespeicherte Worteinreichungen bzw. 3.000 Pinnwandbeiträge und 12 Spalten. Die API begrenzt JSON-Bodys auf 16 KiB.
- Aktivitätserstellung: zehn pro Gerätekennung und Stunde sowie global 200 pro Stunde, persistent in PostgreSQL. Schüler können durch Löschen ihres Browserspeichers eine neue Kennung erzeugen. Diese einfachen Limits sind kein Schutz gegen gezielte verteilte Angriffe; am Hosting können anonyme globale Request-Limits ergänzt werden.
- Live-Polling alle 2,5 Sekunden mit `?since=<revision>`, `{ unchanged: true }` bei unverändertem Zustand, exponentiellem Backoff bis 30 Sekunden und Pause bei verborgenem Tab. Keine WebSockets.
- Keine Cookies, Analytics, externen CDNs oder Google Fonts. Systemschriften, QR-Code und Layoutbibliothek werden lokal ausgeliefert. `d3-cloud` ist BSD-3-Clause-lizenziert (vergleichbare freie Bibliothek); weitere Lizenzen liegen in den jeweiligen npm-Paketen. Host-URLs werden durch `Referrer-Policy: no-referrer` nicht als Referrer weitergegeben. API-Antworten sind `no-store`.
- Aktivitäten sind **exakt sieben Tage** erreichbar. Sowohl Server-Seiten als auch sämtliche API-Lese-/Schreibzugriffe prüfen `expiresAt`. Abgelaufene Aktivitäten liefern sofort 404. Die Lehrkraft kann jederzeit vollständig löschen.
- Vor produktivem Betrieb **Impressum und Datenschutzerklärung vervollständigen**, EU-Hosting auswählen und Auftragsverarbeitung klären. Zugriffslogs von Next.js-Hosting und Reverse-Proxy dürfen keine IP-Adressen oder geheime Host-URLs aufbewahren. Der Anwendungscode schreibt keine solchen Logs. Backups und deren Löschfristen liegen in der Verantwortung des Betreibers; die physische Löschung in der laufenden Datenbank entfernt keine externen Backups.
- Lokale Aktivitätslinks werden nach Ablauf nicht mehr dargestellt. Auf gemeinsam genutzten Geräten die Links aus dem Verlauf entfernen bzw. Browserspeicher löschen. Der lokale Verlauf ist kein Wiederherstellungssystem: Bei Verlust des geheimen Links kann die Lehrkraft ihn nicht zurücksetzen.

## Deployment

Die App braucht einen Node.js-Server (kein statischer Export/GitHub Pages) und eine PostgreSQL-Datenbank. Sie ist unabhängig von einem bestimmten Hosting-Anbieter.

```sh
npm ci
npm run db:migrate
npm run build
npm start
```

`DATABASE_URL` und `CRON_SECRET` als geschützte Servervariablen hinterlegen. HTTPS und korrekte Weiterleitung von Host/Protokoll konfigurieren. Mehrere Instanzen können dieselbe Datenbank nutzen. Secrets und Datenbank nicht in Browser-Bundles einbetten. Der Code ist für EU-Hosting vorbereitet; dieser Commit richtet keinen Hosting-Vertrag oder produktive Datenbank ein.

## Aufräum-Cron

Mindestens stündlich, empfohlen alle 15 Minuten:

```sh
curl --fail --request POST https://DEINE-DOMAIN/api/cron/cleanup \
  --header "Authorization: Bearer $CRON_SECRET"
```

Beispiel für einen System-Cron (Secret über die geschützte Umgebung des Jobs laden):

```cron
*/15 * * * * curl --fail --silent --show-error --request POST https://DEINE-DOMAIN/api/cron/cleanup --header "Authorization: Bearer $CRON_SECRET"
```

Der Endpunkt erlaubt POST und für Vercel Cron auch GET, jeweils ausschließlich mit gültigem Bearer-Secret. Antwort: `{"deleted": <Anzahl>}`. Er löscht abgelaufene Aktivitäten einschließlich aller Wörter, Blacklists, Beiträge, Antworten und Gerätebudgets sowie abgelaufene Erstellungszähler. Fehlgeschlagene Cron-Jobs beim Anbieter überwachen. Bei gestörtem Cron bleiben Aktivitäten weiterhin sofort ab Ablauf unzugänglich; die physische Löschung erfolgt beim nächsten erfolgreichen Lauf.

## Qualität prüfen

```sh
npm test
npm run typecheck
npm run build
```

Unit-Tests prüfen Normalisierung, häufigste Schreibweise, Blacklist und Wiederherstellung, Schlüsselprüfung, Zehn-Minuten-Regel, Moderation, Antworten, Freigaben und Limits. API-Integrationstests verwenden eine echte eingebettete PostgreSQL-Engine (PGlite, nur als Testabhängigkeit), führen die SQL-Migration aus und prüfen Erstellung, Polling, Blacklist, Löschung, Ablauf und Cron-Authentifizierung ohne externe Datenbank.

Eine GitHub-Actions-Vorlage liegt unter `ci/github-actions.yml`. Zur Aktivierung mit einem dafür berechtigten GitHub-Zugang nach `.github/workflows/checks.yml` kopieren. Der für die erstmalige Übertragung verfügbare OAuth-Zugang besitzt keine Berechtigung zum Anlegen von Workflows; deshalb ist die CI noch nicht automatisch aktiv.

## Struktur

```text
app/w, app/t, app/u, app/q  Schüler- und Lehrkraftseiten (Wortwolke, Pinnwand, Umfrage, Quiz)
app/api/w, app/api/t, app/api/u, app/api/q  getrennte Werkzeug-Endpunkte
app/api/activities   Erstellung
app/api/cron/cleanup Löschung abgelaufener Daten
components           QR, Wolke, Text-Pinnwand, gemeinsame Aktivitätsansicht
lib/wordcloud        Normalisierung, Blacklist, Aggregation
lib/board            Pinnwand-Aktionen und Rechte
lib/poll             Umfrage-Stimmen, zweite Runde und Auswertung
lib/quiz             Quiz-Ablauf, Punkte, Serien, Bildprüfung und öffentliche Sicht
lib/db               PostgreSQL/Drizzle und Repository
lib                  gemeinsame Validierung, Rechte, Polling, Serialisierung
drizzle              versionierte Datenbank-Migrationen
tests                Unit- und API-Integrationstests
```
