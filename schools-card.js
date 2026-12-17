window.createSchoolCard = function(s, meta) {
  const phone = meta.phone !== undefined ? meta.phone : (s.excelPhone || '');
  const teacherName = s.excelTeacher || '';
  const phoneOwner = s.excelPhoneOwner || (teacherName && s.excelPhone ? teacherName : '');
  const isDone = Boolean(meta.done);

  const card = document.createElement('div');
  card.className = `school-card ${isDone ? 'done' : ''}`;

  const waMsg = window.SchoolsHelpers.buildWhatsAppMessage(s, teacherName);
  const waUrl = window.SchoolsHelpers.formatWhatsAppUrl(phone, waMsg);
  const wazeUrl = window.SchoolsHelpers.formatWazeUrl(s.name, s.city, s.address);
  const fullLocation = [s.city, s.address].filter(Boolean).join(' • ');

  card.innerHTML = `
    <div class="card-top">
      <div class="school-title">${s.name}</div>
      <span class="semel-badge">סמל: ${s.semel}</span>
    </div>
    <div class="school-meta">
      <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
        <span>📍 ${fullLocation || 'ללא כתובת'}</span>
        <a href="${wazeUrl}" target="_blank" rel="noopener" class="mini-btn mini-zoom">🚗 ניווט</a>
      </div>
      ${s.district ? `<span>🗺️ מחוז: <strong>${s.district}</strong></span>` : ''}
      ${s.sector ? `<span>🏷️ מגזר: <strong>${s.sector}</strong></span>` : ''}
      ${s.supervision ? `<span>🏛️ סוג פיקוח: <strong>${s.supervision}</strong></span>` : ''}
      ${s.totalStudents ? `<span>👥 סה״כ תלמידים: <strong>${s.totalStudents}</strong></span>` : ''}
      <span>📦 ספק: <strong>${s.provider || 'לא צוין'}</strong></span>
      <span>🧩 האם ב-720 מלא: <strong>${s.full720 || 'לא צוין'}</strong></span>
      <span>👤 מטמיע: <strong>${s.implementer}</strong></span>
      ${teacherName ? `<span>🧑‍🏫 מורה / איש קשר: <strong>${teacherName}</strong></span>` : ''}
      ${phoneOwner ? `<span>🪪 תפקיד / בעל הטלפון: <strong>${phoneOwner}</strong></span>` : ''}
      ${s.excelEmail ? `<span>✉️ מייל: <a href="mailto:${s.excelEmail}" style="color:var(--primary); text-decoration:none;">${s.excelEmail}</a></span>` : ''}
    </div>
    <div class="phone-row">
      <input type="tel" class="phone-input" placeholder="הזן טלפון..." value="${phone}" data-semel="${s.semel}" />
    </div>
    <div class="action-buttons" style="flex-wrap:wrap;">
      ${phone ? `<a href="tel:${phone}" class="action-btn btn-call">📞 חיוג</a>` : ''}
      ${waUrl ? `<a href="${waUrl}" target="_blank" rel="noopener" class="action-btn btn-wa">💬 וואטסאפ</a>` : ''}
      <button type="button" class="action-btn btn-schedule" style="background:#f3e8ff; color:#6b21a8;" data-semel="${s.semel}">
        + הוסף לסידור
      </button>
      <button type="button" class="action-btn btn-status ${isDone ? 'completed' : ''}" data-semel="${s.semel}">
        ${isDone ? '✔ טופל' : 'סמן כטופל'}
      </button>
    </div>
  `;

  return card;
};
