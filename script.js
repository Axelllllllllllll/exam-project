// Инициализация данных
const DB = {
    getUsers: () => JSON.parse(localStorage.getItem('users') || '[]'),
    setUsers: (u) => localStorage.setItem('users', JSON.stringify(u)),
    getRequests: () => JSON.parse(localStorage.getItem('requests') || '[]'),
    setRequests: (r) => localStorage.setItem('requests', JSON.stringify(r)),
    getSession: () => JSON.parse(localStorage.getItem('session') || 'null'),
    setSession: (s) => localStorage.setItem('session', JSON.stringify(s)),
};

// Дефолтный админ
if (DB.getUsers().length === 0) {
    DB.setUsers([{login: 'Admin', pass: 'KorokNET', role: 'admin', name: 'Администратор'}]);
}

// Хелперы
const $ = (id) => document.getElementById(id);
const showMsg = (id, text, type) => { const el = $(id); el.textContent = text; el.className = `alert show ${type}`; };
const checkAuth = (needAdmin = false) => {
    const s = DB.getSession();
    if (!s) location.href = 'login.html';
    if (needAdmin && s.role !== 'admin') { alert('Доступ запрещен'); location.href = 'dashboard.html'; }
    return s;
};
const logout = () => { DB.setSession(null); location.href = 'login.html'; };

// Слайдер
function initSlider() {
    const slides = document.querySelectorAll('.slide');
    if (!slides.length) return;
    let idx = 0;
    const show = (i) => { slides.forEach(s => s.classList.remove('active')); slides[i].classList.add('active'); };
    const next = () => { idx = (idx + 1) % slides.length; show(idx); };
    const prev = () => { idx = (idx - 1 + slides.length) % slides.length; show(idx); };
    document.querySelector('.next')?.addEventListener('click', next);
    document.querySelector('.prev')?.addEventListener('click', prev);
    show(0); setInterval(next, 3000);
}

// Логика страниц
document.addEventListener('DOMContentLoaded', () => {
    initSlider();
    const page = document.body.dataset.page;

    // Регистрация
    if (page === 'register') {
        $('regForm').onsubmit = e => {
            e.preventDefault();
            const login = $('login').value, pass = $('pass').value, name = $('name').value;
            const users = DB.getUsers();
            if (users.find(u => u.login === login)) return showMsg('msg', 'Логин занят', 'error');
            users.push({login, pass, role: 'user', name});
            DB.setUsers(users);
            showMsg('msg', 'Успешно! Переход...', 'success');
            setTimeout(() => location.href = 'login.html', 1000);
        };
    }

    // Вход
    if (page === 'login') {
        $('loginForm').onsubmit = e => {
            e.preventDefault();
            const login = $('login').value, pass = $('pass').value;
            const user = DB.getUsers().find(u => u.login === login && u.pass === pass);
            if (!user) return showMsg('msg', 'Неверный логин/пароль', 'error');
            DB.setSession({login: user.login, name: user.name, role: user.role});
            location.href = user.role === 'admin' ? 'admin.html' : 'dashboard.html';
        };
    }

    // Кабинет
    if (page === 'dashboard') {
        const s = checkAuth();
        $('userName').textContent = s.name;
        const reqs = DB.getRequests().filter(r => r.user === s.login);
        const tbody = $('reqList');
        tbody.innerHTML = reqs.length ? reqs.map(r => `
            <tr>
                <td>${r.id}</td><td>${r.course}</td><td>${r.date}</td>
                <td class="status-${r.status}">${r.status}</td>
                <td>
                    ${r.status === 'Обучение завершено' ? `
                        <div class="review-box">
                            <textarea placeholder="Ваш отзыв..." id="rev_${r.id}">${r.review || ''}</textarea>
                            <button onclick="saveReview(${r.id})">Оставить отзыв</button>
                        </div>` : '<small>Отзыв доступен после завершения</small>'}
                </td>
            </tr>`).join('') : '<tr><td colspan="5">Заявок нет</td></tr>';
    }

    // Создание заявки
    if (page === 'create') {
        const s = checkAuth();
        $('userName').textContent = s.name;
        $('createForm').onsubmit = e => {
            e.preventDefault();
            const reqs = DB.getRequests();
            reqs.push({
                id: Date.now(), user: s.login, userName: s.name,
                course: $('course').value, date: $('date').value,
                payment: $('payCash').checked ? 'Наличными' : 'Переводом',
                status: 'Новая', review: ''
            });
            DB.setRequests(reqs);
            location.href = 'dashboard.html';
        };
    }

    // Админка
    if (page === 'admin') {
        checkAuth(true);
        const reqs = DB.getRequests();
        $('adminList').innerHTML = reqs.length ? reqs.map(r => `
            <tr>
                <td>${r.userName}</td><td>${r.course}</td><td>${r.date}</td>
                <td>
                    <select onchange="updateStatus(${r.id}, this.value)">
                        <option value="Новая" ${r.status==='Новая'?'selected':''}>Новая</option>
                        <option value="Идет обучение" ${r.status==='Идет обучение'?'selected':''}>Идет обучение</option>
                        <option value="Обучение завершено" ${r.status==='Обучение завершено'?'selected':''}>Обучение завершено</option>
                    </select>
                </td>
            </tr>`).join('') : '<tr><td colspan="4">Заявок нет</td></tr>';
    }
});

// Глобальные функции для HTML
window.saveReview = (id) => {
    const reqs = DB.getRequests();
    const r = reqs.find(x => x.id === id);
    if (r) { r.review = $(`rev_${id}`).value; DB.setRequests(reqs); alert('Отзыв сохранен'); }
};
window.updateStatus = (id, val) => {
    const reqs = DB.getRequests();
    const r = reqs.find(x => x.id === id);
    if (r) { r.status = val; DB.setRequests(reqs); location.reload(); }
};