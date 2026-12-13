document.addEventListener('DOMContentLoaded', () => {
  function notify(msg) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2500);
  }

  function formatWa(phone) {
    const digits = phone.replace(/\D/g, '');
    if (!digits) return '';
    const intl = digits.startsWith('0') ? '972' + digits.slice(1) : digits;
    return `https://wa.me{intl}`;
  }

  // --- טאב טלפונים ---
  let phones = Storage.getPhones();
  const phonesListEl = document.getElementById('phonesList');

  function renderPhones() {
    phonesListEl.innerHTML = '';
    if (!phones.length) {
      phonesListEl.innerHTML = '<p style="color:#676879; font-size:0.9rem;">טרם נוספו אנשי קשר.</p>';
      return;
    }

    phones.forEach(p => {
      const li = document.createElement('li');
      li.className = 'checklist-item';
      const waUrl = formatWa(p.number);

      li.innerHTML = `
        <div class="item-details">
          <strong>${p.name}</strong>
          <span class="item-sub" dir="ltr">${p.number}</span>
        </div>
        <div class="item-actions">
          <a href="tel:${p.number}" class="mini-btn btn-call">📞 חיוג</a>
          ${waUrl ? `<a href="${waUrl}" target="_blank" class="mini-btn btn-wa">💬 וואטסאפ</a>` : ''}
          <button class="delete-task-btn" data-id="${p.id}" title="מחק">✕</button>
        </div>
      `;
      phonesListEl.appendChild(li);
    });

    phonesListEl.querySelectorAll('.delete-task-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = Number(e.target.dataset.id);
        phones = phones.filter(item => item.id !== id);
        Storage.savePhones(phones);
        renderPhones();
      });
    });
  }

  document.getElementById('addPhoneForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const nameInput = document.getElementById('phoneNameInput');
    const numInput = document.getElementById('phoneNumberInput');
    phones.push({ id: Date.now(), name: nameInput.value.trim(), number: numInput.value.trim() });
    Storage.savePhones(phones);
    nameInput.value = '';
    numInput.value = '';
    renderPhones();
    notify('איש הקשר נשמר 📞');
  });

  // --- טאב זומים ---
  let zooms = Storage.getZooms();
  const zoomsListEl = document.getElementById('zoomsList');

  function renderZooms() {
    zoomsListEl.innerHTML = '';
    if (!zooms.length) {
      zoomsListEl.innerHTML = '<p style="color:#676879; font-size:0.9rem;">טרם נוספו קישורי זום.</p>';
      return;
    }

    zooms.forEach(z => {
      const li = document.createElement('li');
      li.className = 'checklist-item';
      li.innerHTML = `
        <div class="item-details">
          <strong>${z.title}</strong>
          ${z.time ? `<span class="item-sub">🕒 ${z.time}</span>` : ''}
        </div>
        <div class="item-actions">
          <a href="${z.link}" target="_blank" class="mini-btn mini-zoom">🎥 כניסה</a>
          <button class="mini-btn mini-copy" data-link="${z.link}">📋 העתק</button>
          <button class="delete-task-btn" data-id="${z.id}" title="מחק">✕</button>
        </div>
      `;
      zoomsListEl.appendChild(li);
    });

    zoomsListEl.querySelectorAll('.mini-copy').forEach(btn => {
      btn.addEventListener('click', (e) => {
        navigator.clipboard.writeText(e.target.dataset.link);
        notify('קישור הזום הועתק! 📋');
      });
    });

    zoomsListEl.querySelectorAll('.delete-task-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = Number(e.target.dataset.id);
        zooms = zooms.filter(item => item.id !== id);
        Storage.saveZooms(zooms);
        renderZooms();
      });
    });
  }

  document.getElementById('addZoomForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const titleInput = document.getElementById('zoomTitleInput');
    const timeInput = document.getElementById('zoomTimeInput');
    const linkInput = document.getElementById('zoomLinkInput');

    let url = linkInput.value.trim();
    if (url && !url.startsWith('http')) url = 'https://' + url;

    zooms.push({
      id: Date.now(),
      title: titleInput.value.trim(),
      time: timeInput.value.trim(),
      link: url
    });
    Storage.saveZooms(zooms);
    titleInput.value = '';
    timeInput.value = '';
    linkInput.value = '';
    renderZooms();
    notify('קישור הזום נשמר 💻');
  });

  renderPhones();
  renderZooms();
});
