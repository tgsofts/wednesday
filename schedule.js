document.addEventListener('DOMContentLoaded', () => {
  const KEY = 'wednesday_schedule_v1';
  let schedule = JSON.parse(localStorage.getItem(KEY) || '[]');
  const statusEl = document.getElementById('scheduleFileStatus');
  const inputEl = document.getElementById('scheduleFileInput');

  if (statusEl && schedule.length) {
    statusEl.textContent = 'נטענו ' + schedule.length + ' מועדי זום ✅';
  }

  function normText(s) {
    return String(s || '').replace(/יום/g, '').replace(/['"״׳\s]/g, '').toLowerCase();
  }

  function normDateStr(s) {
    const m = String(s || '').match(/(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{2,4})/);
    if (!m) return '';
    const y = m[3].length === 2 ? '20' + m[3] : m[3];
    return m[1].padStart(2, '0') + '.' + m[2].padStart(2, '0') + '.' + y;
  }

  function parseFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const wb = XLSX.read(e.target.result, { type: 'array' });
          let rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' });
          for (const name of wb.SheetNames) {
            const sheet = wb.Sheets[name];
            const raw = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
            const idx = raw.findIndex(r => r.join(' ').includes('תאריך'));
            if (idx !== -1) {
              rows = XLSX.utils.sheet_to_json(sheet, { range: idx, defval: '' });
              break;
            }
          }
          if (!rows.length) return resolve([]);
          const keys = Object.keys(rows[0]);
          const dateK = ExcelParser.findKey(keys, ['תאריך', 'מועד']);
          const dayK = ExcelParser.findKey(keys, ['יום']);
          const timeK = ExcelParser.findKey(keys, ['שעות', 'שעה']);
          const appK = ExcelParser.findKey(keys, ['אפליקציה', 'תוכנה', 'ספק']);
          const roomK = ExcelParser.findKey(keys, ['חדר זום', 'חדר']);
          const zoomK = ExcelParser.findKey(keys, ['קישור זום', 'קישור', 'זום']);

          const out = rows.map(r => {
            let link = zoomK ? String(r[zoomK] || '').trim() : '';
            if (!link) return null;
            if (!link.startsWith('http')) link = 'https://' + link;
            const pd = dateK ? ExcelParser.parseExcelDate(r[dateK]) : null;
            return {
              date: pd ? pd.formatted : '',
              day: dayK ? String(r[dayK] || '').trim() : '',
              time: timeK ? String(r[timeK] || '').trim() : '',
              app: appK ? String(r[appK] || '').trim() : '',
              room: roomK ? String(r[roomK] || '').trim() : '',
              link
            };
          }).filter(Boolean);
          resolve(out);
        } catch (err) { reject(err); }
      };
      reader.readAsArrayBuffer(file);
    });
  }
  function findZooms(tr) {
    if (!tr || !schedule.length) return [];
    const blob = (tr.date || '') + ' ' + (tr.contactName || '');
    const dates = blob.match(/\d{1,2}[.\/-]\d{1,2}[.\/-]\d{2,4}/g) || [];
    if (!dates.length) return [];

    const nDates = dates.map(normDateStr);
    const nBlob = normText(blob);
    const times = blob.match(/\d{1,2}:\d{2}/g) || [];
    const seen = new Set();

    return schedule.filter(item => {
      const idate = normDateStr(item.date);
      if (!idate || !nDates.includes(idate)) return false;

      if (item.day) {
        const nday = normText(item.day);
        if (nday && blob.includes('יום') && !nBlob.includes(nday)) return false;
      }

      if (times.length && item.time) {
        const itimes = item.time.match(/\d{1,2}:\d{2}/g) || [];
        if (itimes.length && !times.some(t => itimes.includes(t))) return false;
      }

      if (item.app && blob.includes('(')) {
        const napp = normText(item.app);
        if (napp && !nBlob.includes(napp)) return false;
      }

      const key = item.link + '|' + item.app + '|' + item.time;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  function injectZooms() {
    const listEl = document.getElementById('schoolsList');
    if (!listEl || !schedule.length) return;
    const trainings = Storage.getTrainings();

    listEl.querySelectorAll('.school-card').forEach(card => {
      if (card.querySelector('.auto-zoom-box')) return;
      const badge = card.querySelector('.semel-badge');
      if (!badge) return;
      const semel = badge.textContent.replace(/\D/g, '');
      const matches = findZooms(trainings[semel]);
      if (!matches.length) return;

      const box = document.createElement('div');
      box.className = 'auto-zoom-box';
      box.style.cssText = 'background:#f4f9ff;border:1px solid #d4e8ff;border-radius:8px;padding:8px;margin-top:6px;display:flex;flex-direction:column;gap:6px;';

      const title = document.createElement('div');
      title.style.cssText = 'font-size:0.8rem;font-weight:700;color:#0073ea;';
      title.textContent = '🎥 קישורי זום תואמים (' + matches.length + '):';
      box.appendChild(title);

      matches.forEach(z => {
        const row = document.createElement('div');
        row.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:6px;background:#fff;padding:5px 8px;border-radius:6px;border:1px solid #e1ecfa;';

        const info = document.createElement('span');
        info.style.cssText = 'font-size:0.8rem;font-weight:600;';
        info.textContent = [z.app, z.time, z.room ? 'חדר: ' + z.room : ''].filter(Boolean).join(' • ') || z.date;

        const actions = document.createElement('div');
        actions.style.cssText = 'display:flex;gap:4px;flex-shrink:0;';

        const joinBtn = document.createElement('a');
        joinBtn.href = z.link;
        joinBtn.target = '_blank';
        joinBtn.className = 'mini-btn mini-zoom';
        joinBtn.textContent = 'כניסה';

        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'mini-btn mini-copy';
        copyBtn.textContent = '📋 העתק';
        copyBtn.onclick = () => {
          navigator.clipboard.writeText(z.link);
          window.showToast('קישור הזום הועתק! 📋');
        };

        actions.append(joinBtn, copyBtn);
        row.append(info, actions);
        box.appendChild(row);
      });

      const meta = card.querySelector('.school-meta');
      if (meta) meta.appendChild(box);
    });
  }

  if (inputEl) {
    inputEl.addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      schedule = await parseFile(file);
      localStorage.setItem(KEY, JSON.stringify(schedule));
      if (statusEl) statusEl.textContent = 'נטענו ' + schedule.length + ' מועדי זום ✅';
      window.showToast('נטענו ' + schedule.length + ' קישורי זום! 🎥');
      injectZooms();
    });
  }

  const listEl = document.getElementById('schoolsList');
  if (listEl) {
    new MutationObserver(injectZooms).observe(listEl, { childList: true });
    injectZooms();
  }
});
