document.addEventListener('DOMContentLoaded', () => {
  let phones = Storage.getPhones();
  let editingId = null;

  const phonesListEl = document.getElementById('phonesList');
  const phoneSearchInput = document.getElementById('phoneSearchInput');
  const phoneSortSelect = document.getElementById('phoneSortSelect');
  const customMsgInput = document.getElementById('phoneCustomMsgInput');

  if (!phonesListEl) return;

  // טעינה ושמירה אוטומטית של תבנית ההודעה בזיכרון המקומי
  const MSG_STORAGE_KEY = 'wednesday_phones_custom_msg';
  if (customMsgInput) {
    customMsgInput.value = localStorage.getItem(MSG_STORAGE_KEY) || '';
    customMsgInput.addEventListener('input', () => {
      localStorage.setItem(MSG_STORAGE_KEY, customMsgInput.value);
    });
  }

  function notify(msg) {
    if (window.showToast) window.showToast(msg);
  }

  function buildWhatsAppMessage(contactName) {
    const rawBody = customMsgInput ? customMsgInput.value.trim() : '';
    const cleanName = (contactName || '').trim();
    if (!rawBody) return '';
    const greeting = cleanName ? `שלום ${cleanName},` : 'שלום,';
    return `${greeting}\n${rawBody}`;
  }

  function formatWa(phone, contactName = '') {
    const digits = String(phone || '').replace(/\D/g, '');
    if (!digits) return '';
    const intl = digits.startsWith('0') ? '972' + digits.slice(1) : digits;
    const msg = buildWhatsAppMessage(contactName);
    const query = msg ? '?text=' + encodeURIComponent(msg) : '';
    return ['https://', 'wa.me/', intl, query].join('');
  }

  function getSortedAndFilteredPhones() {
    const q = phoneSearchInput ? phoneSearchInput.value.trim().toLowerCase() : '';
    const qDigits = q.replace(/\D/g, '');

    let visible = q
      ? phones.filter((p) => {
          const matchText =
            (p.name || '').toLowerCase().includes(q) ||
            (p.school || '').toLowerCase().includes(q) ||
            String(p.number || '').toLowerCase().includes(q);
          const matchDigits = qDigits && String(p.number || '').replace(/\D/g, '').includes(qDigits);
          return matchText || matchDigits;
        })
      : [...phones];

    const sortBy = phoneSortSelect ? phoneSortSelect.value : 'default';
    if (sortBy === 'school') {
      visible.sort((a, b) => {
        const schoolA = (a.school || '').trim();
        const schoolB = (b.school || '').trim();
        if (!schoolA && !schoolB) return (a.name || '').localeCompare(b.name || '', 'he');
        if (!schoolA) return 1;
        if (!schoolB) return -1;
        const cmp = schoolA.localeCompare(schoolB, 'he');
        return cmp !== 0 ? cmp : (a.name || '').localeCompare(b.name || '', 'he');
      });
    } else if (sortBy === 'name') {
      visible.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'he'));
    }

    return visible;
  }

  function renderPhones() {
    phonesListEl.innerHTML = '';
    if (!phones.length) {
      phonesListEl.innerHTML = '<p style="color:#676879; font-size:0.9rem;">טרם נוספו אנשי קשר.</p>';
      return;
    }

    const visible = getSortedAndFilteredPhones();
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

      if (formatWa(p.number, p.name)) {
        const waBtn = document.createElement('button');
        waBtn.type = 'button';
        waBtn.className = 'mini-btn btn-wa';
        waBtn.textContent = '💬 וואטסאפ';
        waBtn.addEventListener('click', () => {
          const waUrl = formatWa(p.number, p.name);
          if (waUrl) window.open(waUrl, '_blank', 'noopener');
        });
        actions.appendChild(waBtn);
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

  if (phoneSearchInput) phoneSearchInput.addEventListener('input', renderPhones);
  if (phoneSortSelect) phoneSortSelect.addEventListener('change', renderPhones);

  const addForm = document.getElementById('addPhoneForm');
  if (addForm) {
    addForm.addEventListener('submit', (e) => {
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
  }

  const quickCallBtn = document.getElementById('quickCallBtn');
  const quickWaBtn = document.getElementById('quickWaBtn');
  const phoneNumInput = document.getElementById('phoneNumberInput');
  const phoneNameInput = document.getElementById('phoneNameInput');

  if (quickCallBtn && phoneNumInput) {
    quickCallBtn.addEventListener('click', () => {
      const num = phoneNumInput.value.trim();
      if (!num) return notify('הקלד קודם מספר טלפון');
      window.location.href = 'tel:' + num;
    });
  }

  if (quickWaBtn && phoneNumInput) {
    quickWaBtn.addEventListener('click', () => {
      const contactName = phoneNameInput ? phoneNameInput.value.trim() : '';
      const waUrl = formatWa(phoneNumInput.value, contactName);
      if (!waUrl) return notify('הקלד קודם מספר טלפון');
      window.open(waUrl, '_blank', 'noopener');
    });
  }

  renderPhones();
});
