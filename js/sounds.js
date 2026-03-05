const Sounds = (() => {
    const channels = {};
    let audioCtx = null;

    function getCtx() {
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtx.state === 'suspended') audioCtx.resume();
        return audioCtx;
    }

    // ========== CHANNEL DEFINITIONS ==========
    const soundSections = [
        {
            name: 'Naturaleza',
            sounds: [
                { id: 'rain',     name: 'Lluvia',      icon: '🌧️', file: 'sounds/rain.wav',      offset: 10 },
                { id: 'sea',      name: 'Mar',         icon: '🌊', file: 'sounds/sea.wav',       offset: 0 },
                { id: 'river',    name: 'Río',         icon: '🏞️', file: 'sounds/river.wav',     offset: 0 },
                { id: 'birds',    name: 'Pájaros',     icon: '🐦', file: 'sounds/birds.wav',    offset: 0 },
                { id: 'crickets', name: 'Grillos',     icon: '🦗', file: 'sounds/crickets.wav',  offset: 0 },
                { id: 'nature',   name: 'Bosque',      icon: '🌿', file: 'sounds/wind.wav',     offset: 0 },
            ]
        },
        {
            name: 'Fuego',
            sounds: [
                { id: 'fire',     name: 'Chimenea',    icon: '🔥', file: 'sounds/fire.wav',      offset: 0 },
                { id: 'campfire', name: 'Hoguera',     icon: '🏕️', file: 'sounds/campfire.wav',  offset: 0 },
            ]
        },
        {
            name: 'Urbano',
            sounds: [
                { id: 'traffic',  name: 'Ciudad',      icon: '🏙️', file: 'sounds/traffic.wav',   offset: 0 },
                { id: 'traffic2', name: 'Ciudad 2',    icon: '🌆', file: 'sounds/nature.wav',   offset: 0 },
                { id: 'nightcity',name: 'Noche',       icon: '🌃', file: 'sounds/nightcity.wav', offset: 0 },
            ]
        },
        {
            name: 'Ondas',
            sounds: [
                { id: 'gamma', name: 'Gamma 40Hz', icon: '🧠', type: 'binaural', freqL: 200, freqR: 240 },
                { id: 'alpha', name: 'Alpha 10Hz', icon: '🧘', type: 'binaural', freqL: 200, freqR: 210 },
            ]
        }
    ];

    // Flat list for lookups
    const allSounds = soundSections.flatMap(s => s.sounds);

    // ========== AUDIO PLAYBACK ==========
    function startSound(id, vol) {
        const def = allSounds.find(d => d.id === id);
        if (!def || channels[id]) return;

        if (def.type === 'binaural') {
            const ctx = getCtx();
            const gainNode = ctx.createGain();
            gainNode.gain.value = vol;
            gainNode.connect(ctx.destination);
            const oscL = ctx.createOscillator();
            const oscR = ctx.createOscillator();
            oscL.frequency.value = def.freqL;
            oscR.frequency.value = def.freqR;
            oscL.type = 'sine';
            oscR.type = 'sine';
            const merger = ctx.createChannelMerger(2);
            oscL.connect(merger, 0, 0);
            oscR.connect(merger, 0, 1);
            merger.connect(gainNode);
            oscL.start();
            oscR.start();
            channels[id] = { gainNode, oscL, oscR, volume: vol, binaural: true };
        } else {
            const audio = new Audio(def.file);
            audio.loop = true;
            audio.volume = vol;
            audio.currentTime = def.offset || 0;
            audio.play().catch(() => {});
            channels[id] = { audio, volume: vol };
        }
    }

    function stopSound(id) {
        if (!channels[id]) return;
        if (channels[id].binaural) {
            channels[id].oscL.stop();
            channels[id].oscR.stop();
            channels[id].gainNode.disconnect();
        } else {
            channels[id].audio.pause();
            channels[id].audio.currentTime = 0;
        }
        delete channels[id];
    }

    function stopAll() {
        Object.keys(channels).forEach(id => stopSound(id));
        renderGrid();
    }

    function setVolume(id, vol) {
        if (channels[id]) {
            if (channels[id].binaural) {
                channels[id].gainNode.gain.value = vol;
            } else {
                channels[id].audio.volume = vol;
            }
            channels[id].volume = vol;
        } else {
            startSound(id, vol);
            renderGrid();
        }
    }

    function toggleSound(id) {
        if (channels[id]) {
            stopSound(id);
        } else {
            startSound(id, 0.3);
        }
        renderGrid();
    }

    // ========== UI ==========
    function renderGrid() {
        const grid = document.getElementById('sound-grid');
        if (!grid) return;
        grid.innerHTML = '';

        // Stop all mini button next to FAB
        updateStopBtn();

        soundSections.forEach(section => {
            const title = document.createElement('h4');
            title.className = 'sound-section-title';
            title.textContent = section.name;
            grid.appendChild(title);

            const items = document.createElement('div');
            items.className = 'sound-section-items';

            section.sounds.forEach(def => {
                const item = document.createElement('div');
                item.className = 'sound-item' + (channels[def.id] ? ' active' : '');
                item.innerHTML = `
                    <button class="sound-icon-btn" data-id="${def.id}">${def.icon}</button>
                    <span class="sound-name">${def.name}</span>
                    <input type="range" class="sound-volume" data-id="${def.id}" min="0" max="100" value="${channels[def.id] ? Math.round(channels[def.id].volume * 100) : 30}">
                `;
                items.appendChild(item);
            });

            grid.appendChild(items);
        });

        // Events
        grid.querySelectorAll('.sound-icon-btn').forEach(btn => {
            btn.addEventListener('click', () => toggleSound(btn.dataset.id));
        });

        grid.querySelectorAll('.sound-volume').forEach(slider => {
            slider.addEventListener('input', () => {
                setVolume(slider.dataset.id, slider.value / 100);
            });
        });
    }

    function updateStopBtn() {
        let btn = document.getElementById('sound-stop-all');
        const hasActive = Object.keys(channels).length > 0;
        if (hasActive && !btn) {
            btn = document.createElement('button');
            btn.id = 'sound-stop-all';
            btn.className = 'sound-stop-all';
            btn.innerHTML = '&#9632;';
            btn.title = 'Parar todo';
            btn.addEventListener('click', stopAll);
            document.body.appendChild(btn);
        } else if (!hasActive && btn) {
            btn.remove();
        }
    }

    // Panel toggle
    const fab = document.getElementById('btn-sound-fab');
    const panel = document.getElementById('sound-panel');
    const closeBtn = document.getElementById('sound-panel-close');

    if (fab) {
        fab.addEventListener('click', () => {
            panel.classList.toggle('hidden');
            if (!panel.classList.contains('hidden')) renderGrid();
        });
    }

    if (closeBtn) {
        closeBtn.addEventListener('click', () => panel.classList.add('hidden'));
    }

    renderGrid();

    return { toggleSound, stopSound, stopAll, setVolume };
})();
