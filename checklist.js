document.addEventListener('DOMContentLoaded', () => {
  let checklist = Storage.getChecklist();
  const checklistEl = document.getElementById('checklistItems');

  function renderChecklist() {
    checklistEl.innerHTML = '';
    checklist.forEach(item => {
      const li = document.createElement('li');
      li.className = `checklist-item ${item.checked ? 'checked' : ''}`;
      li.innerHTML = `
        <label class="check-label">
          <input type="checkbox" ${item.checked ? 'checked' : ''} data-id="${item.id}" />
          <span>${item.text}</span>
        </label>
        <div class="item-actions">
          ${item.link ? `<a href="${item.link}" target="_blank" class="mini-btn btn-wa">📊 פתח אקסל</a>` : ''}
          <button class="delete-task-btn" data-id="${item.id}" title="מחק">✕</button>
        </div>
      `;
      checklistEl.appendChild(li);
    });

    checklistEl.querySelectorAll('input[type="checkbox"]').forEach(cb => {
      cb.addEventListener('change', (e) => {
        const id = Number(e.target.dataset.id);
        checklist = checklist.map(t => t.id === id ? { ...t, checked: e.target.checked } : t);
        Storage.saveChecklist(checklist);
        renderChecklist();
      });
    });

    checklistEl.querySelectorAll('.delete-task-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = Number(e.target.dataset.id);
        checklist = checklist.filter(t => t.id !== id);
        Storage.saveChecklist(checklist);
        renderChecklist();
      });
    });
  }

  document.getElementById('addTaskForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('newTaskInput');
    const linkInput = document.getElementById('newTaskLinkInput');
    const text = input.value.trim();
    let link = linkInput ? linkInput.value.trim() : '';

    if (!text) return;
    if (link && !link.startsWith('http')) {
      link = 'https://' + link;
    }

    checklist.push({ id: Date.now(), text, link, checked: false });
    Storage.saveChecklist(checklist);
    input.value = '';
    if (linkInput) linkInput.value = '';
    renderChecklist();
    window.showToast('המשימה נוספה לצ׳ק-ליסט ✅');
  });

  document.getElementById('resetChecklistBtn').addEventListener('click', () => {
    checklist = checklist.map(t => ({ ...t, checked: false }));
    Storage.saveChecklist(checklist);
    renderChecklist();
    window.showToast('הרשימה אופסה ליום חדש ☀️');
  });

  renderChecklist();
});
