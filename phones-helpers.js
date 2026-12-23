window.PhonesHelpers = {
  MSG_KEY: 'wednesday_phones_custom_msg',

  initCustomMessage(inputEl) {
    if (!inputEl) return;
    inputEl.value = localStorage.getItem(this.MSG_KEY) || '';
    inputEl.addEventListener('input', () => {
      localStorage.setItem(this.MSG_KEY, inputEl.value);
    });
  },

  buildMessage(contactName, rawBody) {
    const body = (rawBody || '').trim();
    if (!body) return '';
    const name = (contactName || '').trim();
    const greeting = name ? `שלום ${name},` : 'שלום,';
    return `${greeting}\n${body}`;
  },

  async copyMessage(contactName, rawBody) {
    const text = this.buildMessage(contactName, rawBody);
    if (!text) return false;
    try {
      await navigator.clipboard.writeText(text);
      if (window.showToast) window.showToast('ההודעה הועתקה! הדבק בוואטסאפ (Ctrl+V) \u{1F4CB}');
      return true;
    } catch (e) {
      if (window.showToast) window.showToast('לא ניתן להעתיק אוטומטית');
      return false;
    }
  },

  openWhatsApp(phone) {
    const digits = String(phone || '').replace(/\D/g, '');
    if (!digits) return;
    const intl = digits.startsWith('0') ? '972' + digits.slice(1) : digits;
    window.location.href = 'whatsapp://send?phone=' + intl;
  },

  buildSummaryMessage(phones) {
    const today = new Date().toLocaleDateString('he-IL');
    const icClipboard = '\u{1F4CB}';
    const icPerson = '\u{1F464}';
    const icSchool = '\u{1F3EB}';
    const icPhone = '\u{1F4DE}';
    const icBox = '\u{1F4E6}';
    const icCheck = '\u2705';
    const icEmpty = '\u2B1C';

    const header = `${icClipboard} *סיכום ספר טלפונים ומעקב - ${today}* (${phones.length} רשומות)\n\n`;

    const blocks = phones.map((p, idx) => {
      const lines = [`${icPerson} *${idx + 1}. ${p.name || 'ללא שם'}*`];
      if (p.school) lines.push(`${icSchool} בית ספר: ${p.school}`);
      if (p.number) lines.push(`${icPhone} טלפון: ${p.number}`);
      if (p.provider) lines.push(`${icBox} ספק: ${p.provider}`);

      const cbCallback = p.cbCallback ? icCheck : icEmpty;
      const cbProviderSettings = p.cbProviderSettings ? icCheck : icEmpty;
      const cbSingleSignOn = p.cbSingleSignOn ? icCheck : icEmpty;

      lines.push(`${cbCallback} מתקשרים חזרה  |  ${cbProviderSettings} הגדרות ספק  |  ${cbSingleSignOn} התחברות אחידה`);
      return lines.join('\n');
    });

    return header + blocks.join('\n\n──────────────\n\n');
  },

  shareSummaryWhatsApp(phones) {
    if (!phones || !phones.length) {
      if (window.showToast) window.showToast('אין נתונים לסיכום ברשימה');
      return;
    }
    const text = this.buildSummaryMessage(phones);
    const params = new URLSearchParams({ text });
    const url = ['https://', 'wa.me/', '?', params.toString()].join('');
    window.open(url, '_blank', 'noopener');
  },

  filterAndSort(phones, query, sortBy) {
    const q = (query || '').trim().toLowerCase();
    const qDigits = q.replace(/\D/g, '');

    let list = q
      ? phones.filter((p) => {
          const textMatch =
            (p.name || '').toLowerCase().includes(q) ||
            (p.school || '').toLowerCase().includes(q) ||
            (p.provider || '').toLowerCase().includes(q) ||
            String(p.number || '').toLowerCase().includes(q);
          const digitMatch = qDigits && String(p.number || '').replace(/\D/g, '').includes(qDigits);
          return textMatch || digitMatch;
        })
      : [...phones];

    if (sortBy === 'school') {
      list.sort((a, b) => {
        const sA = (a.school || '').trim();
        const sB = (b.school || '').trim();
        if (!sA && !sB) return (a.name || '').localeCompare(b.name || '', 'he');
        if (!sA) return 1;
        if (!sB) return -1;
        const cmp = sA.localeCompare(sB, 'he');
        return cmp !== 0 ? cmp : (a.name || '').localeCompare(b.name || '', 'he');
      });
    } else if (sortBy === 'name') {
      list.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'he'));
    }

    return list;
  }
};
