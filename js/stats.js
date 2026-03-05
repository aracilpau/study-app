const Stats = (() => {
    const dayLabels = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
    const monthNames = [
        'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
        'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
    ];
    let currentWeekStart = null;

    function getMonday(date) {
        const d = new Date(date);
        const day = d.getDay();
        const diff = (day === 0 ? -6 : 1) - day;
        d.setDate(d.getDate() + diff);
        d.setHours(0, 0, 0, 0);
        return d;
    }

    function formatDate(d) {
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }

    function formatHours(seconds) {
        if (!seconds || seconds === 0) return '0 min';
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        if (h === 0) return `${m} min`;
        return `${h}h ${m}m`;
    }

    function getWeekDates(monday) {
        const dates = [];
        for (let i = 0; i < 7; i++) {
            const d = new Date(monday);
            d.setDate(monday.getDate() + i);
            dates.push(d);
        }
        return dates;
    }

    function getWeekTitle(monday) {
        const sunday = new Date(monday);
        sunday.setDate(monday.getDate() + 6);
        const mStart = monthNames[monday.getMonth()];
        const mEnd = monthNames[sunday.getMonth()];
        if (mStart === mEnd) {
            return `${mStart} ${monday.getDate()}-${sunday.getDate()}`;
        }
        return `${mStart} ${monday.getDate()} - ${mEnd} ${sunday.getDate()}`;
    }

    function getAllSubjects() {
        if (typeof Timer === 'undefined' || !Timer.loadLog) return [];
        const log = Timer.loadLog();
        return Object.keys(log);
    }

    function populateSubjectFilter() {
        const select = document.getElementById('stats-subject');
        if (!select) return;
        const current = select.value;
        const subjects = getAllSubjects();

        // Keep "Todas" + add subjects
        select.innerHTML = '<option value="__all__">Todas</option>';
        subjects.forEach(s => {
            const opt = document.createElement('option');
            opt.value = s;
            opt.textContent = s;
            select.appendChild(opt);
        });

        // Restore selection
        if (current && select.querySelector(`option[value="${CSS.escape(current)}"]`)) {
            select.value = current;
        }
    }

    function render() {
        if (!currentWeekStart) currentWeekStart = getMonday(new Date());
        const monday = currentWeekStart;
        const weekDates = getWeekDates(monday);

        // Title
        document.getElementById('stats-week-title').textContent = getWeekTitle(monday);

        populateSubjectFilter();

        const selectedSubject = document.getElementById('stats-subject').value;
        const log = (typeof Timer !== 'undefined' && Timer.loadLog) ? Timer.loadLog() : {};

        // Get hours per day for selected subject
        const dailySeconds = weekDates.map(d => {
            const dateStr = formatDate(d);
            let total = 0;
            if (selectedSubject === '__all__') {
                for (const subj of Object.keys(log)) {
                    if (log[subj][dateStr]) total += log[subj][dateStr];
                }
            } else {
                if (log[selectedSubject] && log[selectedSubject][dateStr]) {
                    total = log[selectedSubject][dateStr];
                }
            }
            return total;
        });

        // Render bar chart
        const maxSec = Math.max(...dailySeconds, 1);
        const barsContainer = document.getElementById('chart-bars');
        const labelsContainer = document.getElementById('chart-labels');

        barsContainer.innerHTML = dailySeconds.map((sec, i) => {
            const pct = (sec / maxSec) * 100;
            const h = Math.max(pct, sec > 0 ? 4 : 0);
            return `<div class="chart-bar-wrap">
                <span class="chart-bar-value">${sec > 0 ? formatHours(sec) : ''}</span>
                <div class="chart-bar" style="height:${h}%"></div>
            </div>`;
        }).join('');

        labelsContainer.innerHTML = dayLabels.map((l, i) => {
            const d = weekDates[i];
            return `<span class="chart-label">${l}<br>${d.getDate()}</span>`;
        }).join('');

        // Averages per subject this week
        const avgList = document.getElementById('avg-list');
        const subjects = Object.keys(log);
        if (subjects.length === 0) {
            avgList.innerHTML = '<p class="todo-empty">Sin datos de estudio esta semana</p>';
            return;
        }

        const subjectWeekTotals = {};
        subjects.forEach(subj => {
            let weekTotal = 0;
            weekDates.forEach(d => {
                const dateStr = formatDate(d);
                if (log[subj][dateStr]) weekTotal += log[subj][dateStr];
            });
            if (weekTotal > 0) {
                subjectWeekTotals[subj] = weekTotal;
            }
        });

        const sorted = Object.entries(subjectWeekTotals).sort((a, b) => b[1] - a[1]);
        if (sorted.length === 0) {
            avgList.innerHTML = '<p class="todo-empty">Sin datos de estudio esta semana</p>';
            return;
        }

        const totalWeekSec = sorted.reduce((s, [, v]) => s + v, 0);
        const daysWithStudy = new Set();
        weekDates.forEach(d => {
            const ds = formatDate(d);
            for (const subj of Object.keys(log)) {
                if (log[subj][ds] && log[subj][ds] > 0) { daysWithStudy.add(ds); break; }
            }
        });
        const studyDays = Math.max(daysWithStudy.size, 1);

        avgList.innerHTML = `
            <div class="avg-total">Total: ${formatHours(totalWeekSec)} · Media/d\u00eda: ${formatHours(Math.round(totalWeekSec / studyDays))}</div>
            ${sorted.map(([name, sec]) => {
                const avg = Math.round(sec / studyDays);
                return `<div class="avg-item">
                    <span class="avg-name">${escapeHtml(name)}</span>
                    <span class="avg-hours">${formatHours(sec)} · ~${formatHours(avg)}/d\u00eda</span>
                </div>`;
            }).join('')}
        `;
    }

    function escapeHtml(text) {
        const d = document.createElement('div');
        d.textContent = text;
        return d.innerHTML;
    }

    // Navigation
    document.getElementById('stats-prev').addEventListener('click', () => {
        currentWeekStart.setDate(currentWeekStart.getDate() - 7);
        render();
    });

    document.getElementById('stats-next').addEventListener('click', () => {
        currentWeekStart.setDate(currentWeekStart.getDate() + 7);
        render();
    });

    document.getElementById('stats-subject').addEventListener('change', render);

    // Init
    currentWeekStart = getMonday(new Date());
    render();

    return { render };
})();
