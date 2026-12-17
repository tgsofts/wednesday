window.renderWorkEditItem = function (li, item, ctx) {
  li.style.flexDirection = 'column';
  li.style.alignItems = 'stretch';

  const editGrid = document.createElement('div');
  editGrid.className = 'multi-input-form';
  editGrid.style.marginBottom = '6px';

  const editSchool = document.createElement('input');
  editSchool.type = 'text';
  editSchool.setAttribute('list', 'schoolsDatalist');
  editSchool.placeholder = 'שם בית ספר...';
  editSchool.value = item.school || '';

  const editLocation = document.createElement('input');
  editLocation.type = 'text';
  editLocation.placeholder = 'מיקום / יישוב וכתובת...';
  editLocation.value = item.location || '';

  editSchool.addEventListener('change', () => {
    const val = editSchool.value.trim();
    if (!val || editLocation.value.trim()) return;
    const match = Storage.getSchools().find((s) => s.name === val);
    if (match) {
      editLocation.value = [match.city, match.address].filter(Boolean).join(', ');
    }
  });

  const editDate = document.createElement('input');
  editDate.type = 'date';
  editDate.value = item.date || ctx.getLocalTodayIso();

  const { start, end } = ctx.splitHours(item.hours);
  const editStart = document.createElement('input');
  editStart.type = 'time';
  editStart.value = start;

  const editEnd = document.createElement('input');
  editEnd.type = 'time';
  editEnd.value = end;

  const editStatus = document.createElement('select');
  ctx.STATUS_OPTIONS.forEach((st) => {
    const opt = document.createElement('option');
    opt.value = st;
    opt.textContent = st;
    if (st === item.status) opt.selected = true;
    editStatus.appendChild(opt);
  });

  const editNotes = document.createElement('input');
  editNotes.type = 'text';
  editNotes.placeholder = 'הערות...';
  editNotes.style.flexBasis = '100%';
  editNotes.value = item.notes || '';

  editGrid.append(editSchool, editLocation, editDate, editStart, editEnd, editStatus, editNotes);

  const editActions = document.createElement('div');
  editActions.className = 'item-actions';

  const saveBtn = document.createElement('button');
  saveBtn.type = 'button';
  saveBtn.className = 'mini-btn btn-wa';
  saveBtn.textContent = '✔ שמור';
  saveBtn.addEventListener('click', () => {
    const newSchool = editSchool.value.trim();
    if (!newSchool) {
      if (window.showToast) window.showToast('יש להזין שם בית ספר');
      return;
    }
    ctx.onSave(item.id, {
      school: newSchool,
      location: editLocation.value.trim(),
      date: editDate.value,
      hours: ctx.formatHours(editStart.value, editEnd.value),
      status: editStatus.value,
      notes: editNotes.value.trim()
    });
  });

  const cancelBtn = document.createElement('button');
  cancelBtn.type = 'button';
  cancelBtn.className = 'mini-btn mini-copy';
  cancelBtn.textContent = 'ביטול';
  cancelBtn.addEventListener('click', ctx.onCancel);

  editActions.append(saveBtn, cancelBtn);
  li.append(editGrid, editActions);
};
