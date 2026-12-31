// Sprache und Darkmode, wie auf der Homepage. Die englischen Texte stehen im HTML, die deutschen hier.
const $ = id => document.getElementById(id);
const DE = {
    navProjects: 'Projekte', h1: 'MOTD-Designer', intro: 'Die MOTD ist der Text unter deinem Servernamen in der Serverliste von Minecraft.',
    textLabel: 'Dein Text, zwei Zeilen', undo: 'Rückgängig', redo: 'Wiederholen', hint: 'Markiere einen Teil, um nur den zu ändern. Ohne Markierung ändert ein Klick alles.',
    colorH: 'Farbe', custom: 'Eigene Farbe', plain: 'Stile entfernen', gradientH: 'Verlauf', blend: 'Anwenden', styleH: 'Stil', centerH: 'Zentrieren', line1: 'Zeile 1', line2: 'Zeile 2',
    iconH: 'Server-Icon', iconP: 'Jedes Bild geht. Wir schneiden es auf 64 × 64 Pixel zu. Leg die Datei neben server.properties.', iconPick: 'Bild auswählen', iconSave: 'server-icon.png laden', iconOff: 'Entfernen',
    exampleH: 'Beispiele', exampleP: 'Sie ersetzen deinen Text. Du kannst das rückgängig machen.',
    outH: 'Auf deinen Server bringen', tabAnd: '&-Codes', copy: 'Kopieren', simple: 'Nur die 16 Farben benutzen',
    shareH: 'Anderen zeigen', shareP: 'Im Link steckt dein Text, aber nicht dein Icon.', share: 'Link kopieren', picture: 'Als Bild speichern',
    importH: 'Du hast schon eine MOTD?', importP: 'Füg sie hier ein, zum Beispiel die Zeile aus server.properties.', importGo: 'Laden',
    missingH: 'Diese Seite gibt es nicht', missingP: 'Vielleicht steckt in der Adresse ein Tippfehler.', missingGo: 'Zum MOTD-Designer',
    imprint: 'Impressum', privacy: 'Datenschutz',
    foot: 'Heapdumb. Kein offizielles Minecraft-Produkt. Nicht von Mojang oder Microsoft genehmigt oder mit ihnen verbunden.',
};
let lang = 'en';
const listeners = [], onLanguage = run => { listeners.push(run); run(); };
const say = (de, en) => lang === 'de' ? de : en;
const remember = (key, value) => { try { localStorage.setItem(key, value); } catch { /* dann eben nur für jetzt */ } };
const recall = key => { try { return localStorage.getItem(key); } catch { return null; } };

const keyed = [...document.querySelectorAll('[data-k]')], EN = Object.fromEntries(keyed.map(e => [e.dataset.k, e.textContent]));
function setLang(next) {
    lang = document.documentElement.lang = next;
    for (const e of keyed) e.textContent = (lang === 'de' && DE[e.dataset.k]) || EN[e.dataset.k];
    for (const [id, page] of [['home', ''], ['projects', 'projects.html'], ['imprint', 'impressum.html'], ['privacy', 'datenschutz.html']]) $(id).href = `https://heapdumb.de/${page}?lang=${lang}`;
    $('lang').setAttribute('aria-checked', lang === 'en');
    listeners.forEach(run => run());
}
const asked = new URLSearchParams(location.search).get('lang'), known = l => l === 'de' || l === 'en';
$('lang').onclick = () => {
    setLang(lang === 'de' ? 'en' : 'de');
    if (asked) history.replaceState(null, '', location.pathname + location.hash);
    remember('lang', lang);
};

const isDark = () => document.documentElement.dataset.theme === 'dark';
const labelTheme = () => {
    $('theme').title = isDark() ? say('Heller Modus', 'Light mode') : say('Dunkler Modus', 'Dark mode');
    $('theme').setAttribute('aria-label', $('theme').title);
};
$('theme').onclick = () => {
    document.documentElement.dataset.theme = isDark() ? 'light' : 'dark';
    remember('theme', document.documentElement.dataset.theme);
    labelTheme();
};
onLanguage(labelTheme);
setLang([asked, recall('lang')].find(known) ?? 'en');
