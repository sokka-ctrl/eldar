import { API } from './api.js';
import { Storage } from './storage.js';

export class Auth {
    static async register(username, email, password, fullName, role) {
        try {
            const data = await API.register({
                username,
                email,
                password,
                full_name: fullName,
                role
            });

            Storage.setToken(data.access_token);
            Storage.setUser(data.user);

            return data;
        } catch (error) {
            throw error;
        }
    }

    static async login(username, password) {
        try {
            const data = await API.login({ username, password });

            Storage.setToken(data.access_token);
            Storage.setUser(data.user);

            return data;
        } catch (error) {
            throw error;
        }
    }

    static logout() {
        Storage.clear();
    }

    static isAuthenticated() {
        return !!Storage.getToken();
    }

    static getCurrentUser() {
        return Storage.getUser();
    }

    static isTeacher() {
        const user = this.getCurrentUser();
        return user && user.role === 'teacher';
    }

    static isStudent() {
        const user = this.getCurrentUser();
        return user && user.role === 'student';
    }
}