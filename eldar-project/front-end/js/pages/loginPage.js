import { Auth } from '../auth.js';
import { AuthForm } from '../components/authForm.js';

export class LoginPage {
    constructor(onSuccess) {
        this.onSuccess = onSuccess;
    }

    render() {
        const app = document.getElementById('app');
        app.innerHTML = AuthForm.renderLogin();
        this.attachEvents();
    }

    attachEvents() {
        AuthForm.attachEvents(
            async (username, password) => await this.handleLogin(username, password),
            async (username, email, password, fullName, role) => 
                await this.handleRegister(username, email, password, fullName, role)
        );
    }

    async handleLogin(username, password) {
        try {
            await Auth.login(username, password);
            AuthForm.showMessage('Вход выполнен успешно!', false);
            
            setTimeout(() => {
                if (this.onSuccess) this.onSuccess();
            }, 500);
        } catch (error) {
            AuthForm.showMessage(error.message, true);
        }
    }

    async handleRegister(username, email, password, fullName, role) {
        try {
            await Auth.register(username, email, password, fullName, role);
            AuthForm.showMessage('Регистрация успешна!', false);
            
            setTimeout(() => {
                if (this.onSuccess) this.onSuccess();
            }, 500);
        } catch (error) {
            AuthForm.showMessage(error.message, true);
        }
    }
}