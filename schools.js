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

  function formatWhatsAppUrl(phone) {
    const digits = phone.replace(/\D/g, '');
    if (!digits) return '';
    const intl = digits.startsWith('0') ? '972' + digits.slice(1) : digits;
    return 'https://wa.me' + '/' + intl;
  }

  function initDataUI() {
    if (schools.length) {
      document.getElementById('schoolsFileStatus').textContent = `נטענו ${schools.length} בתי ספר ✅`;
    }
    if (Object.keys(trainings).length) {
      document.getElementById('trainingsFileStatus').textContent = `נטענו ${Object.keys(trainings).length} הדרכות ✅`;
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
    window.showToast(`עודכנו ${Object.keys(trainings).length} הדרכות!`);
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
      const isTrained = Boolean(trainings[s.semel]);
      if (onlyTrained && !isTrained) return false;

      const isDone = Boolean(userMeta[s.semel]?.done);
      if (onlyPending && isDone) return false;

      if (query) {
        const match = s.name.toLowerCase().includes(query) ||
                      s.semel.includes(query) ||
                      s.city.toLowerCase().includes(query) ||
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
          <span>👤 מטמיע: <strong>${s.implementer}</strong></span>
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
