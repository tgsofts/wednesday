const Storage = {
  KEYS: {
    SCHOOLS: 'wednesday_schools_v1',
    USER_DATA: 'wednesday_userdata_v1',
    CHECKLIST: 'wednesday_checklist_v1',
    SELECTED_IMP: 'wednesday_selected_imp_v1',
    PHONES: 'wednesday_phones_v1',
    WORKPLAN: 'wednesday_workplan_v1',
    LINKS: 'wednesday_links_v1'
  },

  saveSchools(data) {
    localStorage.setItem(this.KEYS.SCHOOLS, JSON.stringify(data));
  },

  getSchools() {
    return JSON.parse(localStorage.getItem(this.KEYS.SCHOOLS) || '[]');
  },

  getUserSchoolData() {
    return JSON.parse(localStorage.getItem(this.KEYS.USER_DATA) || '{}');
  },

  updateSchoolMeta(semel, patch) {
    const all = this.getUserSchoolData();
    all[semel] = { ...(all[semel] || {}), ...patch };
    localStorage.setItem(this.KEYS.USER_DATA, JSON.stringify(all));
  },

  saveSelectedImplementer(name) {
    localStorage.setItem(this.KEYS.SELECTED_IMP, name);
  },

  getSelectedImplementer() {
    return localStorage.getItem(this.KEYS.SELECTED_IMP) || 'ALL';
  },

  getChecklist() {
    const saved = localStorage.getItem(this.KEYS.CHECKLIST);
    if (saved) return JSON.parse(saved);
    return [
      { id: 1, text: 'עדכון אקסל סטטוס הטמעות יומי', checked: false },
      { id: 2, text: 'בדיקת בתי ספר להמשך הטמעה', checked: false }
    ];
  },

  saveChecklist(list) {
    localStorage.setItem(this.KEYS.CHECKLIST, JSON.stringify(list));
  },

  getPhones() {
    return JSON.parse(localStorage.getItem(this.KEYS.PHONES) || '[]');
  },

  savePhones(list) {
    localStorage.setItem(this.KEYS.PHONES, JSON.stringify(list));
  },

  getWorkplan() {
    return JSON.parse(localStorage.getItem(this.KEYS.WORKPLAN) || '[]');
  },

  saveWorkplan(list) {
    localStorage.setItem(this.KEYS.WORKPLAN, JSON.stringify(list));
  },

  getLinks() {
    return JSON.parse(localStorage.getItem(this.KEYS.LINKS) || '[]');
  },

  saveLinks(list) {
    localStorage.setItem(this.KEYS.LINKS, JSON.stringify(list));
  }
};
