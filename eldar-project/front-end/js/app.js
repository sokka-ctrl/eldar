import { Auth } from './auth.js';
import { LoginPage } from './pages/loginPage.js';
import { TeacherPage } from './pages/teacherPage.js';
import { StudentPage } from './pages/studentPage.js';

class App {
    constructor() {
        this.currentPage = null;
        this.init();
    }

    init() {
        this.render();
    }

    render() {
        if (!Auth.isAuthenticated()) {
            this.showLoginPage();
        } else if (Auth.isTeacher()) {
            this.showTeacherPage();
        } else if (Auth.isStudent()) {
            this.showStudentPage();
        }
    }

    showLoginPage() {
        this.currentPage = new LoginPage(() => this.render());
        this.currentPage.render();
    }

    showTeacherPage() {
        this.currentPage = new TeacherPage(() => this.render());
        this.currentPage.render();
    }

    showStudentPage() {
        this.currentPage = new StudentPage(() => this.render());
        this.currentPage.render();
    }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    new App();
});