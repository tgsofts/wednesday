document.addEventListener('DOMContentLoaded', () => {
  let schools = Storage.getSchools();
  let userMeta = Storage.getUserSchoolData();
  let onlyPending = false;

  const schoolsListEl = document.getElementById('schoolsList');
  const implementerSelect = document.getElementById('implementerSelect');
  const searchInput = document.getElementById('searchInput');
  const statsBar = document.getElementById('statsBar');
  const onlyPendingBtn = document.getElementById('onlyPendingBtn');

  function initDataUI() {
    if (schools.length) {
      document.getElementById('schoolsFileStatus').textContent = `נטענו ${schools.length} בתי ספר ✅`;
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
    const input = e.target;
    const file = input.files && input.files[0];
    if (!file) return;

    const statusEl = document.getElementById('schoolsFileStatus');
    if (statusEl) statusEl.textContent = 'טוען קובץ... ⏳';

    try {
      if (typeof XLSX === 'undefined') {
        throw new Error('ספריית האקסל (SheetJS) לא נטענה');
      }

      const parsed = await ExcelParser.parseSchoolsFile(file);
      if (!parsed.length) {
        if (statusEl) {
          statusEl.textContent = schools.length
            ? `נטענו ${schools.length} בתי ספר ✅ (הקובץ האחרון היה ללא שורות תקינות)`
            : 'לא נמצאו בתי ספר בקובץ (בדוק עמודת Semel_mosad)';
        }
        window.showToast('לא נמצאו שורות תקינות בקובץ ⚠️');
        return;
      }

      schools = parsed;
      Storage.saveSchools(schools);
      window.showToast(`נטענו ${schools.length} בתי ספר בהצלחה!`);
      initDataUI();
    } catch (err) {
      console.error('Error loading schools file:', err);
      if (statusEl) {
        statusEl.textContent = schools.length
          ? `נטענו ${schools.length} בתי ספר ✅ (שגיאה בטעינה האחרונה)`
          : 'שגיאה בטעינת הקובץ ❌';
      }
      window.showToast('שגיאה בקריאת הקובץ: ' + (err.message || 'פורמט לא נתמך'));
    } finally {
      input.value = '';
    }
  });

  implementerSelect.addEventListener('change', () => {
    Storage.saveSelectedImplementer(implementerSelect.value || 'ALL');
    renderSchools();
  });

  searchInput.addEventListener('input', renderSchools);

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
      if (onlyPending && Boolean(userMeta[s.semel]?.done)) return false;

      if (query) {
        const teacherName = (s.excelTeacher || '').toLowerCase();
        const match = s.name.toLowerCase().includes(query) ||
                      s.semel.includes(query) ||
                      s.city.toLowerCase().includes(query) ||
                      (s.address || '').toLowerCase().includes(query) ||
                      (s.district || '').toLowerCase().includes(query) ||
                      (s.sector || '').toLowerCase().includes(query) ||
                      (s.supervision || '').toLowerCase().includes(query) ||
                      (s.provider || '').toLowerCase().includes(query) ||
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
      schoolsListEl.appendChild(window.createSchoolCard(s, userMeta[s.semel] || {}));
    });

    schoolsListEl.querySelectorAll('.phone-input').forEach(input => {
      input.addEventListener('change', (e) => {
        const semel = e.target.dataset.semel;
        Storage.updateSchoolMeta(semel, { phone: e.target.value.trim() });
        userMeta = Storage.getUserSchoolData();
        window.showToast('מספר הטלפון נשמר 📱');
        renderSchools();
      });
    });

    schoolsListEl.querySelectorAll('.btn-schedule').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const semel = e.currentTarget.dataset.semel;
        const schoolObj = schools.find(item => item.semel === semel);
        if (!schoolObj || !window.prefillWorkPlan) return;
        const location = [schoolObj.city, schoolObj.address].filter(Boolean).join(', ');
        window.prefillWorkPlan({ school: schoolObj.name, location });
      });
    });

    schoolsListEl.querySelectorAll('.btn-status').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const semel = e.currentTarget.dataset.semel;
        const current = Boolean(userMeta[semel]?.done);
        Storage.updateSchoolMeta(semel, { done: !current });
        userMeta = Storage.getUserSchoolData();
        renderSchools();
      });
    });
  }

  initDataUI();
});
