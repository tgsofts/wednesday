document.addEventListener('DOMContentLoaded', () => {
  const exportBtn = document.getElementById('exportBackupBtn');
  const importInput = document.getElementById('importBackupInput');

  if (exportBtn) {
    exportBtn.addEventListener('click', () => {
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
      if (window.showToast) window.showToast('קובץ הגיבוי הורד למכשיר 💾');
    });
  }

  if (importInput) {
    importInput.addEventListener('change', (e) => {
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

          if (window.showToast) window.showToast('הנתונים שוחזרו בהצלחה! מרענן... ✅');
          setTimeout(() => location.reload(), 900);
        } catch (err) {
          if (window.showToast) window.showToast('שגיאה בקריאת קובץ הגיבוי ❌');
        }
      };
      reader.readAsText(file);
    });
  }
});
