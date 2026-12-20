// Project Manager panel for Spider Monkey Panel: a small version of project_ui.pyw.
//
// It only lists files and starts project_tools.py, which does all the work and shows
// its own messages. To change how mixes, masters or publishing work, edit that script.
//
// Click the project name to switch project. Double-click a file to open or play it.
// Right-click a file for more; right-click anywhere else for the panel's own menu.

'use strict';

const shell = new ActiveXObject('WScript.Shell');

// ---------------------------------------------------------------- settings

const env = shell.ExpandEnvironmentStrings('%AUDIO%');
const PIPELINE = env === '%AUDIO%' ? 'O:\\audio\\applications\\pipeline' : env;

const PROJECTS = PIPELINE.replace(/\\applications\\pipeline\\?$/i, '') + '\\projects';
const PYTHON = 'pythonw.exe';   // from the PATH
const TOOLS = PIPELINE + '\\scripts\\python\\project_tools.py';
const FULL_UI = PIPELINE + '\\scripts\\python\\project_ui.pyw';

const REFRESH_MS = 5000;
const ROW_H = 22, TITLE_H = 34, BTN_H = 24, PAD = 10;
const FONT = gdi.Font('Segoe UI', 12), BOLD = gdi.Font('Segoe UI', 12, 1), BIG = gdi.Font('Segoe UI', 16, 1);

const color = (hex) => 0xff000000 | hex;
const BG = color(0x1e1e1e), HOVER = color(0x2c2c2c), BUTTON = color(0x343434);
const TEXT = color(0xdcdcdc), DIM = color(0x969696);
const KIND_COLOR = { mix: color(0x78c8ff), master: color(0xffb45a) };

const LEFT = 0x8824;   // one line, vertically centred, "..." when too long, & shown as is
const CENTER = LEFT | 1;

// ---------------------------------------------------------------- buttons

const buttons = [
    { label: 'New Beat', click: (x, y) => popup(x, y, dawItems(newBeat)) },
    { label: '+ Mix', click: (x, y) => popup(x, y, dawItems((daw) => tools('mix', project, '--daw', daw))) },
    { label: '+ Master', click: () => tools('master', project) },
    { label: 'Publish', click: (x, y) => popup(x, y, [
        ['Latest master', () => tools('publish', project, '--kind', 'master')],
        ['Latest mix', () => tools('publish', project, '--kind', 'mix')],
    ]) },
    { label: 'Folder', click: () => run('explorer.exe', project) },
    { label: 'Full UI', click: () => run(PYTHON, FULL_UI, project) },
];

// ---------------------------------------------------------------- actions

function run(...args) {
    try {
        shell.Run(args.map((a) => `"${a}"`).join(' '), 1, false);
    } catch (e) {
        fb.ShowPopupMessage(`Could not run:\n${args.join('\n')}\n\n${e.message}`, 'Project Manager');
    }
}

function tools(...args) {
    run(PYTHON, TOOLS, '--gui', ...args);
}

function newBeat(daw) {
    const next = String((parseInt(baseName(projects()[0] || '0'), 10) || 0) + 1);
    let name = '';
    try {
        name = utils.InputBox(window.ID, 'Project name:', 'New beat', next, true).trim();
    } catch (e) { /* cancelled */ }
    if (!name) return;
    tools('new', name, '--daw', daw);
    setProject(PROJECTS + '\\' + name);
}

function open(file) {
    if (file.render) run(fb.FoobarPath + 'foobar2000.exe', file.path);
    else run(file.path);
}

function fileMenu(file, x, y) {
    const items = [
        [file.render ? 'Play' : 'Open', () => open(file)],
        ['Open folder', () => run('explorer.exe', file.path.replace(/\\[^\\]+$/, ''))],
    ];
    if (file.render) items.push(['Publish this ' + file.kind, () => tools('publish', file.path)]);
    if (file.render && file.kind === 'mix') items.push(['New master from this mix', () => tools('master', file.path)]);
    popup(x, y, items);
}

// items: [[label, function], ...]
function popup(x, y, items) {
    const menu = window.CreatePopupMenu();
    items.forEach(([label], i) => menu.AppendMenuItem(0, i + 1, label));
    const picked = menu.TrackPopupMenu(x, y);
    if (picked) items[picked - 1][1]();
}

function dawItems(action) {
    return [['FL Studio', () => action('fl')], ['REAPER', () => action('reaper')]];
}

// ---------------------------------------------------------------- files

let project = window.GetProperty('project', '');
if (!utils.IsDirectory(project)) project = projects()[0] || '';
let rows = [];   // { kind } for a heading, { kind, ver, name, path, render } for a file

function baseName(path) {
    return path.split('\\').pop();
}

function folders(pattern) {
    return utils.Glob(pattern, 0, 0x10);
}

// project folders, newest number first
function projects() {
    const number = (path) => parseInt(baseName(path), 10) || 0;
    return folders(PROJECTS + '\\*')
        .filter((path) => !/^[._]/.test(baseName(path)))
        .sort((a, b) => number(b) - number(a) || (a < b ? 1 : -1));
}

function setProject(path) {
    project = path;
    window.SetProperty('project', path);
    scroll = 0;
    refresh();
}

function listFiles(kind) {
    const files = [];
    const add = (path, ver, render) => files.push({ kind, ver: Number(ver), name: baseName(path), path, render });

    const session = new RegExp(`_${kind}_\\d+_v(\\d+)\\.(flp|rpp)$`, 'i');
    utils.Glob(project + '\\setups\\*').forEach((path) => {
        const match = session.exec(path);
        if (match) add(path, match[1], false);
    });
    folders(`${project}\\${kind}\\v*`).forEach((dir) => {
        const match = /^v(\d+)$/i.exec(baseName(dir));
        if (!match) return;
        utils.Glob(dir + '\\*')
            .filter((path) => /\.(wav|flac|aiff?|mp3)$/i.test(path))
            .forEach((path) => add(path, match[1], true));
    });
    return files.sort((a, b) => b.ver - a.ver || a.render - b.render || (a.name < b.name ? -1 : 1));
}

function refresh() {
    rows = project ? [{ kind: 'mix' }, ...listFiles('mix'), { kind: 'master' }, ...listFiles('master')] : [];
    window.Repaint();
}

// ---------------------------------------------------------------- drawing

let listTop = 0;
let scroll = 0;   // rows scrolled past
let hover = -1;   // index in rows

function on_paint(gr) {
    const w = window.Width, h = window.Height;
    gr.FillSolidRect(0, 0, w, h, BG);
    gr.GdiDrawText((project ? baseName(project) : 'Pick a project') + '  \u25be', BIG, TEXT, PAD, 0, w - PAD * 2, TITLE_H, LEFT);

    let x = PAD, y = TITLE_H;
    buttons.forEach((b) => {
        const bw = gr.CalcTextWidth(b.label, FONT) + 20;
        if (x > PAD && x + bw > w - PAD) { x = PAD; y += BTN_H + 5; }
        Object.assign(b, { x, y, w: bw });
        gr.FillSolidRect(x, y, bw, BTN_H, BUTTON);
        gr.GdiDrawText(b.label, FONT, TEXT, x, y, bw, BTN_H, CENTER);
        x += bw + 5;
    });
    listTop = y + BTN_H + 8;

    scroll = Math.max(0, Math.min(scroll, rows.length - Math.floor((h - listTop) / ROW_H)));
    for (let i = scroll, ry = listTop; i < rows.length && ry < h; i++, ry += ROW_H) {
        const row = rows[i];
        if (!row.path) {
            gr.GdiDrawText(row.kind.toUpperCase(), BOLD, KIND_COLOR[row.kind], PAD, ry, w - PAD * 2, ROW_H, LEFT);
            continue;
        }
        if (i === hover) gr.FillSolidRect(0, ry, w, ROW_H, HOVER);
        gr.GdiDrawText('v' + row.ver, FONT, KIND_COLOR[row.kind], PAD + 10, ry, 32, ROW_H, LEFT);
        gr.GdiDrawText(row.name, FONT, row.render ? TEXT : DIM, PAD + 44, ry, w - PAD * 2 - 44, ROW_H, LEFT);
    }
}

// ---------------------------------------------------------------- mouse

function rowAt(y) {
    const i = scroll + Math.floor((y - listTop) / ROW_H);
    return y >= listTop && rows[i] && rows[i].path ? i : -1;
}

function on_mouse_lbtn_up(x, y) {
    const button = buttons.find((b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + BTN_H);
    if (button) button.click(x, y);
    else if (y < TITLE_H) popup(x, y, projects().slice(0, 60).map((path) => [baseName(path), () => setProject(path)]));
}

function on_mouse_lbtn_dblclk(x, y) {
    const i = rowAt(y);
    if (i >= 0) open(rows[i]);
}

function on_mouse_rbtn_up(x, y) {
    const i = rowAt(y);
    if (i < 0) return false;   // the panel's own menu
    fileMenu(rows[i], x, y);
    return true;
}

function setHover(i) {
    if (i === hover) return;
    hover = i;
    window.Repaint();
}

function on_mouse_move(x, y) { setHover(rowAt(y)); }

function on_mouse_leave() { setHover(-1); }

function on_mouse_wheel(step) {
    scroll -= step * 3;   // on_paint keeps it in range
    window.Repaint();
}

// ---------------------------------------------------------------- start

refresh();
setInterval(() => { if (window.IsVisible) refresh(); }, REFRESH_MS);
