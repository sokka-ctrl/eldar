import { Auth } from '../auth.js';

export class Header {
    static render() {
        const user = Auth.getCurrentUser();

        return `
            <div class="header">
                <div class="logo">🎓 TestHub</div>
                <div class="user-info">
                    <span class="user-badge">${user.role === 'teacher' ? 'Преподаватель' : 'Студент'}</span>
                    <span class="user-name">${user.full_name}</span>
                    <button class="btn btn-secondary" id="logout-btn">Выйти</button>
                </div>
            </div>
        `;
    }

    static attachEvents(onLogout) {
        const logoutBtn = document.getElementById('logout-btn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => {
                Auth.logout();
                if (onLogout) onLogout();
            });
        }
    }
}