const Todo = (() => {
    const STORAGE_KEY = 'study-app-todos';

    function load() {
        try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
        catch { return []; }
    }

    function save(todos) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
    }

    function add(text, dueDate) {
        const todos = load();
        todos.push({
            id: Date.now(),
            text,
            dueDate,
            done: false,
        });
        save(todos);
        render();
    }

    function toggle(id) {
        const todos = load();
        const t = todos.find(t => t.id === id);
        if (t) t.done = !t.done;
        save(todos);
        render();
    }

    function remove(id) {
        let todos = load();
        todos = todos.filter(t => t.id !== id);
        save(todos);
        render();
    }

    function getForDate(dateStr) {
        return load().filter(t => t.dueDate === dateStr);
    }

    function formatDate(dateStr) {
        const [y, m, d] = dateStr.split('-');
        const months = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
        return `${parseInt(d)} ${months[parseInt(m) - 1]}`;
    }

    function daysUntil(dateStr) {
        const today = new Date();
        today.setHours(0,0,0,0);
        const target = new Date(dateStr + 'T00:00:00');
        const diff = Math.ceil((target - today) / (1000 * 60 * 60 * 24));
        if (diff < 0) return 'Vencida';
        if (diff === 0) return 'Hoy';
        if (diff === 1) return 'Mañana';
        return `${diff} días`;
    }

    function escapeHtml(text) {
        const d = document.createElement('div');
        d.textContent = text;
        return d.innerHTML;
    }

    function render() {
        const list = document.getElementById('todo-list');
        if (!list) return;
        const todos = load();

        if (todos.length === 0) {
            list.innerHTML = '<p class="todo-empty">Sin tareas pendientes</p>';
            return;
        }

        // Sort: undone first (by date asc), then done
        const undone = todos.filter(t => !t.done).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
        const done = todos.filter(t => t.done).sort((a, b) => b.id - a.id);
        const sorted = [...undone, ...done];

        list.innerHTML = sorted.map(t => {
            const remaining = daysUntil(t.dueDate);
            const isLate = remaining === 'Vencida' && !t.done;
            return `<div class="todo-item ${t.done ? 'done' : ''} ${isLate ? 'late' : ''}">
                <button class="todo-check" data-id="${t.id}">${t.done ? '&#10003;' : ''}</button>
                <div class="todo-info">
                    <span class="todo-name">${escapeHtml(t.text)}</span>
                    <span class="todo-due">${formatDate(t.dueDate)} · ${remaining}</span>
                </div>
                <button class="todo-delete" data-id="${t.id}">&times;</button>
            </div>`;
        }).join('');

        list.querySelectorAll('.todo-check').forEach(btn => {
            btn.addEventListener('click', () => toggle(parseInt(btn.dataset.id)));
        });
        list.querySelectorAll('.todo-delete').forEach(btn => {
            btn.addEventListener('click', () => remove(parseInt(btn.dataset.id)));
        });
    }

    // Form
    const form = document.getElementById('todo-form');
    if (form) {
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const text = document.getElementById('todo-text').value.trim();
            const date = document.getElementById('todo-date').value;
            if (!text || !date) return;
            add(text, date);
            form.reset();
            // Re-render calendar if visible
            if (typeof Calendar !== 'undefined') Calendar.render();
        });
    }

    render();

    return { load, getForDate, render };
})();
