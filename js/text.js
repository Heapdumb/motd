// Der Text mit seinen Farben, und die Umwandlung in alle Formate. Fasst die Seite nicht an.
// Ein Text ist eine Liste von Zeichen: {c: 'H', color: '#ff5555' oder '', b, i, u, s, o}. Zeilen trennt ein Zeichen mit c = '\n'.
const COLORS = [
    ['0', 'black', '#000000'], ['1', 'dark_blue', '#0000aa'], ['2', 'dark_green', '#00aa00'], ['3', 'dark_aqua', '#00aaaa'],
    ['4', 'dark_red', '#aa0000'], ['5', 'dark_purple', '#aa00aa'], ['6', 'gold', '#ffaa00'], ['7', 'gray', '#aaaaaa'],
    ['8', 'dark_gray', '#555555'], ['9', 'blue', '#5555ff'], ['a', 'green', '#55ff55'], ['b', 'aqua', '#55ffff'],
    ['c', 'red', '#ff5555'], ['d', 'light_purple', '#ff55ff'], ['e', 'yellow', '#ffff55'], ['f', 'white', '#ffffff'],
].map(([code, name, hex]) => ({code, name, hex}));
const FORMATS = [['b', 'l', 'bold'], ['i', 'o', 'italic'], ['u', 'n', 'underlined'], ['s', 'm', 'strikethrough'], ['o', 'k', 'obfuscated']]
    .map(([key, code, tag]) => ({key, code, tag}));
const DEFAULT_COLOR = '#808080'; // so zeigt Minecraft Text ohne Farbe in der Serverliste

const byHex = hex => COLORS.find(color => color.hex === hex);
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const toHex = parts => '#' + parts.map(n => Math.round(n).toString(16).padStart(2, '0')).join('');
const plain = chars => chars.map(char => char.c).join('');
const usesHex = chars => chars.some(char => char.color && char.c.trim() && !byHex(char.color));
const sameFormats = (a, b) => FORMATS.every(({key}) => Boolean(a[key]) === Boolean(b[key]));
const copyStyle = ({color = '', b, i, u, s, o} = {}) => ({color, b: Boolean(b), i: Boolean(i), u: Boolean(u), s: Boolean(s), o: Boolean(o)});

function nearest(hex) {
    const distance = other => rgb(hex).reduce((sum, n, i) => sum + (n - rgb(other)[i]) ** 2, 0);
    return COLORS.reduce((best, color) => distance(color.hex) < distance(best.hex) ? color : best).hex;
}

// Verlauf über beliebig viele Farben. Leerzeichen zählen mit, sonst springt die Farbe
function gradient(stops, count) {
    return Array.from({length: count}, (_, n) => {
        const at = count < 2 ? 0 : n / (count - 1) * (stops.length - 1), i = Math.min(Math.floor(at), stops.length - 2);
        const from = rgb(stops[i]), to = rgb(stops[i + 1]);
        return toHex(from.map((v, k) => v + (to[k] - v) * (at - i)));
    });
}

// Stücke mit gleichem Aussehen. Ein Leerzeichen übernimmt die Farbe davor, man sieht sie ja nicht. Das hält die Codes kurz
function runs(chars) {
    const list = [];
    for (const char of chars) {
        const last = list.at(-1), hidden = char.c === '\n' || (char.c === ' ' && !char.u && !char.s);
        if (last && (char.c === '\n' || (sameFormats(last, char) && (hidden || last.color === char.color)))) last.text += char.c;
        else list.push({...copyStyle(char), text: char.c});
    }
    return list;
}

// § oder & Codes. Eine Farbe schaltet in Minecraft alle Formate aus, deshalb kommen die danach nochmal
function toLegacy(chars, sign = '§') {
    let now = copyStyle(), out = '';
    for (const run of runs(chars)) {
        const lost = FORMATS.some(({key}) => now[key] && !run[key]);
        if (run.color !== now.color || lost) {
            const named = byHex(run.color);
            out += !run.color ? sign + 'r' : named ? sign + named.code : sign + 'x' + [...run.color.slice(1)].map(n => sign + n).join('');
            now = copyStyle({color: run.color});
        }
        for (const {key, code} of FORMATS) if (run[key] && !now[key]) out += sign + code;
        now = copyStyle(run);
        out += run.text;
    }
    return out;
}

// Zeile für server.properties. Leerzeichen am Anfang überliest Java, außer sie sind maskiert
const toProperties = chars => 'motd=' + toLegacy(chars).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/^ /, '\\u0020')
    .replace(/[^\x20-\x7e]/g, c => '\\u' + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0'));

function toMiniMessage(chars) {
    return runs(chars).map(run => {
        const tags = [run.color && (byHex(run.color)?.name ?? run.color), ...FORMATS.map(({key, tag}) => run[key] && tag)].filter(Boolean);
        const text = run.text.replace(/\\/g, '\\\\').replace(/</g, '\\<').replace(/\n/g, '<newline>');
        return tags.map(tag => `<${tag}>`).join('') + text + tags.reverse().map(tag => `</${tag}>`).join('');
    }).join('');
}

// Liest §, & und \u00A7, dazu eigene Farben als §x§r§r… und &#rrggbb. Auch eine ganze Zeile aus server.properties
function parse(text, own = false) {
    text = String(text).replace(/\r\n?/g, '\n');
    // Selbst Gemerktes (own) enthält nur §, dort bleiben & und \ normale Zeichen
    if (own) text = text.replace(/&/g, '\ue000');
    else text = text.replace(/^\s*motd\s*=/, '')
        .replace(/\\u([0-9a-f]{4})|\\(.)/gi, (all, code, char) => code ? String.fromCharCode(parseInt(code, 16)) : char === 'n' ? '\n' : char);
    const chars = [];
    let style = copyStyle(), lines = 1;
    for (let i = 0; i < text.length; i++) {
        const rest = text.slice(i), hex = rest.match(/^[§&]#([0-9a-f]{6})/i) ?? rest.match(/^[§&]x((?:[§&][0-9a-f]){6})/i);
        const code = rest.match(/^[§&]([0-9a-fk-or])/i)?.[1].toLowerCase();
        if (hex) {
            style = copyStyle({color: '#' + hex[1].replace(/[§&]/g, '').toLowerCase()});
            i += hex[0].length - 1;
        } else if (code) {
            const color = COLORS.find(entry => entry.code === code), format = FORMATS.find(entry => entry.code === code);
            style = color ? copyStyle({color: color.hex}) : format ? {...style, [format.key]: true} : copyStyle();
            i++;
        } else if (text[i] !== '\n' || lines++ < 2) chars.push({c: text[i] === '\ue000' ? '&' : text[i] === '\n' || text[i] >= ' ' ? text[i] : ' ', ...style});
        else break; // mehr als zwei Zeilen zeigt Minecraft nicht
    }
    return chars;
}

// Was im Textfeld neu getippt wurde, bekommt das Aussehen vom Zeichen davor
function retype(chars, text) {
    const old = plain(chars), max = Math.min(old.length, text.length);
    let start = 0, end = 0;
    while (start < max && old[start] === text[start]) start++;
    while (end < max - start && old[old.length - 1 - end] === text[text.length - 1 - end]) end++;
    const near = chars.slice(0, start).findLast(char => char.c !== '\n') ?? chars.slice(start).find(char => char.c !== '\n');
    const added = text.slice(start, text.length - end).split('').map(c => ({c, ...copyStyle(near)}));
    return [...chars.slice(0, start), ...added, ...chars.slice(chars.length - end)];
}

// [[Zeichen der 1. Zeile], [Zeichen der 2. Zeile]]
function linesOf(chars) {
    const at = chars.findIndex(char => char.c === '\n');
    return at < 0 ? [chars, []] : [chars.slice(0, at), chars.slice(at + 1)];
}
