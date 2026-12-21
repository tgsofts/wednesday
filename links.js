document.addEventListener('DOMContentLoaded', () => {
  let links = Storage.getLinks();
  const form = document.getElementById('addLinkForm');
  const titleInput = document.getElementById('linkTitleInput');
  const urlInput = document.getElementById('linkUrlInput');
  const listEl = document.getElementById('linksList');
  const sortSelect = document.getElementById('linkSortSelect');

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

    const visibleLinks = [...links];
    if (sortSelect && sortSelect.value === 'alpha') {
      visibleLinks.sort((a, b) => (a.title || '').localeCompare(b.title || '', 'he'));
    }

    visibleLinks.forEach((item) => {
      const li = document.createElement('li');
      li.className = 'checklist-item';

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
      li.append(info, actions);
      listEl.appendChild(li);
    });
  }

  if (sortSelect) {
    sortSelect.addEventListener('change', renderLinks);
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
      url
    });

    save();
    titleInput.value = '';
    urlInput.value = '';
    renderLinks();
    notify('הלינק נוסף בהצלחה 🔗');
  });

  renderLinks();
});
