// Online gitara: zvuk sa generuje v prehliadači (Karplus-Strong), žiadne audio súbory netreba.

const TUNING = [            // zhora (tenká struna) nadol (hrubá struna)
    { name: "e", midi: 64 },
    { name: "B", midi: 59 },
    { name: "G", midi: 55 },
    { name: "D", midi: 50 },
    { name: "A", midi: 45 },
    { name: "E", midi: 40 }
];
const THICKNESS = [1, 1.5, 2, 3, 4, 5];
const FRETS = 12;
const NOTES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

// akordy: fret pre každú strunu zhora (e B G D A E), -1 = struna sa nehrá
const CHORDS = {
    Em: [0, 0, 0, 2, 2, 0],
    E:  [0, 0, 1, 2, 2, 0],
    Am: [0, 1, 2, 2, 0, -1],
    A:  [0, 2, 2, 2, 0, -1],
    Dm: [1, 3, 2, 0, -1, -1],
    D:  [2, 3, 2, 0, -1, -1],
    C:  [0, 1, 0, 2, 3, -1],
    G:  [3, 0, 0, 0, 2, 3]
};

let ctx = null;
const cache = new Map();

function noteName(midi) {
    return NOTES[midi % 12] + (Math.floor(midi / 12) - 1);
}

function getBuffer(midi) {
    if (cache.has(midi)) return cache.get(midi);
    const sr = ctx.sampleRate;
    const freq = 440 * Math.pow(2, (midi - 69) / 12);
    const n = Math.round(sr / freq);
    const len = Math.floor(sr * 2.5);
    const buffer = ctx.createBuffer(1, len, sr);
    const out = buffer.getChannelData(0);
    const line = new Float32Array(n).map(() => Math.random() * 2 - 1);
    let idx = 0;
    for (let i = 0; i < len; i++) {
        const next = (idx + 1) % n;
        out[i] = line[idx];
        line[idx] = 0.996 * 0.5 * (line[idx] + line[next]);
        idx = next;
    }
    cache.set(midi, buffer);
    return buffer;
}

function pluck(midi, delay = 0) {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume();
    const src = ctx.createBufferSource();
    src.buffer = getBuffer(midi);
    const gain = ctx.createGain();
    gain.gain.value = 0.45;
    src.connect(gain).connect(ctx.destination);
    src.start(ctx.currentTime + delay);
}

export default function initGuitar(boardId, chordsId, infoId) {
    const board = document.getElementById(boardId);
    const chordsElm = document.getElementById(chordsId);
    const info = document.getElementById(infoId);

    let html = '<div class="gt-row gt-head">';
    for (let f = 0; f <= FRETS; f++) {
        html += `<span class="${[3, 5, 7, 9, 12].includes(f) ? "mark" : ""}">${f}</span>`;
    }
    html += "</div>";
    TUNING.forEach((s, si) => {
        html += `<div class="gt-row" style="--w:${THICKNESS[si]}px">`;
        for (let f = 0; f <= FRETS; f++) {
            html += `<div class="gt-cell" data-s="${si}" data-f="${f}"></div>`;
        }
        html += "</div>";
    });
    board.innerHTML = html;

    chordsElm.innerHTML =
        Object.keys(CHORDS).map(c => `<button type="button" data-chord="${c}">${c}</button>`).join("") +
        '<button type="button" data-chord="">Zrušiť</button>';

    const cell = (s, f) => board.querySelector(`[data-s="${s}"][data-f="${f}"]`);

    function playCell(c, delay = 0) {
        const midi = TUNING[c.dataset.s].midi + Number(c.dataset.f);
        pluck(midi, delay);
        info.textContent = "Zahrané: " + noteName(midi);
        c.classList.add("hit");
        setTimeout(() => c.classList.remove("hit"), 200 + delay * 1000);
    }

    board.addEventListener("pointerdown", e => {
        const c = e.target.closest(".gt-cell");
        if (c) playCell(c);
    });
    // preťahovanie myšou cez struny = brnkanie
    board.addEventListener("pointerover", e => {
        const c = e.target.closest(".gt-cell");
        if (c && e.pointerType === "mouse" && e.buttons === 1) playCell(c);
    });

    chordsElm.addEventListener("click", e => {
        const name = e.target.dataset.chord;
        board.querySelectorAll(".on").forEach(c => c.classList.remove("on"));
        if (name === undefined || name === "") {
            info.textContent = "";
            return;
        }
        let order = 0;
        for (let si = 5; si >= 0; si--) {     // od hrubej struny po tenkú
            const fret = CHORDS[name][si];
            if (fret < 0) continue;
            const c = cell(si, fret);
            c.classList.add("on");
            pluck(TUNING[si].midi + fret, order++ * 0.045);
        }
        info.textContent = "Akord " + name;
    });
}
