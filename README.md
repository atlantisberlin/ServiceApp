# Service-App

Tablet/PC-Web-App für Atlantis-Filialen: nimmt Reklamationen, Revisionen (wiederkehrende Geräteprüfung/-wartung) und Werkstatt-Aufträge entgegen, sucht Bestell-/Kundendaten in BigQuery, legt eine Aufgabe im passenden Asana-Projekt an und verschickt eine Bestätigungsmail an den Kunden. Design- und Sicherheits-Zwilling der [RetourenApp](../RetourenApp) — Details zur Architektur-Entscheidung siehe Plan.

**Status:** Phase 0 (Grundgerüst). Die drei eigentlichen Formulare (Reklamation/Revision/Werkstatt-Auftrag) sind noch nicht gebaut — siehe „Offene Punkte" unten.

## Screens (aktueller Stand)

| Screen | Pfad | Funktion |
|---|---|---|
| Gerätefreigabe | `/geraet-anmelden` | Filial-Zugangscode eingeben (ein Code pro Filiale) |
| Mitarbeiter-Anmeldung | `/` (ohne aktive Sitzung) | Name eingeben, Sitzung startet |
| Home | `/` | Drei Kacheln: Reklamation, Revision, Werkstatt-Auftrag |
| Reklamation / Revision / Werkstatt | `/reklamation`, `/revision`, `/werkstatt` | Platzhalter, bis Formularfelder bestätigt sind |

## Setup

```bash
npm install
cp .env.example .env.local
# .env.local befüllen (BigQuery + Asana + Filial-Codes)
npm run dev
```

## Umgebungsvariablen

Alle Variablen sind in `.env.example` dokumentiert. Wichtigste:

- `JWT_SECRET` — Signierschlüssel für Sessions & Geräte-Login (32+ Zeichen, in Produktion Pflicht)
- `BRANCH_CODES` — JSON-Array mit einem Zugangscode pro Filiale
- `GCP_SERVICE_ACCOUNT_JSON` / `GOOGLE_APPLICATION_CREDENTIALS` — BigQuery-Zugang (gleiches Zentrallager-Projekt wie die RetourenApp)
- `ASANA_TOKEN` + `ASANA_REKLAMATION_PROJECT_GID` / `ASANA_REVISION_PROJECT_GID` / `ASANA_WERKSTATT_PROJECT_GID`

## Offene Punkte vor Phase 2-4

Die drei WordPress-Formulare (`form-view/13`, `/15`, `/9` auf `atlantisintra.net`) konnten beim Erstellen dieses Plans nicht abgerufen werden (abgelaufenes SSL-Zertifikat, vermutlich nur intern erreichbar). Vor dem Bau der eigentlichen Erfassungs-Flows müssen geklärt sein:

1. Exakte Felder der drei Formulare (Labels, Pflicht/optional, Dropdown-Werte)
2. Aktuelle Asana-Projekt-/Tag-/Section-Zuordnung pro Formular
3. Wortlaut der heutigen Kunden-Bestätigungsmail (Betreff, Text, Absender)
4. Bedeutung „Revision" bestätigen (Arbeitsannahme: wiederkehrende Tauchgeräte-Wartung)
5. Liste der Filialen + Zugangscode-Vergabe
6. Bestehender SMTP-Zugang (den WordPress heute nutzt) vs. neuer Transactional-Mail-Anbieter

## Phasenplan

- **Phase 0 (aktiv):** Grundgerüst — Security-/Design-Bausteine aus der RetourenApp übernommen, Geräte-Login mit Filial-Codes, Mitarbeiter-Anmeldung, Home-Screen.
- **Phase 1:** Offene Punkte oben klären.
- **Phase 2:** Reklamation (BigQuery-Suche, Erfassung, Fotos, Asana-Submit, Kunden-Mail).
- **Phase 3:** Revision.
- **Phase 4:** Werkstatt-Auftrag.
- **Phase 5:** Pilotbetrieb in einer Filiale, WordPress-Formular parallel weiterlaufen lassen.
- **Phase 6:** Rollout auf alle Filialen, WordPress-Formulare abschalten.
