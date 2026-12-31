// Eigene kleine Pixelschrift und die Vorschau. Die Breiten sind wie in Minecraft, damit das Zentrieren stimmt.
// Jedes Zeichen hat 8 Reihen, eine Ziffer pro Reihe: 0 bis v sind 5 Pixel als Binärzahl, links ist das höchste Bit.
const SHAPES = {
    A: 'ehvhhhh0', B: 'uhuhhhu0', C: 'ehggghe0', D: 'uhhhhhu0', E: 'vgsgggv0', F: 'vgsgggg0', G: 'fgjhhhe0', H: 'hhvhhhh0', I: 's88888s0', J: '11111he0',
    K: 'hisihhh0', L: 'ggggggv0', M: 'hrlhhhh0', N: 'hpljhhh0', O: 'ehhhhhe0', P: 'uhugggg0', Q: 'ehhhhid0', R: 'uhuhhhh0', S: 'fge11he0', T: 'v4444440',
    U: 'hhhhhhe0', V: 'hhhhaa40', W: 'hhhhlrh0', X: 'ha4ahhh0', Y: 'ha444440', Z: 'v1248gv0',
    a: '00e1fhf0', b: 'ggmphhu0', c: '00ehghe0', d: '11djhhf0', e: '00ehvgf0', f: '68u88880', g: '00fhhf1u', h: 'ggmphhh0', i: 'g0ggggg0', j: '10111hhe',
    k: 'ggikoki0', l: 'gggggg80', m: '00qllhh0', n: '00uhhhh0', o: '00ehhhe0', p: '00mphugg', q: '00djhf11', r: '00mpggg0', s: '00fge1u0', t: '8s888840',
    u: '00hhhhf0', v: '00hhha40', w: '00hhllf0', x: '00ha4ah0', y: '00hhhf1u', z: '00v248v0',
    0: 'ehjlphe0', 1: '4c4444v0', 2: 'eh168hv0', 3: 'eh161he0', 4: '359hv110', 5: 'vgu11he0', 6: '68guhhe0', 7: 'vh124440', 8: 'ehehhhe0', 9: 'ehhf12c0',
    '!': 'ggggg0g0', '"': 'kk000000', '#': 'aavavaa0', '$': '4fge1u40', '%': 'hi2489h0', '&': '4a4dmid0', "'": 'gg000000', '(': '48ggg840', ')': 'g84448g0',
    '*': '0k8k0000', '+': '0044v440', ',': '00000ggg', '-': '000v0000', '.': '00000gg0', '/': '122448g0', ':': '0gg00gg0', ';': '0gg00ggg', '<': '248g8420',
    '=': '00v00v00', '>': 'g84248g0', '?': 'eh124040', '[': 'sgggggs0', '\\': 'g8844210', ']': 's44444s0', '^': '4ah00000', _: '0000000v', '`': 'g8000000',
    '{': '488g8840', '|': 'ggggggg0', '}': 'g88488g0', 'ß': 'ehihhmg0', '»': '0ka5ak00', '«': '05aka500', '→': '0042v240', '←': '0048v840', '·': '000gg000', '•': '00sss000',
};
const WIDE = {'@': ['011110', '100001', '101101', '101101', '101111', '100000', '011110', ''], '~': ['', '', '011001', '100110', '', '', '', '']}; // 6 Pixel breit
const WIDTHS = {I: 3, f: 4, i: 1, k: 4, l: 2, t: 3, '!': 1, '"': 3, "'": 1, '(': 3, ')': 3, '*': 3, ',': 1, '.': 1, ':': 1, ';': 1, '<': 4, '>': 4, '[': 3, ']': 3, '`': 2, '{': 3, '|': 1, '}': 3, '·': 1, '•': 3};
const ACCENTS = {'\u0301': ['2', '4'], '\u0300': ['8', '4'], '\u0302': ['4', 'a'], '\u0303': ['d', 'm'], '\u0308': ['a', '0'], '\u030a': ['4', '4']};
const LINE = 267; // so breit darf eine Zeile in der Serverliste sein
const SPACE = 4;

const bits = (shape, width) => [...shape].map(row => parseInt(row, 32).toString(2).padStart(5, '0').slice(0, width));
const cache = new Map();
function glyph(char) {
    if (cache.has(char)) return cache.get(char);
    let found;
    const [base, accent] = char.normalize('NFD');
    if (SHAPES[char]) found = {width: WIDTHS[char] ?? 5, rows: bits(SHAPES[char], WIDTHS[char] ?? 5)};
    else if (WIDE[char]) found = {width: 6, rows: WIDE[char]};
    else if (ACCENTS[accent] && /[a-z]/i.test(base) && SHAPES[base]) {
        const [top, low] = ACCENTS[accent], shape = base === 'i' ? '00444440' : SHAPES[base], upper = base < 'a';
        const rows = bits(upper ? top + '0' + [0, 1, 2, 4, 6].map(i => shape[i]).join('') + '0' : top + low + shape.slice(2), 5);
        found = {width: 5, rows};
    } else found = drawn(char);
    cache.set(char, found);
    return found;
}

// Alles andere, z. B. ★: einmal klein mit der Schrift vom Gerät zeichnen und in Pixel umwandeln
function drawn(char) {
    const canvas = document.createElement('canvas');
    canvas.width = 14;
    canvas.height = 12;
    const pen = canvas.getContext('2d', {willReadFrequently: true});
    pen.font = '9px sans-serif';
    pen.textBaseline = 'alphabetic';
    pen.fillText(char, 2, 8);
    const {data} = pen.getImageData(0, 0, 14, 12), on = (x, y) => data[(y * 14 + x) * 4 + 3] > 95;
    const columns = Array.from({length: 14}, (_, x) => x).filter(x => Array.from({length: 8}, (_, y) => y + 1).some(y => on(x, y)));
    if (!columns.length) return {width: 5, rows: ['11111', '10001', '10001', '10001', '10001', '10001', '11111', '']};
    const from = columns[0], width = Math.min(9, columns.at(-1) - from + 1);
    return {width, rows: Array.from({length: 8}, (_, y) => Array.from({length: width}, (_, x) => on(from + x, y + 1) ? '1' : '0').join(''))};
}

const advance = char => (char.c === ' ' ? SPACE : glyph(char.c).width + 1) + (char.b ? 1 : 0);
// Emojis bestehen aus zwei Hälften, die zusammen ein Zeichen sind
function joined(chars) {
    const list = [];
    chars.forEach((char, index) => {
        const last = list.at(-1);
        if (/[\udc00-\udfff]/.test(char.c) && /^[\ud800-\udbff]$/.test(last?.c)) last.c += char.c;
        else if (/[\ufe00-\ufe0f\u200d]/.test(char.c)) return;
        else list.push({...char, index});
    });
    return list;
}
const widthOf = chars => joined(chars).reduce((sum, char) => sum + advance(char), 0);

// Zentriert wird mit Leerzeichen am Anfang, anders geht es in Minecraft nicht
const trimmed = chars => {
    const from = chars.findIndex(char => char.c !== ' '), to = chars.findLastIndex(char => char.c !== ' ');
    return from < 0 ? [] : chars.slice(from, to + 1);
};
const paddingOf = chars => Math.max(0, Math.round((LINE - widthOf(trimmed(chars))) / 2 / SPACE));
const centered = chars => trimmed(chars).length ? [...Array.from({length: paddingOf(chars)}, () => ({c: ' ', ...copyStyle()})), ...trimmed(chars)] : [];

// Für verschlüsselten Text: irgendein Zeichen mit derselben Breite
const sameWidth = {};
for (const char of Object.keys(SHAPES)) if (char.charCodeAt(0) < 127) (sameWidth[WIDTHS[char] ?? 5] ??= []).push(char);
const scramble = char => {
    const list = sameWidth[glyph(char).width] ?? sameWidth[5];
    return list[Math.floor(Math.random() * list.length)];
};

const shade = hex => toHex(rgb(hex).map(n => Math.floor(n / 4)));
// Zeichnet eine Zeile. Alle Angaben in Minecraft-Pixeln, pen ist schon vergrößert
function drawText(pen, chars, x, y, limit = Infinity, marked = () => false) {
    const start = x, list = joined(chars).map(char => {
        const item = {...char, x, width: advance(char), shown: char.o && char.c !== ' ' ? scramble(char.c) : char.c};
        x += item.width;
        return item;
    }).filter(item => item.x + item.width - start <= limit + 1);
    for (const item of list) if (marked(item)) {
        pen.fillStyle = 'rgba(120,170,255,.45)';
        pen.fillRect(item.x - .5, y - 1.5, item.width, 11);
    }
    for (const shadow of [true, false]) for (const item of list) {
        const color = item.color || DEFAULT_COLOR, move = shadow ? 1 : 0;
        pen.fillStyle = shadow ? shade(color) : color;
        if (item.shown !== ' ') glyph(item.shown).rows.forEach((row, line) => {
            const left = item.x + move + (item.i ? 1 - (line + 1) / 4 : 0);
            for (const part of row.matchAll(/1+/g)) pen.fillRect(left + part.index, y + move + line, part[0].length + (item.b ? 1 : 0), 1);
        });
        if (item.s) pen.fillRect(item.x + move - 1, y + move + 3, item.width + 1, 1);
        if (item.u) pen.fillRect(item.x + move - 1, y + move + 8, item.width + 1, 1);
    }
}
const white = (text, color = '#ffffff') => [...text].map(c => ({c, ...copyStyle({color})}));
