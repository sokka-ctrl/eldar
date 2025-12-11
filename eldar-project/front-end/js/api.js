import { CONFIG } from './config.js';
import { Storage } from './storage.js';

export class API {
    static async request(endpoint, options = {}) {
        const headers = {
            'Content-Type': 'application/json',
            ...options.headers
        };

        const token = Storage.getToken();
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        try {
            const response = await fetch(`${CONFIG.API_URL}${endpoint}`, {
                ...options,
                headers
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.detail || 'Ошибка запроса');
            }

            return await response.json();
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    }

    static async get(endpoint) {
        return this.request(endpoint, { method: 'GET' });
    }

    static async post(endpoint, data) {
        return this.request(endpoint, {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    static async put(endpoint, data) {
        return this.request(endpoint, {
            method: 'PUT',
            body: JSON.stringify(data)
        });
    }

    static async delete(endpoint) {
        return this.request(endpoint, { method: 'DELETE' });
    }

    // Auth
    static async register(userData) {
        return this.post('/register', userData);
    }

    static async login(credentials) {
        return this.post('/login', credentials);
    }

    static async getCurrentUser() {
        return this.get('/me');
    }

    // Tests
    static async getTests() {
        return this.get('/tests');
    }

    static async getTest(testId) {
        return this.get(`/tests/${testId}`);
    }

    static async getTestWithAnswers(testId) {
        return this.get(`/tests/${testId}/with-answers`);
    }

    static async createTest(testData) {
        return this.post('/tests', testData);
    }

    static async updateTest(testId, data) {
        return this.put(`/tests/${testId}`, data);
    }

    static async deleteTest(testId) {
        return this.delete(`/tests/${testId}`);
    }

    // Results
    static async submitResult(resultData) {
        return this.post('/results', resultData);
    }

    static async getMyResults() {
        return this.get('/results/my');
    }

    static async getTestResults(testId) {
        return this.get(`/results/test/${testId}`);
    }

    // Stats
    static async getTeacherStats() {
        return this.get('/stats/teacher');
    }
}