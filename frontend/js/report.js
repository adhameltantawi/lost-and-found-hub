/**
 * Report Item Page Controller (report.html)
 * Handles report type toggle, image preview, and FormData upload to PHP.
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

  // Default event date to today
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
      // Verification question is only relevant for Found items
      verificationGroup.style.display = selectedType === 'found' ? 'flex' : 'none';
    });
  });

  // Live Image Preview + 3 MB client check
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
      uploadLabel.textContent = 'Click to select an image file';
      return;
    }

    if (file.size > 3 * 1024 * 1024) {
      errorEl.textContent = 'Selected image is larger than 3 MB. Please choose a smaller photo.';
      fileInput.value = '';
      previewBox.style.display = 'none';
      return;
    }

    uploadLabel.textContent = `Selected: ${file.name}`;
    const reader = new FileReader();
    reader.onload = (e) => {
      previewImg.src = e.target.result;
      previewBox.style.display = 'block';
    };
    reader.readAsDataURL(file);
  });

  // Form submission via FormData (supports image upload + text fields together)
  const form = document.getElementById('report-form');
  const submitBtn = document.getElementById('report-submit-btn');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorEl.textContent = '';
    submitBtn.disabled = true;
    submitBtn.textContent = 'Publishing...';

    try {
      const formData = new FormData(form);
      const res = await TraceAPI.items.create(formData);
      TraceUI.showToast('Report published successfully!', 'success');

      setTimeout(() => {
        window.location.href = `item.html?id=${encodeURIComponent(res.data.item.id)}`;
      }, 500);
    } catch (err) {
      errorEl.textContent = err.message;
      submitBtn.disabled = false;
      submitBtn.textContent = 'Publish Report →';
    }
  });
});
