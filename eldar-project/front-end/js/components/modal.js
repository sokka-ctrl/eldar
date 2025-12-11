export class Modal {
    static create(id, title, content) {
        return `
            <div id="${id}" class="modal">
                <div class="modal-content">
                    <h2 style="margin-bottom: 30px; font-size: 28px; font-weight: 800;">${title}</h2>
                    <div id="${id}-content">
                        ${content}
                    </div>
                </div>
            </div>
        `;
    }

    static show(id) {
        const modal = document.getElementById(id);
        if (modal) {
            modal.classList.add('active');
        }
    }

    static hide(id) {
        const modal = document.getElementById(id);
        if (modal) {
            modal.classList.remove('active');
        }
    }

    static updateContent(id, content) {
        const contentEl = document.getElementById(`${id}-content`);
        if (contentEl) {
            contentEl.innerHTML = content;
        }
    }

    static attachCloseOnBackdrop(id) {
        const modal = document.getElementById(id);
        if (modal) {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    this.hide(id);
                }
            });
        }
    }
}