import { API } from '../api.js';
import { Header } from '../components/header.js';
import { TestCard } from '../components/testCard.js';
import { Modal } from '../components/modal.js';

export class TeacherPage {
    constructor(onLogout) {
        this.onLogout = onLogout;
        this.tests = [];
        this.stats = null;
        this.questionCount = 0;
    }

    async render() {
        const app = document.getElementById('app');
        app.innerHTML = `
            <div class="container">
                ${Header.render()}
                <div id="stats-container"></div>
                <div class="card">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 30px; flex-wrap: wrap; gap: 15px;">
                        <h2 style="font-size: 28px; font-weight: 800;">Мои тесты</h2>
                        <button class="btn btn-primary" id="create-test-btn">
                            ➕ Создать тест
                        </button>
                    </div>
                    <div id="tests-container" class="loading">Загрузка тестов</div>
                </div>
            </div>
            ${this.renderCreateTestModal()}
            ${Modal.create('results-modal', 'Результаты теста', '')}
        `;

        Header.attachEvents(this.onLogout);
        this.attachEvents();
        await this.loadData();
    }

    renderCreateTestModal() {
        return `
            <div id="create-test-modal" class="modal">
                <div class="modal-content">
                    <h2 style="margin-bottom: 30px; font-size: 28px; font-weight: 800;">Создать новый тест</h2>
                    <form id="create-test-form">
                        <div class="form-group">
                            <label class="form-label">Название теста</label>
                            <input type="text" class="form-input" name="title" required>
                        </div>
                        
                        <div class="form-group">
                            <label class="form-label">Описание</label>
                            <textarea class="form-textarea" name="description" required></textarea>
                        </div>
                        
                        <div class="form-group">
                            <label class="form-label">Предмет</label>
                            <input type="text" class="form-input" name="subject" required>
                        </div>
                        
                        <div class="form-group">
                            <label class="form-label">Длительность (минуты)</label>
                            <input type="number" class="form-input" name="duration" min="1" required>
                        </div>
                        
                        <div id="questions-container">
                            <h3 style="margin: 30px 0 20px; font-size: 22px; font-weight: 700;">Вопросы</h3>
                        </div>
                        
                        <button type="button" class="btn btn-secondary" id="add-question-btn" style="margin: 20px 0;">
                            ➕ Добавить вопрос
                        </button>
                        
                        <div style="display: flex; gap: 12px; margin-top: 30px;">
                            <button type="submit" class="btn btn-primary">✅ Создать тест</button>
                            <button type="button" class="btn btn-secondary" id="cancel-create-btn">❌ Отмена</button>
                        </div>
                    </form>
                </div>
            </div>
        `;
    }

    attachEvents() {
        const createBtn = document.getElementById('create-test-btn');
        if (createBtn) {
            createBtn.addEventListener('click', () => this.showCreateTestModal());
        }

        const cancelBtn = document.getElementById('cancel-create-btn');
        if (cancelBtn) {
            cancelBtn.addEventListener('click', () => Modal.hide('create-test-modal'));
        }

        const addQuestionBtn = document.getElementById('add-question-btn');
        if (addQuestionBtn) {
            addQuestionBtn.addEventListener('click', () => this.addQuestion());
        }

        const createForm = document.getElementById('create-test-form');
        if (createForm) {
            createForm.addEventListener('submit', (e) => this.handleCreateTest(e));
        }

        Modal.attachCloseOnBackdrop('create-test-modal');
        Modal.attachCloseOnBackdrop('results-modal');
    }

    async loadData() {
        try {
            [this.tests, this.stats] = await Promise.all([
                API.getTests(),
                API.getTeacherStats()
            ]);

            this.renderStats();
            this.renderTests();
        } catch (error) {
            console.error('Error loading data:', error);
            document.getElementById('tests-container').innerHTML = `
                <div class="error-message">Ошибка загрузки данных: ${error.message}</div>
            `;
        }
    }

    renderStats() {
        const container = document.getElementById('stats-container');
        container.innerHTML = `
            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-value">${this.stats.total_tests}</div>
                    <div class="stat-label">Всего тестов</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value">${this.stats.total_attempts}</div>
                    <div class="stat-label">Попыток прохождения</div>
                </div>
            </div>
        `;
    }

    renderTests() {
        const container = document.getElementById('tests-container');
        
        if (this.tests.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">📝</div>
                    <div class="empty-state-text">У вас пока нет тестов</div>
                    <div class="empty-state-subtext">Создайте первый тест для своих студентов!</div>
                </div>
            `;
            return;
        }

        container.innerHTML = `
            <div class="grid">
                ${this.tests.map(test => TestCard.renderTeacherCard(test)).join('')}
            </div>
        `;

        this.attachTestActions();
    }

    attachTestActions() {
        document.querySelectorAll('[data-action="results"]').forEach(btn => {
            btn.addEventListener('click', () => {
                const testId = parseInt(btn.dataset.testId);
                this.viewResults(testId);
            });
        });

        document.querySelectorAll('[data-action="toggle"]').forEach(btn => {
            btn.addEventListener('click', async () => {
                const testId = parseInt(btn.dataset.testId);
                const isActive = btn.dataset.active === 'true';
                await this.toggleTestStatus(testId, !isActive);
            });
        });

        document.querySelectorAll('[data-action="delete"]').forEach(btn => {
            btn.addEventListener('click', async () => {
                const testId = parseInt(btn.dataset.testId);
                await this.deleteTest(testId);
            });
        });
    }

    showCreateTestModal() {
        this.questionCount = 0;
        document.getElementById('questions-container').innerHTML = 
            '<h3 style="margin: 30px 0 20px; font-size: 22px; font-weight: 700;">Вопросы</h3>';
        this.addQuestion();
        Modal.show('create-test-modal');
    }

    addQuestion() {
        this.questionCount++;
        const container = document.getElementById('questions-container');
        const questionHtml = `
            <div class="question-item" id="question-${this.questionCount}">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
                    <strong style="font-size: 18px;">Вопрос ${this.questionCount}</strong>
                    <button type="button" class="btn btn-danger" data-remove-question="${this.questionCount}" style="padding: 8px 16px; font-size: 14px;">
                        🗑️ Удалить
                    </button>
                </div>
                
                <div class="form-group">
                    <label class="form-label">Текст вопроса</label>
                    <input type="text" class="form-input" name="q${this.questionCount}_text" required>
                </div>
                
                <div class="form-group">
                    <label class="form-label">Тип вопроса</label>
                    <select class="form-select" name="q${this.questionCount}_type" data-question-type="${this.questionCount}" required>
                        <option value="single">Один правильный ответ</option>
                        <option value="multiple">Несколько правильных ответов</option>
                        <option value="text">Текстовый ответ</option>
                    </select>
                </div>
                
                <div id="q${this.questionCount}_options">
                    <div class="form-group">
                        <label class="form-label">Варианты ответов (по одному на строку)</label>
                        <textarea class="form-textarea" name="q${this.questionCount}_options" rows="4" required></textarea>
                    </div>
                    
                    <div class="form-group">
                        <label class="form-label">Правильный ответ (номер варианта, начиная с 0)</label>
                        <input type="text" class="form-input" name="q${this.questionCount}_answer" required>
                    </div>
                </div>
                
                <div class="form-group">
                    <label class="form-label">Баллы</label>
                    <input type="number" class="form-input" name="q${this.questionCount}_points" value="1" min="1" required>
                </div>
            </div>
        `;
        
        container.insertAdjacentHTML('beforeend', questionHtml);
        this.attachQuestionEvents(this.questionCount);
    }

    attachQuestionEvents(id) {
        const removeBtn = document.querySelector(`[data-remove-question="${id}"]`);
        if (removeBtn) {
            removeBtn.addEventListener('click', () => {
                document.getElementById(`question-${id}`).remove();
            });
        }

        const typeSelect = document.querySelector(`[data-question-type="${id}"]`);
        if (typeSelect) {
            typeSelect.addEventListener('change', () => this.updateQuestionType(id));
        }
    }

    updateQuestionType(id) {
        const type = document.querySelector(`select[name="q${id}_type"]`).value;
        const optionsDiv = document.getElementById(`q${id}_options`);
        
        if (type === 'text') {
            optionsDiv.innerHTML = `
                <div class="form-group">
                    <label class="form-label">Правильный ответ</label>
                    <input type="text" class="form-input" name="q${id}_answer" required>
                </div>
            `;
        } else if (type === 'multiple') {
            optionsDiv.innerHTML = `
                <div class="form-group">
                    <label class="form-label">Варианты ответов (по одному на строку)</label>
                    <textarea class="form-textarea" name="q${id}_options" rows="4" required></textarea>
                </div>
                
                <div class="form-group">
                    <label class="form-label">Правильные ответы (номера через запятую, начиная с 0)</label>
                    <input type="text" class="form-input" name="q${id}_answer" placeholder="0,2,3" required>
                </div>
            `;
        } else {
            optionsDiv.innerHTML = `
                <div class="form-group">
                    <label class="form-label">Варианты ответов (по одному на строку)</label>
                    <textarea class="form-textarea" name="q${id}_options" rows="4" required></textarea>
                </div>
                
                <div class="form-group">
                    <label class="form-label">Правильный ответ (номер варианта, начиная с 0)</label>
                    <input type="text" class="form-input" name="q${id}_answer" required>
                </div>
            `;
        }
    }

    async handleCreateTest(e) {
        e.preventDefault();
        
        const formData = new FormData(e.target);
        const questions = [];
        
        for (let i = 1; i <= this.questionCount; i++) {
            const questionEl = document.getElementById(`question-${i}`);
            if (!questionEl) continue;
            
            const type = formData.get(`q${i}_type`);
            let options = [];
            let correctAnswer;
            
            if (type !== 'text') {
                const optionsText = formData.get(`q${i}_options`);
                options = optionsText.split('\n').filter(o => o.trim());
            }
            
            const answerText = formData.get(`q${i}_answer`);
            if (type === 'multiple') {
                correctAnswer = answerText.split(',').map(a => parseInt(a.trim()));
            } else if (type === 'single') {
                correctAnswer = parseInt(answerText);
            } else {
                correctAnswer = answerText;
            }
            
            questions.push({
                question_text: formData.get(`q${i}_text`),
                question_type: type,
                options: options,
                correct_answer: correctAnswer,
                points: parseInt(formData.get(`q${i}_points`)),
                order: i
            });
        }
        
        const testData = {
            title: formData.get('title'),
            description: formData.get('description'),
            subject: formData.get('subject'),
            duration: parseInt(formData.get('duration')),
            questions: questions
        };
        
        try {
            await API.createTest(testData);
            Modal.hide('create-test-modal');
            await this.loadData();
        } catch (error) {
            alert('Ошибка создания теста: ' + error.message);
        }
    }

    async viewResults(testId) {
        try {
            const results = await API.getTestResults(testId);
            
            if (results.length === 0) {
                Modal.updateContent('results-modal', `
                    <div class="empty-state">
                        <div class="empty-state-icon">📊</div>
                        <div class="empty-state-text">Пока нет результатов</div>
                        <div class="empty-state-subtext">Ожидаем прохождения теста студентами</div>
                    </div>
                    <button class="btn btn-secondary" id="close-results-btn" style="margin-top: 20px;">Закрыть</button>
                `);
            } else {
                Modal.updateContent('results-modal', `
                    <div style="display: flex; flex-direction: column; gap: 16px;">
                        ${results.map(result => TestCard.renderResultCard(result)).join('')}
                    </div>
                    <button class="btn btn-secondary" id="close-results-btn" style="margin-top: 20px; width: 100%;">Закрыть</button>
                `);
            }
            
            Modal.show('results-modal');
            
            const closeBtn = document.getElementById('close-results-btn');
            if (closeBtn) {
                closeBtn.addEventListener('click', () => Modal.hide('results-modal'));
            }
        } catch (error) {
            alert('Ошибка загрузки результатов: ' + error.message);
        }
    }

    async toggleTestStatus(testId, isActive) {
        try {
            await API.updateTest(testId, { is_active: isActive });
            await this.loadData();
        } catch (error) {
            alert('Ошибка изменения статуса: ' + error.message);
        }
    }

    async deleteTest(testId) {
        if (!confirm('Вы уверены, что хотите удалить этот тест?')) return;
        
        try {
            await API.deleteTest(testId);
            await this.loadData();
        } catch (error) {
            alert('Ошибка удаления теста: ' + error.message);
        }
    }
}