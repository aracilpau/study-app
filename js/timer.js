const Timer = (() => {
    const LOG_KEY = 'study-app-hours';
    let interval = null;
    let totalSeconds = 0;
    let remaining = 0;
    let isStudy = true;
    let currentCycle = 1;
    let running = false;
    let studySecondsThisPhase = 0; // tracks elapsed study seconds in current phase

    const circle = document.querySelector('.progress-ring__circle');
    const circumference = 2 * Math.PI * 90;
    circle.style.strokeDasharray = circumference;

    const els = {
        time: document.getElementById('timer-time'),
        phase: document.querySelector('.timer-phase'),
        cycle: document.getElementById('timer-cycle'),
        play: document.getElementById('btn-play'),
        skip: document.getElementById('btn-skip'),
        reset: document.getElementById('btn-reset'),
        studyMin: document.getElementById('study-min'),
        breakMin: document.getElementById('break-min'),
        cycles: document.getElementById('cycles'),
        subject: document.getElementById('timer-subject'),
        logList: document.getElementById('log-list'),
    };

    function getStudySec() { return parseInt(els.studyMin.value) * 60 || 3000; }
    function getBreakSec() { return parseInt(els.breakMin.value) * 60 || 600; }
    function getTotalCycles() { return parseInt(els.cycles.value) || 4; }

    function formatTime(s) {
        const m = Math.floor(s / 60);
        const sec = s % 60;
        return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
    }

    function formatHours(seconds) {
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        if (h === 0) return `${m} min`;
        return `${h}h ${m}m`;
    }

    function todayStr() {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }

    // --- Hours log ---
    function loadLog() {
        try { return JSON.parse(localStorage.getItem(LOG_KEY)) || {}; }
        catch { return {}; }
    }

    function saveLog(log) {
        localStorage.setItem(LOG_KEY, JSON.stringify(log));
    }

    function logStudyTime(seconds) {
        const subject = els.subject.value.trim();
        if (!subject || seconds < 10) return; // ignore < 10s

        const log = loadLog();
        const date = todayStr();

        if (!log[subject]) log[subject] = {};
        if (!log[subject][date]) log[subject][date] = 0;
        log[subject][date] += seconds;

        saveLog(log);
        renderLog();
    }

    function renderLog() {
        const log = loadLog();
        const subjects = Object.keys(log);

        if (subjects.length === 0) {
            els.logList.innerHTML = '<p class="log-empty">Inicia un timer con una asignatura para registrar horas</p>';
            return;
        }

        // Calculate totals per subject
        const totals = {};
        for (const subj of subjects) {
            totals[subj] = 0;
            for (const date of Object.keys(log[subj])) {
                totals[subj] += log[subj][date];
            }
        }

        // Sort by total descending
        const sorted = Object.entries(totals).sort((a, b) => b[1] - a[1]);

        // Also get today's hours
        const today = todayStr();

        els.logList.innerHTML = sorted.map(([name, total]) => {
            const todayH = (log[name] && log[name][today]) || 0;
            const todayText = todayH > 0 ? `hoy: ${formatHours(todayH)}` : '';
            return `<div class="log-item">
                <span class="log-name">${escapeHtml(name)}</span>
                <span class="log-hours">${formatHours(total)}${todayText ? ' · ' + todayText : ''}</span>
            </div>`;
        }).join('');
    }

    function escapeHtml(text) {
        const d = document.createElement('div');
        d.textContent = text;
        return d.innerHTML;
    }

    // Add custom subjects to datalist from log history
    function updateSuggestions() {
        const log = loadLog();
        const datalist = document.getElementById('subject-suggestions');
        const existing = new Set();
        datalist.querySelectorAll('option').forEach(o => existing.add(o.value));
        for (const subj of Object.keys(log)) {
            if (!existing.has(subj)) {
                const opt = document.createElement('option');
                opt.value = subj;
                datalist.appendChild(opt);
            }
        }
    }

    // --- Timer display ---
    function updateDisplay() {
        els.time.textContent = formatTime(remaining);
        els.phase.textContent = isStudy ? 'Estudio' : 'Descanso';
        els.cycle.textContent = `Ciclo ${currentCycle}/${getTotalCycles()}`;
        const progress = totalSeconds > 0 ? remaining / totalSeconds : 1;
        circle.style.strokeDashoffset = circumference * (1 - progress);
        const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
        const accent2 = getComputedStyle(document.documentElement).getPropertyValue('--accent2').trim();
        circle.style.stroke = isStudy ? accent : accent2;
    }

    function playSound() {
        try {
            const ctx = new (window.AudioContext || window.webkitAudioContext)();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.frequency.value = 800;
            gain.gain.value = 0.3;
            osc.start();
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
            osc.stop(ctx.currentTime + 0.8);
        } catch (e) { /* silent fail */ }
    }

    function notify(msg) {
        playSound();
        if (Notification.permission === 'granted') {
            new Notification('Study App', { body: msg });
        }
    }

    function switchPhase() {
        if (isStudy) {
            // Log the study time that just ended
            logStudyTime(studySecondsThisPhase);
            studySecondsThisPhase = 0;

            notify(`¡Descanso! ${els.breakMin.value} minutos`);
            isStudy = false;
            totalSeconds = getBreakSec();
        } else {
            currentCycle++;
            if (currentCycle > getTotalCycles()) {
                notify('¡Todos los ciclos completados!');
                resetTimer();
                return;
            }
            notify(`¡A estudiar! Ciclo ${currentCycle}`);
            isStudy = true;
            totalSeconds = getStudySec();
        }
        remaining = totalSeconds;
        updateDisplay();
    }

    function tick() {
        if (remaining <= 0) {
            switchPhase();
            return;
        }
        remaining--;
        if (isStudy) studySecondsThisPhase++;
        updateDisplay();
    }

    function startTimer() {
        if (running) return;
        running = true;
        els.play.innerHTML = '&#9646;&#9646;';
        if (Notification.permission === 'default') {
            Notification.requestPermission();
        }
        interval = setInterval(tick, 1000);
    }

    function pauseTimer() {
        if (!running) return;
        running = false;
        els.play.innerHTML = '&#9654;';
        clearInterval(interval);

        // Log partial study time on pause
        if (isStudy && studySecondsThisPhase > 0) {
            logStudyTime(studySecondsThisPhase);
            studySecondsThisPhase = 0;
        }
    }

    function resetTimer() {
        // Log any remaining study time before reset
        if (isStudy && studySecondsThisPhase > 0) {
            logStudyTime(studySecondsThisPhase);
            studySecondsThisPhase = 0;
        }
        if (running) {
            running = false;
            clearInterval(interval);
        }
        els.play.innerHTML = '&#9654;';
        isStudy = true;
        currentCycle = 1;
        totalSeconds = getStudySec();
        remaining = totalSeconds;
        updateDisplay();
    }

    function skipPhase() {
        // Log study time if skipping a study phase
        if (isStudy && studySecondsThisPhase > 0) {
            logStudyTime(studySecondsThisPhase);
            studySecondsThisPhase = 0;
        }
        remaining = 0;
        switchPhase();
    }

    els.play.addEventListener('click', () => running ? pauseTimer() : startTimer());
    els.reset.addEventListener('click', resetTimer);
    els.skip.addEventListener('click', skipPhase);

    [els.studyMin, els.breakMin, els.cycles].forEach(input => {
        input.addEventListener('change', () => {
            if (!running) resetTimer();
        });
    });

    // Init
    resetTimer();
    renderLog();
    updateSuggestions();

    return { reset: resetTimer, loadLog, formatHours };
})();
