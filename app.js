document.addEventListener('DOMContentLoaded', () => {
  let schools = Storage.getSchools();
  let trainings = Storage.getTrainings();
  let userMeta = Storage.getUserSchoolData();
  let onlyTrained = true;
  let onlyPending = false;

  // אלמנטים
  const schoolsListEl = document.getElementById('schoolsList');
  const implementerSelect = document.getElementById('implementerSelect');
  const searchInput = document.getElementById('searchInput');
  const statsBar = document.getElementById('statsBar');
  const onlyTrainedBtn = document.getElementById('onlyTrainedBtn');
  const onlyPendingBtn = document.getElementById('onlyPendingBtn');

  // הצגת הודעת Toast
  function showToast(msg) {
    const toast = document.getElementById('toast');
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2500);
  }

  // ניהול טאבים
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(btn.dataset.tab).classList.add('active');
    });
  });

  // כפתור שלח לחבר
  document.getElementById('shareBtn').addEventListener('click', async () => {
    const shareData = {
      title: 'wednesday - ניהול הטמעות 720',
      text: 'היי! כלי נוח לסינון בתי הספר שלך מתוך האקסלים של 720 והצלבה עם ההדרכות:',
      url: window.location.href
    };
    if (navigator.share) {
      try { await navigator.share(shareData); } catch (e) {}
    } else {
      navigator.clipboard.writeText(window.location.href);
      showToast('הקישור הועתק! אפשר להדביק ולשלוח לחבר 📋');
    }
  });

  // עדכון סטטוס קבצים ורשימת מטמיעים
  function initDataUI() {
    if (schools.length) {
      document.getElementById('schoolsFileStatus').textContent = `נטענו ${schools.length} בתי ספר ✅`;
    }
    if (Object.keys(trainings).length) {
      document.getElementById('trainingsFileStatus').textContent = `נטענו ${Object.keys(trainings).length} הדרכות ✅`;
    }

    const implementers = [...new Set(schools.map(s => s.implementer))].sort();
    const savedImp = Storage.getSelectedImplementer();

    implementerSelect.innerHTML = '<option value="ALL">כל המטמיעים</option>';
    implementers.forEach(imp => {
      const opt = document.createElement('option');
      opt.value = imp;
      opt.textContent = imp;
      if (imp === savedImp) opt.selected = true;
      implementerSelect.appendChild(opt);
    });

    renderSchools();
  }

  // טעינת קובץ 1: בתי ספר
  document.getElementById('schoolsFileInput').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    schools = await ExcelParser.parseSchoolsFile(file);
    Storage.saveSchools(schools);
    showToast(`נטענו ${schools.length} בתי ספר בהצלחה!`);
    initDataUI();
  });

  // טעינת קובץ 2: הדרכות
  document.getElementById('trainingsFileInput').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    trainings = await ExcelParser.parseTrainingsFile(file);
    Storage.saveTrainings(trainings);
    showToast(`עודכנו ${Object.keys(trainings).length} הדרכות!`);
    initDataUI();
  });

  // סינונים
  implementerSelect.addEventListener('change', () => {
    Storage.saveSelectedImplementer(implementerSelect.value);
    renderSchools();
  });

  searchInput.addEventListener('input', renderSchools);

  onlyTrainedBtn.addEventListener('click', () => {
    onlyTrained = !onlyTrained;
    onlyTrainedBtn.classList.toggle('active', onlyTrained);
    renderSchools();
  });

  onlyPendingBtn.addEventListener('click', () => {
    onlyPending = !onlyPending;
    onlyPendingBtn.classList.toggle('active', onlyPending);
    renderSchools();
  });

  // המרת מספר ישראלי לקישור וואטסאפ
  

    function formatWhatsAppUrl(phone) {
    const digits = phone.replace(/\D/g, '');
    if (!digits) return '';
    const intl = digits.startsWith('0') ? '972' + digits.slice(1) : digits;
    return 'https://wa.me' + '/' + intl;
  }


  // רינדור כרטיסיות בתי הספר
  function renderSchools() {
    const selectedImp = implementerSelect.value;
    const query = searchInput.value.trim().toLowerCase();

    const filtered = schools.filter(s => {
      if (selectedImp !== 'ALL' && s.implementer !== selectedImp) return false;
      const isTrained = Boolean(trainings[s.semel]);
      if (onlyTrained && !isTrained) return false;

      const isDone = Boolean(userMeta[s.semel]?.done);
      if (onlyPending && isDone) return false;

      if (query) {
        const match = s.name.toLowerCase().includes(query) ||
                      s.semel.includes(query) ||
                      s.city.toLowerCase().includes(query);
        if (!match) return false;
      }
      return true;
    });

    statsBar.textContent = `מציג ${filtered.length} בתי ספר`;
    schoolsListEl.innerHTML = '';

    if (!filtered.length) {
      schoolsListEl.innerHTML = '<p style="color:#676879;">לא נמצאו בתי ספר תואמים לסינון הנוכחי.</p>';
      return;
    }

    filtered.forEach(s => {
      const tr = trainings[s.semel];
      const meta = userMeta[s.semel] || {};
      const phone = meta.phone !== undefined ? meta.phone : s.excelPhone;
      const isDone = Boolean(meta.done);

      const card = document.createElement('div');
      card.className = `school-card ${tr ? 'trained' : ''} ${isDone ? 'done' : ''}`;

      const waUrl = formatWhatsAppUrl(phone);

      card.innerHTML = `
        <div class="card-top">
          <div class="school-title">${s.name}</div>
          <span class="semel-badge">סמל: ${s.semel}</span>
        </div>
        <div class="school-meta">
          ${s.city ? `<span>📍 יישוב: ${s.city}</span>` : ''}
          <span>👤 מטמיע: ${s.implementer}</span>
          ${tr?.contactName ? `<span>🧑‍🏫 איש קשר מהדרכה: <strong>${tr.contactName}</strong></span>` : ''}
          ${tr?.date ? `<span>📅 הדרכה: ${tr.date}</span>` : ''}
        </div>
        <div>
          <span class="training-tag ${tr ? 'yes' : 'no'}">
            ${tr ? '✅ עבר הדרכה - מוכן לפנייה' : '⛔ טרם עבר הדרכה'}
          </span>
        </div>
        <div class="phone-row">
          <input type="tel" class="phone-input" placeholder="הזן טלפון..." value="${phone}" data-semel="${s.semel}" />
        </div>
        <div class="action-buttons">
          ${phone ? `<a href="tel:${phone}" class="action-btn btn-call">📞 חיוג</a>` : ''}
          ${waUrl ? `<a href="${waUrl}" target="_blank" class="action-btn btn-wa">💬 וואטסאפ</a>` : ''}
          <button class="action-btn btn-status ${isDone ? 'completed' : ''}" data-semel="${s.semel}">
            ${isDone ? '✔ טופל' : 'סמן כטופל'}
          </button>
        </div>
      `;

      schoolsListEl.appendChild(card);
    });

    // שמירת טלפון בהקלדה
    document.querySelectorAll('.phone-input').forEach(input => {
      input.addEventListener('change', (e) => {
        const semel = e.target.dataset.semel;
        Storage.updateSchoolMeta(semel, { phone: e.target.value.trim() });
        userMeta = Storage.getUserSchoolData();
        showToast('מספר הטלפון נשמר 📱');
        renderSchools();
      });
    });

    // כפתור סטטוס טופל
    document.querySelectorAll('.btn-status').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const semel = e.target.dataset.semel;
        const current = Boolean(userMeta[semel]?.done);
        Storage.updateSchoolMeta(semel, { done: !current });
        userMeta = Storage.getUserSchoolData();
        renderSchools();
      });
    });
  }

  // --- צ'ק-ליסט יומי ---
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
        <button class="delete-task-btn" data-id="${item.id}" title="מחק">✕</button>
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
    const text = input.value.trim();
    if (!text) return;
    checklist.push({ id: Date.now(), text, checked: false });
    Storage.saveChecklist(checklist);
    input.value = '';
    renderChecklist();
  });

  document.getElementById('resetChecklistBtn').addEventListener('click', () => {
    checklist = checklist.map(t => ({ ...t, checked: false }));
    Storage.saveChecklist(checklist);
    renderChecklist();
    showToast('הרשימה אופסה ליום חדש ☀️');
  });

  // הפעלה ראשונית
  initDataUI();
  renderChecklist();
});
