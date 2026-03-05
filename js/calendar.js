const Calendar = (() => {
    const STORAGE_KEY = 'study-app-events';
    const SCHEDULE_KEY = 'study-app-schedule';
    let currentYear, currentMonth;
    let currentWeekStart = null; // Date object for Monday of current week
    let selectedDate = null;
    let viewMode = 'monthly'; // 'monthly' or 'weekly'

    const monthNames = [
        'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
        'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
    ];
    const dayNames = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
    const dayMap = {
        'lunes': 0, 'martes': 1, 'miercoles': 2, 'miércoles': 2,
        'jueves': 3, 'viernes': 4, 'sabado': 5, 'sábado': 5, 'domingo': 6
    };

    // Subject colors - generated from theme, can be updated dynamically
    let subjectColors = {};

    function updateSubjectColors(newColors) {
        subjectColors = newColors;
    }

    // Weekly schedule - users can add their own via import JSON
    const horarioSemanal = [];

    const els = {
        title: document.getElementById('calendar-title'),
        days: document.getElementById('calendar-days'),
        prevNav: document.getElementById('prev-nav'),
        nextNav: document.getElementById('next-nav'),
        monthlyView: document.getElementById('monthly-view'),
        weeklyView: document.getElementById('weekly-view'),
        weekGrid: document.getElementById('week-grid'),
        weekRange: document.getElementById('week-range'),
        btnMonthly: document.getElementById('btn-monthly'),
        btnWeekly: document.getElementById('btn-weekly'),
        modal: document.getElementById('event-modal'),
        modalTitle: document.getElementById('modal-title'),
        eventList: document.getElementById('event-list'),
        form: document.getElementById('event-form'),
        evtTitle: document.getElementById('evt-title'),
        evtTime: document.getElementById('evt-time'),
        evtType: document.getElementById('evt-type'),
        evtColor: document.getElementById('evt-color'),
        btnImport: document.getElementById('btn-import'),
        btnExport: document.getElementById('btn-export'),
        importFile: document.getElementById('import-file'),
        modalClose: document.querySelector('.modal-close'),
    };

    // -- Storage --
    function loadEvents() {
        try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
        catch { return []; }
    }

    function saveEvents(events) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
    }

    function getEventsForDate(dateStr) {
        return loadEvents().filter(e => e.fecha === dateStr);
    }

    // -- Get schedule entries for a given day index (0=Mon) --
    function getScheduleForDay(dayIdx) {
        const dayNameMap = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'];
        const dayName = dayNameMap[dayIdx];
        return horarioSemanal.filter(h => h.dia === dayName);
    }

    // -- Format helpers --
    function formatDate(y, m, d) {
        return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }

    function parseTime(str) {
        const [h, m] = str.split(':').map(Number);
        return { h, m };
    }

    function getMonday(date) {
        const d = new Date(date);
        const day = d.getDay();
        const diff = (day === 0 ? -6 : 1) - day;
        d.setDate(d.getDate() + diff);
        d.setHours(0, 0, 0, 0);
        return d;
    }

    // ==================== MONTHLY VIEW ====================
    function renderMonthly() {
        els.title.textContent = `${monthNames[currentMonth]} ${currentYear}`;
        els.days.innerHTML = '';

        const firstDay = new Date(currentYear, currentMonth, 1);
        let startDay = (firstDay.getDay() + 6) % 7;
        const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
        const daysInPrev = new Date(currentYear, currentMonth, 0).getDate();

        const today = new Date();
        const todayStr = formatDate(today.getFullYear(), today.getMonth(), today.getDate());
        const events = loadEvents();

        const totalCells = Math.ceil((startDay + daysInMonth) / 7) * 7;

        for (let i = 0; i < totalCells; i++) {
            const cell = document.createElement('div');
            cell.className = 'day-cell';

            let day, month, year;
            if (i < startDay) {
                day = daysInPrev - startDay + 1 + i;
                month = currentMonth - 1;
                year = currentYear;
                if (month < 0) { month = 11; year--; }
                cell.classList.add('other-month');
            } else if (i >= startDay + daysInMonth) {
                day = i - startDay - daysInMonth + 1;
                month = currentMonth + 1;
                year = currentYear;
                if (month > 11) { month = 0; year++; }
                cell.classList.add('other-month');
            } else {
                day = i - startDay + 1;
                month = currentMonth;
                year = currentYear;
            }

            const dateStr = formatDate(year, month, day);
            if (dateStr === todayStr) cell.classList.add('today');

            const dayNum = document.createElement('span');
            dayNum.textContent = day;
            cell.appendChild(dayNum);

            // Count events + todos + schedule for this day
            const dayEvents = events.filter(e => e.fecha === dateStr);
            const d = new Date(year, month, day);
            const dayIdx = (d.getDay() + 6) % 7;
            const scheduleEntries = getScheduleForDay(dayIdx);
            const todos = (typeof Todo !== 'undefined') ? Todo.getForDate(dateStr) : [];
            const hasDots = dayEvents.length > 0 || scheduleEntries.length > 0 || todos.length > 0;

            if (hasDots) {
                const dots = document.createElement('div');
                dots.className = 'event-dots';
                if (scheduleEntries.length > 0) {
                    const dot = document.createElement('div');
                    dot.className = 'event-dot';
                    dot.style.background = '#81c784';
                    dots.appendChild(dot);
                }
                dayEvents.slice(0, 2).forEach(e => {
                    const dot = document.createElement('div');
                    dot.className = 'event-dot';
                    dot.style.background = e.color || '#4fc3f7';
                    dots.appendChild(dot);
                });
                if (todos.length > 0) {
                    const dot = document.createElement('div');
                    dot.className = 'event-dot';
                    dot.style.background = 'var(--accent)';
                    dots.appendChild(dot);
                }
                cell.appendChild(dots);
            }

            cell.addEventListener('click', () => openModal(dateStr));
            els.days.appendChild(cell);
        }
    }

    // ==================== WEEKLY VIEW ====================
    const HOUR_HEIGHT = 48;
    let dayColumns = []; // references to the 7 day column containers

    function renderWeekly() {
        const monday = currentWeekStart;
        const sunday = new Date(monday);
        sunday.setDate(monday.getDate() + 6);

        const mStart = monthNames[monday.getMonth()];
        const mEnd = monthNames[sunday.getMonth()];
        const title = mStart === mEnd
            ? `${monday.getDate()} - ${sunday.getDate()} ${mStart} ${monday.getFullYear()}`
            : `${monday.getDate()} ${mStart} - ${sunday.getDate()} ${mEnd} ${sunday.getFullYear()}`;
        els.title.textContent = title;

        const today = new Date();
        const todayStr = formatDate(today.getFullYear(), today.getMonth(), today.getDate());
        const events = loadEvents();
        const minHour = 8, maxHour = 21;

        const grid = els.weekGrid;
        grid.innerHTML = '';
        dayColumns = [];

        // Time labels column
        const timesCol = document.createElement('div');
        timesCol.className = 'week-times-col';
        const cornerHeader = document.createElement('div');
        cornerHeader.className = 'week-header';
        cornerHeader.textContent = '';
        timesCol.appendChild(cornerHeader);
        for (let h = minHour; h < maxHour; h++) {
            const label = document.createElement('div');
            label.className = 'hour-label';
            label.textContent = `${String(h).padStart(2, '0')}:00`;
            timesCol.appendChild(label);
        }
        grid.appendChild(timesCol);

        // Day columns
        const weekDates = [];
        for (let i = 0; i < 7; i++) {
            const d = new Date(monday);
            d.setDate(monday.getDate() + i);
            weekDates.push(d);
            const dateStr = formatDate(d.getFullYear(), d.getMonth(), d.getDate());

            const col = document.createElement('div');
            col.className = 'week-day-col';

            // Header
            const header = document.createElement('div');
            header.className = 'week-header';
            if (dateStr === todayStr) header.classList.add('today-col');
            header.innerHTML = `${dayNames[i]}<br>${d.getDate()}`;
            col.appendChild(header);

            // Hour cells
            for (let h = minHour; h < maxHour; h++) {
                const cell = document.createElement('div');
                cell.className = 'hour-cell';
                cell.addEventListener('click', () => openModal(dateStr));
                col.appendChild(cell);
            }

            // Overlay layer for events (absolute positioned inside column)
            const layer = document.createElement('div');
            layer.className = 'day-events-layer';
            col.appendChild(layer);

            grid.appendChild(col);
            dayColumns.push({ col, layer, dateStr });
        }

        // Place schedule blocks
        for (let dayIdx = 0; dayIdx < 7; dayIdx++) {
            const entries = getScheduleForDay(dayIdx);
            entries.forEach(entry => {
                placeWeekEvent(dayIdx, entry.hora_inicio, entry.hora_fin,
                    entry.asignatura, `${entry.aula} · ${entry.tipo}`,
                    subjectColors[entry.asignatura] || { bg: '#2d4a2d', fg: '#e8f5e9' },
                    minHour);
            });

            // Place user events
            const dateStr = dayColumns[dayIdx].dateStr;
            const dayEvents = events.filter(e => e.fecha === dateStr && e.hora);
            dayEvents.forEach(evt => {
                const start = evt.hora;
                const [sh] = start.split(':').map(Number);
                const endH = sh + 1;
                const end = `${String(endH).padStart(2, '0')}:${start.split(':')[1]}`;
                placeWeekEvent(dayIdx, start, end,
                    evt.descripcion || evt.titulo || '', evt.tipo,
                    { bg: evt.color || '#81c784', fg: '#1a2e1a' },
                    minHour);
            });
        }
    }

    function placeWeekEvent(dayIdx, startStr, endStr, title, meta, colors, minHour) {
        const start = parseTime(startStr);
        const end = parseTime(endStr);

        const startOffset = (start.h - minHour) * HOUR_HEIGHT + (start.m / 60) * HOUR_HEIGHT;
        const endOffset = (end.h - minHour) * HOUR_HEIGHT + (end.m / 60) * HOUR_HEIGHT;
        const height = endOffset - startOffset;
        if (height <= 0) return;

        // Get the header height of this column to offset correctly
        const col = dayColumns[dayIdx].col;
        const headerEl = col.querySelector('.week-header');
        const headerHeight = headerEl.offsetHeight || 38;

        const el = document.createElement('div');
        el.className = 'week-event';
        el.style.background = colors.bg;
        el.style.color = colors.fg;
        el.style.top = `${headerHeight + startOffset}px`;
        el.style.height = `${Math.max(height - 1, 14)}px`;

        el.innerHTML = `<div class="we-title">${escapeHtml(title)}</div>${height > 28 ? `<div class="we-meta">${escapeHtml(meta)}</div>` : ''}`;

        dayColumns[dayIdx].layer.appendChild(el);
    }

    // ==================== RENDER ====================
    function render() {
        if (viewMode === 'monthly') {
            renderMonthly();
        } else {
            renderWeekly();
        }
    }

    function setView(mode) {
        viewMode = mode;
        els.btnMonthly.classList.toggle('active', mode === 'monthly');
        els.btnWeekly.classList.toggle('active', mode === 'weekly');
        els.monthlyView.classList.toggle('active', mode === 'monthly');
        els.weeklyView.classList.toggle('active', mode === 'weekly');

        if (mode === 'weekly' && !currentWeekStart) {
            currentWeekStart = getMonday(new Date());
        }
        render();
    }

    // ==================== MODAL ====================
    function openModal(dateStr) {
        selectedDate = dateStr;
        const [y, m, d] = dateStr.split('-');
        els.modalTitle.textContent = `${parseInt(d)} ${monthNames[parseInt(m) - 1]} ${y}`;
        renderEventList(dateStr);
        els.modal.classList.remove('hidden');
    }

    function closeModal() {
        els.modal.classList.add('hidden');
        els.form.reset();
    }

    function renderEventList(dateStr) {
        const events = getEventsForDate(dateStr);

        // Also show schedule for this day
        const d = new Date(dateStr + 'T00:00:00');
        const dayIdx = (d.getDay() + 6) % 7;
        const schedule = getScheduleForDay(dayIdx);

        let html = '';

        if (schedule.length > 0) {
            schedule.forEach(s => {
                const col = subjectColors[s.asignatura] || { bg: '#2d4a2d' };
                html += `
                    <div class="event-item" style="border-left-color:${col.bg}">
                        <div class="event-info">
                            <div class="event-title">${escapeHtml(s.asignatura)}</div>
                            <div class="event-meta">${s.hora_inicio}-${s.hora_fin} · ${s.aula} · ${s.tipo}</div>
                        </div>
                    </div>`;
            });
        }

        if (events.length > 0) {
            events.forEach((e, i) => {
                html += `
                    <div class="event-item" style="border-left-color:${e.color || '#81c784'}">
                        <div class="event-info">
                            <div class="event-title">${escapeHtml(e.descripcion || e.titulo)}</div>
                            <div class="event-meta">${e.hora || ''} · ${e.tipo}</div>
                        </div>
                        <button class="event-delete" data-date="${dateStr}" data-idx="${i}">&times;</button>
                    </div>`;
            });
        }

        // To-dos for this day
        if (typeof Todo !== 'undefined') {
            const todos = Todo.getForDate(dateStr);
            if (todos.length > 0) {
                html += '<div class="modal-todo-section"><h4>Tareas</h4>';
                todos.forEach(t => {
                    html += `<div class="modal-todo-item ${t.done ? 'done' : ''}">${escapeHtml(t.text)}</div>`;
                });
                html += '</div>';
            }
        }

        if (!html) {
            html = '<p style="color:var(--text-muted);font-size:0.9rem;">Sin eventos</p>';
        }

        els.eventList.innerHTML = html;

        els.eventList.querySelectorAll('.event-delete').forEach(btn => {
            btn.addEventListener('click', (ev) => {
                ev.stopPropagation();
                deleteEvent(btn.dataset.date, parseInt(btn.dataset.idx));
            });
        });
    }

    function deleteEvent(dateStr, idx) {
        const events = loadEvents();
        const dayEvents = events.filter(e => e.fecha === dateStr);
        const toRemove = dayEvents[idx];
        const globalIdx = events.indexOf(toRemove);
        if (globalIdx !== -1) {
            events.splice(globalIdx, 1);
            saveEvents(events);
            renderEventList(dateStr);
            render();
        }
    }

    function escapeHtml(text) {
        const d = document.createElement('div');
        d.textContent = text;
        return d.innerHTML;
    }

    // ==================== EVENTS ====================
    els.form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!selectedDate) return;
        const events = loadEvents();
        events.push({
            tipo: els.evtType.value,
            asignatura: '',
            descripcion: els.evtTitle.value,
            fecha: selectedDate,
            hora: els.evtTime.value || null,
            color: els.evtColor.value,
        });
        saveEvents(events);
        els.form.reset();
        renderEventList(selectedDate);
        render();
    });

    // ==================== IMPORT/EXPORT ====================
    els.btnExport.addEventListener('click', () => {
        const events = loadEvents();
        const blob = new Blob([JSON.stringify({ eventos: events }, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'calendario.json';
        a.click();
    });

    els.btnImport.addEventListener('click', () => els.importFile.click());

    els.importFile.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
            try {
                const data = JSON.parse(ev.target.result);
                const imported = data.eventos || data;
                if (!Array.isArray(imported)) throw new Error('Formato inválido');
                const events = loadEvents();
                imported.forEach(evt => {
                    if (!evt.fecha) return;
                    events.push({
                        tipo: evt.tipo || 'otro',
                        asignatura: evt.asignatura || '',
                        descripcion: evt.descripcion || evt.titulo || '',
                        fecha: evt.fecha,
                        hora: evt.hora || null,
                        color: evt.color || '#81c784',
                    });
                });
                saveEvents(events);
                render();
                alert(`Importados ${imported.length} eventos`);
            } catch (err) {
                alert('Error al importar: ' + err.message);
            }
        };
        reader.readAsText(file);
        els.importFile.value = '';
    });

    // ==================== NAVIGATION ====================
    els.prevNav.addEventListener('click', () => {
        if (viewMode === 'monthly') {
            currentMonth--;
            if (currentMonth < 0) { currentMonth = 11; currentYear--; }
        } else {
            currentWeekStart.setDate(currentWeekStart.getDate() - 7);
        }
        render();
    });

    els.nextNav.addEventListener('click', () => {
        if (viewMode === 'monthly') {
            currentMonth++;
            if (currentMonth > 11) { currentMonth = 0; currentYear++; }
        } else {
            currentWeekStart.setDate(currentWeekStart.getDate() + 7);
        }
        render();
    });

    els.btnMonthly.addEventListener('click', () => setView('monthly'));
    els.btnWeekly.addEventListener('click', () => setView('weekly'));

    els.modalClose.addEventListener('click', closeModal);
    els.modal.addEventListener('click', (e) => {
        if (e.target === els.modal) closeModal();
    });

    // ==================== INIT ====================
    const now = new Date();
    currentYear = now.getFullYear();
    currentMonth = now.getMonth();
    currentWeekStart = getMonday(now);
    render();

    return { render, loadEvents, saveEvents, updateSubjectColors };
})();
