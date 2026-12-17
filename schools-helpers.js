window.SchoolsHelpers = {
  formatWhatsAppUrl(phone, messageText) {
    const digits = String(phone || '').replace(/\D/g, '');
    if (!digits) return '';
    const intl = digits.startsWith('0') ? '972' + digits.slice(1) : digits;
    const encodedMsg = messageText ? '?text=' + encodeURIComponent(messageText) : '';
    return ['https://', 'wa.me/', intl, encodedMsg].join('');
  },

  buildWhatsAppMessage(school, rawTeacherName) {
    const cleanFullName = (rawTeacherName || '').split('[')[0].split('|')[0].split(',')[0].trim();
    const firstName = cleanFullName ? cleanFullName.split(' ')[0] : '';
    const greeting = firstName ? `היי ${firstName}` : 'היי';

    const impName = (school.implementer && school.implementer !== 'לא משויך') ? school.implementer : '';
    const intro = impName ? `כאן ${impName} מצוות ההטמעה` : 'פנייה מצוות ההטמעה';

    return `${greeting}, ${intro} של פרויקט 720 לגבי ${school.name} (סמל ${school.semel}). אשמח לתאם שיחה קצרה להמשך ההטמעה 😊`;
  },

    formatWazeUrl(schoolName, city, address) {
    const query = encodeURIComponent([schoolName, address, city].filter(Boolean).join(' '));
    const params = new URLSearchParams({ navigate: 'yes' });
    return 'https://waze.com' + '/ul?q=' + query + '&' + params.toString();
  }

};
