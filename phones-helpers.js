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

   

    formatWaUrl(phone) {
    const digits = String(phone || '').replace(/\D/g, '');
    if (!digits) return '';
    const intl = digits.startsWith('0') ? '972' + digits.slice(1) : digits;
    return `whatsapp://send?phone=${intl}`;
  },

  async openWhatsApp(phone, contactName, rawBody) {
    const url = this.formatWaUrl(phone);
    if (!url) return;

    const fullMsg = this.buildMessage(contactName, rawBody);
    if (fullMsg && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(fullMsg);
        if (window.showToast) window.showToast('ההודעה הועתקה! לחץ Ctrl+V בוואטסאפ 📋');
      } catch (e) {}
    }

    window.location.href = url;
  },


  filterAndSort(phones, query, sortBy) {
    const q = (query || '').trim().toLowerCase();
    const qDigits = q.replace(/\D/g, '');

    let list = q
      ? phones.filter((p) => {
          const textMatch =
            (p.name || '').toLowerCase().includes(q) ||
            (p.school || '').toLowerCase().includes(q) ||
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
