const API_URL = 'http://localhost:3000/api';

function getToken() { return localStorage.getItem('mk_token'); }
function setToken(token) { if (token) localStorage.setItem('mk_token', token); else localStorage.removeItem('mk_token'); }

async function apiGet(path) {
    const token = getToken();
    const res = await fetch(API_URL + path, { headers: token ? { 'Authorization': 'Bearer ' + token } : {} });
    if (res.status === 401) { setToken(null); throw new Error('Unauthorized'); }
    if (!res.ok) { const err = await res.json().catch(() => ({ error: 'Ошибка сети' })); throw new Error(err.error || 'Ошибка ' + res.status); }
    return res.json();
}

async function apiPost(path, body) {
    const token = getToken();
    const res = await fetch(API_URL + path, {
        method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { 'Authorization': 'Bearer ' + token } : {}) },
        body: JSON.stringify(body)
    });
    if (res.status === 401) { setToken(null); throw new Error('Unauthorized'); }
    if (!res.ok) { const err = await res.json().catch(() => ({ error: 'Ошибка сети' })); throw new Error(err.error || 'Ошибка ' + res.status); }
    return res.json();
}

async function apiPatch(path, body) {
    const token = getToken();
    const res = await fetch(API_URL + path, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json', ...(token ? { 'Authorization': 'Bearer ' + token } : {}) },
        body: JSON.stringify(body)
    });
    if (res.status === 401) { setToken(null); throw new Error('Unauthorized'); }
    if (!res.ok) { const err = await res.json().catch(() => ({ error: 'Ошибка сети' })); throw new Error(err.error || 'Ошибка ' + res.status); }
    return res.json();
}

async function apiDelete(path) {
    const token = getToken();
    const res = await fetch(API_URL + path, { method: 'DELETE', headers: token ? { 'Authorization': 'Bearer ' + token } : {} });
    if (res.status === 401) { setToken(null); throw new Error('Unauthorized'); }
    if (!res.ok) { const err = await res.json().catch(() => ({ error: 'Ошибка сети' })); throw new Error(err.error || 'Ошибка ' + res.status); }
    return res.json();
}

const DB = {
    async getUsers() { return apiGet('/users'); },
    async getUserById(id) { return apiGet('/users/' + id); },
    async getCurrentUser() {
        const token = getToken();
        if (!token) return null;
        try { return await apiGet('/auth/me'); } catch { setToken(null); return null; }
    },
    async setCurrentUser(user) {
        if (user && user.token) { setToken(user.token); localStorage.setItem('mk_current_user', JSON.stringify(user)); }
        else { setToken(null); localStorage.removeItem('mk_current_user'); }
    },
    async updateProfile(data) { return apiPatch('/users/me', data); },
    async register(userData) { const res = await apiPost('/auth/register', userData); if (res.token) setToken(res.token); return res; },
    async login(email, password, twoFaCode) { const res = await apiPost('/auth/login', { email, password, twoFaCode }); if (res.token) setToken(res.token); return res; },
    async forgotPassword(email) { return apiPost('/auth/forgot', { email }); },
    async resetPassword(email, code, newPassword) { return apiPost('/auth/reset-password', { email, code, newPassword }); },
    async getDorms(filters = {}) {
        const params = new URLSearchParams();
        if (filters.district) params.append('district', filters.district);
        if (filters.minPrice) params.append('minPrice', filters.minPrice);
        if (filters.maxPrice) params.append('maxPrice', filters.maxPrice);
        if (filters.minRating) params.append('minRating', filters.minRating);
        if (filters.q) params.append('q', filters.q);
        const query = params.toString() ? '?' + params.toString() : '';
        return apiGet('/dorms' + query);
    },
    async getDormById(id) { return apiGet('/dorms/' + id); },
    async createDorm(dormData) { return apiPost('/dorms', dormData); },
    async deleteDorm(id) { return apiDelete('/dorms/' + id); },
    async getFavorites() { return apiGet('/users/me/favorites'); },
    async toggleFavorite(dormId) { return apiPost('/users/me/favorites', { dormId }); },
    async getRooms() { return []; },
    async getChats() { return apiGet('/chats'); },
    async getOrCreateChat(otherId) { return apiPost('/chats', { otherId }); },
    async getMessages(chatId) { return apiGet('/chats/' + chatId + '/messages'); },
    async sendMessage(chatId, text) { return apiPost('/chats/' + chatId + '/messages', { text }); },
    async getFriends() { return apiGet('/users/me/friends'); },
    async getFriendRequests() { return apiGet('/users/me/friend-requests'); },
    async sendFriendRequest(toId) { return apiPost('/users/me/friend-requests', { toId }); },
    async acceptFriendRequest(reqId) { return apiPost('/users/me/friend-requests/' + reqId + '/accept', {}); },
    async rejectFriendRequest(reqId) { return apiPost('/users/me/friend-requests/' + reqId + '/reject', {}); },
    async removeFriend(friendId) { return apiDelete('/users/me/friends/' + friendId); },
    async getNotifications() { return apiGet('/notifications'); },
    async getUnreadNotificationsCount() { return apiGet('/notifications/unread-count'); },
    async markNotificationRead(id) { return apiPatch('/notifications/' + id + '/read', {}); },
    async markAllNotificationsRead() { return apiPatch('/notifications/read-all', {}); },
    async clearNotifications() { return apiDelete('/notifications'); },
    async getModerationQueue() { return apiGet('/moderation/queue'); },
    async moderateAd(id, action) { return apiPost('/moderation/' + id, { action }); },
    async getAllDormsForModeration() { return apiGet('/moderation/all-dorms'); },
    async getReviews(landlordId) { return apiGet('/reviews/landlord/' + landlordId); },
    async createReview(data) { return apiPost('/reviews', data); },
    async get2FACodes() { return {}; },
    async save2FACodes(codes) {},
};

function generateId(prefix) { return prefix + '_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now(); }
function generateUserId() { const prefix = ['T', 'L', 'M'][Math.floor(Math.random() * 3)]; return prefix + Math.floor(10000 + Math.random() * 90000); }
function formatPrice(price) { return new Intl.NumberFormat('ru-RU').format(price) + ' ₽/мес'; }
function formatDate(ts) { return new Date(ts).toLocaleDateString('ru-RU'); }
function formatTime(ts) { return new Date(ts).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }); }
function generateCode() { return Math.floor(100000 + Math.random() * 900000).toString(); }
function getDistricts() { return ['Центральный', 'Московский', 'Ленинградский', 'Светлогорск', 'Зеленоградск', 'Балтийск', 'Гвардейск', 'Гусев']; }
function getUniversities() { return ['БФУ им. Канта', 'КГТУ', 'РГУ им. Канта', 'КГМУ', 'Другой']; }

async function addNotification(userId, type, text) { console.log('Notification:', { userId, type, text }); }

async function getUnreadCount() { try { const res = await DB.getUnreadNotificationsCount(); return res.count || 0; } catch { return 0; } }

async function updateNotificationBadge() {
    const badge = document.getElementById('notif-badge');
    if (!badge) return;
    try { const count = await getUnreadCount(); badge.textContent = count; badge.classList.toggle('hidden', count === 0); } catch { badge.classList.add('hidden'); }
}

async function updateFriendRequestBadge() {
    const badge = document.getElementById('friend-request-badge');
    if (!badge) return;
    try { const reqs = await DB.getFriendRequests(); const count = reqs.length || 0; badge.textContent = count; badge.classList.toggle('hidden', count === 0); } catch { badge.classList.add('hidden'); }
}

function showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<i class="fa-solid ${type === 'success' ? 'fa-check-circle' : type === 'error' ? 'fa-circle-exclamation' : 'fa-info-circle'}"></i><span>${message}</span>`;
    toast.classList.remove('hidden');
    setTimeout(() => toast.classList.add('hidden'), 4000);
}

function dismissTestMode() { document.getElementById('test-mode-modal').classList.add('hidden'); localStorage.setItem('mk_test_dismissed', 'true'); }
function checkTestMode() { if (localStorage.getItem('mk_test_dismissed')) document.getElementById('test-mode-modal').classList.add('hidden'); }

let confirmCallback = null;
function showConfirm(title, message, callback) {
    const modal = document.getElementById('confirm-modal');
    const titleEl = document.getElementById('confirm-title');
    const messageEl = document.getElementById('confirm-message');
    const yesBtn = document.getElementById('confirm-yes-btn');
    if (!modal || !titleEl || !messageEl || !yesBtn) { if (confirm(message)) callback(); return; }
    titleEl.textContent = title; messageEl.textContent = message; confirmCallback = callback;
    modal.classList.remove('hidden');
    yesBtn.onclick = () => { if (confirmCallback) confirmCallback(); closeConfirm(); };
}
function closeConfirm() { const modal = document.getElementById('confirm-modal'); if (modal) { modal.classList.add('hidden'); confirmCallback = null; } }

function seedData() { console.log('Seed data loaded from server database'); }

async function getIncomingFriendRequestsCount() { try { const reqs = await DB.getFriendRequests(); return reqs.length; } catch { return 0; } }
