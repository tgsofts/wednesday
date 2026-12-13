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

  sheetToCleanJson(sheet) {
    const rawRows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
    let headerRowIndex = 0;

    for (let i = 0; i < Math.min(rawRows.length, 15); i++) {
      const rowStr = rawRows[i].join(' ');
      if (rowStr.includes('סמל') || rowStr.toLowerCase().includes('semel')) {
        headerRowIndex = i;
        break;
      }
    }

    return XLSX.utils.sheet_to_json(sheet, { range: headerRowIndex, defval: '' });
  },

  parseSchoolsFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const wb = XLSX.read(e.target.result, { type: 'array' });
          const sheet = wb.Sheets[wb.SheetNames[0]];
          const rows = this.sheetToCleanJson(sheet);
          if (!rows.length) return resolve([]);

          const keys = Object.keys(rows[0]);
          const semelKey = this.findKey(keys, ['semel_mosad', 'סמל מוסד', 'סמל_מוסד', 'סמל']);
          const nameKey = this.findKey(keys, ['שם בית הספר', 'בית ספר', 'שם מוסד', 'שם_מוסד']);
          const cityKey = this.findKey(keys, ['column 1', 'יישוב', 'רשות', 'rashut_chinuch_teur']);
          const impKey = this.findKey(keys, ['מטמיע', 'צוות', 'מדריך', 'אחראי', 'נציג']);
          const phoneKey = this.findKey(keys, ['טלפון', 'נייד', 'phone']);

          const parsed = rows
            .map(r => {
              const semel = this.normalizeSemel(r[semelKey]);
              if (!semel) return null;
              return {
                semel,
                name: String(r[nameKey] || 'ללא שם').trim(),
                city: cityKey ? String(r[cityKey] || '').trim() : '',
                implementer: impKey ? String(r[impKey] || 'לא משויך').trim() : 'לא משויך',
                excelPhone: phoneKey ? String(r[phoneKey] || '').trim() : ''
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
          const sheet = wb.Sheets[wb.SheetNames[0]];
          const rows = this.sheetToCleanJson(sheet);
          const trainingsMap = {};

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

              // 1. בדיקת נוכחות גמישה
              if (attendedKey) {
                const attVal = String(r[attendedKey] || '').trim().toLowerCase();
                if (!attVal || attVal === 'לא' || attVal.startsWith('לא ') || attVal === 'no' || attVal === 'false' || attVal === '0' || attVal === '-' || attVal.includes('בוטל')) {
                  return;
                }
              }

              // 2. בדיקה שתאריך ההדרכה אכן מלא ולא ריק
              const datePart = dateKey ? String(r[dateKey] || '').trim() : '';
              if (dateKey && (!datePart || datePart === '-' || datePart.includes('טרם'))) {
                return;
              }

              const teacher = contactKey ? String(r[contactKey] || '').trim() : '';
              const dayPart = dayKey ? String(r[dayKey] || '').trim() : '';
              const timePart = timeKey ? String(r[timeKey] || '').trim() : '';
              const providerPart = providerKey ? String(r[providerKey] || '').trim() : '';

              const fullDetails = [
                datePart,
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
