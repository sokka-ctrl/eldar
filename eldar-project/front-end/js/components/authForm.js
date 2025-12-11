export class AuthForm {
    static renderLogin() {
        return `
            <div class="auth-container">
                <div class="card">
                    <h1 style="margin-bottom: 30px; text-align: center; font-size: 36px; font-weight: 800;">
                        Добро пожаловать
                    </h1>
                    
                    <div class="tabs">
                        <button class="tab active" data-tab="login">Вход</button>
                        <button class="tab" data-tab="register">Регистрация</button>
                    </div>
                    
                    <div id="auth-message"></div>
                    
                    <form id="login-form">
                        <div class="form-group">
                            <label class="form-label">Имя пользователя</label>
                            <input type="text" class="form-input" name="username" required autocomplete="username">
                        </div>
                        
                        <div class="form-group">
                            <label class="form-label">Пароль</label>
                            <input type="password" class="form-input" name="password" required autocomplete="current-password">
                        </div>
                        
                        <button type="submit" class="btn btn-primary" style="width: 100%; margin-top: 10px;">
                            Войти
                        </button>
                    </form>
                    
                    <form id="register-form" class="hidden">
                        <div class="form-group">
                            <label class="form-label">Имя пользователя</label>
                            <input type="text" class="form-input" name="username" required>
                        </div>
                        
                        <div class="form-group">
                            <label class="form-label">Email</label>
                            <input type="email" class="form-input" name="email" required>
                        </div>
                        
                        <div class="form-group">
                            <label class="form-label">Полное имя</label>
                            <input type="text" class="form-input" name="fullName" required>
                        </div>
                        
                        <div class="form-group">
                            <label class="form-label">Роль</label>
                            <select class="form-select" name="role" required>
                                <option value="student">Студент</option>
                                <option value="teacher">Преподаватель</option>
                            </select>
                        </div>
                        
                        <div class="form-group">
                            <label class="form-label">Пароль</label>
                            <input type="password" class="form-input" name="password" required autocomplete="new-password">
                        </div>
                        
                        <button type="submit" class="btn btn-primary" style="width: 100%; margin-top: 10px;">
                            Зарегистрироваться
                        </button>
                    </form>
                </div>
            </div>
        `;
    }

    static attachEvents(onLogin, onRegister) {
        const tabs = document.querySelectorAll('.tab');
        const loginForm = document.getElementById('login-form');
        const registerForm = document.getElementById('register-form');

        tabs.forEach(tab => {
            tab.addEventListener('click', () => {
                tabs.forEach(t => t.classList.remove('active'));
                tab.classList.add('active');

                const tabType = tab.dataset.tab;
                if (tabType === 'login') {
                    loginForm.classList.remove('hidden');
                    registerForm.classList.add('hidden');
                } else {
                    loginForm.classList.add('hidden');
                    registerForm.classList.remove('hidden');
                }
                
                document.getElementById('auth-message').innerHTML = '';
            });
        });

        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const formData = new FormData(loginForm);
            const username = formData.get('username');
            const password = formData.get('password');
            
            if (onLogin) {
                await onLogin(username, password);
            }
        });

        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const formData = new FormData(registerForm);
            const username = formData.get('username');
            const email = formData.get('email');
            const fullName = formData.get('fullName');
            const role = formData.get('role');
            const password = formData.get('password');
            
            if (onRegister) {
                await onRegister(username, email, password, fullName, role);
            }
        });
    }

    static showMessage(message, isError = false) {
        const messageEl = document.getElementById('auth-message');
        if (messageEl) {
            messageEl.innerHTML = `
                <div class="${isError ? 'error-message' : 'success-message'}">
                    ${message}
                </div>
            `;
        }
    }
}