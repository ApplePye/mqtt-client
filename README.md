# MQTT Web Client

Gruppenprojekt für fünf Studierende: ein **MQTT-Client als Web-App**, mit dem man sich
mit einem MQTT-Broker verbindet, Topics abonniert, eingehende Nachrichten übersichtlich
untersucht und selbst Nachrichten veröffentlicht.

Die Arbeit ist in **fünf Arbeitspakete (AP1–AP5)** aufgeteilt, die nur über zwei klar
definierte **Schnittstellen** miteinander sprechen. Jede Person übernimmt ein Arbeitspaket
und kann es weitgehend unabhängig von den anderen entwickeln und testen.

> **Stand des Repos:** Grundgerüst. Alle Schnittstellen sind definiert, die App startet und
> zeigt Platzhalter, aber es gibt **noch keine Funktionalität**. Alle Stellen, an denen ihr
> arbeiten müsst, sind mit `TODO(AP1)` … `TODO(AP5)` markiert.

---

## Inhalt

- [Schnellstart](#schnellstart)
- [Technik](#technik)
- [Architektur](#architektur)
- [Die Schnittstellen](#die-schnittstellen)
- [Arbeitspakete](#arbeitspakete)
  - [AP1 – MQTT-Verbindungsschicht](#ap1--mqtt-verbindungsschicht)
  - [AP2 – Nachrichten- & Topic-Verwaltung](#ap2--nachrichten---topic-verwaltung)
  - [AP3 – Steuerung: Verbindung, Subscriptions, Publish](#ap3--steuerung-verbindung-subscriptions-publish)
  - [AP4 – Nachrichtenansicht](#ap4--nachrichtenansicht)
  - [AP5 – Dashboard](#ap5--dashboard)
- [Meilensteine](#meilensteine)
- [Zusammenarbeit & Regeln](#zusammenarbeit--regeln)
- [Definition of Done](#definition-of-done)
- [Links](#links)

---

## Schnellstart

Voraussetzung: [Node.js](https://nodejs.org/) ≥ 22.

```bash
npm install          # Abhängigkeiten installieren
npm run dev          # Entwicklungsserver mit den ECHTEN Implementierungen
npm run dev:fakes    # Entwicklungsserver mit den FAKE-Implementierungen (siehe Meilenstein 1)
npm test             # Unit-Tests (Vitest) einmal ausführen
npm run test:watch   # Unit-Tests im Watch-Modus
npm run lint         # ESLint, prüft u. a. die Paketgrenzen
npm run build        # Typprüfung + Produktions-Build
```

### Online in GitHub Codespaces

**AP2 wird vollständig online in [GitHub Codespaces](https://docs.github.com/de/codespaces) bearbeitet.**
Eine lokale Installation ist dafür nicht nötig.

1. Auf der GitHub-Seite des Repos: **Code → Codespaces → Create codespace on main**.
2. Warten, bis die Einrichtung fertig ist (`npm ci` läuft automatisch).
3. Im Terminal des Codespace arbeiten, z. B. `npm run test:watch`. Bei `npm run dev` öffnet sich
   die App über den weitergeleiteten Port 5173.
4. Änderungen im Codespace committen und pushen, dann wie gewohnt einen Pull Request öffnen.

Hinweise:

- `github.dev` (Taste `.` im Repo) reicht **nicht**: Dort gibt es kein Terminal.
- Das Freikontingent für Codespaces ist begrenzt. Den Codespace nach der Arbeit stoppen und den
  Verbrauch in den GitHub-Einstellungen unter *Billing* im Blick behalten.
- Nicht gepushte Änderungen gehen verloren, wenn der Codespace gelöscht wird.

## Technik

| Bereich    | Werkzeug                                                     |
| ---------- | ------------------------------------------------------------ |
| Sprache    | TypeScript (strict)                                          |
| UI         | React 19                                                     |
| Build      | Vite                                                         |
| MQTT       | [MQTT.js](https://github.com/mqttjs/MQTT.js) (Paket `mqtt`)  |
| Tests      | Vitest                                                       |
| Linting    | ESLint                                                       |

**Wichtig:** Ein Browser kann keine rohen TCP-Verbindungen öffnen. MQTT läuft im Browser deshalb
immer **über WebSockets** (`ws://…` bzw. `wss://…`). Der Broker braucht dafür einen
WebSocket-Listener. Öffentliche Test-Broker:

| Broker              | URL                                   |
| ------------------- | ------------------------------------- |
| Eclipse Mosquitto   | `wss://test.mosquitto.org:8081`       |
| HiveMQ              | `wss://broker.hivemq.com:8884/mqtt`   |
| lokal (siehe unten) | `ws://localhost:9001`                 |

Öffentliche Broker sind für alle sichtbar: Schickt keine persönlichen Daten darüber und
verwendet eindeutige Topic-Präfixe (z. B. `kdp2026/<teamname>/…`).

### Lokaler Broker

Für Tests ohne Internet und ohne fremde Mitleser gibt es einen lokalen
[Mosquitto](https://mosquitto.org/) mit WebSocket-Listener. Voraussetzung: [Docker](https://docs.docker.com/get-docker/).

```bash
docker compose up -d     # Broker starten (Konfiguration: mosquitto.conf)
docker compose logs -f   # Log ansehen
docker compose down      # Broker beenden
```

| Port   | Protokoll          | Verwendung                                      |
| ------ | ------------------ | ----------------------------------------------- |
| `9001` | MQTT über WebSocket | die Web-App: Broker-URL `ws://localhost:9001`   |
| `1883` | MQTT über TCP       | Kommandozeile, z. B. `mosquitto_pub -t test -m hallo` |

Der Broker erlaubt anonyme Verbindungen und speichert nichts auf der Platte. Er ist nur für den
eigenen Rechner gedacht.

**Integrationstest des echten Clients** (`src/mqtt/MqttJsClient.integration.test.ts`): Er läuft nur,
wenn eine Broker-URL gesetzt ist, und wird sonst übersprungen.

```bash
MQTT_WS_URL=ws://localhost:9001 npm test
```

---

## Architektur

```mermaid
flowchart LR
    subgraph UI["React-UI"]
        AP3["<b>AP3</b><br/>Steuerung<br/>Verbindung · Subscriptions · Publish"]
        AP4["<b>AP4</b><br/>Nachrichtenansicht<br/>Topic-Baum · Liste · Details · Diagramm"]
        AP5["<b>AP5</b><br/>Dashboard<br/>Wert · Schalter · Ampel"]
    end

    A{{"Schnittstelle A<br/><code>MqttClient</code>"}}
    B{{"Schnittstelle B<br/><code>MessageStore</code>"}}

    AP1["<b>AP1</b><br/>MQTT-Verbindungsschicht<br/>(MQTT.js)"]
    AP2["<b>AP2</b><br/>Nachrichten- &amp; Topic-Verwaltung<br/>(reine Logik)"]
    Broker[("MQTT-Broker")]

    AP3 -- nutzt --> A
    AP4 -- nutzt --> B
    AP5 -- nutzt --> A
    AP5 -- nutzt --> B
    AP1 -. implementiert .-> A
    AP2 -. implementiert .-> B
    AP1 <-- WebSocket --> Broker
    AP1 == "onMessage → add<br/>(src/app/services.ts)" ==> AP2
```

- **AP3 kennt nur Schnittstelle A**, **AP4 nur Schnittstelle B**, **AP5 nutzt beide.**
- AP1 und AP2 kennen sich gegenseitig **nicht**. Verbunden werden sie an genau einer Stelle,
  der **Kompositionswurzel** [`src/app/services.ts`](src/app/services.ts):
  `mqtt.onMessage((m) => messages.add(m))`.
- Die React-Komponenten greifen über die Hooks in [`src/app/hooks.ts`](src/app/hooks.ts) auf die
  Services zu (`useMqttClient`, `useConnectionStatus`, `useSubscriptions`, `useMessageStore`,
  `useMessageStoreSnapshot`).

### Projektstruktur und Zuständigkeiten

```
src/
├── contracts/                 ★ Schnittstellenvertrag – Änderungen nur gemeinsam (siehe Regeln)
│   ├── types.ts                   gemeinsame Domänentypen (QoS, MqttMessage, ConnectionOptions …)
│   ├── MqttClient.ts              Schnittstelle A
│   ├── MessageStore.ts            Schnittstelle B
│   └── index.ts
├── app/                       ★ Integrationsschicht – gehört allen, Änderungen absprechen
│   ├── services.ts                Kompositionswurzel: erzeugt und verdrahtet die Implementierungen
│   ├── hooks.ts                   React-Hooks für den Zugriff auf die Services
│   ├── servicesContext.ts, ServicesProvider.tsx
│   ├── Placeholder.tsx            Platzhalter des Grundgerüsts (am Ende entfernen)
│   └── notImplemented.ts          Platzhalter des Grundgerüsts (am Ende entfernen)
├── mqtt/                      AP1
│   ├── MqttJsClient.ts            echte Implementierung von MqttClient
│   ├── FakeMqttClient.ts          Fake für die anderen APs (Meilenstein 1)
│   └── FakeMqttClient.test.ts
├── store/                     AP2
│   ├── InMemoryMessageStore.ts    echte Implementierung von MessageStore
│   ├── FakeMessageStore.ts        Fake für AP4 (Meilenstein 1)
│   ├── topicMatches.ts            Wildcard-Matching (+, #)
│   ├── decodePayload.ts           JSON / Text / Binär
│   └── *.test.ts
├── ui/control/                AP3
│   ├── ConnectionPanel.tsx        Verbindungsformular + Profile
│   ├── ConnectionStatusBadge.tsx  Statusanzeige in der Kopfzeile
│   ├── ProfileRepository.ts       Profile im localStorage (interne Schnittstelle von AP3)
│   ├── SubscriptionPanel.tsx      Abos anlegen/entfernen
│   ├── PublishPanel.tsx           Nachrichten veröffentlichen
│   └── ProfileRepository.test.ts
├── ui/messages/               AP4
│   ├── MessagesView.tsx           Container, hält den gemeinsamen UI-Zustand (Auswahl, Filter …)
│   ├── TopicTree.tsx
│   ├── MessageList.tsx
│   ├── MessageDetail.tsx
│   └── ValueChart.tsx
├── ui/dashboard/              AP5
│   ├── DashboardView.tsx          Kacheln anzeigen und bearbeiten
│   ├── tiles.ts                   Kacheltypen und Auswertungslogik
│   ├── DashboardRepository.ts     Speichern, Export, Import
│   └── tiles.test.ts
├── App.tsx                    ★ Seitenlayout (Integrationsschicht)
├── App.css
└── main.tsx
```

Die Paketgrenzen werden von **ESLint geprüft** (`npm run lint`): Wer z. B. in `src/ui/control/`
etwas aus `src/mqtt/` oder `src/store/` importiert, bekommt einen Fehler. Erlaubt sind immer
`src/contracts/` und `src/app/`.

---

## Die Schnittstellen

Die vollständige, kommentierte Definition steht im Code. **Die Kommentare dort sind Teil des
Vertrags**, also z. B. „neueste zuerst“ oder „liefert dieselbe Referenz, solange sich nichts
geändert hat“.

### Schnittstelle A – `MqttClient` ([`src/contracts/MqttClient.ts`](src/contracts/MqttClient.ts))

Bereitgestellt von **AP1**, genutzt von **AP3** und **AP5** (und von der Kompositionswurzel).

| Art          | Methode                                                        |
| ------------ | -------------------------------------------------------------- |
| Zustand      | `getStatus()`, `getLastError()`, `getSubscriptions()`          |
| Aktionen     | `connect(options)`, `disconnect()`, `publish(request)`, `subscribe(sub)`, `unsubscribe(filter)` (alle `async`) |
| Ereignisse   | `onStatusChange(l)`, `onMessage(l)`, `onSubscriptionsChange(l)`, jeweils mit Rückgabe einer Abmelde-Funktion |

Verbindungszustände: `disconnected` → `connecting` → `connected` ⇄ `reconnecting`, jederzeit `error`.

### Schnittstelle B – `MessageStore` ([`src/contracts/MessageStore.ts`](src/contracts/MessageStore.ts))

Bereitgestellt von **AP2**, genutzt von **AP4** und **AP5** (befüllt von der Kompositionswurzel).

| Art          | Methode                                                        |
| ------------ | -------------------------------------------------------------- |
| Ändern       | `add(message)`, `clear()`, `setCapacity(n)`                    |
| Beobachten   | `getSnapshot()` → `{ messages, topicTree, totalReceived, capacity }`, `subscribe(listener)` |
| Abfragen     | `query({ topicFilter, text, since, limit })`, `getHistory(topic)` |
| Hilfen       | `decodePayload(message)` → `{ format, display, json?, numeric? }`, `export('json' \| 'csv', query?)` |

`getSnapshot()` + `subscribe()` sind genau so gebaut, wie Reacts
[`useSyncExternalStore`](https://react.dev/reference/react/useSyncExternalStore) es erwartet. Darum
muss der Schnappschuss **unveränderlich** sein und bei jeder Änderung **neu erzeugt** werden.

### Gemeinsame Typen ([`src/contracts/types.ts`](src/contracts/types.ts))

`QoS`, `ConnectionStatus`, `ConnectionOptions`, `LastWill`, `MqttMessage`, `PublishRequest`,
`Subscription`, `Unsubscribe`.

---

## Arbeitspakete

Jedes Arbeitspaket hat **Pflichtanforderungen** und **Erweiterungen** (für eine bessere Bewertung
bzw. wenn noch Zeit bleibt). Jede Person schreibt die Tests für ihr eigenes Paket.

### AP1 – MQTT-Verbindungsschicht

**Ordner:** `src/mqtt/` · **stellt bereit:** Schnittstelle A · **nutzt:** nur `src/contracts/`

Kapselt die Bibliothek MQTT.js vollständig hinter der Schnittstelle `MqttClient`. Außerhalb von
`src/mqtt/` darf niemand wissen, dass es MQTT.js gibt.

**Pflicht**

1. **`FakeMqttClient`** (Meilenstein 1): simulierte Verbindung, Zufallsnachrichten auf passenden
   Topics, Publish-Echo. Das genaue Soll-Verhalten steht im Dateikommentar.
2. **`MqttJsClient.connect()`**: Verbindung über `ws://`/`wss://` mit allen `ConnectionOptions`
   (Client-ID, Benutzername/Passwort, Keep-Alive, Clean Session, Auto-Reconnect, Last Will).
   Das Promise resolved erst nach dem CONNACK und hat ein Timeout (z. B. 10 s).
3. **Zustandsautomat:** Die Ereignisse von MQTT.js (`connect`, `reconnect`, `offline`, `close`,
   `error`, `end`) werden sauber auf `ConnectionStatus` abgebildet. Jeder Wechsel benachrichtigt
   die Listener genau einmal.
4. **Verständliche Fehlermeldungen** in `getLastError()` bzw. im rejected Promise, z. B.
   „Broker nicht erreichbar“, „Benutzername oder Passwort falsch“, „Zeitüberschreitung“, statt
   roher Fehlercodes.
5. **Subscriptions:** `subscribe`/`unsubscribe` pflegen die Abo-Liste und werten den SUBACK aus:
   Lehnt der Broker ab, wird das Promise rejected und das Abo nicht übernommen. Nach einem
   automatischen Reconnect müssen die Abos wieder bestehen.
6. **Publish** mit QoS und Retain; rejected, wenn nicht verbunden.
7. **Nachrichten** in `MqttMessage` umwandeln (eindeutige `id`, `Uint8Array`-Payload,
   `receivedAt`).
8. **Observer-Verwaltung:** An- und Abmelden von Listenern. Ein Fehler in einem Listener darf die
   anderen nicht blockieren. `getSubscriptions()` liefert eine stabile Referenz.
9. **Lokale Testumgebung:** `docker-compose.yml` + `mosquitto.conf` für einen lokalen Mosquitto
   mit WebSocket-Listener auf Port 9001, im README dokumentiert.
10. **Tests:** die `it.todo`s in `FakeMqttClient.test.ts` (Tipp: `vi.useFakeTimers()`).

**Erweiterungen**

- Integrationstest des `MqttJsClient` gegen den lokalen Mosquitto
- MQTT 5 (`protocolVersion: 5`) als zusätzliche Option, z. B. mit User Properties
- Statistik: Nachrichten pro Sekunde, empfangene/gesendete Bytes
- Begrenzung der Reconnect-Versuche mit wachsenden Wartezeiten (Exponential Backoff)

### AP2 – Nachrichten- & Topic-Verwaltung

**Ordner:** `src/store/` · **stellt bereit:** Schnittstelle B · **nutzt:** nur `src/contracts/`

**Arbeitsumgebung:** [online in GitHub Codespaces](#online-in-github-codespaces)

Reine Logik ohne Netzwerk und ohne React. Dieses Paket lässt sich vollständig mit Unit-Tests
absichern, und genau das ist hier der Schwerpunkt.

**Pflicht**

1. **`FakeMessageStore`** (Meilenstein 1): fest codierte Beispielnachrichten und ein passender
   Topic-Baum (Details im Dateikommentar).
2. **Speicher mit Kapazität:** Ringpuffer, neueste zuerst. Bei Überschreitung wird die älteste
   Nachricht verdrängt. `totalReceived` zählt weiter.
3. **Unveränderliche Schnappschüsse:** `getSnapshot()` liefert dieselbe Referenz, bis sich etwas
   ändert; dann wird ein neues Objekt erzeugt und alle Listener werden benachrichtigt.
4. **Topic-Baum:** wird beim Einfügen *und* Verdrängen inkrementell gepflegt, mit
   `messageCount`, `totalMessageCount`, `lastMessage` und alphabetisch sortierten Kindern.
5. **`topicMatches(filter, topic)`** und **`isValidTopicFilter(filter)`** mit den Wildcards
   `+` und `#` nach MQTT-Spezifikation (inkl. Sonderfall `$SYS`).
6. **`decodePayload`:** JSON (eingerückt) → UTF-8-Text → Hex, dazu `numeric` für Zahlenwerte.
7. **`query`** (Topic-Filter, Freitext, Zeit, Limit) und **`getHistory`**.
8. **`export`** als JSON und als korrektes CSV (Maskierung von Kommas, Anführungszeichen,
   Zeilenumbrüchen).
9. **Tests:** alle `it.todo`s in `topicMatches.test.ts` und `InMemoryMessageStore.test.ts`.
   Ziel: ≥ 90 % Zeilenabdeckung für `src/store/` (`npm i -D @vitest/coverage-v8`,
   `npx vitest run --coverage`).

**Erweiterungen**

- Performance: 10 000 Nachrichten pro Sekunde, ohne dass die UI einfriert. Dazu
  Benachrichtigungen bündeln (z. B. höchstens alle 100 ms) und das mit einem Benchmark-Test belegen.
- Persistenz des Nachrichtenverlaufs in IndexedDB (optional zuschaltbar)
- Erkennung weiterer Formate (z. B. Base64, XML) in `decodePayload`

### AP3 – Steuerung: Verbindung, Subscriptions, Publish

**Ordner:** `src/ui/control/` · **nutzt:** Schnittstelle A über `useMqttClient()`,
`useConnectionStatus()`, `useSubscriptions()`

Alles, womit der Nutzer **Aktionen gegenüber dem Broker** auslöst.

**Pflicht**

1. **`ConnectionPanel`:** Formular für alle `ConnectionOptions` (einschließlich Last Will,
   z. B. in einem aufklappbaren Bereich „Erweitert“). Validierung: URL muss mit `ws://` oder
   `wss://` beginnen; Client-ID per Knopfdruck zufällig erzeugen.
   Ein Knopf zeigt je nach Zustand „Verbinden“ oder „Trennen“. Fehlermeldungen werden angezeigt.
2. **Verbindungsprofile:** `LocalStorageProfileRepository` implementieren. Profile speichern,
   laden, umbenennen und löschen; die `EXAMPLE_BROKERS` als Vorlage anbieten. Zugangsdaten werden
   nur gespeichert, wenn der Nutzer das ausdrücklich will (mit Warnhinweis).
3. **`ConnectionStatusBadge`:** farbige Statusanzeige in der Kopfzeile, bei Fehler mit Meldung.
4. **`SubscriptionPanel`:** Topic-Filter mit QoS abonnieren, aktive Abos auflisten und einzeln
   beenden. Ungültige Filter werden vor dem Absenden abgefangen (eigene Prüfung in AP3), vom
   Broker abgelehnte Abos werden gemeldet. Ohne Verbindung ist das Panel deaktiviert.
5. **`PublishPanel`:** Topic (ohne Wildcards!), Payload (mehrzeilig), QoS, Retain. Knopf
   „JSON prüfen/formatieren“, Rückmeldung bei Erfolg oder Fehler, ohne Verbindung deaktiviert.
6. **Publish-Verlauf:** die letzten 10 veröffentlichten Nachrichten, per Klick erneut ins
   Formular übernehmen.
7. **Tests:** die `it.todo`s in `ProfileRepository.test.ts`.

**Erweiterungen**

- Profile als JSON-Datei exportieren/importieren
- Periodisches Publish (z. B. alle *n* Sekunden, mit Platzhaltern wie `{{counter}}`, `{{timestamp}}`)
- Tastenkürzel (`Strg+Enter` = Publish)
- Komponententests mit React Testing Library

### AP4 – Nachrichtenansicht

**Ordner:** `src/ui/messages/` · **nutzt:** Schnittstelle B über `useMessageStore()`,
`useMessageStoreSnapshot()`

Alles, womit der Nutzer **empfangene Nachrichten untersucht**.

**Pflicht**

1. **`MessagesView`:** hält den gemeinsamen UI-Zustand (ausgewähltes Topic, ausgewählte
   Nachricht, Filtertext, „pausiert“) und reicht ihn per Props an die Teilkomponenten weiter.
2. **`TopicTree`:** Topic-Baum mit Auf- und Zuklappen, Nachrichtenzählern und einer Vorschau des
   letzten Werts. Ein Klick auf einen Knoten filtert die Nachrichtenliste auf dieses Topic und
   alle Unter-Topics.
3. **`MessageList`:** Nachrichten, die neueste oben, mit Uhrzeit, Topic, gekürzter
   Payload-Vorschau, QoS und Retain-Kennzeichen. Dazu gehören:
   - Freitextfilter (über `query`)
   - **Pause/Fortsetzen:** Im pausierten Zustand bleibt die Anzeige stehen, während im Hintergrund
     weiter empfangen wird; angezeigt wird „n neue Nachrichten“.
   - Knöpfe „Leeren“ (`clear`) und „Exportieren“ (Download der Datei aus `export`)
   - Flüssig auch bei 1000 Nachrichten (z. B. nur die ersten *n* rendern oder „mehr laden“)
4. **`MessageDetail`:** Metadaten und Payload passend zum Format (JSON eingerückt, Text, Hex),
   Knopf „In Zwischenablage kopieren“.
5. **`ValueChart`:** Bei numerischen Payloads zeigt ein **selbst gezeichnetes SVG-Liniendiagramm**
   den Verlauf des Topics (aus `getHistory`), mit Achsenbeschriftung, Min/Max und ohne
   Chart-Bibliothek.
6. **Tests:** Reine Hilfsfunktionen (z. B. Skalierung der Diagrammachsen, Zeitformatierung,
   Kürzen der Payload-Vorschau) in eigene Dateien auslagern und mit Vitest testen.

**Erweiterungen**

- Syntax-Hervorhebung bzw. aufklappbare Baumansicht für JSON-Payloads
- Vergleich zweier Nachrichten eines Topics (Diff)
- Mehrere Werte (z. B. JSON-Felder) in einem Diagramm
- Virtualisierte Liste für sehr viele Nachrichten

### AP5 – Dashboard

**Ordner:** `src/ui/dashboard/` · **nutzt:** Schnittstelle A (`publish`, Verbindungsstatus) und
Schnittstelle B (aktuelle Werte)

Die Nutzer stellen sich aus **Kacheln** eine eigene Bedienoberfläche für ihre Geräte zusammen.
Abonnements legt weiterhin AP3 an: Eine Kachel zeigt nur Werte, wenn ihr Topic abonniert ist.
Darauf soll die Oberfläche hinweisen.

**Pflicht**

1. **Kacheln** anlegen, bearbeiten und löschen, jeweils mit Titel und Topic (ohne Wildcards).
2. **Drei Kacheltypen** (siehe `tiles.ts`):
   - **Wert:** letzter Wert mit Einheit und Zeitstempel
   - **Schalter:** veröffentlicht den Ein-/Aus-Payload und zeigt den *empfangenen* Zustand an;
     ohne Verbindung deaktiviert
   - **Ampel:** Farbe abhängig von einstellbaren Schwellwerten (zusätzlich als Text, nicht nur Farbe)
3. Bei JSON-Payloads ein **einzelnes Feld** auswählen (`jsonPath`, z. B. `temp`).
4. **Speichern** im `localStorage`, **Export und Import** als JSON.
5. **Veraltete Werte** kennzeichnen, wenn länger nichts empfangen wurde.
6. **Tests:** die `it.todo`s in `tiles.test.ts`.

**Erweiterungen**

- Kacheln per Drag-and-drop anordnen
- Schieberegler als vierter Kacheltyp

---

## Meilensteine

| # | Ziel | Ergebnis |
| - | ---- | -------- |
| **M1** | **Fakes & Absprachen** | AP1 liefert `FakeMqttClient`, AP2 liefert `FakeMessageStore`. `npm run dev:fakes` zeigt erste Daten. Alle haben die Schnittstellen gelesen; Unklarheiten sind geklärt (ggf. per Vertrags-PR). |
| **M2** | **Kernfunktionen** | Jedes AP erfüllt seine Pflichtanforderungen gegen die Fakes bzw. isoliert per Test. |
| **M3** | **Integration** | `npm run dev` (ohne Fakes) funktioniert mit einem echten Broker durchgängig: verbinden → abonnieren → Nachrichten ansehen → veröffentlichen. |
| **M4** | **Feinschliff** | Erweiterungen, Fehlerfälle, Aufräumen (`Placeholder`, `notImplemented` entfernt), Dokumentation, Präsentation. |

Mit den Fakes sind die Pakete voneinander entkoppelt: AP3, AP4 und AP5 müssen nicht warten, bis AP1 und
AP2 fertig sind. Deshalb hat M1 höchste Priorität für AP1 und AP2.

---

## Zusammenarbeit & Regeln

1. **Branches:** Jedes AP arbeitet auf eigenen Feature-Branches (`ap1/reconnect`,
   `ap4/topic-tree`, …). In `main` kommt nur, was per **Pull Request** von mindestens einer
   anderen Person reviewt wurde.
2. **Eigene Ordner:** Jedes AP ändert nur Dateien in seinem Ordner. Fremde Ordner sind tabu,
   ESLint prüft die Imports.
3. **Schnittstellenvertrag (`src/contracts/`):** Änderungen nur per eigenem Pull Request, dem
   **alle betroffenen APs zustimmen**. Ändert sich eine Schnittstelle, passt der Bereitsteller
   auch seinen Fake an.
4. **Integrationsschicht (`src/app/`, `App.tsx`, `App.css`):** gehört allen. Kleine Änderungen sind
   in Ordnung, aber vorher im Team absprechen.
5. **Neue Abhängigkeiten** (`npm install …`) nur nach Absprache, damit `package-lock.json` keine
   Konflikte erzeugt.
6. **Vor jedem Pull Request:** `npm run lint`, `npm test` und `npm run build` laufen fehlerfrei.

## Definition of Done

Ein Arbeitspaket ist fertig, wenn …

- alle Pflichtanforderungen umgesetzt sind,
- es in seinem Ordner kein `TODO(APx)`, `notImplemented` oder `Placeholder` mehr gibt,
- alle `it.todo`s des Pakets durch echte, grüne Tests ersetzt sind,
- `npm run lint`, `npm test` und `npm run build` ohne Fehler durchlaufen,
- öffentliche Funktionen/Klassen kurz kommentiert sind,
- die App bei M3 mit dem echten Broker funktioniert.

## Links

- MQTT-Einführung: [HiveMQ – MQTT Essentials](https://www.hivemq.com/mqtt/mqtt-essentials/)
- MQTT 3.1.1 Spezifikation, Topics & Wildcards: [Abschnitt 4.7](https://docs.oasis-open.org/mqtt/mqtt/v3.1.1/os/mqtt-v3.1.1-os.html#_Toc398718106)
- [MQTT.js](https://github.com/mqttjs/MQTT.js)
- [Eclipse Mosquitto](https://mosquitto.org/) und das [Docker-Image](https://hub.docker.com/_/eclipse-mosquitto)
- React: [useSyncExternalStore](https://react.dev/reference/react/useSyncExternalStore)
- [Vitest](https://vitest.dev/)
