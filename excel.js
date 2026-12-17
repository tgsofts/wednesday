const ExcelParser = {
  normalizeSemel(val) {
    if (val === undefined || val === null) return '';
    return String(val).trim().replace(/^0+/, '');
  },

  formatPhone(val) {
    if (val === undefined || val === null) return '';
    const digits = String(val).replace(/\D/g, '');
    if (!digits) return '';
    if (digits.length === 9 && digits.startsWith('5')) {
      return '0' + digits;
    }
    return String(val).trim();
  },

  findKey(rowKeys, candidates) {
    for (const cand of candidates) {
      const found = rowKeys.find(k => k.trim().toLowerCase().includes(cand.toLowerCase()));
      if (found) return found;
    }
    return null;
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
          if (!semelKey) {
            throw new Error('לא נמצאה עמודת Semel_mosad בקובץ');
          }

          const nameKey = this.findKey(keys, ['שם בית הספר', 'בית ספר', 'שם מוסד', 'שם_מוסד']);
          const cityKey = this.findKey(keys, ['rashut_chinuch_teur', 'יישוב', 'רשות', 'עמודה 1', 'column 1']);
          const addressKey = this.findKey(keys, ['כתובת', 'רחוב', 'address', 'ktovet']);
          const districtKey = this.findKey(keys, ['מחוז', 'machoz', 'district']);
          const sectorKey = this.findKey(keys, ['migzar.teur', 'migzar', 'מגזר']);
          const supervisionKey = this.findKey(keys, ['סוג פיקוח', 'פיקוח', 'pikuach']);
          const totalStudentsKey = this.findKey(keys, ['sach_talmidim', 'סה"כ תלמידים', 'סה״כ תלמידים']);
          const full720Key = this.findKey(keys, ['האם ב 720 מלא', '720 מלא', 'ב 720 מלא', 'ב-720 מלא']);

          const impKey = this.findKey(keys, ['מטמיעי אנגלית', 'מטמיע', 'צוות', 'מדריך', 'אחראי', 'נציג']);
          const providerKey = this.findKey(keys, ['שם הספק', 'ספק', 'provider', 'sapak']);

          const movilFirstKey = this.findKey(keys, ['movil_shem_prati', 'movil_first', 'שם פרטי']);
          const movilLastKey = this.findKey(keys, ['movil_shem_mishpacha', 'movil_last', 'שם משפחה']);
          const teacherKey = this.findKey(keys, ['movil_name', 'movil_full', 'שם המורה', 'איש קשר', 'שם מלא']);
          const phoneKey = this.findKey(keys, ['movil_phone_number', 'movil_phone', 'טלפון', 'נייד', 'phone']);
          const phoneOwnerKey = this.findKey(keys, ['movil_tafkid.teur', 'movil_tafkid', 'של מי', 'תפקיד', 'בעל הטלפון']);
          const emailKey = this.findKey(keys, ['movil_doar_elektrony', 'doar_elektrony', 'email', 'mail', 'מייל', 'דוא']);

          const clean = (key, row) => (key && row[key] !== undefined && row[key] !== null ? String(row[key]).trim() : '');

          const parsed = rows
            .map(r => {
              const semel = this.normalizeSemel(r[semelKey]);
              if (!semel) return null;

              const phoneVal = phoneKey ? this.formatPhone(r[phoneKey]) : '';
              const combinedMovilName = [clean(movilFirstKey, r), clean(movilLastKey, r)]
                .filter(Boolean)
                .join(' ');

              const finalTeacher = combinedMovilName || clean(teacherKey, r);

              return {
                semel,
                name: clean(nameKey, r) || 'ללא שם',
                city: clean(cityKey, r),
                address: clean(addressKey, r),
                district: clean(districtKey, r),
                sector: clean(sectorKey, r),
                supervision: clean(supervisionKey, r),
                totalStudents: clean(totalStudentsKey, r),
                full720: clean(full720Key, r),
                implementer: clean(impKey, r) || 'לא משויך',
                provider: clean(providerKey, r),
                excelTeacher: finalTeacher,
                excelPhone: phoneVal,
                excelPhoneOwner: clean(phoneOwnerKey, r),
                excelEmail: clean(emailKey, r)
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
  }
};
