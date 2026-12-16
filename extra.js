document.addEventListener('DOMContentLoaded', () => {
  function notify(msg) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2500);
  }

  function formatWa(phone) {
    const digits = String(phone || '').replace(/\D/g, '');
    if (!digits) return '';
    const intl = digits.startsWith('0') ? '972' + digits.slice(1) : digits;
    return 'https://' + 'wa.me/' + intl;
  }

  // --- ייצוא גיבוי מלא (JSON) ---
  document.getElementById('exportBackupBtn').addEventListener('click', () => {
    const backup = {
      version: 1,
      exportedAt: new Date().toISOString(),
      schools: Storage.getSchools(),
      userData: Storage.getUserSchoolData(),
      selectedImp: Storage.getSelectedImplementer(),
      checklist: Storage.getChecklist(),
      phones: Storage.getPhones(),
      workplan: Storage.getWorkplan(),
      links: Storage.getLinks()
    };

    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStr = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `wednesday-backup-${dateStr}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('קובץ הגיבוי הורד למכשיר 💾');
  });

  // --- ייבוא גיבוי מלא ---
  document.getElementById('importBackupInput').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target.result);
        if (!data || typeof data !== 'object') throw new Error('קובץ לא תקין');

        if (data.schools) Storage.saveSchools(data.schools);
        if (data.userData) localStorage.setItem(Storage.KEYS.USER_DATA, JSON.stringify(data.userData));
        if (data.selectedImp) Storage.saveSelectedImplementer(data.selectedImp);
        if (data.checklist) Storage.saveChecklist(data.checklist);
        if (data.phones) Storage.savePhones(data.phones);
        if (data.workplan) Storage.saveWorkplan(data.workplan);
        if (data.links) Storage.saveLinks(data.links);

        notify('הנתונים שוחזרו בהצלחה! מרענן... ✅');
        setTimeout(() => location.reload(), 900);
      } catch (err) {
        notify('שגיאה בקריאת קובץ הגיבוי ❌');
      }
    };
    reader.readAsText(file);
  });

  // --- טאב טלפונים ---
  let phones = Storage.getPhones();
  let editingId = null;
  const phonesListEl = document.getElementById('phonesList');
  const phoneSearchInput = document.getElementById('phoneSearchInput');

  function renderPhones() {
    phonesListEl.innerHTML = '';
    if (!phones.length) {
      phonesListEl.innerHTML = '<p style="color:#676879; font-size:0.9rem;">טרם נוספו אנשי קשר.</p>';
      return;
    }

    const q = phoneSearchInput ? phoneSearchInput.value.trim().toLowerCase() : '';
    const qDigits = q.replace(/\D/g, '');
    const visible = q
      ? phones.filter((p) => {
          const matchText =
            (p.name || '').toLowerCase().includes(q) ||
            (p.school || '').toLowerCase().includes(q) ||
            String(p.number || '').toLowerCase().includes(q);
          const matchDigits = qDigits && String(p.number || '').replace(/\D/g, '').includes(qDigits);
          return matchText || matchDigits;
        })
      : phones;

    if (!visible.length) {
      phonesListEl.innerHTML = '<p style="color:#676879; font-size:0.9rem;">לא נמצאו אנשי קשר תואמים לחיפוש.</p>';
      return;
    }

    visible.forEach((p) => {
      const li = document.createElement('li');
      li.className = 'checklist-item';

      if (editingId === p.id) {
        li.style.flexDirection = 'column';
        li.style.alignItems = 'stretch';

        const inputsRow = document.createElement('div');
        inputsRow.style.cssText = 'display:flex; gap:8px; flex-wrap:wrap;';

        const editName = document.createElement('input');
        editName.type = 'text';
        editName.className = 'phone-input';
        editName.style.direction = 'rtl';
        editName.placeholder = 'שם / תפקיד...';
        editName.value = p.name || '';

        const editSchool = document.createElement('input');
        editSchool.type = 'text';
        editSchool.setAttribute('list', 'schoolsDatalist');
        editSchool.className = 'phone-input';
        editSchool.style.direction = 'rtl';
        editSchool.placeholder = 'בית ספר (אופציונלי)...';
        editSchool.value = p.school || '';

        const editNumber = document.createElement('input');
        editNumber.type = 'tel';
        editNumber.className = 'phone-input';
        editNumber.placeholder = 'מספר טלפון...';
        editNumber.value = p.number || '';

        inputsRow.append(editName, editSchool, editNumber);

        const editActions = document.createElement('div');
        editActions.className = 'item-actions';

        const saveBtn = document.createElement('button');
        saveBtn.type = 'button';
        saveBtn.className = 'mini-btn btn-wa';
        saveBtn.textContent = '✔ שמור';
        saveBtn.addEventListener('click', () => {
          const newName = editName.value.trim();
          const newNum = editNumber.value.trim();
          if (!newName || !newNum) {
            notify('יש למלא שם ומספר טלפון');
            return;
          }
          phones = phones.map((item) =>
            item.id === p.id
              ? { ...item, name: newName, school: editSchool.value.trim(), number: newNum }
              : item
          );
          Storage.savePhones(phones);
          editingId = null;
          renderPhones();
          notify('איש הקשר עודכן ✅');
        });

        const cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.className = 'mini-btn mini-copy';
        cancelBtn.textContent = 'ביטול';
        cancelBtn.addEventListener('click', () => {
          editingId = null;
          renderPhones();
        });

        editActions.append(saveBtn, cancelBtn);
        li.append(inputsRow, editActions);
        phonesListEl.appendChild(li);
        return;
      }

      const details = document.createElement('div');
      details.className = 'item-details';

      const nameEl = document.createElement('strong');
      nameEl.textContent = p.name;
      details.appendChild(nameEl);

      if (p.school) {
        const schoolEl = document.createElement('span');
        schoolEl.className = 'item-sub';
        schoolEl.textContent = '🏫 ' + p.school;
        details.appendChild(schoolEl);
      }

      const numEl = document.createElement('span');
      numEl.className = 'item-sub';
      numEl.dir = 'ltr';
      numEl.textContent = p.number;
      details.appendChild(numEl);

      const actions = document.createElement('div');
      actions.className = 'item-actions';

      const callLink = document.createElement('a');
      callLink.href = 'tel:' + p.number;
      callLink.className = 'mini-btn btn-call';
      callLink.textContent = '📞 חיוג';
      actions.appendChild(callLink);

      const waUrl = formatWa(p.number);
      if (waUrl) {
        const waLink = document.createElement('a');
        waLink.href = waUrl;
        waLink.target = '_blank';
        waLink.rel = 'noopener';
        waLink.className = 'mini-btn btn-wa';
        waLink.textContent = '💬 וואטסאפ';
        actions.appendChild(waLink);
      }

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'mini-btn mini-copy';
      editBtn.textContent = '✏️ ערוך';
      editBtn.addEventListener('click', () => {
        editingId = p.id;
        renderPhones();
      });
      actions.appendChild(editBtn);

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'delete-task-btn';
      delBtn.title = 'מחק';
      delBtn.textContent = '✕';
      delBtn.addEventListener('click', () => {
        phones = phones.filter((item) => item.id !== p.id);
        Storage.savePhones(phones);
        renderPhones();
      });
      actions.appendChild(delBtn);

      li.append(details, actions);
      phonesListEl.appendChild(li);
    });
  }

  if (phoneSearchInput) {
    phoneSearchInput.addEventListener('input', renderPhones);
  }

  document.getElementById('addPhoneForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const nameInput = document.getElementById('phoneNameInput');
    const schoolInput = document.getElementById('phoneSchoolInput');
    const numInput = document.getElementById('phoneNumberInput');

    phones.push({
      id: Date.now(),
      name: nameInput.value.trim(),
      school: schoolInput ? schoolInput.value.trim() : '',
      number: numInput.value.trim()
    });
    Storage.savePhones(phones);
    nameInput.value = '';
    if (schoolInput) schoolInput.value = '';
    numInput.value = '';
    editingId = null;
    renderPhones();
    notify('איש הקשר נשמר 📞');
  });

    const quickCallBtn = document.getElementById('quickCallBtn');
  const quickWaBtn = document.getElementById('quickWaBtn');
  const phoneNumInput = document.getElementById('phoneNumberInput');

  if (quickCallBtn && phoneNumInput) {
    quickCallBtn.addEventListener('click', () => {
      const num = phoneNumInput.value.trim();
      if (!num) {
        notify('הקלד קודם מספר טלפון');
        return;
      }
      window.location.href = 'tel:' + num;
    });
  }

  if (quickWaBtn && phoneNumInput) {
    quickWaBtn.addEventListener('click', () => {
      const waUrl = formatWa(phoneNumInput.value);
      if (!waUrl) {
        notify('הקלד קודם מספר טלפון');
        return;
      }
      window.open(waUrl, '_blank', 'noopener');
    });
  }

  renderPhones();
});
