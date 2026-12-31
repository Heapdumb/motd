// Die Seite selbst: Textfeld, Knöpfe, Vorschau und Ausgabe
const box = $('text'), canvas = $('preview'), pen = canvas.getContext('2d');
const EXAMPLES = [
    [{de: 'Survival', en: 'Survival'}, '§a§lSURVIVAL §8| §fSeason 3\n§7Claims, Shops, Events §e★ §f1.21', [true, true]],
    [{de: 'Neue Season', en: 'New season'}, '§c§lNEW SEASON §6§lOUT NOW\n§7Fresh map. §fJoin us!', [true, true]],
    [{de: 'Schlicht', en: 'Simple'}, '§6§lHeapdumb\n§7A server among friends', [false, false]],
    [{de: 'Mit Verlauf', en: 'With gradient'}, [['#5b8cff', '#c77dff', '#ff8fb1'], '» Moonlight Network «'], [true, true], '\n§b1.21 §8• §dSkyblock §8• §bBedwars'],
];
const example = ([, text, center, more = '']) => ({
    chars: typeof text === 'string' ? parse(text) : [...gradient(text[0], text[1].length).map((color, i) => ({c: text[1][i], ...copyStyle({color, b: true})})), ...parse(more).map(char => char.c === '\n' ? {...char, b: true} : char)],
    center: [...center],
});

let state = example(EXAMPLES[1]), icon = '', tab = 'properties', stops = ['#ff6a45', '#ffc83d'];
const before = [], after = [];
const lines = () => linesOf(state.chars).map((line, i) => state.center[i] ? centered(line) : line);
const finished = () => { const [first, second] = lines(); return second.length ? [...first, {c: '\n', ...copyStyle(first.at(-1))}, ...second] : first; };
const range = () => box.selectionStart === box.selectionEnd ? [0, state.chars.length] : [box.selectionStart, box.selectionEnd];

// ---------- Ändern und rückgängig ----------
let typing = 0;
function change(next, typed = false) {
    // Schnelles Tippen ist ein Schritt, nicht einer pro Buchstabe
    if (!typed || Date.now() - typing > 900 || !before.length) before.push({...state, at: box.selectionStart, to: box.selectionEnd});
    typing = typed ? Date.now() : 0;
    if (before.length > 200) before.shift();
    after.length = 0;
    if (location.hash) history.replaceState(null, '', location.pathname + location.search); // sonst lädt der geteilte Link wieder über die Änderungen
    state = {...state, ...next};
    show();
}
function step(from, to) {
    if (!from.length) return;
    to.push({...state, at: box.selectionStart, to: box.selectionEnd});
    state = from.pop();
    typing = 0;
    show();
    box.setSelectionRange(state.at, state.to);
}
$('undo').onclick = () => step(before, after);
$('redo').onclick = () => step(after, before);
box.onkeydown = event => {
    const key = event.key.toLowerCase();
    if (event.key === 'Enter' && plain(state.chars).includes('\n') && !plain(state.chars).slice(box.selectionStart, box.selectionEnd).includes('\n')) event.preventDefault(); // mehr als zwei Zeilen gibt es nicht
    if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
    if (key === 'z' || key === 'y') { event.preventDefault(); key === 'y' || event.shiftKey ? step(after, before) : step(before, after); }
    const format = {b: 'b', i: 'i', u: 'u'}[key];
    if (format) { event.preventDefault(); toggle(format); }
};
box.oninput = () => {
    const at = box.selectionEnd, [first, ...rest] = box.value.split('\n'), text = rest.length ? first + '\n' + rest.join(' ') : first;
    change({chars: retype(state.chars, text)}, true);
    box.setSelectionRange(at, at);
};
// Eingefügter Text mit §-Codes kommt gleich in Farbe an
box.onpaste = event => {
    const text = event.clipboardData.getData('text');
    if (!/§[0-9a-fk-orx]|\\u00a7/i.test(text)) return;
    event.preventDefault();
    const [from, to] = [box.selectionStart, box.selectionEnd], old = state.chars, added = parse(text);
    const chars = [...old.slice(0, from), ...added, ...old.slice(to)];
    let seen = 0;
    change({chars: chars.map(char => char.c === '\n' && seen++ ? {...char, c: ' '} : char)});
    box.setSelectionRange(from + added.length, from + added.length);
};

function style(update) {
    const [from, to] = range();
    if (from === to) return;
    change({chars: state.chars.map((char, i) => i >= from && i < to ? {...char, ...update(char, i - from)} : char)});
}
const chosen = () => { const [from, to] = range(); return state.chars.slice(from, to).filter(char => char.c.trim()); };
const paint = color => style(() => ({color}));
const toggle = key => { const on = !chosen().every(char => char[key]); style(() => ({[key]: on})); };

// ---------- Knöpfe ----------
const NAMES = {black: 'Schwarz', dark_blue: 'Dunkelblau', dark_green: 'Dunkelgrün', dark_aqua: 'Dunkles Türkis', dark_red: 'Dunkelrot', dark_purple: 'Lila', gold: 'Gold', gray: 'Grau', dark_gray: 'Dunkelgrau', blue: 'Blau', green: 'Grün', aqua: 'Türkis', red: 'Rot', light_purple: 'Pink', yellow: 'Gelb', white: 'Weiß'};
const STYLES = {b: ['Fett', 'Bold'], i: ['Kursiv', 'Italic'], u: ['Unterstrichen', 'Underlined'], s: ['Durchgestrichen', 'Strikethrough'], o: ['Zufällige Zeichen', 'Random characters']};
const button = (css, run) => { const e = document.createElement('button'); e.type = 'button'; e.className = css; e.onclick = run; return e; };
const swatches = COLORS.map(color => { const e = button('', () => paint(color.hex)); e.style.background = color.hex; return [color, e]; });
$('colors').append(...swatches.map(([, e]) => e));
const formats = FORMATS.map(({key}) => [key, button('btn line small', () => toggle(key))]);
$('formats').append(...formats.map(([, e]) => e));
const examples = EXAMPLES.map(entry => [entry, button('btn line small', () => { change(example(entry)); box.setSelectionRange(0, 0); })]);
$('examples').append(...examples.map(([, e]) => e));
$('custom').onchange = () => paint($('custom').value);
$('plain').onclick = () => style(() => copyStyle());
for (const i of [0, 1]) $('center' + i).onclick = () => change({center: state.center.map((on, n) => n === i ? !on : on)});

function showStops() {
    $('stops').replaceChildren(...stops.map((color, i) => {
        const e = document.createElement('input');
        e.type = 'color';
        e.value = color;
        e.setAttribute('aria-label', say(`Farbe ${i + 1} vom Verlauf`, `Gradient color ${i + 1}`));
        e.oninput = () => stops[i] = e.value;
        return e;
    }));
    $('more').disabled = stops.length > 4;
    $('less').disabled = stops.length < 3;
    $('more').setAttribute('aria-label', say('Farbe dazu', 'Add a color'));
    $('less').setAttribute('aria-label', say('Farbe weg', 'Remove a color'));
}
$('more').onclick = () => { stops.push('#c77dff'); showStops(); };
$('less').onclick = () => { stops.pop(); showStops(); };
// Jede Zeile bekommt den ganzen Verlauf
$('blend').onclick = () => {
    const [from, to] = range(), chars = [...state.chars];
    let start = from;
    for (let i = from; i <= to; i++) if (i === to || chars[i].c === '\n') {
        const shades = gradient(stops, i - start);
        for (let n = start; n < i; n++) chars[n] = {...chars[n], color: shades[n - start]};
        start = i + 1;
    }
    if (from < to) change({chars});
};

// ---------- Vorschau ----------
const VIEW = {width: 325, height: 52}, still = matchMedia('(prefers-reduced-motion:reduce)');
const picture = new Image(), logo = new Image();
picture.onload = logo.onload = () => draw();
logo.src = 'favicon.svg';
function render(target, scale, marks = true) {
    const p = target.getContext('2d'), [from, to] = marks && document.activeElement === box && box.selectionStart !== box.selectionEnd ? range() : [0, 0];
    p.setTransform(1, 0, 0, 1, 0, 0);
    // Dunkle Kacheln als Hintergrund, selbst gezeichnet
    for (let x = 0; x < VIEW.width; x += 4) for (let y = 0; y < VIEW.height; y += 4) {
        const shadeOf = 22 + (x * 7 + y * 13 + (x * y) % 11) % 9;
        p.fillStyle = `rgb(${shadeOf + 4},${shadeOf + 1},${shadeOf})`;
        p.fillRect(x * scale, y * scale, 4 * scale, 4 * scale);
    }
    p.setTransform(scale, 0, 0, scale, 10 * scale, 10 * scale);
    p.fillStyle = '#000';
    p.fillRect(-2, -2, 309, 36);
    p.imageSmoothingEnabled = !icon;
    const shown = icon ? picture : logo;
    if (shown.complete && shown.naturalWidth) icon ? p.drawImage(shown, 0, 0, 32, 32) : p.drawImage(shown, 3, 3, 26, 26);
    drawText(p, white(say('Dein Server', 'Your server')), 35, 1);
    const players = white('12/100', '#aaaaaa');
    drawText(p, players, 305 - 15 - widthOf(players), 1);
    [2, 3, 4, 5, 6].forEach((height, i) => { p.fillStyle = '#00d000'; p.fillRect(305 - 11 + i * 2, 8 - height, 1, height); });
    const first = linesOf(state.chars)[0].length;
    lines().forEach((line, i) => {
        // Vom gezeigten Zeichen zurück zum Zeichen im Textfeld, wegen der Leerzeichen beim Zentrieren
        const raw = linesOf(state.chars)[i], lead = state.center[i] && line.length ? raw.findIndex(char => char.c !== ' ') - paddingOf(raw) : 0, base = i ? first + 1 : 0;
        drawText(p, line, 35, 12 + i * 9, LINE, char => { const n = base + char.index + lead; return char.index + lead >= 0 && n >= from && n < to; });
    });
}
function draw() {
    const scale = Math.max(2, Math.ceil(canvas.clientWidth * devicePixelRatio / VIEW.width));
    if (canvas.width !== VIEW.width * scale) { canvas.width = VIEW.width * scale; canvas.height = VIEW.height * scale; }
    render(canvas, scale);
}
let last = 0;
function tick(time) {
    if (time - last > 60 && !still.matches && !document.hidden && state.chars.some(char => char.o)) { last = time; draw(); }
    requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
new ResizeObserver(draw).observe(canvas);
document.addEventListener('selectionchange', () => { if (document.activeElement === box) { draw(); showChosen(); } });
box.onblur = draw;

// ---------- Alles zeigen ----------
function showText() {
    const text = plain(state.chars);
    if (box.value !== text) box.value = text;
    $('painted').replaceChildren(...runs(state.chars).map(run => {
        const e = document.createElement('span');
        e.textContent = run.text;
        if (run.color) e.style.color = run.color;
        if (run.color && rgb(run.color).reduce((sum, n, i) => sum + n * [.3, .59, .11][i], 0) < 90) e.className = 'dim';
        if (run.i) e.style.fontStyle = 'italic';
        e.style.textDecoration = [run.u && 'underline', run.s && 'line-through'].filter(Boolean).join(' ');
        return e;
    }), '\n');
    $('painted').scrollLeft = box.scrollLeft;
}
box.onscroll = () => $('painted').scrollLeft = box.scrollLeft;

function showChosen() {
    const list = chosen();
    for (const [color, e] of swatches) e.setAttribute('aria-pressed', list.length > 0 && list.every(char => char.color === color.hex));
    for (const [key, e] of formats) e.setAttribute('aria-pressed', list.length > 0 && list.every(char => char[key]));
}

const HOW = {
    properties: ['Ersetz in der Datei server.properties die Zeile, die mit motd= anfängt. Starte den Server danach neu.', 'Replace the line in server.properties that starts with motd=. Then restart the server.'],
    mini: ['Für Velocity (velocity.toml) und Plugins wie MiniMOTD. Setz den Text dort in Anführungszeichen.', 'For Velocity (velocity.toml) and plugins like MiniMOTD. Put the text in quotes there.'],
    and: ['Für BungeeCord und viele Plugins. Setz den Text dort in doppelte Anführungszeichen.', 'For BungeeCord and many plugins. Put the text in double quotes there.'],
};
const output = () => ({properties: () => toProperties(finished()), mini: () => toMiniMessage(finished()), and: () => toLegacy(finished(), '&').replace('\n', '\\n')})[tab]();
function showOutput() {
    for (const name of Object.keys(HOW)) { const on = name === tab; $('tab-' + name).setAttribute('aria-selected', on); $('tab-' + name).tabIndex = on ? 0 : -1; }
    $('panel').setAttribute('aria-labelledby', 'tab-' + tab);
    $('how').textContent = say(...HOW[tab]);
    $('code').textContent = output();
    $('hex').hidden = tab !== 'properties' || !usesHex(state.chars);
    $('hextext').textContent = say('Du benutzt eigene Farben. In server.properties zeigt sie nur Paper an, und neuere Versionen ersetzen sie dort beim Start durch die 16 normalen Farben. Beim nächsten Neustart sind sie weg. Damit sie bleiben, nimm MiniMessage mit einem Plugin wie MiniMOTD.',
        'You use your own colors. In server.properties only Paper shows them, and newer versions replace them there with the 16 normal colors on startup. They are gone after the next restart. To keep them, use MiniMessage with a plugin like MiniMOTD.');
}
const tabs = Object.keys(HOW);
for (const name of tabs) {
    $('tab-' + name).onclick = () => { tab = name; showOutput(); };
    $('tab-' + name).onkeydown = event => {
        const move = {ArrowRight: 1, ArrowLeft: -1}[event.key];
        if (!move) return;
        tab = tabs[(tabs.indexOf(tab) + move + tabs.length) % tabs.length];
        showOutput();
        $('tab-' + tab).focus();
    };
}
$('simple').onclick = () => change({chars: state.chars.map(char => ({...char, color: char.color && nearest(char.color)}))});

function show() {
    showText();
    showChosen();
    showOutput();
    draw();
    const wide = linesOf(state.chars).flatMap((line, i) => widthOf(state.center[i] ? trimmed(line) : line) > LINE + 1 ? [i + 1] : []);
    $('wide').hidden = !wide.length;
    $('wide').textContent = wide.length ? say(`Zeile ${wide.join(' und ')} ist zu lang. Minecraft bricht sie um, und dann fehlt am Ende etwas.`, `Line ${wide.join(' and ')} is too long. Minecraft wraps it, and the end gets lost.`) : '';
    canvas.setAttribute('aria-label', say('Vorschau in der Serverliste: ', 'Preview in the server list: ') + plain(state.chars).replace('\n', ', '));
    state.center.forEach((on, i) => $('center' + i).setAttribute('aria-pressed', on));
    $('undo').disabled = !before.length;
    $('redo').disabled = !after.length;
    remember('motd', pack());
}

// ---------- Merken und teilen ----------
const pack = () => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify([1, toLegacy(state.chars), ...state.center.map(Number)])))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
function unpack(text) {
    try {
        const [version, code, a, b] = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))));
        // Gemerkt wird mit §, ein & im Text bleibt deshalb ein &
        return version === 1 && typeof code === 'string' ? {chars: parse(code.slice(0, 20000), true), center: [Boolean(a), Boolean(b)]} : null;
    } catch { return null; }
}
let hide;
const toast = text => { $('toast').textContent = text; clearTimeout(hide); hide = setTimeout(() => $('toast').textContent = '', 2500); };
async function copy(text, done) {
    try {
        await navigator.clipboard.writeText(text);
        toast(done);
    } catch { toast(say('Kopieren ging nicht. Markiere den Text und kopier ihn selbst.', 'Copying did not work. Select the text and copy it yourself.')); }
}
$('copy').onclick = () => copy(output(), say('Kopiert', 'Copied'));
$('share').onclick = () => { const url = `${location.origin}${location.pathname}#${pack()}`; history.replaceState(null, '', url); copy(url, say('Link kopiert', 'Link copied')); };
const save = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
$('picture').onclick = () => {
    const big = document.createElement('canvas');
    big.width = VIEW.width * 4;
    big.height = VIEW.height * 4;
    render(big, 4, false);
    big.toBlob(blob => save(blob, 'motd.png'));
};
$('import').onsubmit = event => {
    event.preventDefault();
    const chars = parse($('old').value);
    if (!chars.length) return $('old').focus();
    change({chars, center: [false, false]});
    $('old').value = '';
    scrollTo({top: 0, behavior: still.matches ? 'auto' : 'smooth'});
};

// ---------- Server-Icon ----------
function setIcon(url) {
    icon = url;
    picture.src = url || 'data:,';
    $('iconfile').hidden = $('iconoff').hidden = !url;
    if (url) $('iconfile').href = url;
    remember('icon', url);
    draw();
}
$('pick').onclick = () => $('file').click();
$('iconoff').onclick = () => { setIcon(''); $('pick').focus(); };
$('file').onchange = async () => {
    const [file] = $('file').files;
    $('file').value = '';
    if (!file) return;
    $('iconbad').hidden = true;
    try {
        const image = await createImageBitmap(file), side = Math.min(image.width, image.height), small = document.createElement('canvas');
        small.width = small.height = 64;
        const p = small.getContext('2d');
        p.imageSmoothingEnabled = side > 64; // kleine Pixelbilder bleiben scharf
        p.imageSmoothingQuality = 'high';
        p.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, 64, 64);
        setIcon(small.toDataURL('image/png'));
    } catch {
        $('iconbad').hidden = false;
        $('iconbad').textContent = say('Dieses Bild kann dein Browser nicht lesen. Nimm ein PNG oder JPG.', 'Your browser cannot read this picture. Use a PNG or JPG.');
    }
};

const shared = unpack(location.hash.slice(1)), kept = unpack(recall('motd') ?? '');
state = shared ?? kept ?? state;
if (shared && kept) before.push({...kept, at: 0, to: 0}); // der eigene Text ist mit „Rückgängig“ noch da
onLanguage(() => {
    for (const [color, e] of swatches) e.title = say(NAMES[color.name], color.name.replace('_', ' ')), e.setAttribute('aria-label', e.title);
    for (const [key, e] of formats) e.textContent = say(...STYLES[key]);
    for (const [[name], e] of examples) e.textContent = name[lang];
    showStops();
    show();
});
const stored = recall('icon');
setIcon(/^data:image\/png;base64,/.test(stored ?? '') ? stored : '');
