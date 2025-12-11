export class TestCard {
    static renderTeacherCard(test) {
        return `
            <div class="test-card">
                <div class="test-title">${this.escapeHtml(test.title)}</div>
                <div class="test-meta">
                    📖 ${this.escapeHtml(test.subject)} • ⏱️ ${test.duration} мин • 
                    ${test.is_active ? '✅ Активен' : '❌ Неактивен'}
                </div>
                <p class="test-description">${this.escapeHtml(test.description)}</p>
                <div class="test-actions">
                    <button class="btn btn-primary" data-action="results" data-test-id="${test.id}">
                        📊 Результаты
                    </button>
                    <button class="btn btn-secondary" data-action="toggle" data-test-id="${test.id}" data-active="${test.is_active}">
                        ${test.is_active ? '⏸️ Деактивировать' : '▶️ Активировать'}
                    </button>
                    <button class="btn btn-danger" data-action="delete" data-test-id="${test.id}">
                        🗑️ Удалить
                    </button>
                </div>
            </div>
        `;
    }

    static renderStudentCard(test) {
        return `
            <div class="test-card">
                <div class="test-title">${this.escapeHtml(test.title)}</div>
                <div class="test-meta">
                    📖 ${this.escapeHtml(test.subject)} • ⏱️ ${test.duration} мин • 
                    ❓ ${test.questions.length} вопросов
                </div>
                <p class="test-description">${this.escapeHtml(test.description)}</p>
                <button class="btn btn-primary" data-action="start" data-test-id="${test.id}" style="width: 100%; margin-top: 15px;">
                    🚀 Начать тест
                </button>
            </div>
        `;
    }

    static renderResultCard(result) {
        let badgeClass = 'result-poor';
        if (result.percentage >= 90) badgeClass = 'result-excellent';
        else if (result.percentage >= 75) badgeClass = 'result-good';
        else if (result.percentage >= 60) badgeClass = 'result-fair';

        return `
            <div style="background: #f8f9fa; padding: 24px; border-radius: 16px; margin-bottom: 16px;">
                <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 15px;">
                    <div>
                        <strong style="font-size: 18px;">Тест ID: ${result.test_id}</strong>
                        <div style="color: #718096; font-size: 14px; margin-top: 8px;">
                            📅 ${new Date(result.completed_at).toLocaleString('ru-RU')}
                        </div>
                    </div>
                    <div style="text-align: right;">
                        <div class="result-badge ${badgeClass}">
                            ${result.percentage.toFixed(1)}%
                        </div>
                        <div style="color: #4a5568; font-size: 15px; margin-top: 8px; font-weight: 600;">
                            ${result.score} / ${result.max_score} баллов
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    static escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}