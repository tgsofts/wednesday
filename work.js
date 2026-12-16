document.addEventListener('DOMContentLoaded', () => {
  let items = Storage.getWorkplan();
  let onlyToday = false;

  const form = document.getElementById('addWorkForm');
  const schoolInput = document.getElementById('workSchoolInput');
  const locationInput = document.getElementById('workLocationInput');
  const dateInput = document.getElementById('workDateInput');
  const startInput = document.getElementById('workStartInput');
  const endInput = document.getElementById('workEndInput');
  const statusInput = document.getElementById('workStatusInput');
  const notesInput = document.getElementById('workNotesInput');
  const datalist = document.getElementById('schoolsDatalist');
  const listEl = document.getElementById('workList');
  const todayOnlyBtn = document.getElementById('workTodayOnlyBtn');

  if (!form || !listEl) return;

  const STATUS_OPTIONS = ['מתוכנן', 'בדרך / בביצוע', 'בוצע', 'נדחה'];

  function getLocalTodayIso() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  dateInput.value = getLocalTodayIso();

  function save() {
    Storage.saveWorkplan(items);
  }

  function formatDisplayDate(iso) {
    const parts = String(iso || '').split('-');
    if (parts.length !== 3) return iso || '';
    return parts[2] + '.' + parts[1] + '.' + parts[0];
  }

  function buildWazeLink(school, location) {
    const q = encodeURIComponent([school, location].filter(Boolean).join(' '));
    return 'https://waze.com' + '/ul?q=' + q + '&navigate=yes';
  }

  function populateSchoolsDatalist() {
    if (!datalist) return;
    const schools = Storage.getSchools();
    datalist.innerHTML = '';
    schools.forEach((s) => {
      const opt = document.createElement('option');
      opt.value = s.name;
      datalist.appendChild(opt);
    });
  }

  schoolInput.addEventListener('change', () => {
    const val = schoolInput.value.trim();
    if (!val || locationInput.value.trim()) return;
    const match = Storage.getSchools().find((s) => s.name === val);
    if (match) {
      locationInput.value = [match.city, match.address].filter(Boolean).join(', ');
    }
  });

  if (todayOnlyBtn) {
    todayOnlyBtn.addEventListener('click', () => {
      onlyToday = !onlyToday;
      todayOnlyBtn.classList.toggle('active', onlyToday);
      render();
    });
  }

  function render() {
    populateSchoolsDatalist();
    listEl.innerHTML = '';

    const todayStr = getLocalTodayIso();
    const visible = onlyToday ? items.filter((x) => x.date === todayStr) : items;

    if (!visible.length) {
      listEl.innerHTML = onlyToday
        ? '<p style="color:#676879; font-size:0.9rem;">אין ביקורים מתוכננים להיום.</p>'
        : '<p style="color:#676879; font-size:0.9rem;">טרם נוספו ביקורים לסידור העבודה.</p>';
      return;
    }

    const sorted = visible.slice().sort((a, b) => {
      const dCmp = (a.date || '').localeCompare(b.date || '');
      if (dCmp !== 0) return dCmp;
      return (a.hours || '').localeCompare(b.hours || '');
    });

    sorted.forEach((item) => {
      const li = document.createElement('li');
      li.className = 'checklist-item' + (item.status === 'בוצע' ? ' checked' : '');
      li.style.alignItems = 'flex-start';

      const details = document.createElement('div');
      details.className = 'item-details';
      details.style.flex = '1';

      const title = document.createElement('strong');
      title.textContent = item.school;
      details.appendChild(title);

      const metaLine = document.createElement('div');
      metaLine.className = 'item-sub';
      const metaParts = [];
      if (item.date) metaParts.push(`📅 ${formatDisplayDate(item.date)}`);
      if (item.hours) metaParts.push(`🕒 <span dir="ltr">${item.hours}</span>`);
      if (item.location) metaParts.push(`📍 ${item.location}`);
      metaLine.innerHTML = metaParts.join(' • ');
      details.appendChild(metaLine);

      if (item.notes) {
        const notesLine = document.createElement('div');
        notesLine.className = 'item-sub';
        notesLine.textContent = '📝 ' + item.notes;
        details.appendChild(notesLine);
      }

      const actions = document.createElement('div');
      actions.className = 'item-actions';

      const statusSel = document.createElement('select');
      statusSel.style.cssText = 'padding:5px 8px; border:1px solid var(--border-color); border-radius:6px; font-size:0.8rem; background:#fff;';
      STATUS_OPTIONS.forEach((st) => {
        const opt = document.createElement('option');
        opt.value = st;
        opt.textContent = st;
        if (st === item.status) opt.selected = true;
        statusSel.appendChild(opt);
      });
      statusSel.addEventListener('change', () => {
        items = items.map((x) => (x.id === item.id ? { ...x, status: statusSel.value } : x));
        save();
        render();
      });

      const navLink = document.createElement('a');
      navLink.href = buildWazeLink(item.school, item.location);
      navLink.target = '_blank';
      navLink.className = 'mini-btn mini-zoom';
      navLink.textContent = '🚗 ניווט';

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'delete-task-btn';
      delBtn.textContent = '✕';
      delBtn.title = 'מחק';
      delBtn.addEventListener('click', () => {
        items = items.filter((x) => x.id !== item.id);
        save();
        render();
      });

      actions.append(statusSel, navLink, delBtn);
      li.append(details, actions);
      listEl.appendChild(li);
    });
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const school = schoolInput.value.trim();
    if (!school) return;

    const startVal = startInput ? startInput.value : '';
    const endVal = endInput ? endInput.value : '';
    const hours = startVal && endVal ? `${startVal}-${endVal}` : (startVal || endVal);

    items.push({
      id: Date.now(),
      school,
      location: locationInput.value.trim(),
      date: dateInput.value,
      hours,
      status: statusInput.value,
      notes: notesInput.value.trim()
    });

    save();
    schoolInput.value = '';
    locationInput.value = '';
    if (startInput) startInput.value = '09:00';
    if (endInput) endInput.value = '11:30';
    statusInput.value = 'מתוכנן';
    notesInput.value = '';
    render();
    if (window.showToast) window.showToast('נוסף לסידור העבודה 🗓️');
  });

  window.prefillWorkPlan = function ({ school = '', location = '' } = {}) {
    const tabBtn = document.querySelector('.tab-btn[data-tab="workTab"]');
    if (tabBtn) tabBtn.click();

    populateSchoolsDatalist();
    schoolInput.value = school;
    locationInput.value = location;
    if (!dateInput.value) {
      dateInput.value = getLocalTodayIso();
    }
    if (startInput) startInput.focus();
    if (window.showToast) {
      window.showToast('פרטי בית הספר הועברו לסידור העבודה 🗓️');
    }
  };

  render();
});
