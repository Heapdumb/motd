# Heapdumb MOTD-Designer

Website, auf der man den Text für die Serverliste von Minecraft gestaltet: https://motd.heapdumb.de/

Alles läuft im Browser. Es gibt keinen Server, nichts zu installieren und nichts zu bauen.

## Am PC ansehen

`index.html` im Browser öffnen. Das Speichern als Bild geht so nicht, dafür braucht es einen kleinen Server:

```bash
python3 -m http.server 4000
```

Dann http://localhost:4000 öffnen.

## Wo was steht

| Datei | Inhalt |
|---|---|
| `index.html` | die Seite mit den englischen Texten |
| `js/language.js` | die deutschen Texte, Sprache und Darkmode |
| `js/text.js` | Farben, Verläufe und die Umwandlung in `server.properties`, MiniMessage und `&`-Codes |
| `js/font.js` | die Pixelschrift und das Zeichnen der Vorschau |
| `js/app.js` | Textfeld, Knöpfe, Beispiele (ganz oben), Server-Icon, Teilen |

Die Pixelschrift ist selbst gezeichnet und nicht die von Minecraft. Die Breite von Sonderzeichen wie ★ ist geschätzt, zentrierte Zeilen damit können ein paar Pixel daneben liegen.

## Online stellen (einmalig)

1. Öffentliches Repository `motd` anlegen und alles pushen.
2. Bei der Domain einen DNS-Eintrag anlegen: Typ `CNAME`, Name `motd`, Ziel `heapdumb.github.io`.
3. Auf GitHub: *Settings → Pages*, bei *Source* **Deploy from a branch** und den Branch mit `/ (root)` wählen. Bei *Custom domain* muss `motd.heapdumb.de` stehen.
4. Sobald es anklickbar ist, **Enforce HTTPS** einschalten.
