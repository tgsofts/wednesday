window.showToast = function(msg) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2500);
};

document.addEventListener('DOMContentLoaded', () => {
  // ניהול מעבר בין טאבים
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(btn.dataset.tab).classList.add('active');
    });
  });

  // כפתור שלח לחבר
  document.getElementById('shareBtn').addEventListener('click', async () => {
    const shareData = {
      title: 'wednesday - ניהול הטמעות 720',
      text: 'היי! כלי נוח לסינון בתי הספר שלך מתוך האקסלים של 720 והצלבה עם ההדרכות:',
      url: window.location.href
    };
    if (navigator.share) {
      try { await navigator.share(shareData); } catch (e) {}
    } else {
      navigator.clipboard.writeText(window.location.href);
      window.showToast('הקישור הועתק! אפשר להדביק ולשלוח לחבר 📋');
    }
  });
});
