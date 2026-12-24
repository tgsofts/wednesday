document.addEventListener('DOMContentLoaded', () => {
  let phones = Storage.getPhones();
  let editingId = null;

  const listEl = document.getElementById('phonesList');
  const searchInput = document.getElementById('phoneSearchInput');
  const sortSelect = document.getElementById('phoneSortSelect');
  const msgInput = document.getElementById('phoneCustomMsgInput');
  const exportWaBtn = document.getElementById('exportPhonesWaBtn');

  if (!listEl) return;
  PhonesHelpers.initCustomMessage(msgInput);

  const notify = (msg) => window.showToast && window.showToast(msg);
  const getMsg = () => (msgInput ? msgInput.value : '');

  function getVisiblePhones() {
    return PhonesHelpers.filterAndSort(
      phones,
      searchInput ? searchInput.value : '',
      sortSelect ? sortSelect.value : 'default'
    );
  }

  function updateContact(id, patch) {
    phones = phones.map((item) => (item.id === id ? { ...item, ...patch } : item));
    Storage.savePhones(phones);
  }

  function renderPhones() {
    listEl.innerHTML = '';
    if (!phones.length) {
      listEl.innerHTML = '<p style="color:#676879; font-size:0.9rem;">טרם נוספו אנשי קשר.</p>';
      return;
    }

    const visible = getVisiblePhones();

    if (!visible.length) {
      listEl.innerHTML = '<p style="color:#676879; font-size:0.9rem;">לא נמצאו אנשי קשר תואמים לחיפוש.</p>';
      return;
    }

    visible.forEach((p) => {
      const li = document.createElement('li');
      li.className = 'checklist-item';
      li.style.cssText = 'flex-direction:column; align-items:stretch; gap:10px;';

      if (editingId === p.id) {
        li.innerHTML = `
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <input type="text" class="phone-input edit-name" dir="rtl" placeholder="שם / תפקיד..." value="${p.name || ''}" />
            <input type="text" list="schoolsDatalist" class="phone-input edit-school" dir="rtl" placeholder="בית ספר (אופציונלי)..." value="${p.school || ''}" />
            <input type="text" class="phone-input edit-provider" dir="rtl" placeholder="ספק..." value="${p.provider || ''}" />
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
          updateContact(p.id, {
            name,
            school: li.querySelector('.edit-school').value.trim(),
            provider: li.querySelector('.edit-provider').value.trim(),
            number: num
          });
          editingId = null;
          renderPhones();
          notify('איש הקשר עודכן ✅');
        };
        li.querySelector('.cancel-btn').onclick = () => { editingId = null; renderPhones(); };
        listEl.appendChild(li);
        return;
      }

      li.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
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
        </div>

        <div style="display:flex; flex-wrap:wrap; align-items:center; gap:12px; padding-top:8px; border-top:1px dashed var(--border-color); font-size:0.85rem;">
          <div style="display:flex; align-items:center; gap:6px;">
            <span style="color:var(--text-muted); font-weight:600;">📦 ספק:</span>
            <input type="text" class="phone-input inline-provider-input" dir="rtl" placeholder="שם ספק..." value="${p.provider || ''}" style="width:150px; padding:4px 8px; font-size:0.85rem;" />
          </div>

          <label style="display:inline-flex; align-items:center; gap:5px; cursor:pointer; user-select:none;">
            <input type="checkbox" class="cb-callback" ${p.cbCallback ? 'checked' : ''} style="width:16px; height:16px; accent-color:var(--monday-green);" />
            
          </label>

          <label style="display:inline-flex; align-items:center; gap:5px; cursor:pointer; user-select:none;">
            <input type="checkbox" class="cb-provider-settings" ${p.cbProviderSettings ? 'checked' : ''} style="width:16px; height:16px; accent-color:var(--monday-green);" />
            
          </label>

          <label style="display:inline-flex; align-items:center; gap:5px; cursor:pointer; user-select:none;">
            <input type="checkbox" class="cb-sso" ${p.cbSingleSignOn ? 'checked' : ''} style="width:16px; height:16px; accent-color:var(--monday-green);" />
            
          </label>

          <label style="display:inline-flex; align-items:center; gap:5px; cursor:pointer; user-select:none;">
            <input type="checkbox" class="cb-sso" ${p.cbSingleSignOn ? 'checked' : ''} style="width:16px; height:16px; accent-color:var(--monday-green);" />
            
          </label>

          <label style="display:inline-flex; align-items:center; gap:5px; cursor:pointer; user-select:none;">
            <input type="checkbox" class="cb-sso" ${p.cbSingleSignOn ? 'checked' : ''} style="width:16px; height:16px; accent-color:var(--monday-green);" />
            
          </label>
        </div>
      `;

      li.querySelector('.inline-provider-input').addEventListener('input', (e) => {
        updateContact(p.id, { provider: e.target.value });
      });

      li.querySelector('.cb-callback').addEventListener('change', (e) => {
        updateContact(p.id, { cbCallback: e.target.checked });
      });

      li.querySelector('.cb-provider-settings').addEventListener('change', (e) => {
        updateContact(p.id, { cbProviderSettings: e.target.checked });
      });

      li.querySelector('.cb-sso').addEventListener('change', (e) => {
        updateContact(p.id, { cbSingleSignOn: e.target.checked });
      });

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

  if (exportWaBtn) {
    exportWaBtn.addEventListener('click', () => {
      PhonesHelpers.shareSummaryWhatsApp(getVisiblePhones());
    });
  }

  const addForm = document.getElementById('addPhoneForm');
  if (addForm) {
    addForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const nameEl = document.getElementById('phoneNameInput');
      const schoolEl = document.getElementById('phoneSchoolInput');
      const providerEl = document.getElementById('phoneProviderInput');
      const numEl = document.getElementById('phoneNumberInput');

      phones.push({
        id: Date.now(),
        name: nameEl.value.trim(),
        school: schoolEl ? schoolEl.value.trim() : '',
        provider: providerEl ? providerEl.value.trim() : '',
        number: numEl.value.trim(),
        cbCallback: false,
        cbProviderSettings: false,
        cbSingleSignOn: false
      });
      Storage.savePhones(phones);
      nameEl.value = '';
      if (schoolEl) schoolEl.value = '';
      if (providerEl) providerEl.value = '';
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
