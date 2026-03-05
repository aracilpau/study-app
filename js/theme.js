const Theme = (() => {
    const STORAGE_KEY = 'study-app-palette-id';

    const palettes = {
        coral: {
            name: 'Coral',
            bg: '#FFFBF1', surface: '#FFF2D0', surface2: '#FFE4B5',
            accent: '#E36A6A', accentDark: '#c95555', accent2: '#FFB2B2',
            text: '#3a2a2a', textMuted: '#8a6e6e',
        },
        ocean: {
            name: 'Oc\u00e9ano',
            bg: '#f0f7ff', surface: '#daeaf8', surface2: '#c4daf0',
            accent: '#3b82f6', accentDark: '#2563eb', accent2: '#93c5fd',
            text: '#1e293b', textMuted: '#64748b',
        },
        forest: {
            name: 'Bosque',
            bg: '#f2f8f0', surface: '#ddecd6', surface2: '#c6debb',
            accent: '#4ade80', accentDark: '#22c55e', accent2: '#bbf7d0',
            text: '#1a2e1a', textMuted: '#5a7a5a',
        },
        lavender: {
            name: 'Lavanda',
            bg: '#faf5ff', surface: '#f0e4ff', surface2: '#e2cfff',
            accent: '#a855f7', accentDark: '#9333ea', accent2: '#d8b4fe',
            text: '#2e1a47', textMuted: '#7c6a8f',
        },
        midnight: {
            name: 'Medianoche',
            bg: '#0f172a', surface: '#1e293b', surface2: '#334155',
            accent: '#38bdf8', accentDark: '#0ea5e9', accent2: '#7dd3fc',
            text: '#e2e8f0', textMuted: '#94a3b8',
        },
        rose: {
            name: 'Rosa',
            bg: '#fff5f5', surface: '#ffe4e6', surface2: '#fecdd3',
            accent: '#f43f5e', accentDark: '#e11d48', accent2: '#fda4af',
            text: '#3a1a1a', textMuted: '#9a6e6e',
        },
        sand: {
            name: 'Arena',
            bg: '#fdfaf5', surface: '#f5ead6', surface2: '#e8d9bf',
            accent: '#d97706', accentDark: '#b45309', accent2: '#fbbf24',
            text: '#3d2e1a', textMuted: '#8a7560',
        },
        mint: {
            name: 'Menta',
            bg: '#f0fdfa', surface: '#ccfbf1', surface2: '#99f6e4',
            accent: '#14b8a6', accentDark: '#0d9488', accent2: '#5eead4',
            text: '#134e4a', textMuted: '#5a8a85',
        },
        noir: {
            name: 'Noir',
            bg: '#171717', surface: '#262626', surface2: '#3a3a3a',
            accent: '#f5f5f5', accentDark: '#d4d4d4', accent2: '#a3a3a3',
            text: '#f5f5f5', textMuted: '#737373',
        },
        sunset: {
            name: 'Atardecer',
            bg: '#fef7ee', surface: '#feecd2', surface2: '#fddcb0',
            accent: '#f97316', accentDark: '#ea580c', accent2: '#fdba74',
            text: '#431407', textMuted: '#9a6844',
        },
    };

    const subjectNames = [
        'Circuitos Microelectronicos II',
        'Electronica de Potencia',
        'Fundamentos de Fabricacion',
        'Ingenieria Medioambiental',
        'Resistencia de Materiales',
        'Electronica Digital',
        'Estadistica II',
    ];

    // --- Color math ---
    function hexToHsl(hex) {
        let r = parseInt(hex.slice(1, 3), 16) / 255;
        let g = parseInt(hex.slice(3, 5), 16) / 255;
        let b = parseInt(hex.slice(5, 7), 16) / 255;
        const max = Math.max(r, g, b), min = Math.min(r, g, b);
        let h, s, l = (max + min) / 2;
        if (max === min) {
            h = s = 0;
        } else {
            const d = max - min;
            s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
            switch (max) {
                case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
                case g: h = ((b - r) / d + 2) / 6; break;
                case b: h = ((r - g) / d + 4) / 6; break;
            }
        }
        return { h: h * 360, s: s * 100, l: l * 100 };
    }

    function hslToHex(h, s, l) {
        h = ((h % 360) + 360) % 360;
        s = Math.max(0, Math.min(100, s)) / 100;
        l = Math.max(0, Math.min(100, l)) / 100;
        const a = s * Math.min(l, 1 - l);
        const f = n => {
            const k = (n + h / 30) % 12;
            const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
            return Math.round(255 * color).toString(16).padStart(2, '0');
        };
        return `#${f(0)}${f(8)}${f(4)}`;
    }

    function generateSubjectColors(palette) {
        const accentHsl = hexToHsl(palette.accent);
        const bgHsl = hexToHsl(palette.bg);
        const isLight = bgHsl.l > 50;

        const compHue = (accentHsl.h + 180) % 360;
        const spread = 120;
        const step = spread / (subjectNames.length - 1);
        const startHue = compHue - spread / 2;

        const colors = {};
        subjectNames.forEach((name, i) => {
            const hue = startHue + step * i;
            const sat = 50 + (i % 3) * 10;
            const bg = hslToHex(hue, sat, isLight ? 52 : 52);
            const fg = isLight ? hslToHex(hue, 30, 12) : hslToHex(hue, 20, 92);
            colors[name] = { bg, fg };
        });
        return colors;
    }

    // --- Apply ---
    function applyPalette(palette) {
        const root = document.documentElement;
        root.style.setProperty('--bg', palette.bg);
        root.style.setProperty('--surface', palette.surface);
        root.style.setProperty('--surface2', palette.surface2);
        root.style.setProperty('--accent', palette.accent);
        root.style.setProperty('--accent-dark', palette.accentDark);
        root.style.setProperty('--accent2', palette.accent2);
        root.style.setProperty('--text', palette.text);
        root.style.setProperty('--text-muted', palette.textMuted);
    }

    function applyById(id) {
        const palette = palettes[id] || palettes.coral;
        applyPalette(palette);
        localStorage.setItem(STORAGE_KEY, id);

        if (typeof Calendar !== 'undefined') {
            Calendar.updateSubjectColors(generateSubjectColors(palette));
            Calendar.render();
        }

        renderList();
    }

    function getCurrentId() {
        return localStorage.getItem(STORAGE_KEY) || 'coral';
    }

    // --- Render palette list ---
    function renderList() {
        const list = document.getElementById('palette-list');
        if (!list) return;
        const currentId = getCurrentId();
        list.innerHTML = '';

        for (const [id, p] of Object.entries(palettes)) {
            const opt = document.createElement('div');
            opt.className = 'palette-option' + (id === currentId ? ' active' : '');

            const swatches = document.createElement('div');
            swatches.className = 'palette-swatches';
            [p.bg, p.surface, p.accent, p.accent2].forEach(color => {
                const s = document.createElement('div');
                s.className = 'palette-swatch';
                s.style.background = color;
                swatches.appendChild(s);
            });

            const name = document.createElement('span');
            name.className = 'palette-name';
            name.textContent = p.name;
            name.style.color = p.text;

            opt.style.background = p.surface;
            opt.appendChild(swatches);
            opt.appendChild(name);
            opt.addEventListener('click', () => applyById(id));
            list.appendChild(opt);
        }
    }

    // --- Dropdown ---
    function init() {
        const id = getCurrentId();
        applyById(id);

        const btn = document.getElementById('btn-palette');
        const dropdown = document.getElementById('palette-dropdown');

        btn.addEventListener('click', () => {
            dropdown.classList.toggle('hidden');
            renderList();
        });

        dropdown.addEventListener('click', (e) => {
            if (e.target === dropdown) dropdown.classList.add('hidden');
        });
    }

    init();

    return { applyById, generateSubjectColors, palettes };
})();
