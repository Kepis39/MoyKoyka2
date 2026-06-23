async function isLoggedIn() {
    const user = await DB.getCurrentUser();
    return user !== null;
}

async function getUser() {
    return await DB.getCurrentUser();
}

async function isTenant() {
    const u = await getUser();
    return u && u.type === 'tenant';
}

async function isLandlord() {
    const u = await getUser();
    return u && u.type === 'landlord';
}

async function isModerator() {
    const u = await getUser();
    return u && u.type === 'moderator';
}

async function updateAuthUI() {
    const authButtons = document.getElementById('auth-buttons');
    const userMenu = document.getElementById('user-menu');
    const tenantLinks = document.querySelectorAll('.tenant-only');
    const landlordLinks = document.querySelectorAll('.landlord-only');
    const modLinks = document.querySelectorAll('.moderator-only');
    const headerAvatar = document.getElementById('header-avatar');

    const user = await getUser();

    if (user) {
        authButtons.classList.add('hidden');
        userMenu.classList.remove('hidden');
        headerAvatar.src = user.avatar || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(user.name + ' ' + user.surname) + '&background=3B82F6&color=fff';
        headerAvatar.alt = user.name;

        const isT = user.type === 'tenant';
        const isL = user.type === 'landlord';
        const isM = user.type === 'moderator';

        tenantLinks.forEach(el => el.classList.toggle('hidden', !isT && !isM));
        landlordLinks.forEach(el => el.classList.toggle('hidden', !isL && !isM));
        modLinks.forEach(el => el.classList.toggle('hidden', !isM));
    } else {
        authButtons.classList.remove('hidden');
        userMenu.classList.add('hidden');
        tenantLinks.forEach(el => el.classList.add('hidden'));
        landlordLinks.forEach(el => el.classList.add('hidden'));
        modLinks.forEach(el => el.classList.add('hidden'));
    }
    await updateNotificationBadge();
    await updateFriendRequestBadge();
}

function toggleDropdown() {
    document.getElementById('dropdown-menu').classList.toggle('hidden');
}

async function logout() {
    await DB.setCurrentUser(null);
    localStorage.removeItem('mk_remember');
    await updateAuthUI();
    showToast('Вы вышли из аккаунта', 'info');
    navigateTo('home');
}

async function vkLogin() {
    showToast('Вход через ВКонтакте...', 'info');
    setTimeout(async () => {
        try {
            const res = await DB.login('demo@tenant.ru', 'demo123');
            if (res.token) {
                await updateAuthUI();
                showToast('Добро пожаловать!', 'success');
                navigateTo('home');
            }
        } catch (e) {
            showToast('Ошибка входа через ВК', 'error');
        }
    }, 800);
}

async function vkRegister(roleType) {
    showToast('Регистрация через ВКонтакте...', 'info');
    setTimeout(async () => {
        try {
            const res = await DB.register({
                email: 'vkuser_' + Date.now() + '@vk.com',
                password: 'vkpass123',
                type: roleType,
                name: 'ВК',
                surname: 'Пользователь'
            });
            if (res.token) {
                await updateAuthUI();
                showToast('Регистрация успешна!', 'success');
                navigateTo('home');
            }
        } catch (e) {
            showToast('Ошибка регистрации', 'error');
        }
    }, 800);
}

function renderLogin() {
    return `
    <div class="auth-page">
        <div class="auth-card">
            <h2>Вход в аккаунт</h2>
            <p class="subtitle">Введите данные для входа</p>
            <form id="login-form" onsubmit="handleLogin(event)">
                <div class="form-group">
                    <label>Email</label>
                    <input type="email" id="login-email" placeholder="your@email.ru" required>
                </div>
                <div class="form-group">
                    <label>Пароль</label>
                    <div class="password-wrapper">
                        <input type="password" id="login-password" placeholder="••••••" required>
                        <i class="fa-solid fa-eye toggle-password" onclick="togglePassword(this)"></i>
                    </div>
                </div>
                <div id="login-2fa" class="form-group hidden">
                    <label>Код подтверждения</label>
                    <input type="text" id="login-2fa-code" placeholder="000000" maxlength="6">
                    <small id="login-2fa-hint">Код отправлен на вашу почту</small>
                </div>
                <div class="form-footer">
                    <label class="checkbox-wrapper"><input type="checkbox" id="remember-me"><span>Запомнить меня</span></label>
                    <a href="#forgot-password" class="btn-text">Забыли пароль?</a>
                </div>
                <button type="submit" class="btn-primary btn-block">Войти</button>
            </form>
            <div class="vk-divider"><span>или</span></div>
            <button class="btn-vk btn-block" onclick="vkLogin()">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M15.684 0H8.316C1.592 0 0 1.592 0 8.316v7.368C0 22.408 1.592 24 8.316 24h7.368C22.408 24 24 22.408 24 15.684V8.316C24 1.592 22.408 0 15.684 0zm3.692 17.123h-1.744c-.66 0-.864-.525-2.05-1.727-1.033-1-1.49-1.135-1.744-1.135-.356 0-.458.102-.458.593v1.575c0 .424-.135.678-1.253.678-1.846 0-3.896-1.12-5.339-3.202C4.624 10.857 4 8.673 4 8.231c0-.254.102-.491.593-.491h1.744c.44 0 .61.203.78.678.864 2.49 2.354 4.675 2.962 4.675.22 0 .322-.102.322-.66V9.721c-.068-1.186-.695-1.287-.695-1.71 0-.203.17-.407.44-.407h2.744c.373 0 .508.203.508.643v3.473c0 .372.17.508.271.508.22 0 .407-.136.813-.542 1.27-1.422 2.18-3.608 2.18-3.608.119-.254.322-.491.763-.491h1.744c.525 0 .644.27.525.643-.22 1.017-2.354 4.03-2.354 4.03-.186.305-.254.44 0 .78.186.254.796.779 1.203 1.253.745.847 1.32 1.558 1.473 2.05.17.49-.085.744-.576.744z"/></svg>
                Войти через ВКонтакте
            </button>
            <div class="auth-footer">Нет аккаунта? <a href="#register">Зарегистрироваться</a></div>
            <div class="demo-box">
                <strong>Демо:</strong><br>
                Жилец: demo@tenant.ru / demo123<br>
                Арендодатель: demo@landlord.ru / demo123<br>
                Модератор: moderator@moyakoyka.ru / moderator123
            </div>
        </div>
    </div>`;
}

async function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;
    const twoFaCode = document.getElementById('login-2fa-code')?.value;
    const remember = document.getElementById('remember-me').checked;

    try {
        const res = await DB.login(email, password, twoFaCode);
        if (res.require2FA) {
            document.getElementById('login-2fa').classList.remove('hidden');
            document.getElementById('login-2fa-hint').textContent = res.message;
            return;
        }
        if (remember) localStorage.setItem('mk_remember', 'true');
        await updateAuthUI();
        showToast('Добро пожаловать, ' + res.user.name + '!', 'success');
        navigateTo('home');
    } catch (err) {
        showToast(err.message || 'Ошибка входа', 'error');
    }
}

function renderRegister() {
    return `
    <div class="auth-page">
        <div class="auth-card">
            <h2>Создать аккаунт</h2>
            <p class="subtitle">Выберите тип аккаунта для начала</p>
            <div class="role-grid">
                <div class="role-card" onclick="selectRole('tenant')" id="role-tenant">
                    <i class="fa-solid fa-user"></i>
                    <h4>Ищу жильё</h4>
                    <p>Арендовать комнату, найти соседа</p>
                </div>
                <div class="role-card" onclick="selectRole('landlord')" id="role-landlord">
                    <i class="fa-solid fa-house-chimney"></i>
                    <h4>Сдаю жильё</h4>
                    <p>Размещать объявления о сдаче</p>
                </div>
            </div>

            <div id="vk-offer" style="display:none;">
                <div class="vk-offer-box">
                    <h3>Быстрая регистрация</h3>
                    <p>Зарегистрируйтесь через ВКонтакте — данные заполнятся автоматически</p>
                    <button class="btn-vk btn-block" onclick="vkRegisterFromForm()">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M15.684 0H8.316C1.592 0 0 1.592 0 8.316v7.368C0 22.408 1.592 24 8.316 24h7.368C22.408 24 24 22.408 24 15.684V8.316C24 1.592 22.408 0 15.684 0zm3.692 17.123h-1.744c-.66 0-.864-.525-2.05-1.727-1.033-1-1.49-1.135-1.744-1.135-.356 0-.458.102-.458.593v1.575c0 .424-.135.678-1.253.678-1.846 0-3.896-1.12-5.339-3.202C4.624 10.857 4 8.673 4 8.231c0-.254.102-.491.593-.491h1.744c.44 0 .61.203.78.678.864 2.49 2.354 4.675 2.962 4.675.22 0 .322-.102.322-.66V9.721c-.068-1.186-.695-1.287-.695-1.71 0-.203.17-.407.44-.407h2.744c.373 0 .508.203.508.643v3.473c0 .372.17.508.271.508.22 0 .407-.136.813-.542 1.27-1.422 2.18-3.608 2.18-3.608.119-.254.322-.491.763-.491h1.744c.525 0 .644.27.525.643-.22 1.017-2.354 4.03-2.354 4.03-.186.305-.254.44 0 .78.186.254.796.779 1.203 1.253.745.847 1.32 1.558 1.473 2.05.17.49-.085.744-.576.744z"/></svg>
                        Зарегистрироваться через ВКонтакте
                    </button>
                    <div class="vk-divider"><span>или</span></div>
                    <button class="btn-outline btn-block" onclick="skipVkOffer()">Регистрация через почту</button>
                </div>
            </div>

            <form id="register-form" onsubmit="handleRegister(event)" style="display:none;">
                <div id="tenant-fields" style="display:none;">
                    <div class="form-row">
                        <div class="form-group"><label>Фамилия</label><input type="text" id="reg-surname" placeholder="Иванов"></div>
                        <div class="form-group"><label>Имя</label><input type="text" id="reg-name" placeholder="Иван"></div>
                    </div>
                    <div class="form-group"><label>Отчество</label><input type="text" id="reg-patronymic" placeholder="Сергеевич"></div>
                    <div class="form-group">
                        <label>Статус</label>
                        <select id="reg-role" onchange="toggleUniversity()">
                            <option value="student">Учащийся</option>
                            <option value="migrant">Трудовой мигрант</option>
                        </select>
                    </div>
                    <div class="form-group" id="university-field">
                        <label>Учебное заведение</label>
                        <select id="reg-university">${getUniversities().map(u => `<option value="${u}">${u}</option>`).join('')}</select>
                    </div>
                    <div class="form-row">
                        <div class="form-group"><label>Район</label><select id="reg-district">${getDistricts().map(d => `<option value="${d}">${d}</option>`).join('')}</select></div>
                        <div class="form-group"><label>Пол</label><select id="reg-gender"><option value="male">Мужской</option><option value="female">Женский</option></select></div>
                    </div>
                    <div class="form-group"><label>Интересы</label><input type="text" id="reg-interests" placeholder="Спорт, музыка..."></div>
                    <div class="form-group"><label>Привычки</label><input type="text" id="reg-habits" placeholder="Не курю..."></div>
                </div>

                <div id="landlord-fields" style="display:none;">
                    <div class="form-row">
                        <div class="form-group"><label>Фамилия</label><input type="text" id="ll-surname" placeholder="Иванов"></div>
                        <div class="form-group"><label>Имя</label><input type="text" id="ll-name" placeholder="Иван"></div>
                    </div>
                    <div class="form-group"><label>Отчество</label><input type="text" id="ll-patronymic" placeholder="Сергеевич"></div>
                </div>

                <div class="form-group"><label>Email</label><input type="email" id="reg-email" placeholder="your@email.ru" required></div>
                <div class="form-group">
                    <label>Пароль</label>
                    <div class="password-wrapper">
                        <input type="password" id="reg-password" placeholder="Минимум 6 символов" required minlength="6">
                        <i class="fa-solid fa-eye toggle-password" onclick="togglePassword(this)"></i>
                    </div>
                </div>
                <div class="form-group"><label>Повторите пароль</label><input type="password" id="reg-password-confirm" placeholder="••••••" required></div>
                <button type="submit" class="btn-primary btn-block">Создать аккаунт</button>
            </form>

            <div class="auth-footer">Уже есть аккаунт? <a href="#login">Войти</a></div>
        </div>
    </div>`;
}

let selectedRole = null;
function selectRole(role) {
    selectedRole = role;
    document.querySelectorAll('.role-card').forEach(c => c.classList.remove('selected'));
    document.getElementById('role-' + role).classList.add('selected');
    document.getElementById('vk-offer').style.display = 'block';
}
function skipVkOffer() {
    document.getElementById('vk-offer').style.display = 'none';
    document.getElementById('register-form').style.display = 'block';
    document.getElementById('tenant-fields').style.display = selectedRole === 'tenant' ? 'block' : 'none';
    document.getElementById('landlord-fields').style.display = selectedRole === 'landlord' ? 'block' : 'none';
}
function vkRegisterFromForm() { vkRegister(selectedRole); }
function toggleUniversity() {
    const role = document.getElementById('reg-role').value;
    document.getElementById('university-field').style.display = role === 'student' ? 'block' : 'none';
}

async function handleRegister(e) {
    e.preventDefault();
    if (!selectedRole) { showToast('Выберите тип аккаунта', 'error'); return; }

    const email = document.getElementById('reg-email').value.trim();
    const password = document.getElementById('reg-password').value;
    const confirm = document.getElementById('reg-password-confirm').value;
    if (password !== confirm) { showToast('Пароли не совпадают', 'error'); return; }

    const userData = {
        email, password, type: selectedRole,
        name: selectedRole === 'tenant' ? document.getElementById('reg-name').value : document.getElementById('ll-name').value,
        surname: selectedRole === 'tenant' ? document.getElementById('reg-surname').value : document.getElementById('ll-surname').value,
        patronymic: selectedRole === 'tenant' ? document.getElementById('reg-patronymic').value : document.getElementById('ll-patronymic').value,
    };

    if (selectedRole === 'tenant') {
        userData.role = document.getElementById('reg-role').value;
        userData.university = document.getElementById('reg-university').value;
        userData.district = document.getElementById('reg-district').value;
        userData.gender = document.getElementById('reg-gender').value;
        userData.interests = document.getElementById('reg-interests').value;
        userData.habits = document.getElementById('reg-habits').value;
    }

    try {
        await DB.register(userData);
        showToast('Регистрация успешна! Войдите в аккаунт.', 'success');
        navigateTo('login');
    } catch (err) {
        showToast(err.message || 'Ошибка регистрации', 'error');
    }
}

function renderForgotPassword() {
    return `
    <div class="auth-page">
        <div class="auth-card">
            <h2>Восстановление пароля</h2>
            <p class="subtitle">Введите email для получения кода</p>
            <form id="forgot-form" onsubmit="handleForgot(event)">
                <div class="form-group">
                    <label>Email</label>
                    <input type="email" id="forgot-email" placeholder="your@email.ru" required>
                </div>
                <div id="forgot-code-section" class="hidden">
                    <div class="form-group">
                        <label>Код подтверждения</label>
                        <input type="text" id="forgot-code" placeholder="000000" maxlength="6">
                    </div>
                    <div class="form-group">
                        <label>Новый пароль</label>
                        <input type="password" id="forgot-new-password" placeholder="••••••" minlength="6">
                    </div>
                </div>
                <button type="submit" class="btn-primary btn-block" id="forgot-btn">Получить код</button>
            </form>
            <div class="auth-footer"><a href="#login">Вернуться к входу</a></div>
        </div>
    </div>`;
}

async function handleForgot(e) {
    e.preventDefault();
    const email = document.getElementById('forgot-email').value.trim();
    const codeSection = document.getElementById('forgot-code-section');

    if (codeSection.classList.contains('hidden')) {
        try {
            const res = await DB.forgotPassword(email);
            codeSection.classList.remove('hidden');
            document.getElementById('forgot-btn').textContent = 'Сменить пароль';
            showToast(res.message + ' (демо: ' + res.demoCode + ')', 'info');
        } catch (err) {
            showToast(err.message, 'error');
        }
        return;
    }

    const code = document.getElementById('forgot-code').value;
    const newPassword = document.getElementById('forgot-new-password').value;

    try {
        await DB.resetPassword(email, code, newPassword);
        showToast('Пароль успешно изменён', 'success');
        navigateTo('login');
    } catch (err) {
        showToast(err.message, 'error');
    }
}

function togglePassword(icon) {
    const input = icon.previousElementSibling;
    input.type = input.type === 'password' ? 'text' : 'password';
    icon.classList.toggle('fa-eye'); icon.classList.toggle('fa-eye-slash');
}
