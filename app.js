window.showToast = function(msg) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2500);
};

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.tab);
      if (!target) return;
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      btn.classList.add('active');
      target.classList.add('active');
    });
  });

  const shareBtn = document.getElementById('shareBtn');
  if (shareBtn) {
    shareBtn.addEventListener('click', async () => {
      const shareData = {
        title: 'wednesday - ניהול הטמעות 720',
        text: 'היי! כלי נוח לסינון בתי הספר שלך מתוך האקסלים של 720 והצלבה עם ההדרכות:',
        url: window.location.href
      };
      if (navigator.share) {
        try { await navigator.share(shareData); } catch (e) {}
      } else {
        try {
          await navigator.clipboard.writeText(window.location.href);
          window.showToast('הקישור הועתק! אפשר להדביק ולשלוח לחבר 📋');
        } catch (e) {
          window.showToast('לא ניתן להעתיק אוטומטית את הקישור');
        }
      }
    });
  }
});
