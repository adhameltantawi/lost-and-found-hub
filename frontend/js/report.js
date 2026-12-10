/**
 * وحدة صفحة نشر البلاغ (report.html)
 * تدير اختيار نوع البلاغ، معاينة الصورة، وإرسال FormData إلى سيرفر PHP.
 */

document.addEventListener('DOMContentLoaded', async () => {
  const user = await TraceUI.boot();

  const authGate = document.getElementById('report-auth-gate');
  const workspace = document.getElementById('report-workspace');

  if (!user) {
    authGate.style.display = 'block';
    return;
  }

  workspace.style.display = 'grid';

  // تعيين التاريخ الافتراضي لليوم
  const dateInput = document.getElementById('event_date');
  dateInput.value = new Date().toISOString().split('T')[0];
  dateInput.max = dateInput.value;

  const typeInput = document.getElementById('report-type');
  const typeButtons = document.querySelectorAll('.type-option');
  const verificationGroup = document.getElementById('verification-group');

  typeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const selectedType = btn.dataset.type;
      typeInput.value = selectedType;
      typeButtons.forEach((b) => b.classList.toggle('active', b === btn));
      // سؤال التحقق يظهر فقط لبلاغات "عثرت على غرض"
      verificationGroup.style.display = selectedType === 'found' ? 'flex' : 'none';
    });
  });

  // معاينة فورية للصورة والتحقق من الحد الأقصى (٣ ميجابايت)
  const fileInput = document.getElementById('image-input');
  const uploadLabel = document.getElementById('upload-label');
  const previewBox = document.getElementById('upload-preview');
  const previewImg = document.getElementById('preview-img');
  const errorEl = document.getElementById('report-error');

  fileInput.addEventListener('change', () => {
    errorEl.textContent = '';
    const file = fileInput.files[0];

    if (!file) {
      previewBox.style.display = 'none';
      uploadLabel.textContent = 'اضغط هنا لاختيار صورة من جهازك';
      return;
    }

    if (file.size > 3 * 1024 * 1024) {
      errorEl.textContent = 'حجم الصورة أكبر من ٣ ميجابايت. يرجى اختيار صورة أصغر.';
      fileInput.value = '';
      previewBox.style.display = 'none';
      return;
    }

    uploadLabel.textContent = `تم اختيار: ${file.name}`;
    const reader = new FileReader();
    reader.onload = (e) => {
      previewImg.src = e.target.result;
      previewBox.style.display = 'block';
    };
    reader.readAsDataURL(file);
  });

  // إرسال البيانات والصورة عبر FormData
  const form = document.getElementById('report-form');
  const submitBtn = document.getElementById('report-submit-btn');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorEl.textContent = '';
    submitBtn.disabled = true;
    submitBtn.textContent = 'جارٍ النشر...';

    try {
      const formData = new FormData(form);
      const res = await TraceAPI.items.create(formData);
      TraceUI.showToast('تم نشر البلاغ بنجاح!', 'success');

      setTimeout(() => {
        window.location.href = `item.html?id=${encodeURIComponent(res.data.item.id)}`;
      }, 500);
    } catch (err) {
      errorEl.textContent = err.message;
      submitBtn.disabled = false;
      submitBtn.textContent = 'نشر البلاغ ←';
    }
  });
});
