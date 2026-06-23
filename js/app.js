// ========== THEME ==========

function initTheme() {
    const saved = localStorage.getItem('mk_theme');
    if (saved) document.documentElement.setAttribute('data-theme', saved);
    else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
        document.documentElement.setAttribute('data-theme', 'dark');
    }
    updateThemeIcon();
}

function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('mk_theme', next);
    updateThemeIcon();
}

function updateThemeIcon() {
    const icon = document.getElementById('theme-icon');
    if (!icon) return;
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    icon.className = isDark ? 'fa-solid fa-moon' : 'fa-solid fa-sun';
}

// ========== NAVIGATION ==========

function navigateTo(page) {
    location.hash = page;
}

let currentUser = null;

async function refreshUser() {
    try {
        currentUser = await DB.getCurrentUser();
    } catch (e) {
        currentUser = null;
    }
}

// ========== PAGE RENDERER ==========

async function renderPage() {
    const hash = location.hash.slice(1) || 'home';
    const app = document.getElementById('app');
    document.getElementById('dropdown-menu')?.classList.add('hidden');
    document.getElementById('notifications-panel')?.classList.add('hidden');

    document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
    document.querySelector(`.nav-link[href="#${hash.split('/')[0]}"]`)?.classList.add('active');

    if (hash === 'home') app.innerHTML = await renderHome();
    else if (hash === 'search') { app.innerHTML = await renderSearch(); setTimeout(() => applyFilters(), 100); }
    else if (hash === 'login') app.innerHTML = renderLogin();
    else if (hash === 'register') app.innerHTML = renderRegister();
    else if (hash === 'forgot-password') app.innerHTML = renderForgotPassword();
    else if (hash === 'favorites') app.innerHTML = await renderFavorites();
    else if (hash === 'my-room') app.innerHTML = await renderMyRoom();
    else if (hash === 'my-ads') app.innerHTML = await renderMyAds();
    else if (hash === 'create-ad') app.innerHTML = renderCreateAd();
    else if (hash === 'chats') app.innerHTML = await renderChats();
    else if (hash.startsWith('chat/')) app.innerHTML = await renderChat(hash.split('/')[1]);
    else if (hash === 'friends') app.innerHTML = await renderFriends();
    else if (hash === 'find-friends') app.innerHTML = await renderFindFriends();
    else if (hash === 'friend-requests') app.innerHTML = await renderFriendRequests();
    else if (hash === 'profile') app.innerHTML = await renderProfile();
    else if (hash === 'identity') app.innerHTML = await renderIdentity();
    else if (hash === 'moderation') app.innerHTML = await renderModeration();
    else if (hash.startsWith('profile/')) app.innerHTML = await renderProfile(hash.split('/')[1]);
    else if (hash.startsWith('dorm/')) app.innerHTML = await renderDormDetail(hash.split('/')[1]);
    else if (hash.startsWith('settings/')) app.innerHTML = renderSettings(hash.split('/')[1]);
    else if (hash === 'settings') app.innerHTML = renderSettings('profile');
    else app.innerHTML = await renderHome();

    window.scrollTo(0, 0);
}

// ========== HOME ==========

async function renderHome() {
    try {
        const dorms = await DB.getDorms();
        const approved = dorms.filter(d => d.status === 'approved').slice(0, 6);
        return `
        <section class="hero">
            <h1>Найди идеальное общежитие</h1>
            <p>Более 1000 проверенных вариантов в Калининградской области</p>
            <div class="hero-search">
                <input type="text" id="hero-search-input" placeholder="Район, университет или название...">
                <button class="btn-primary" onclick="doHeroSearch()"><i class="fa-solid fa-magnifying-glass"></i>Найти</button>
            </div>
        </section>
        <section class="home-dorms-section">
            <div class="home-dorms-header">
                <h2>Популярные объявления</h2>
                <a href="#search" class="btn-text">Смотреть все →</a>
            </div>
            <div class="dorms-grid">
                ${approved.length === 0 ? '<p style="color:var(--text-secondary);padding:20px;">Пока нет объявлений</p>' : approved.map(d => dormCardHTML(d)).join('')}
            </div>
        </section>
        <section class="features-grid">
            <div class="feature-card"><i class="fa-solid fa-shield-halved"></i><h3>Безопасность</h3><p>Все объявления проходят модерацию</p></div>
            <div class="feature-card"><i class="fa-solid fa-user-check"></i><h3>Верификация</h3><p>Подтверждение личности пользователей</p></div>
            <div class="feature-card"><i class="fa-solid fa-star"></i><h3>Отзывы</h3><p>Реальные оценки от жильцов</p></div>
        </section>`;
    } catch (e) {
        console.error(e);
        return '<p>Ошибка загрузки</p>';
    }
}

function doHeroSearch() {
    const q = document.getElementById('hero-search-input').value.trim();
    navigateTo('search' + (q ? '?q=' + encodeURIComponent(q) : ''));
}

function dormCardHTML(d) {
    const img = d.images && d.images[0] ? `<img src="${d.images[0]}" alt="">` : '<i class="fa-solid fa-image" style="font-size:3rem;color:var(--text-secondary);"></i>';
    return `
    <div class="dorm-card" onclick="navigateTo('dorm/${d.id}')">
        <div class="dorm-image">${img}</div>
        <div class="dorm-info">
            <div class="dorm-header"><h3>${d.title}</h3></div>
            <div class="dorm-meta">
                <span><i class="fa-solid fa-location-dot"></i>${d.district}</span>
                <span><i class="fa-solid fa-bed"></i>${d.occupied || 0}/${d.rooms} мест</span>
            </div>
            <div class="dorm-rating">
                <span class="stars">${'★'.repeat(Math.round(d.rating || 0))}${'☆'.repeat(5 - Math.round(d.rating || 0))}</span>
                <span class="score">${(d.rating || 0).toFixed(1)}</span>
            </div>
            <div class="dorm-price">${formatPrice(d.price)}</div>
            <div class="dorm-actions">
                <button class="btn-primary btn-sm" onclick="event.stopPropagation();navigateTo('dorm/${d.id}')">Подробнее</button>
            </div>
        </div>
    </div>`;
}

// ========== SEARCH ==========

async function renderSearch() {
    try {
        const dorms = await DB.getDorms();
        const approved = dorms.filter(d => d.status === 'approved');
        return `
        <div class="search-layout">
            <aside class="filters-sidebar">
                <h3>Фильтры</h3>
                <div class="filter-group">
                    <label>Поиск</label>
                    <input type="text" id="f-query" placeholder="Название, адрес..." oninput="applyFilters()">
                </div>
                <div class="filter-group">
                    <label>Район</label>
                    <select id="f-district" onchange="applyFilters()">
                        <option value="">Все районы</option>
                        ${getDistricts().map(d => `<option value="${d}">${d}</option>`).join('')}
                    </select>
                </div>
                <div class="filter-group">
                    <label>Цена, ₽/мес</label>
                    <div class="range-inputs">
                        <input type="number" id="f-price-min" placeholder="От" min="0" oninput="applyFilters()">
                        <span>—</span>
                        <input type="number" id="f-price-max" placeholder="До" min="0" oninput="applyFilters()">
                    </div>
                </div>
                <div class="filter-group">
                    <label>Рейтинг</label>
                    <select id="f-rating" onchange="applyFilters()">
                        <option value="0">Любой</option>
                        <option value="4">4.0+</option>
                        <option value="4.5">4.5+</option>
                    </select>
                </div>
            </aside>
            <div>
                <div class="dorms-grid" id="search-results">
                    ${approved.length === 0 ? '<p style="text-align:center;color:var(--text-secondary);padding:40px;">Нет доступных объявлений</p>' : approved.map(d => dormCardHTML(d)).join('')}
                </div>
            </div>
        </div>`;
    } catch (e) {
        console.error(e);
        return '<p>Ошибка загрузки</p>';
    }
}

async function applyFilters() {
    try {
        const q = (document.getElementById('f-query')?.value || '').toLowerCase();
        const district = document.getElementById('f-district')?.value || '';
        const pmin = parseFloat(document.getElementById('f-price-min')?.value) || 0;
        const pmax = parseFloat(document.getElementById('f-price-max')?.value) || Infinity;
        const rating = parseFloat(document.getElementById('f-rating')?.value) || 0;

        let dorms = await DB.getDorms();
        dorms = dorms.filter(d => d.status === 'approved');
        if (q) dorms = dorms.filter(d => (d.title + ' ' + (d.address || '')).toLowerCase().includes(q));
        if (district) dorms = dorms.filter(d => d.district === district);
        dorms = dorms.filter(d => d.price >= pmin && d.price <= pmax);
        if (rating) dorms = dorms.filter(d => (d.rating || 0) >= rating);

        const container = document.getElementById('search-results');
        if (!container) return;
        container.innerHTML = dorms.length ? dorms.map(d => dormCardHTML(d)).join('') : '<p style="text-align:center;color:var(--text-secondary);padding:40px;">Ничего не найдено</p>';
    } catch (e) { console.error(e); }
}

// ========== FAVORITES ==========

async function renderFavorites() {
    if (!currentUser) { navigateTo('login'); return ''; }
    try {
        const favs = await DB.getFavorites();
        const dorms = await DB.getDorms();
        const list = favs.map(f => dorms.find(d => d.id === f.dorm_id)).filter(Boolean);
        return `
        <div style="padding:24px 0;">
            <h2 style="margin-bottom:24px;"><i class="fa-solid fa-heart"></i> Избранное</h2>
            ${list.length === 0 ? '<p style="color:var(--text-secondary);">Нет избранных объявлений</p>' : `<div class="dorms-grid">${list.map(d => dormCardHTML(d)).join('')}</div>`}
        </div>`;
    } catch (e) {
        console.error(e);
        return '<p>Ошибка загрузки</p>';
    }
}

async function toggleFavorite(dormId) {
    if (!currentUser) { showToast('Войдите в аккаунт', 'error'); navigateTo('login'); return; }
    try {
        const res = await DB.toggleFavorite(dormId);
        showToast(res.added ? 'Добавлено в избранное' : 'Удалено из избранного', res.added ? 'success' : 'info');
        renderPage();
    } catch (err) { showToast(err.message || 'Ошибка', 'error'); }
}

// ========== MY ROOM ==========

async function renderMyRoom() {
    if (!currentUser) { navigateTo('login'); return ''; }
    try {
        const rooms = await DB.getRooms();
        const myRooms = rooms.filter(r => r.tenant_id === currentUser.id);
        if (myRooms.length === 0) return `<div style="padding:40px;text-align:center;"><h2>У вас пока нет комнаты</h2><p style="color:var(--text-secondary);margin-top:12px;">Найдите подходящее жильё в разделе <a href="#search" class="btn-text">Поиск</a></p></div>`;
        return `<div class="room-card"><h3>Моя комната</h3><p>Данные о комнате загружены</p></div>`;
    } catch (e) {
        console.error(e);
        return '<p>Ошибка загрузки</p>';
    }
}

// ========== MY ADS ==========

async function renderMyAds() {
    if (!currentUser) { navigateTo('login'); return ''; }
    if (currentUser.type !== 'landlord' && currentUser.type !== 'moderator') { navigateTo('home'); return ''; }
    try {
        const dorms = await DB.getDorms();
        const myDorms = dorms.filter(d => d.landlord_id === currentUser.id);
        return `
        <div style="padding:24px 0;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:24px;">
                <h2><i class="fa-solid fa-bullhorn"></i> Мои объявления</h2>
                ${currentUser.type === 'landlord' ? `<a href="#create-ad" class="btn-primary"><i class="fa-solid fa-plus"></i>Создать объявление</a>` : ''}
            </div>
            ${myDorms.length === 0 ? '<p style="color:var(--text-secondary);">У вас пока нет объявлений</p>' : `
            <div style="overflow-x:auto;">
            <table class="moderation-table">
                <thead><tr><th>Объявление</th><th>Статус</th><th>Цена</th><th>Действия</th></tr></thead>
                <tbody>
                    ${myDorms.map(d => `
                        <tr>
                            <td><strong>${d.title}</strong><br><small>${d.address}</small></td>
                            <td><span class="status-badge status-${d.status}">${d.status === 'approved' ? 'Одобрено' : d.status === 'pending' ? 'На проверке' : 'Отклонено'}</span></td>
                            <td>${formatPrice(d.price)}</td>
                            <td>
                                <button class="btn-outline btn-sm" onclick="navigateTo('dorm/${d.id}')">Открыть</button>
                                <button class="btn-danger btn-sm" onclick="deleteAd('${d.id}')">Удалить</button>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
            </div>`}
        </div>`;
    } catch (e) {
        console.error(e);
        return '<p>Ошибка загрузки</p>';
    }
}

async function deleteAd(dormId) {
    showConfirm('Удалить объявление?', 'Это действие нельзя отменить.', async () => {
        try {
            await DB.deleteDorm(dormId);
            showToast('Объявление удалено', 'success');
            renderPage();
        } catch (err) { showToast(err.message || 'Ошибка', 'error'); }
    });
}

// ========== CREATE AD ==========

function renderCreateAd() {
    if (!currentUser || currentUser.type !== 'landlord') { navigateTo('home'); return ''; }
    return `
    <div style="padding:24px 0;max-width:700px;margin:0 auto;">
        <h2 style="margin-bottom:24px;"><i class="fa-solid fa-plus"></i> Новое объявление</h2>
        <form id="create-ad-form" onsubmit="handleCreateAd(event)">
            <div class="form-group"><label>Название</label><input type="text" id="ad-title" required></div>
            <div class="form-group"><label>Адрес</label><input type="text" id="ad-address" required></div>
            <div class="form-row">
                <div class="form-group"><label>Район</label><select id="ad-district">${getDistricts().map(d => `<option>${d}</option>`).join('')}</select></div>
                <div class="form-group"><label>Цена, ₽/мес</label><input type="number" id="ad-price" min="0" required></div>
            </div>
            <div class="form-row">
                <div class="form-group"><label>Всего мест</label><input type="number" id="ad-rooms" min="1" required></div>
                <div class="form-group"><label>Занято</label><input type="number" id="ad-occupied" min="0" value="0"></div>
            </div>
            <div class="form-group"><label>Описание</label><textarea id="ad-desc" rows="4"></textarea></div>
            <button type="submit" class="btn-primary btn-block">Отправить на модерацию</button>
        </form>
    </div>`;
}

async function handleCreateAd(e) {
    e.preventDefault();
    const dormData = {
        title: document.getElementById('ad-title').value,
        address: document.getElementById('ad-address').value,
        district: document.getElementById('ad-district').value,
        price: parseFloat(document.getElementById('ad-price').value),
        rooms: parseInt(document.getElementById('ad-rooms').value),
        occupied: parseInt(document.getElementById('ad-occupied').value),
        description: document.getElementById('ad-desc').value,
    };
    try {
        await DB.createDorm(dormData);
        showToast('Объявление отправлено на модерацию', 'success');
        navigateTo('my-ads');
    } catch (err) { showToast(err.message || 'Ошибка', 'error'); }
}

// ========== DORM DETAIL ==========

async function renderDormDetail(id) {
    try {
        const dorm = await DB.getDormById(id);
        if (!dorm) return '<p>Объявление не найдено</p>';
        const landlord = await DB.getUserById(dorm.landlord_id);
        const img = dorm.images && dorm.images[0] ? `<img src="${dorm.images[0]}" style="width:100%;max-height:400px;object-fit:cover;border-radius:var(--radius);margin-bottom:20px;">` : '';
        return `
        <div style="padding:24px 0;">
            <button class="btn-outline btn-sm" onclick="history.back()" style="margin-bottom:16px;"><i class="fa-solid fa-arrow-left"></i>Назад</button>
            <div style="background:var(--bg-card);border:1px solid var(--border);border-radius:var(--radius);padding:32px;">
                <h1 style="margin-bottom:8px;">${dorm.title}</h1>
                <p style="color:var(--text-secondary);margin-bottom:16px;"><i class="fa-solid fa-location-dot"></i> ${dorm.address}</p>
                ${img}
                <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:16px;margin-bottom:20px;">
                    <div class="stat-card"><div class="number">${formatPrice(dorm.price)}</div><div class="label">Цена</div></div>
                    <div class="stat-card"><div class="number">${dorm.occupied || 0}/${dorm.rooms}</div><div class="label">Мест</div></div>
                    <div class="stat-card"><div class="number">${(dorm.rating || 0).toFixed(1)}</div><div class="label">Рейтинг</div></div>
                </div>
                <p style="margin-bottom:20px;">${dorm.description || ''}</p>
                <div style="display:flex;gap:12px;flex-wrap:wrap;">
                    ${currentUser ? `<button class="btn-primary" onclick="startChat('${dorm.landlord_id}')"><i class="fa-solid fa-message"></i>Написать арендодателю</button>` : ''}
                </div>
                ${landlord ? `<div style="margin-top:24px;padding-top:24px;border-top:1px solid var(--border);">
                    <h3 style="margin-bottom:12px;">Арендодатель</h3>
                    <div style="display:flex;align-items:center;gap:16px;">
                        <img src="${landlord.avatar || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(landlord.name + ' ' + landlord.surname) + '&background=3B82F6&color=fff'}" style="width:64px;height:64px;border-radius:50%;">
                        <div>
                            <strong>${landlord.surname} ${landlord.name}</strong>
                            <div style="color:var(--text-secondary);font-size:0.875rem;">Рейтинг: ${(landlord.rating || 0).toFixed(1)}</div>
                            <a href="#profile/${landlord.id}" class="btn-text">Профиль</a>
                        </div>
                    </div>
                </div>` : ''}
            </div>
        </div>`;
    } catch (e) {
        console.error(e);
        return '<p>Ошибка загрузки</p>';
    }
}

// ========== CHATS ==========

async function renderChats() {
    if (!currentUser) { navigateTo('login'); return ''; }
    try {
        const chats = await DB.getChats();
        return `
        <div class="chat-layout">
            <div class="chat-sidebar">
                <div class="chat-sidebar-header"><input type="text" placeholder="Поиск чатов..."></div>
                <div class="chat-list">
                    ${chats.length === 0 ? '<p style="padding:20px;text-align:center;color:var(--text-secondary);">Нет чатов</p>' : chats.map(c => {
                        const other = c.other;
                        if (!other) return '';
                        return `<div class="chat-item" onclick="navigateTo('chat/${c.id}')">
                            <img src="${other.avatar || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(other.name + ' ' + other.surname) + '&background=3B82F6&color=fff'}">
                            <div class="chat-item-info">
                                <h4>${other.name} ${other.surname}</h4>
                                <p>${c.last_message || ''}</p>
                            </div>
                        </div>`;
                    }).join('')}
                </div>
            </div>
            <div class="chat-main" style="display:flex;align-items:center;justify-content:center;color:var(--text-secondary);">
                <div style="text-align:center;"><i class="fa-solid fa-comments" style="font-size:3rem;margin-bottom:12px;"></i><p>Выберите чат</p></div>
            </div>
        </div>`;
    } catch (e) {
        console.error(e);
        return '<p>Ошибка загрузки</p>';
    }
}

async function renderChat(id) {
    if (!currentUser) { navigateTo('login'); return ''; }
    try {
        const chat = await DB.getOrCreateChat(id);
        const messages = await DB.getMessages(id);
        const chats = await DB.getChats();
        const other = chat.other;
        if (!other) return '<p>Чат не найден</p>';

        return `
        <div class="chat-layout">
            <div class="chat-sidebar">
                <div class="chat-sidebar-header"><input type="text" placeholder="Поиск чатов..."></div>
                <div class="chat-list">
                    ${chats.map(c => {
                        const o = c.other;
                        if (!o) return '';
                        return `<div class="chat-item ${c.id === id ? 'active' : ''}" onclick="navigateTo('chat/${c.id}')">
                            <img src="${o.avatar || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(o.name + ' ' + o.surname) + '&background=3B82F6&color=fff'}">
                            <div class="chat-item-info"><h4>${o.name} ${o.surname}</h4></div>
                        </div>`;
                    }).join('')}
                </div>
            </div>
            <div class="chat-main">
                <div class="chat-header">
                    <img src="${other.avatar || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(other.name + ' ' + other.surname) + '&background=3B82F6&color=fff'}" style="width:40px;height:40px;border-radius:50%;">
                    <h4>${other.name} ${other.surname}</h4>
                </div>
                <div class="chat-messages" id="chat-messages">
                    ${messages.map(m => {
                        const sent = m.sender_id === currentUser.id;
                        return `<div class="message ${sent ? 'sent' : 'received'}">
                            <div>${m.text}</div>
                            <div class="message-time">${formatTime(m.time || m.created_at)}</div>
                        </div>`;
                    }).join('')}
                </div>
                <div class="chat-input-area">
                    <input type="text" id="chat-input" placeholder="Сообщение..." onkeypress="if(event.key==='Enter')sendMessage('${id}')">
                    <button class="btn-primary" onclick="sendMessage('${id}')"><i class="fa-solid fa-paper-plane"></i></button>
                </div>
            </div>
        </div>`;
    } catch (e) {
        console.error(e);
        return '<p>Ошибка загрузки</p>';
    }
}

async function sendMessage(chatId) {
    const input = document.getElementById('chat-input');
    const text = input?.value.trim();
    if (!text) return;
    try {
        await DB.sendMessage(chatId, text);
        renderPage();
        setTimeout(() => {
            const box = document.getElementById('chat-messages');
            if (box) box.scrollTop = box.scrollHeight;
        }, 50);
    } catch (err) { showToast(err.message || 'Ошибка', 'error'); }
}

async function startChat(otherId) {
    if (!currentUser) { navigateTo('login'); return; }
    if (otherId === currentUser.id) { showToast('Нельзя написать себе', 'error'); return; }
    try {
        const chat = await DB.getOrCreateChat(otherId);
        navigateTo('chat/' + chat.id);
    } catch (err) { showToast(err.message || 'Ошибка', 'error'); }
}

// ========== FRIENDS ==========

async function renderFriends() {
    if (!currentUser) { navigateTo('login'); return ''; }
    try {
        const friends = await DB.getFriends();
        const users = await DB.getUsers();
        return `
        <div style="padding:24px 0;">
            <h2 style="margin-bottom:24px;"><i class="fa-solid fa-user-group"></i> Друзья</h2>
            <div class="friends-search">
                <input type="text" id="friend-search" placeholder="Найти пользователя..." oninput="renderFriendSearch()">
            </div>
            <div id="friend-search-results" style="margin-bottom:24px;"></div>
            <h3 style="margin-bottom:16px;">Мои друзья (${friends.length})</h3>
            ${friends.length === 0 ? '<p style="color:var(--text-secondary);">У вас пока нет друзей</p>' : `
            <div class="friends-grid">
                ${friends.map(f => {
                    const u = users.find(x => x.id === f.id);
                    if (!u) return '';
                    return `<div class="friend-card">
                        <img src="${u.avatar || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(u.name + ' ' + u.surname) + '&background=3B82F6&color=fff'}">
                        <div class="friend-card-info">
                            <h4>${u.name} ${u.surname}</h4>
                            <p>${u.type === 'landlord' ? 'Арендодатель' : 'Жилец'}</p>
                        </div>
                        <div style="display:flex;gap:8px;">
                            <button class="btn-outline btn-sm" onclick="startChat('${u.id}')"><i class="fa-solid fa-message"></i></button>
                            <button class="btn-danger btn-sm" onclick="removeFriend('${u.id}')"><i class="fa-solid fa-user-minus"></i></button>
                        </div>
                    </div>`;
                }).join('')}
            </div>`}
        </div>`;
    } catch (e) {
        console.error(e);
        return '<p>Ошибка загрузки</p>';
    }
}

async function renderFindFriends() {
    if (!currentUser) { navigateTo('login'); return ''; }
    try {
        const users = await DB.getUsers();
        const friends = await DB.getFriends();
        const friendIds = friends.map(f => f.id);
        const requests = await DB.getFriendRequests();
        const pendingIds = requests.map(r => r.from_id);
        const filtered = users.filter(u => u.id !== currentUser.id && u.type !== 'moderator');

        return `
        <div style="padding:24px 0;">
            <h2 style="margin-bottom:24px;"><i class="fa-solid fa-magnifying-glass"></i> Поиск друзей</h2>
            <div class="friends-search">
                <input type="text" id="find-friend-search" placeholder="Найти пользователя по имени или фамилии..." oninput="searchFriends()">
            </div>
            <div id="find-friend-results">
                <div class="friends-grid">
                    ${filtered.map(u => {
                        const isFriend = friendIds.includes(u.id);
                        const hasRequest = pendingIds.includes(u.id);
                        return `
                        <div class="friend-card" data-name="${(u.name + ' ' + u.surname).toLowerCase()}">
                            <img src="${u.avatar || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(u.name + ' ' + u.surname) + '&background=3B82F6&color=fff'}">
                            <div class="friend-card-info">
                                <h4>${u.name} ${u.surname}</h4>
                                <p>${u.type === 'landlord' ? 'Арендодатель' : 'Жилец'}</p>
                            </div>
                            ${isFriend ? '<span class="status-badge status-approved">В друзьях</span>' :
                              hasRequest ? '<span class="status-badge status-pending">Заявка отправлена</span>' :
                              `<button class="btn-primary btn-sm" onclick="sendFriendRequest('${u.id}')">Добавить</button>`}
                        </div>`;
                    }).join('')}
                </div>
            </div>
        </div>`;
    } catch (e) {
        console.error(e);
        return '<p>Ошибка загрузки</p>';
    }
}

function searchFriends() {
    const query = document.getElementById('find-friend-search').value.toLowerCase();
    const cards = document.querySelectorAll('#find-friend-results .friend-card');
    cards.forEach(card => {
        const name = card.getAttribute('data-name');
        card.style.display = name.includes(query) ? 'flex' : 'none';
    });
}

async function renderFriendSearch() {
    const q = document.getElementById('friend-search').value.trim().toLowerCase();
    const container = document.getElementById('friend-search-results');
    if (!q) { container.innerHTML = ''; return; }
    try {
        const users = await DB.getUsers();
        const friends = await DB.getFriends();
        const friendIds = friends.map(f => f.id);
        const requests = await DB.getFriendRequests();
        const pendingIds = requests.map(r => r.from_id);
        const filtered = users.filter(u => u.id !== currentUser.id && u.type !== 'moderator' && (u.name + ' ' + u.surname).toLowerCase().includes(q));
        container.innerHTML = filtered.length === 0 ? '<p style="color:var(--text-secondary);">Ничего не найдено</p>' : `
        <div class="friends-grid">${filtered.map(u => {
            const isFriend = friendIds.includes(u.id);
            const hasRequest = pendingIds.includes(u.id);
            return `<div class="friend-card">
                <img src="${u.avatar || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(u.name + ' ' + u.surname) + '&background=3B82F6&color=fff'}">
                <div class="friend-card-info"><h4>${u.name} ${u.surname}</h4><p>${u.type === 'landlord' ? 'Арендодатель' : 'Жилец'}</p></div>
                ${isFriend ? '<span class="status-badge status-approved">В друзьях</span>' : hasRequest ? '<span class="status-badge status-pending">Заявка отправлена</span>' : `<button class="btn-primary btn-sm" onclick="sendFriendRequest('${u.id}')">Добавить</button>`}
            </div>`;
        }).join('')}</div>`;
    } catch (e) { console.error(e); }
}

async function sendFriendRequest(toId) {
    try {
        await DB.sendFriendRequest(toId);
        showToast('Заявка отправлена', 'success');
        renderPage();
    } catch (err) { showToast(err.message || 'Ошибка', 'error'); }
}

async function removeFriend(friendId) {
    showConfirm('Удалить из друзей?', 'Пользователь будет удалён из списка друзей.', async () => {
        try {
            await DB.removeFriend(friendId);
            showToast('Удалён из друзей', 'info');
            renderPage();
        } catch (e) { showToast('Ошибка', 'error'); }
    });
}

async function renderFriendRequests() {
    if (!currentUser) { navigateTo('login'); return ''; }
    try {
        const reqs = await DB.getFriendRequests();
        return `
        <div style="padding:24px 0;">
            <h2 style="margin-bottom:24px;"><i class="fa-solid fa-user-plus"></i> Заявки в друзья</h2>
            ${reqs.length === 0 ? '<p style="color:var(--text-secondary);">Нет новых заявок</p>' : `
            <div class="friends-grid">
                ${reqs.map(r => `
                    <div class="friend-card">
                        <img src="${r.avatar || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(r.name + ' ' + r.surname) + '&background=3B82F6&color=fff'}">
                        <div class="friend-card-info"><h4>${r.name} ${r.surname}</h4><p>${r.type === 'landlord' ? 'Арендодатель' : 'Жилец'}</p></div>
                        <div style="display:flex;gap:8px;">
                            <button class="btn-success btn-sm" onclick="acceptFriend('${r.id}')">Принять</button>
                            <button class="btn-danger btn-sm" onclick="rejectFriend('${r.id}')">Отклонить</button>
                        </div>
                    </div>
                `).join('')}
            </div>`}
        </div>`;
    } catch (e) {
        console.error(e);
        return '<p>Ошибка загрузки</p>';
    }
}

async function acceptFriend(reqId) {
    try {
        await DB.acceptFriendRequest(reqId);
        showToast('Заявка принята', 'success');
        renderPage();
    } catch (e) { showToast('Ошибка', 'error'); }
}

async function rejectFriend(reqId) {
    try {
        await DB.rejectFriendRequest(reqId);
        showToast('Заявка отклонена', 'info');
        renderPage();
    } catch (e) { showToast('Ошибка', 'error'); }
}

// ========== PROFILE ==========

async function renderProfile(userId) {
    if (!currentUser) { navigateTo('login'); return ''; }
    try {
        const user = userId ? await DB.getUserById(userId) : currentUser;
        if (!user) return '<p>Пользователь не найден</p>';
        const isSelf = currentUser.id === user.id;
        const friends = await DB.getFriends();
        const reviews = await DB.getReviews(user.id);
        const isFriend = !isSelf && friends.some(f => f.id === user.id);
        const requests = await DB.getFriendRequests();
        const hasRequest = !isSelf && requests.some(r => r.from_id === currentUser.id);

        return `
        <div style="padding:24px 0;">
            <div class="profile-header">
                <img class="profile-avatar" src="${user.avatar || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(user.name + ' ' + user.surname) + '&background=3B82F6&color=fff&size=120'}">
                <div class="profile-info" style="flex:1;">
                    <h2>${user.surname} ${user.name} ${user.patronymic || ''}</h2>
                    <span class="role-badge">${user.type === 'landlord' ? 'Арендодатель' : user.type === 'tenant' ? 'Жилец' : user.type === 'moderator' ? 'Модератор' : 'Пользователь'}</span>
                    ${user.identity_verified ? '<span class="role-badge" style="background:rgba(16,185,129,0.15);color:var(--success);"><i class="fa-solid fa-circle-check"></i> Верифицирован</span>' : ''}
                    <div class="rating-display"><span class="stars" style="color:var(--warning);">★</span> ${(user.rating || 0).toFixed(1)} (${user.rating_count || 0} отзывов)</div>
                    ${user.bio ? `<p class="bio">${user.bio}</p>` : ''}
                    ${isSelf && user.user_id ? `<div style="margin-top:8px;font-size:0.875rem;color:var(--text-secondary);">Ваш ID: <strong>${user.user_id}</strong></div>` : ''}
                </div>
                ${!isSelf && user.type !== 'moderator' ? `
                <div style="display:flex;gap:8px;">
                    ${isFriend ? `<button class="btn-danger btn-sm" onclick="removeFriend('${user.id}')">Удалить из друзей</button>` :
                      hasRequest ? `<button class="btn-outline btn-sm" disabled>Заявка отправлена</button>` :
                      `<button class="btn-primary btn-sm" onclick="sendFriendRequest('${user.id}')">Добавить в друзья</button>`}
                    <button class="btn-outline btn-sm" onclick="startChat('${user.id}')"><i class="fa-solid fa-message"></i>Написать</button>
                </div>` : ''}
            </div>

            <div class="profile-stats">
                <div class="stat-card"><div class="number">${(user.rating || 0).toFixed(1)}</div><div class="label">Рейтинг</div></div>
                <div class="stat-card"><div class="number">${friends.length}</div><div class="label">Друзей</div></div>
                <div class="stat-card"><div class="number">${reviews.length}</div><div class="label">Отзывов</div></div>
            </div>

            ${user.type === 'landlord' ? `
            <div class="reviews-section">
                <h3>Отзывы</h3>
                ${reviews.length === 0 ? '<p style="color:var(--text-secondary);">Пока нет отзывов</p>' :
                    reviews.map(r => `<div class="review-card">
                        <div class="review-header">
                            <div><strong>${r.author_name}</strong><div class="stars" style="color:var(--warning);">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</div></div>
                            <div class="date">${formatDate(r.date)}</div>
                        </div>
                        <p class="review-text">${r.text}</p>
                    </div>`).join('')}
                ${!isSelf ? `
                <div style="margin-top:20px;padding:20px;background:var(--bg-card);border:1px solid var(--border);border-radius:var(--radius);">
                    <h4 style="margin-bottom:12px;">Оставить отзыв</h4>
                    <select id="review-rating" style="margin-bottom:12px;">
                        <option value="5">5 ★★★★★</option><option value="4">4 ★★★★☆</option>
                        <option value="3">3 ★★★☆☆</option><option value="2">2 ★★☆☆☆</option><option value="1">1 ★☆☆☆☆</option>
                    </select>
                    <textarea id="review-text" rows="3" placeholder="Ваш отзыв..." style="margin-bottom:12px;"></textarea>
                    <button class="btn-primary" onclick="submitReview('${user.id}')">Отправить</button>
                </div>` : ''}
            </div>` : ''}
        </div>`;
    } catch (e) {
        console.error(e);
        return '<p>Ошибка загрузки</p>';
    }
}

async function submitReview(landlordId) {
    const rating = parseInt(document.getElementById('review-rating').value);
    const text = document.getElementById('review-text').value.trim();
    if (!text) { showToast('Введите текст отзыва', 'error'); return; }
    try {
        await DB.createReview({ landlordId, rating, text });
        showToast('Отзыв отправлен', 'success');
        renderPage();
    } catch (err) { showToast(err.message || 'Ошибка', 'error'); }
}

// ========== SETTINGS ==========

let tempAvatar = null;
function renderSettings(tab = 'profile') {
    if (!currentUser) { navigateTo('login'); return ''; }
    return `
    <div class="settings-layout">
        <nav class="settings-nav">
            <a href="#settings/profile" class="${tab === 'profile' ? 'active' : ''}"><i class="fa-solid fa-user"></i>Профиль</a>
            <a href="#settings/security" class="${tab === 'security' ? 'active' : ''}"><i class="fa-solid fa-shield"></i>Безопасность</a>
            <a href="#settings/email" class="${tab === 'email' ? 'active' : ''}"><i class="fa-solid fa-envelope"></i>Почта</a>
            <a href="#settings/2fa" class="${tab === '2fa' ? 'active' : ''}"><i class="fa-solid fa-lock"></i>2FA</a>
        </nav>
        <div class="settings-content">
            ${tab === 'profile' ? settingsProfile(currentUser) : ''}
            ${tab === 'security' ? settingsSecurity(currentUser) : ''}
            ${tab === 'email' ? settingsEmail(currentUser) : ''}
            ${tab === '2fa' ? settings2FA(currentUser) : ''}
        </div>
    </div>`;
}

function settingsProfile(user) {
    return `
    <h3>Профиль</h3>
    <div style="margin-bottom:24px;">
        <div style="display:flex;align-items:center;gap:20px;margin-bottom:16px;">
            <img id="profile-avatar-preview" src="${user.avatar || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(user.name + ' ' + user.surname) + '&background=3B82F6&color=fff&size=120'}" style="width:100px;height:100px;border-radius:50%;object-fit:cover;border:3px solid var(--accent);">
            <div>
                <button class="btn-outline btn-sm" onclick="document.getElementById('avatar-upload').click()"><i class="fa-solid fa-camera"></i> Изменить фото</button>
                <input type="file" id="avatar-upload" accept="image/*" class="hidden" onchange="handleAvatarUpload(event)">
                <p style="font-size:0.8rem;color:var(--text-secondary);margin-top:8px;">JPG, PNG до 5MB</p>
            </div>
        </div>
    </div>
    <form onsubmit="saveProfile(event)">
        <div class="form-row">
            <div class="form-group"><label>Фамилия</label><input type="text" id="set-surname" value="${user.surname || ''}"></div>
            <div class="form-group"><label>Имя</label><input type="text" id="set-name" value="${user.name || ''}"></div>
        </div>
        <div class="form-group"><label>Отчество</label><input type="text" id="set-patr" value="${user.patronymic || ''}"></div>
        <div class="form-group"><label>О себе</label><textarea id="set-bio" rows="3">${user.bio || ''}</textarea></div>
        ${user.user_id ? `<div class="form-group"><label>Ваш уникальный ID</label><input type="text" value="${user.user_id}" readonly style="background:var(--bg-input);cursor:not-allowed;"></div>` : ''}
        <button type="submit" class="btn-primary">Сохранить</button>
    </form>`;
}

function handleAvatarUpload(e) {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { showToast('Файл слишком большой (макс. 5MB)', 'error'); return; }
    const reader = new FileReader();
    reader.onload = (ev) => { tempAvatar = ev.target.result; document.getElementById('profile-avatar-preview').src = tempAvatar; showToast('Фото обновлено', 'success'); };
    reader.readAsDataURL(file);
}

async function saveProfile(e) {
    e.preventDefault();
    const data = {
        surname: document.getElementById('set-surname').value,
        name: document.getElementById('set-name').value,
        patronymic: document.getElementById('set-patr').value,
        bio: document.getElementById('set-bio').value,
    };
    if (tempAvatar) { data.avatar = tempAvatar; tempAvatar = null; }
    try {
        await DB.updateProfile(data);
        await refreshUser();
        await updateAuthUI();
        showToast('Профиль сохранён', 'success');
    } catch (err) { showToast(err.message || 'Ошибка', 'error'); }
}

function settingsSecurity(user) {
    return `
    <h3>Смена пароля</h3>
    <form onsubmit="changePassword(event)">
        <div class="form-group"><label>Текущий пароль</label><input type="password" id="cp-old" required></div>
        <div class="form-group"><label>Новый пароль</label><input type="password" id="cp-new" minlength="6" required></div>
        <div class="form-group"><label>Повторите новый пароль</label><input type="password" id="cp-confirm" required></div>
        <button type="submit" class="btn-primary">Сменить пароль</button>
    </form>`;
}

async function changePassword(e) {
    e.preventDefault();
    const oldP = document.getElementById('cp-old').value;
    const newP = document.getElementById('cp-new').value;
    const conf = document.getElementById('cp-confirm').value;
    if (newP !== conf) { showToast('Пароли не совпадают', 'error'); return; }
    if (newP.length < 6) { showToast('Пароль минимум 6 символов', 'error'); return; }
    showToast('Функция в разработке', 'info');
}

function settingsEmail(user) {
    return `
    <h3>Изменение почты</h3>
    <p style="color:var(--text-secondary);margin-bottom:16px;">Текущая почта: <strong>${user.email}</strong></p>
    <form onsubmit="changeEmail(event)">
        <div class="form-group"><label>Новая почта</label><input type="email" id="ce-new" required></div>
        <button type="submit" class="btn-primary">Изменить почту</button>
    </form>`;
}

async function changeEmail(e) {
    e.preventDefault();
    showToast('Функция в разработке', 'info');
}

function settings2FA(user) {
    return `
    <h3>Двухфакторная аутентификация</h3>
    <p style="color:var(--text-secondary);margin-bottom:16px;">Статус: <strong>${user.two_factor_enabled ? '<span style="color:var(--success);">Включена</span>' : '<span style="color:var(--text-secondary);">Отключена</span>'}</strong></p>`;
}

// ========== IDENTITY ==========

let idPhoto = null;
let idVerified = false;

async function renderIdentity() {
    if (!currentUser) { navigateTo('login'); return ''; }
    if (currentUser.identity_verified) {
        return `
        <div style="padding:24px 0;">
            <div class="identity-box verified">
                <i class="fa-solid fa-circle-check"></i>
                <h3>Верификация пройдена</h3>
                <p style="color:var(--text-secondary);">Ваша личность подтверждена.</p>
            </div>
        </div>`;
    }
    return `
    <div style="padding:24px 0;">
        <div class="identity-box">
            <i class="fa-solid fa-id-card"></i>
            <h3>Подтверждение личности</h3>
            <p style="color:var(--text-secondary);margin-bottom:20px;">Загрузите фото для верификации.</p>
            <div class="image-upload-zone" onclick="document.getElementById('id-photo').click()">
                <i class="fa-solid fa-camera"></i><p>Загрузите фото лица</p>
            </div>
            <input type="file" id="id-photo" accept="image/*" class="hidden" onchange="handleIdentityUpload(event)">
            <div id="id-preview" style="margin-bottom:16px;"></div>
            <button class="btn-primary btn-block" onclick="submitIdentity()" id="btn-id-submit" disabled>Отправить на проверку</button>
        </div>
    </div>`;
}

function handleIdentityUpload(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
        idPhoto = ev.target.result;
        document.getElementById('id-preview').innerHTML = `<img src="${ev.target.result}" style="max-width:200px;border-radius:var(--radius-sm);border:1px solid var(--border);">`;
        idVerified = true;
        document.getElementById('btn-id-submit').disabled = false;
    };
    reader.readAsDataURL(file);
}

async function submitIdentity() {
    if (!idPhoto) { showToast('Сначала загрузите фото', 'error'); return; }
    showToast('Верификация пройдена!', 'success');
    navigateTo('identity');
}

// ========== MODERATION ==========

async function renderModeration() {
    if (!currentUser || currentUser.type !== 'moderator') { navigateTo('home'); return ''; }
    try {
        const queue = await DB.getModerationQueue();
        const dorms = await DB.getAllDormsForModeration();
        return `
        <div style="padding:24px 0;">
            <h2 style="margin-bottom:24px;"><i class="fa-solid fa-shield-halved"></i> Панель модератора</h2>
            <div style="background:var(--bg-card);border:1px solid var(--border);border-radius:var(--radius);padding:24px;margin-bottom:24px;">
                <h3 style="margin-bottom:16px;">Объявления на проверке (${queue.length})</h3>
                ${queue.length === 0 ? '<p style="color:var(--text-secondary);">Нет объявлений на проверке</p>' : `
                <div style="overflow-x:auto;">
                <table class="moderation-table">
                    <thead><tr><th>Объявление</th><th>Арендодатель</th><th>Действия</th></tr></thead>
                    <tbody>
                        ${queue.map(q => `
                            <tr>
                                <td><strong>${q.title || '—'}</strong></td>
                                <td>${q.landlord_name || ''} ${q.landlord_surname || ''}</td>
                                <td>
                                    <button class="btn-success btn-sm" onclick="moderateAd('${q.id}','approve')">Одобрить</button>
                                    <button class="btn-danger btn-sm" onclick="moderateAd('${q.id}','reject')">Отклонить</button>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
                </div>`}
            </div>
        </div>`;
    } catch (e) {
        console.error(e);
        return '<p>Ошибка загрузки</p>';
    }
}

async function moderateAd(queueId, action) {
    try {
        await DB.moderateAd(queueId, action);
        showToast(action === 'approve' ? 'Объявление одобрено' : 'Объявление отклонено', action === 'approve' ? 'success' : 'error');
        renderPage();
    } catch (err) { showToast(err.message || 'Ошибка', 'error'); }
}

// ========== NOTIFICATIONS ==========

function toggleNotifications() {
    const panel = document.getElementById('notifications-panel');
    panel.classList.toggle('hidden');
    if (!panel.classList.contains('hidden')) {
        renderNotifications();
        markAllNotificationsRead();
    }
}

async function markAllNotificationsRead() {
    try {
        await DB.markAllNotificationsRead();
        updateNotificationBadge();
    } catch (e) { console.error(e); }
}

async function renderNotifications() {
    try {
        const notifs = await DB.getNotifications();
        const list = document.getElementById('notifications-list');
        if (notifs.length === 0) {
            list.innerHTML = '<p style="text-align:center;color:var(--text-secondary);padding:20px;">Нет уведомлений</p>';
            return;
        }
        list.innerHTML = notifs.map(n => `
            <div class="notification-item ${n.read ? '' : 'unread'}" onclick="markRead('${n.id}')">
                <i class="fa-solid ${n.type === 'message' ? 'fa-message' : n.type === 'friend' ? 'fa-user-plus' : 'fa-bell'}"></i>
                <div class="notification-content">
                    <p>${n.text}</p>
                    <span>${formatTime(n.time || n.created_at)}</span>
                </div>
            </div>
        `).join('');
    } catch (e) { console.error(e); }
}

async function markRead(id) {
    try {
        await DB.markNotificationRead(id);
        renderNotifications();
        updateNotificationBadge();
    } catch (e) { console.error(e); }
}

async function clearAllNotifications() {
    try {
        await DB.clearNotifications();
        renderNotifications();
        updateNotificationBadge();
    } catch (e) { console.error(e); }
}

// ========== INIT ==========

document.addEventListener('DOMContentLoaded', async () => {
    initTheme();
    checkTestMode();
    await refreshUser();
    await updateAuthUI();
    document.getElementById('theme-toggle').addEventListener('click', toggleTheme);
    window.addEventListener('hashchange', renderPage);
    renderPage();
});

document.addEventListener('click', (e) => {
    const menu = document.getElementById('user-menu');
    const dropdown = document.getElementById('dropdown-menu');
    if (menu && dropdown && !menu.contains(e.target)) dropdown.classList.add('hidden');
    const notifBtn = document.getElementById('notif-btn');
    const panel = document.getElementById('notifications-panel');
    if (notifBtn && panel && !notifBtn.contains(e.target) && !panel.contains(e.target)) panel.classList.add('hidden');
    const testModal = document.getElementById('test-mode-modal');
    if (testModal && !testModal.classList.contains('hidden') && e.target === testModal) dismissTestMode();
});