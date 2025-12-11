import { API } from '../api.js';
import { Header } from '../components/header.js';
import { TestCard } from '../components/testCard.js';
import { Modal } from '../components/modal.js';

export class StudentPage {
    constructor(onLogout) {
        this.onLogout = onLogout;
        this.tests = [];
        this.results = [];
        this.currentTest = null;
        this.currentAnswers = {};
        this.timer = null;
        this.timeRemaining = 0;
    }

    async render() {
        const app = document.getElementById('app');
        app.innerHTML = `
            <div class="container">
                ${Header.render()}
                <div class="tabs">
                    <button class="tab active" data-tab="tests">Доступные тесты</button>
                    <button class="tab" data-tab="results">Мои результаты</button>
                </div>
                <div id="student-content" class="loading">Загрузка данных</div>
            </div>
            ${Modal.create('test-modal', '', '')}
        `;

        Header.attachEvents(this.onLogout);
        this.attachEvents();
        await this.loadTests();
    }

    attachEvents() {
        const tabs = document.querySelectorAll('.tab');
        tabs.forEach(tab => {
            tab.addEventListener('click', () => {
                tabs.forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                
                const tabType = tab.dataset.tab;
                if (tabType === 'tests') {
                    this.loadTests();
                } else {
                    this.loadResults();
                }
            });
        });

        Modal.attachCloseOnBackdrop('test-modal');
    }

    async loadTests() {
        try {
            this.tests = await API.getTests();
            this.renderTests();
        } catch (error) {
            document.getElementById('student-content').innerHTML = `
                <div class="card">
                    <div class="error-message">Ошибка загрузки тестов: ${error.message}</div>
                </div>
            `;
        }
    }

    renderTests() {
        const container = document.getElementById('student-content');
        
        if (this.tests.length === 0) {
            container.innerHTML = `
                <div class="card">
                    <div class="empty-state">
                        <div class="empty-state-icon">📚</div>
                        <div class="empty-state-text">Нет доступных тестов</div>
                        <div class="empty-state-subtext">Пока нет активных тестов для прохождения</div>
                    </div>
                </div>
            `;
            return;
        }

        container.innerHTML = `
            <div class="grid">
                ${this.tests.map(test => TestCard.renderStudentCard(test)).join('')}
            </div>
        `;

        document.querySelectorAll('[data-action="start"]').forEach(btn => {
            btn.addEventListener('click', () => {
                const testId = parseInt(btn.dataset.testId);
                this.startTest(testId);
            });
        });
    }

    async loadResults() {
        try {
            this.results = await API.getMyResults();
            this.renderResults();
        } catch (error) {
            document.getElementById('student-content').innerHTML = `
                <div class="card">
                    <div class="error-message">Ошибка загрузки результатов: ${error.message}</div>
                </div>
            `;
        }
    }

    renderResults() {
        const container = document.getElementById('student-content');
        
        if (this.results.length === 0) {
            container.innerHTML = `
                <div class="card">
                    <div class="empty-state">
                        <div class="empty-state-icon">📊</div>
                        <div class="empty-state-text">Вы еще не проходили тесты</div>
                        <div class="empty-state-subtext">Пройдите первый тест чтобы увидеть результаты здесь</div>
                    </div>
                </div>
            `;
            return;
        }

        container.innerHTML = `
            <div class="card">
                <h2 style="margin-bottom: 30px; font-size: 28px; font-weight: 800;">Мои результаты</h2>
                <div style="display: flex; flex-direction: column; gap: 16px;">
                    ${this.results.map(result => TestCard.renderResultCard(result)).join('')}
                </div>
            </div>
        `;
    }

    async startTest(testId) {
        try {
            this.currentTest = await API.getTest(testId);
            this.currentAnswers = {};
            this.timeRemaining = this.currentTest.duration * 60;
            
            this.renderTestModal();
            Modal.show('test-modal');
            this.startTimer();
        } catch (error) {
            alert('Ошибка загрузки теста: ' + error.message);
        }
    }

    renderTestModal() {
        const modalContent = `
            <div id="test-header" style="margin-bottom: 30px;">
                <h2 style="font-size: 28px; font-weight: 800; margin-bottom: 10px;">
                    ${TestCard.escapeHtml(this.currentTest.title)}
                </h2>
                <p style="color: #718096; font-size: 15px;">
                    ${TestCard.escapeHtml(this.currentTest.description)}
                </p>
                <div class="progress-bar">
                    <div class="progress-fill" id="test-progress" style="width: 0%"></div>
                </div>
            </div>
            
            <form id="test-form">
                ${this.currentTest.questions.map((q, idx) => this.renderQuestion(q, idx)).join('')}
                
                <div style="display: flex; gap: 12px; margin-top: 30px; justify-content: flex-end;">
                    <button type="button" class="btn btn-secondary" id="cancel-test-btn">❌ Отменить</button>
                    <button type="submit" class="btn btn-success">✅ Завершить тест</button>
                </div>
            </form>
            
            <div class="timer" id="test-timer">
                ${this.formatTime(this.timeRemaining)}
            </div>
        `;

        Modal.updateContent('test-modal', modalContent);
        document.title = `Тест: ${this.currentTest.title}`;

        const form = document.getElementById('test-form');
        if (form) {
            form.addEventListener('submit', (e) => this.handleSubmitTest(e));
        }

        const cancelBtn = document.getElementById('cancel-test-btn');
        if (cancelBtn) {
            cancelBtn.addEventListener('click', () => {
                if (confirm('Вы уверены, что хотите отменить тест? Прогресс не будет сохранен.')) {
                    this.stopTimer();
                    Modal.hide('test-modal');
                    document.title = 'Система Тестирования';
                }
            });
        }

        this.attachTestEvents();
    }

    renderQuestion(question, index) {
        if (question.question_type === 'single') {
            return `
                <div class="question-item">
                    <div style="font-weight: 700; font-size: 18px; margin-bottom: 20px;">
                        ${index + 1}. ${TestCard.escapeHtml(question.question_text)}
                    </div>
                    ${question.options.map((opt, i) => `
                        <div class="option-item" data-question="${question.id}" data-type="single">
                            <input type="radio" name="q_${question.id}" value="${i}" id="q${question.id}_opt${i}">
                            <label for="q${question.id}_opt${i}" style="cursor: pointer; flex: 1;">
                                ${TestCard.escapeHtml(opt)}
                            </label>
                        </div>
                    `).join('')}
                </div>
            `;
        } else if (question.question_type === 'multiple') {
            return `
                <div class="question-item">
                    <div style="font-weight: 700; font-size: 18px; margin-bottom: 20px;">
                        ${index + 1}. ${TestCard.escapeHtml(question.question_text)}
                        <span style="font-size: 14px; color: #718096; font-weight: 500;"> (выберите все подходящие)</span>
                    </div>
                    ${question.options.map((opt, i) => `
                        <div class="option-item" data-question="${question.id}" data-type="multiple">
                            <input type="checkbox" name="q_${question.id}" value="${i}" id="q${question.id}_opt${i}">
                            <label for="q${question.id}_opt${i}" style="cursor: pointer; flex: 1;">
                                ${TestCard.escapeHtml(opt)}
                            </label>
                        </div>
                    `).join('')}
                </div>
            `;
        } else {
            return `
                <div class="question-item">
                    <div style="font-weight: 700; font-size: 18px; margin-bottom: 20px;">
                        ${index + 1}. ${TestCard.escapeHtml(question.question_text)}
                    </div>
                    <input type="text" class="form-input" name="q_${question.id}" 
                           placeholder="Введите ваш ответ" data-question="${question.id}" data-type="text">
                </div>
            `;
        }
    }

    attachTestEvents() {
        const options = document.querySelectorAll('.option-item');
        options.forEach(opt => {
            opt.addEventListener('click', (e) => {
                if (e.target.tagName !== 'INPUT' && e.target.tagName !== 'LABEL') {
                    const input = opt.querySelector('input');
                    if (input) {
                        input.click();
                    }
                }
            });
        });

        document.querySelectorAll('input[type="radio"], input[type="checkbox"], input[type="text"]').forEach(input => {
            input.addEventListener('change', () => this.updateProgress());
        });
    }

    updateProgress() {
        const totalQuestions = this.currentTest.questions.length;
        let answeredQuestions = 0;

        this.currentTest.questions.forEach(q => {
            if (q.question_type === 'multiple') {
                const checked = document.querySelectorAll(`input[name="q_${q.id}"]:checked`);
                if (checked.length > 0) answeredQuestions++;
            } else {
                const answer = document.querySelector(`input[name="q_${q.id}"]`);
                if (answer && (answer.checked || answer.value.trim())) answeredQuestions++;
            }
        });

        const progress = (answeredQuestions / totalQuestions) * 100;
        const progressBar = document.getElementById('test-progress');
        if (progressBar) {
            progressBar.style.width = `${progress}%`;
        }
    }

    startTimer() {
        this.timer = setInterval(() => {
            this.timeRemaining--;
            
            const timerEl = document.getElementById('test-timer');
            if (timerEl) {
                timerEl.textContent = this.formatTime(this.timeRemaining);
                
                if (this.timeRemaining <= 60) {
                    timerEl.style.color = '#f5576c';
                }
            }
            
            if (this.timeRemaining <= 0) {
                this.stopTimer();
                alert('Время вышло! Тест будет автоматически отправлен.');
                document.getElementById('test-form').dispatchEvent(new Event('submit'));
            }
        }, 1000);
    }

    stopTimer() {
        if (this.timer) {
            clearInterval(this.timer);
            this.timer = null;
        }
    }

    formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    }

    async handleSubmitTest(e) {
        e.preventDefault();
        
        const answers = [];
        
        this.currentTest.questions.forEach(q => {
            if (q.question_type === 'multiple') {
                const checked = Array.from(document.querySelectorAll(`input[name="q_${q.id}"]:checked`));
                const answer = checked.map(c => parseInt(c.value));
                answers.push({ question_id: q.id, answer });
            } else if (q.question_type === 'single') {
                const selected = document.querySelector(`input[name="q_${q.id}"]:checked`);
                const answer = selected ? parseInt(selected.value) : null;
                answers.push({ question_id: q.id, answer });
            } else {
                const input = document.querySelector(`input[name="q_${q.id}"]`);
                const answer = input ? input.value.trim() : '';
                answers.push({ question_id: q.id, answer });
            }
        });

        try {
            this.stopTimer();
            const result = await API.submitResult({
                test_id: this.currentTest.id,
                answers
            });

            Modal.hide('test-modal');
            document.title = 'Система Тестирования';

            alert(`Тест завершен!\nВаш результат: ${result.score} / ${result.max_score} (${result.percentage.toFixed(1)}%)`);
            
            await this.loadResults();
            document.querySelectorAll('.tab')[1].click();
        } catch (error) {
            alert('Ошибка отправки теста: ' + error.message);
        }
    }
}