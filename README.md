# MotoLine

Shop-Seite für individuelle, 3D-gedruckte E-Scooter-Kennzeichen. Kunden können mehrere
verschiedene Kennzeichen (je bis zu 3 Zeichen oben/unten) in den Warenkorb legen, sehen
eine Live-Vorschau und bezahlen direkt per PayPal. Nach erfolgreicher Zahlung landet die
Bestellung automatisch als Nachricht - inklusive Druckbild pro Kennzeichen - in einem
Discord-Kanal deiner Wahl.

Gebaut mit Next.js (App Router) + Tailwind CSS, damit die Bezahl-Logik (PayPal-Keys,
Preisberechnung) serverseitig bleibt und nie im Browser landet.

## Wie die Bezahlung funktioniert

1. Der Kunde konfiguriert das Kennzeichen und gibt seine Lieferadresse ein.
2. Beim Klick auf den PayPal-Button ruft der Browser `/api/paypal/create-order` auf.
   Der **Preis wird dort serverseitig aus der Menge berechnet** - der Browser kann den
   Preis also nicht manipulieren.
3. Nach der Freigabe durch den Kunden ruft der Browser `/api/paypal/capture-order` auf.
   Der Server zieht das Geld über die PayPal-API ein und schickt dir danach automatisch
   eine Nachricht mit allen Bestelldetails an deinen Discord-Webhook.

## Einrichtung

### 1. Abhängigkeiten installieren

```bash
npm install
```

### 2. PayPal-App anlegen

1. Gehe zu [developer.paypal.com/dashboard/applications](https://developer.paypal.com/dashboard/applications)
   und logge dich mit deinem PayPal-Konto ein.
2. Erstelle eine neue App im Bereich **Sandbox** (zum Testen) - Client ID und Secret
   werden dir angezeigt.
3. Trage sie in eine lokale `.env.local` ein (siehe `.env.example`):

   ```
   PAYPAL_ENV=sandbox
   PAYPAL_CLIENT_ID=...
   PAYPAL_CLIENT_SECRET=...
   NEXT_PUBLIC_PAYPAL_CLIENT_ID=...   # gleiche Client ID wie oben
   ```

4. Zum Testen bekommst du im PayPal-Dashboard unter **Sandbox > Accounts** einen
   Test-Käufer-Account, mit dem du den kompletten Kauf-Flow durchspielen kannst, ohne
   echtes Geld zu bewegen.
5. Wenn alles funktioniert: Lege eine **Live**-App im selben Dashboard an, setze
   `PAYPAL_ENV=live` und trage die Live-Zugangsdaten ein (lokal und in Vercel).

### 3. Discord-Webhook anlegen

1. In Discord: Server-Einstellungen → Integrationen → Webhooks → **Neuer Webhook**.
2. Kanal auswählen, Webhook-URL kopieren.
3. In `.env.local` eintragen:

   ```
   DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/...
   ```

Fehlt die Variable, wird die Bestellung trotzdem angenommen, nur die Discord-Nachricht
entfällt (Fehler landet im Server-Log) - eine Bestellung geht durch eine fehlende
Webhook-URL also nie verloren.

Die Nachricht enthält pro bestelltem Kennzeichen ein eigenes, gerendertes Bild (was du
drucken musst), dazu Kundendaten, Adresse und einen Link zum DHL-Versandmarken-Tool.
Zum Ausprobieren ohne echte Bestellung: `npm run test:order` (schickt eine
Beispielnachricht mit mehreren Kennzeichen an deinen Webhook).

### 4. Lokal starten

```bash
npm run dev
```

Läuft dann auf [http://localhost:3000](http://localhost:3000). Ohne gesetzte
PayPal-Variablen zeigt die Seite an der Stelle des Bezahl-Buttons einen Hinweis statt
abzustürzen - Gestalten, Vorschau und Adressformular lassen sich also auch ohne
PayPal-Zugangsdaten testen.

## Preis & Versand anpassen

In [`src/lib/pricing.ts`](src/lib/pricing.ts):

```ts
export const PLATE_PRICE_EUR = 9.99;
export const SHIPPING_FEE_EUR = 6.19; // DHL "2 kg - Paket" mit Tracking + Haftung
```

## Versicherungsjahr-Label anpassen

Das kleine "GDV 2026"-Label unten auf dem Schild ist bewusst nicht vom Kunden
änderbar (entspricht dem Aufdruck auf echten Versicherungskennzeichen). Es steht fest
in [`src/components/PlatePreview.tsx`](src/components/PlatePreview.tsx) und sollte
angepasst werden, wenn sich die Versicherungsperiode ändert.

## Deployment auf Vercel (mit eigener Domain)

1. Repo zu GitHub pushen (oder `vercel` direkt aus dem Projektordner heraus laufen
   lassen).
2. Auf [vercel.com](https://vercel.com) → **New Project** → Repo auswählen.
3. Unter **Environment Variables** alle Werte aus `.env.example` eintragen (mit den
   **Live**-PayPal-Daten, sobald du live gehst). Alle Werte werden bei Vercel
   automatisch verschlüsselt gespeichert - nichts davon landet im Git-Repo, solange
   du nur `.env.local` benutzt (ist in `.gitignore`).
4. Deployen. Vercel baut die App automatisch bei jedem Push.
5. Domain verbinden: Project → **Settings → Domains** → deine gekaufte Domain
   eintragen und die angezeigten DNS-Einträge (meist ein `CNAME` oder `A`-Record) bei
   deinem Domain-Registrar setzen. Vercel stellt automatisch ein SSL-Zertifikat aus.
6. **Wichtig, danach:** Project → **Firewall** → Rate Limiting aktivieren (siehe
   unten, "Sicherheit") - läuft an der Edge, bevor deine Funktionen überhaupt starten.

## Sicherheit

Was schon eingebaut ist:

- **Preis wird nie vom Browser vorgegeben.** `/api/paypal/create-order` berechnet den
  Betrag serverseitig aus der validierten Warenkorb-Menge. Ein manipulierter Request
  kann den Preis nicht verändern - PayPal selbst würde das auch nicht zulassen.
- **Bestellinhalt kann nicht nachträglich gefälscht werden.** Früher hätte ein Kunde
  theoretisch 1 billiges Kennzeichen bezahlen und beim Abschluss-Request einen viel
  größeren Warenkorb angeben können, der dann kostenlos gedruckt worden wäre. Jetzt
  wird das, was tatsächlich bestellt wurde, in PayPals eigenem `custom_id`-Feld
  hinterlegt und beim Capture direkt von PayPal zurückgelesen (nicht mehr aus dem
  Request des Kunden) - siehe [`src/lib/validation.ts`](src/lib/validation.ts)
  (`encodeCartForPayPal` / `decodeCartFromPayPal`).
- **Eingaben sind begrenzt und bereinigt**: Kennzeichen-Text auf `A-Z0-9`, max. 3
  Zeichen; Adressfelder auf 200 Zeichen; max. 9 verschiedene Designs und 50 Stück pro
  Bestellung (siehe [`src/lib/validation.ts`](src/lib/validation.ts)).
- **Security-Header** (CSP, HSTS, X-Frame-Options, etc.) auf jeder Antwort - siehe
  [`next.config.ts`](next.config.ts). Die Content-Security-Policy erlaubt bewusst nur
  `'self'` plus die PayPal-Domains, die der Bezahl-Button wirklich braucht.
- **Rate-Limiting pro IP** auf beiden API-Routen (10 Requests/Minute) als zusätzliche
  Bremse gegen Missbrauch/Spam.
- **Secrets bleiben serverseitig.** `PAYPAL_CLIENT_SECRET` und `DISCORD_WEBHOOK_URL`
  werden nie an den Browser geschickt (nur `NEXT_PUBLIC_PAYPAL_CLIENT_ID`, das ist
  bei PayPal absichtlich öffentlich).

Was du zusätzlich selbst einschalten solltest:

- **Vercel Firewall Rate Limiting** (Dashboard → Project → Firewall). Das eingebaute
  Rate-Limiting im Code ist nur pro Server-Instanz und daher kein vollständiger
  Schutz auf Vercels verteilter Infrastruktur - die Firewall-Regel läuft an der Edge
  vor jeder Instanz und ist die eigentliche Verteidigungslinie in Produktion.
- **PayPal-Benachrichtigungen** im PayPal-Dashboard aktiv lassen, damit du bei
  ungewöhnlichen Zahlungen (z.B. Streitfällen/Chargebacks) sofort eine E-Mail bekommst.

Bekannte, bewusst nicht geschlossene Lücke: Die Lieferadresse selbst kommt weiterhin
aus dem Request des Kunden beim Bezahl-Abschluss, nicht aus PayPals eigenen Daten.
Ein Angreifer könnte also theoretisch eine fremde, bereits genehmigte Bestell-ID
abgreifen und seine eigene Lieferadresse unterschieben - dafür müsste er aber live
den Netzwerkverkehr eines anderen Käufers mitlesen, während der gerade bezahlt.
Der Bestellinhalt (was gedruckt wird) ist davon nicht betroffen, das ist bereits
über `custom_id` abgesichert. Sag Bescheid, falls du das auch noch dichtmachen willst
(würde bedeuten, die Adresse ebenfalls über PayPals Shipping-Objekt laufen zu lassen).

## Rechtlicher Hinweis

Das Produkt ist als Ersatz/Halter für ein bereits bestehendes, gültiges
Versicherungskennzeichen gedacht, nicht als amtliches Dokument. Der entsprechende
Hinweistext auf der Seite (in [`src/components/ShopClient.tsx`](src/components/ShopClient.tsx))
sollte vor dem Live-Gang noch einmal von dir geprüft/angepasst werden.
