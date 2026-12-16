document.addEventListener('DOMContentLoaded', () => {
  let links = Storage.getLinks();
  const form = document.getElementById('addLinkForm');
  const titleInput = document.getElementById('linkTitleInput');
  const urlInput = document.getElementById('linkUrlInput');
  const listEl = document.getElementById('linksList');

  if (!form || !listEl) return;

  function save() {
    Storage.saveLinks(links);
  }

  function notify(msg) {
    if (window.showToast) window.showToast(msg);
  }

  function renderLinks() {
    listEl.innerHTML = '';
    if (!links.length) {
      listEl.innerHTML = '<p style="color:#676879; font-size:0.9rem;">טרם נוספו לינקים.</p>';
      return;
    }

    links.forEach((item) => {
      const li = document.createElement('li');
      li.className = 'checklist-item';
      li.style.flexDirection = 'column';
      li.style.alignItems = 'stretch';

      const topRow = document.createElement('div');
      topRow.style.cssText = 'display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;';

      const info = document.createElement('div');
      info.className = 'item-details';

      const title = document.createElement('strong');
      title.textContent = item.title;
      info.appendChild(title);

      const urlSub = document.createElement('span');
      urlSub.className = 'item-sub';
      urlSub.dir = 'ltr';
      urlSub.textContent = item.url;
      info.appendChild(urlSub);

      const actions = document.createElement('div');
      actions.className = 'item-actions';

      const openLink = document.createElement('a');
      openLink.href = item.url;
      openLink.target = '_blank';
      openLink.rel = 'noopener';
      openLink.className = 'mini-btn mini-zoom';
      openLink.textContent = '🌐 פתח';

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'delete-task-btn';
      delBtn.textContent = '✕';
      delBtn.title = 'מחק';
      delBtn.addEventListener('click', () => {
        links = links.filter((x) => x.id !== item.id);
        save();
        renderLinks();
      });

      actions.append(openLink, delBtn);
      topRow.append(info, actions);

      const credsRow = document.createElement('div');
      credsRow.style.cssText = 'display:flex; gap:8px; flex-wrap:wrap; margin-top:4px;';

      const userInput = document.createElement('input');
      userInput.type = 'text';
      userInput.className = 'phone-input';
      userInput.placeholder = 'שם משתמש...';
      userInput.value = item.username || '';
      userInput.addEventListener('change', () => {
        links = links.map((x) => (x.id === item.id ? { ...x, username: userInput.value.trim() } : x));
        save();
        notify('שם המשתמש נשמר ✅');
      });

      const passInput = document.createElement('input');
      passInput.type = 'password';
      passInput.className = 'phone-input';
      passInput.placeholder = 'סיסמה...';
      passInput.value = item.password || '';
      passInput.addEventListener('change', () => {
        links = links.map((x) => (x.id === item.id ? { ...x, password: passInput.value } : x));
        save();
        notify('הסיסמה נשמרה ✅');
      });

      const togglePassBtn = document.createElement('button');
      togglePassBtn.type = 'button';
      togglePassBtn.className = 'mini-btn mini-copy';
      togglePassBtn.textContent = '👁 הצג';
      togglePassBtn.addEventListener('click', () => {
        const isHidden = passInput.type === 'password';
        passInput.type = isHidden ? 'text' : 'password';
        togglePassBtn.textContent = isHidden ? '🙈 הסתר' : '👁 הצג';
      });

      const copyPassBtn = document.createElement('button');
      copyPassBtn.type = 'button';
      copyPassBtn.className = 'mini-btn mini-copy';
      copyPassBtn.textContent = '📋 העתק סיסמה';
      copyPassBtn.addEventListener('click', () => {
        navigator.clipboard.writeText(passInput.value || '');
        notify('הסיסמה הועתקה 📋');
      });

      credsRow.append(userInput, passInput, togglePassBtn, copyPassBtn);
      li.append(topRow, credsRow);
      listEl.appendChild(li);
    });
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const title = titleInput.value.trim();
    let url = urlInput.value.trim();
    if (!title || !url) return;
    if (!url.startsWith('http')) url = 'https://' + url;

    links.push({
      id: Date.now(),
      title,
      url,
      username: '',
      password: ''
    });

    save();
    titleInput.value = '';
    urlInput.value = '';
    renderLinks();
    notify('הלינק נוסף בהצלחה 🔗');
  });

  renderLinks();
});
