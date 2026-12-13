const ExcelParser = {
  normalizeSemel(val) {
    if (val === undefined || val === null) return '';
    return String(val).trim().replace(/^0+/, '');
  },

  findKey(rowKeys, candidates) {
    for (const cand of candidates) {
      const found = rowKeys.find(k => k.trim().toLowerCase().includes(cand.toLowerCase()));
      if (found) return found;
    }
    return null;
  },

  parseExcelDate(val) {
    if (val === undefined || val === null || val === '') return null;

    if (typeof val === 'number' && val > 20000) {
      const dateObj = new Date(Math.round((val - 25569) * 86400 * 1000));
      const d = String(dateObj.getUTCDate()).padStart(2, '0');
      const m = String(dateObj.getUTCMonth() + 1).padStart(2, '0');
      const y = dateObj.getUTCFullYear();
      return { dateObj, formatted: `${d}.${m}.${y}` };
    }

    const str = String(val).trim();
    if (!str || str === '-' || str.includes('טרם')) return null;

    const match = str.match(/(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{2,4})/);
    if (match) {
      const day = parseInt(match[1], 10);
      const month = parseInt(match[2], 10) - 1;
      let year = parseInt(match[3], 10);
      if (year < 100) year += 2000;
      const dateObj = new Date(Date.UTC(year, month, day));
      return { dateObj, formatted: str };
    }

    return { dateObj: null, formatted: str };
  },

  workbookToCleanJson(wb) {
    for (const sheetName of wb.SheetNames) {
      const sheet = wb.Sheets[sheetName];
      const rawRows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

      for (let i = 0; i < rawRows.length; i++) {
        const rowStr = rawRows[i].join(' ');
        if (rowStr.includes('סמל') || rowStr.toLowerCase().includes('semel')) {
          return XLSX.utils.sheet_to_json(sheet, { range: i, defval: '' });
        }
      }
    }
    return XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' });
  },

  parseSchoolsFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const wb = XLSX.read(e.target.result, { type: 'array' });
          const rows = this.workbookToCleanJson(wb);
          if (!rows.length) return resolve([]);

          const keys = Object.keys(rows[0]);
          const semelKey = this.findKey(keys, ['semel_mosad', 'סמל מוסד', 'סמל_מוסד', 'סמל']);
          const nameKey = this.findKey(keys, ['שם בית הספר', 'בית ספר', 'שם מוסד', 'שם_מוסד']);
          const cityKey = this.findKey(keys, ['column 1', 'יישוב', 'רשות', 'rashut_chinuch_teur']);
          const addressKey = this.findKey(keys, ['כתובת', 'רחוב', 'address', 'ktovet']);
          const impKey = this.findKey(keys, ['מטמיע', 'צוות', 'מדריך', 'אחראי', 'נציג']);
          const teacherKey = this.findKey(keys, ['שם המורה', 'מורה', 'איש קשר', 'רכז', 'מנהל', 'שם מלא']);
          const phoneKey = this.findKey(keys, ['טלפון', 'נייד', 'phone']);
          const phoneOwnerKey = this.findKey(keys, ['של מי', 'תפקיד', 'בעל הטלפון', 'סוג טלפון']);

          const parsed = rows
            .map(r => {
              const semel = this.normalizeSemel(r[semelKey]);
              if (!semel) return null;
              const phoneVal = phoneKey ? String(r[phoneKey] || '').trim() : '';
              return {
                semel,
                name: String(r[nameKey] || 'ללא שם').trim(),
                city: cityKey ? String(r[cityKey] || '').trim() : '',
                address: addressKey ? String(r[addressKey] || '').trim() : '',
                implementer: impKey ? String(r[impKey] || 'לא משויך').trim() : 'לא משויך',
                excelTeacher: teacherKey ? String(r[teacherKey] || '').trim() : '',
                excelPhone: phoneVal,
                excelPhoneOwner: phoneOwnerKey ? String(r[phoneOwnerKey] || '').trim() : (phoneVal ? 'מהאקסל' : '')
              };
            })
            .filter(Boolean);

          resolve(parsed);
        } catch (err) {
          reject(err);
        }
      };
      reader.readAsArrayBuffer(file);
    });
  },

  parseTrainingsFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const wb = XLSX.read(e.target.result, { type: 'array' });
          const rows = this.workbookToCleanJson(wb);
          const trainingsMap = {};

          const endOfToday = new Date();
          endOfToday.setHours(23, 59, 59, 999);

          if (rows.length) {
            const keys = Object.keys(rows[0]);
            const semelKey = this.findKey(keys, ['סמל מוסד', 'semel', 'סמל']);
            const contactKey = this.findKey(keys, ['שם המורה', 'שם מלא', 'איש קשר', 'מדריך']);
            const dateKey = this.findKey(keys, ['תאריך הדרכה', 'תאריך', 'מועד']);
            const dayKey = this.findKey(keys, ['יום']);
            const timeKey = this.findKey(keys, ['שעה']);
            const providerKey = this.findKey(keys, ['ספק']);
            const attendedKey = this.findKey(keys, ['נכח/ה בהדרכה', 'נכח', 'נוכחות']);

            rows.forEach(r => {
              const semel = this.normalizeSemel(r[semelKey]);
              if (!semel) return;

              if (attendedKey) {
                const attVal = String(r[attendedKey] || '').trim().toLowerCase();
                if (attVal === 'לא' || attVal.startsWith('לא ') || attVal === 'no' || attVal === 'false' || attVal === '0' || attVal.includes('בוטל')) {
                  return;
                }
              }

              const parsedDate = dateKey ? this.parseExcelDate(r[dateKey]) : null;
              if (dateKey && !parsedDate) return;
              if (parsedDate && parsedDate.dateObj && parsedDate.dateObj > endOfToday) {
                return;
              }

              const teacher = contactKey ? String(r[contactKey] || '').trim() : '';
              const dayPart = dayKey ? String(r[dayKey] || '').trim() : '';
              const timePart = timeKey ? String(r[timeKey] || '').trim() : '';
              const providerPart = providerKey ? String(r[providerKey] || '').trim() : '';

              const fullDetails = [
                parsedDate ? parsedDate.formatted : '',
                dayPart ? `יום ${dayPart}` : '',
                timePart,
                providerPart ? `(${providerPart})` : ''
              ].filter(Boolean).join(' ');

              if (!trainingsMap[semel]) {
                trainingsMap[semel] = {
                  trained: true,
                  contactName: teacher,
                  date: fullDetails
                };
              } else {
                if (teacher && !trainingsMap[semel].contactName.includes(teacher)) {
                  trainingsMap[semel].contactName += `, ${teacher}`;
                }
              }
            });
          }

          resolve(trainingsMap);
        } catch (err) {
          reject(err);
        }
      };
      reader.readAsArrayBuffer(file);
    });
  }
};
