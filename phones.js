document.addEventListener('DOMContentLoaded', () => {
  let phones = Storage.getPhones();
  let editingId = null;

  const listEl = document.getElementById('phonesList');
  const searchInput = document.getElementById('phoneSearchInput');
  const sortSelect = document.getElementById('phoneSortSelect');
  const msgInput = document.getElementById('phoneCustomMsgInput');

  if (!listEl) return;
  PhonesHelpers.initCustomMessage(msgInput);

  const notify = (msg) => window.showToast && window.showToast(msg);
  const getMsg = () => (msgInput ? msgInput.value : '');

  function renderPhones() {
    listEl.innerHTML = '';
    if (!phones.length) {
      listEl.innerHTML = '<p style="color:#676879; font-size:0.9rem;">טרם נוספו אנשי קשר.</p>';
      return;
    }

    const visible = PhonesHelpers.filterAndSort(
      phones,
      searchInput ? searchInput.value : '',
      sortSelect ? sortSelect.value : 'default'
    );

    if (!visible.length) {
      listEl.innerHTML = '<p style="color:#676879; font-size:0.9rem;">לא נמצאו אנשי קשר תואמים לחיפוש.</p>';
      return;
    }

    visible.forEach((p) => {
      const li = document.createElement('li');
      li.className = 'checklist-item';

      if (editingId === p.id) {
        li.style.cssText = 'flex-direction:column; align-items:stretch;';
        li.innerHTML = `
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <input type="text" class="phone-input edit-name" dir="rtl" placeholder="שם / תפקיד..." value="${p.name || ''}" />
            <input type="text" list="schoolsDatalist" class="phone-input edit-school" dir="rtl" placeholder="בית ספר (אופציונלי)..." value="${p.school || ''}" />
            <input type="tel" class="phone-input edit-num" placeholder="מספר טלפון..." value="${p.number || ''}" />
          </div>
          <div class="item-actions">
            <button type="button" class="mini-btn btn-wa save-btn">✔ שמור</button>
            <button type="button" class="mini-btn mini-copy cancel-btn">ביטול</button>
          </div>
        `;
        li.querySelector('.save-btn').onclick = () => {
          const name = li.querySelector('.edit-name').value.trim();
          const num = li.querySelector('.edit-num').value.trim();
          if (!name || !num) return notify('יש למלא שם ומספר טלפון');
          phones = phones.map((item) =>
            item.id === p.id ? { ...item, name, school: li.querySelector('.edit-school').value.trim(), number: num } : item
          );
          Storage.savePhones(phones);
          editingId = null;
          renderPhones();
          notify('איש הקשר עודכן ✅');
        };
        li.querySelector('.cancel-btn').onclick = () => { editingId = null; renderPhones(); };
        listEl.appendChild(li);
        return;
      }

      li.innerHTML = `
        <div class="item-details">
          <strong>${p.name}</strong>
          ${p.school ? `<span class="item-sub">🏫 ${p.school}</span>` : ''}
          <span class="item-sub" dir="ltr">${p.number}</span>
        </div>
        <div class="item-actions">
          <button type="button" class="mini-btn btn-wa copy-num-btn">📋 מספר</button>
          <button type="button" class="mini-btn mini-copy copy-msg-btn">💬 הודעה</button>
          <button type="button" class="mini-btn mini-copy wa-btn" title="פתיחה ישירה (לנייד)">📲</button>
          <a href="tel:${p.number}" class="mini-btn btn-call" title="חיוג">📞</a>
          <button type="button" class="mini-btn mini-copy edit-btn" title="ערוך">✏️</button>
          <button type="button" class="delete-task-btn del-btn" title="מחק">✕</button>
        </div>
      `;

      li.querySelector('.copy-num-btn').onclick = () => {
        navigator.clipboard.writeText(p.number);
        notify('המספר הועתק! לחץ Ctrl+N בוואטסאפ והדבק 📋');
      };
      li.querySelector('.copy-msg-btn').onclick = () => {
        PhonesHelpers.copyMessage(p.name, getMsg());
      };
      li.querySelector('.wa-btn').onclick = () => {
        PhonesHelpers.openWhatsApp(p.number);
      };
      li.querySelector('.edit-btn').onclick = () => { editingId = p.id; renderPhones(); };
      li.querySelector('.del-btn').onclick = () => {
        phones = phones.filter((item) => item.id !== p.id);
        Storage.savePhones(phones);
        renderPhones();
      };

      listEl.appendChild(li);
    });
  }

  if (searchInput) searchInput.addEventListener('input', renderPhones);
  if (sortSelect) sortSelect.addEventListener('change', renderPhones);

  const addForm = document.getElementById('addPhoneForm');
  if (addForm) {
    addForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const nameEl = document.getElementById('phoneNameInput');
      const schoolEl = document.getElementById('phoneSchoolInput');
      const numEl = document.getElementById('phoneNumberInput');

      phones.push({
        id: Date.now(),
        name: nameEl.value.trim(),
        school: schoolEl ? schoolEl.value.trim() : '',
        number: numEl.value.trim()
      });
      Storage.savePhones(phones);
      nameEl.value = '';
      if (schoolEl) schoolEl.value = '';
      numEl.value = '';
      editingId = null;
      renderPhones();
      notify('איש הקשר נשמר 📞');
    });
  }

  const quickCallBtn = document.getElementById('quickCallBtn');
  const quickWaBtn = document.getElementById('quickWaBtn');
  const numInput = document.getElementById('phoneNumberInput');

  if (quickCallBtn && numInput) {
    quickCallBtn.onclick = () => {
      const num = numInput.value.trim();
      if (!num) return notify('הקלד קודם מספר טלפון');
      window.location.href = 'tel:' + num;
    };
  }

  if (quickWaBtn && numInput) {
    quickWaBtn.onclick = () => {
      const num = numInput.value.trim();
      if (!num) return notify('הקלד קודם מספר טלפון');
      PhonesHelpers.openWhatsApp(num);
    };
  }

  renderPhones();
});
