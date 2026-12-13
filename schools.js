document.addEventListener('DOMContentLoaded', () => {
  let schools = Storage.getSchools();
  let trainings = Storage.getTrainings();
  let userMeta = Storage.getUserSchoolData();
  let onlyTrained = true;
  let onlyPending = false;

  const schoolsListEl = document.getElementById('schoolsList');
  const implementerSelect = document.getElementById('implementerSelect');
  const searchInput = document.getElementById('searchInput');
  const statsBar = document.getElementById('statsBar');
  const onlyTrainedBtn = document.getElementById('onlyTrainedBtn');
  const onlyPendingBtn = document.getElementById('onlyPendingBtn');

  function formatWhatsAppUrl(phone, messageText) {
    const digits = phone.replace(/\D/g, '');
    if (!digits) return '';
    const intl = digits.startsWith('0') ? '972' + digits.slice(1) : digits;
    const encodedMsg = messageText ? '?text=' + encodeURIComponent(messageText) : '';
    return 'https://wa.me' + '/' + intl + encodedMsg;
  }

  function buildWhatsAppMessage(school, rawTeacherName) {
    // חילוץ השם הפרטי של המורה מתוך הטקסט המלא
    const cleanFullName = (rawTeacherName || '').split('[')[0].split('|')[0].split(',')[0].trim();
    const firstName = cleanFullName ? cleanFullName.split(' ')[0] : '';
    const greeting = firstName ? `היי ${firstName}` : 'היי';

    const impName = (school.implementer && school.implementer !== 'לא משויך') ? school.implementer : '';
    const intro = impName ? `כאן ${impName} מצוות ההטמעה` : 'פנייה מצוות ההטמעה';

    return `${greeting}, ${intro} של פרויקט 720. ראיתי שעברתם הדרכה ב${school.name} (סמל ${school.semel}), אשמח לתאם שיחה קצרה להמשך ההטמעה 😊`;
  }

  function formatWazeUrl(schoolName, city, address) {
    const query = encodeURIComponent([schoolName, address, city].filter(Boolean).join(' '));
    return 'https://waze.com' + '/ul?q=' + query + '&navigate=yes';
  }

  function initDataUI() {
    if (schools.length) {
      document.getElementById('schoolsFileStatus').textContent = `נטענו ${schools.length} בתי ספר ✅`;
    }
    const completedCount = Object.values(trainings).filter(t => t.trained).length;
    if (Object.keys(trainings).length) {
      document.getElementById('trainingsFileStatus').textContent = `נטענו ${completedCount} הדרכות שבוצעו ✅`;
    }

    const implementers = [...new Set(schools.map(s => s.implementer).filter(Boolean))].sort();
    let savedImp = Storage.getSelectedImplementer();

    if (savedImp !== 'ALL' && !implementers.includes(savedImp)) {
      savedImp = 'ALL';
      Storage.saveSelectedImplementer('ALL');
    }

    implementerSelect.innerHTML = '<option value="ALL">כל המטמיעים (ללא סינון מטמיע)</option>';
    implementers.forEach(imp => {
      const opt = document.createElement('option');
      opt.value = imp;
      opt.textContent = imp;
      if (imp === savedImp) opt.selected = true;
      implementerSelect.appendChild(opt);
    });

    renderSchools();
  }

  document.getElementById('schoolsFileInput').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    schools = await ExcelParser.parseSchoolsFile(file);
    Storage.saveSchools(schools);
    window.showToast(`נטענו ${schools.length} בתי ספר בהצלחה!`);
    initDataUI();
  });

  document.getElementById('trainingsFileInput').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    trainings = await ExcelParser.parseTrainingsFile(file);
    Storage.saveTrainings(trainings);
    const completedCount = Object.values(trainings).filter(t => t.trained).length;
    window.showToast(`עודכנו ${completedCount} הדרכות שבוצעו!`);
    initDataUI();
  });

  implementerSelect.addEventListener('change', () => {
    Storage.saveSelectedImplementer(implementerSelect.value || 'ALL');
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

  function renderSchools() {
    const selectedImp = implementerSelect.value || 'ALL';
    const query = searchInput.value.trim().toLowerCase();

    const filtered = schools.filter(s => {
      if (selectedImp !== 'ALL' && s.implementer !== selectedImp) return false;
      const isTrained = Boolean(trainings[s.semel]?.trained);
      if (onlyTrained && !isTrained) return false;

      const isDone = Boolean(userMeta[s.semel]?.done);
      if (onlyPending && isDone) return false;

      if (query) {
        const tr = trainings[s.semel];
        const teacherName = (tr?.contactName || s.excelTeacher || '').toLowerCase();
        const match = s.name.toLowerCase().includes(query) ||
                      s.semel.includes(query) ||
                      s.city.toLowerCase().includes(query) ||
                      (s.address || '').toLowerCase().includes(query) ||
                      teacherName.includes(query) ||
                      s.implementer.toLowerCase().includes(query);
        if (!match) return false;
      }
      return true;
    });

    const scopeLabel = selectedImp === 'ALL' ? 'לכל המטמיעים' : `עבור ${selectedImp}`;
    statsBar.textContent = `מציג ${filtered.length} בתי ספר (${scopeLabel})`;
    schoolsListEl.innerHTML = '';

    if (!filtered.length) {
      schoolsListEl.innerHTML = '<p style="color:#676879;">לא נמצאו בתי ספר תואמים לסינון הנוכחי.</p>';
      return;
    }

    filtered.forEach(s => {
      const tr = trainings[s.semel];
      const isTrained = Boolean(tr?.trained);
      const meta = userMeta[s.semel] || {};
      const phone = meta.phone !== undefined ? meta.phone : (s.excelPhone || '');
      const teacherName = tr?.contactName || s.excelTeacher || '';
      const phoneOwner = s.excelPhoneOwner || (teacherName && s.excelPhone ? teacherName : '');
      const isDone = Boolean(meta.done);

      const card = document.createElement('div');
      card.className = `school-card ${isTrained ? 'trained' : ''} ${isDone ? 'done' : ''}`;

      const waMsg = buildWhatsAppMessage(s, teacherName);
      const waUrl = formatWhatsAppUrl(phone, waMsg);
      const wazeUrl = formatWazeUrl(s.name, s.city, s.address);
      const fullLocation = [s.city, s.address].filter(Boolean).join(' • ');

      card.innerHTML = `
        <div class="card-top">
          <div class="school-title">${s.name}</div>
          <span class="semel-badge">סמל: ${s.semel}</span>
        </div>
        <div class="school-meta">
          <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
            <span>📍 ${fullLocation || 'ללא כתובת'}</span>
            <a href="${wazeUrl}" target="_blank" class="mini-btn mini-zoom">🚗 ניווט</a>
          </div>
          <span>👤 מטמיע: <strong>${s.implementer}</strong></span>
          ${teacherName ? `<span>🧑‍🏫 מורה / איש קשר: <strong>${teacherName}</strong></span>` : ''}
          ${phoneOwner ? `<span>🪪 תפקיד / בעל הטלפון: <strong>${phoneOwner}</strong></span>` : ''}
          ${s.excelEmail ? `<span>✉️ מייל: <a href="mailto:${s.excelEmail}" style="color:var(--primary); text-decoration:none;">${s.excelEmail}</a></span>` : ''}
          ${tr?.date ? `<span>📅 הדרכה: ${tr.date}</span>` : ''}
        </div>
        <div>
          <span class="training-tag ${isTrained ? 'yes' : 'no'}">
            ${isTrained ? '✅ עבר הדרכה - מוכן לפנייה' : '⛔ טרם עבר הדרכה'}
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

    document.querySelectorAll('.phone-input').forEach(input => {
      input.addEventListener('change', (e) => {
        const semel = e.target.dataset.semel;
        Storage.updateSchoolMeta(semel, { phone: e.target.value.trim() });
        userMeta = Storage.getUserSchoolData();
        window.showToast('מספר הטלפון נשמר 📱');
        renderSchools();
      });
    });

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

  initDataUI();
});
