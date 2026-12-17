/* ==========================================================
   YÊN SỞ CONFESSION
   Chỉ gửi text — không có ảnh
========================================================== */

(() => {
  'use strict';

  // ========================================================
  // CONSTANTS
  // ========================================================

  const MAX_CHARS = 2000;
  const WARN_RATIO = 0.75;
  const NEAR_RATIO = 0.9;

  const GOOGLE_SCRIPT_URL =
    'https://script.google.com/macros/s/AKfycbyzlei-Z2EcYAf-fiXMkUsJ7J7mMIlfg6CRrNcALEe6ZqaeMEZcxQpFP6wW1K5UQX2Trw/exec';

  const CLIENT_ID_KEY = 'yen-so-confession-client-id';
  const MOTION_KEY = 'yen-so-confession-no-motion';
  const CLIENT_ID_PATTERN = /^[a-zA-Z0-9_-]{16,80}$/;

  const ALERT_ICON =
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">' +
    '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5h.01"/></svg>';

  // ========================================================
  // CLIENT ID
  // ========================================================

  function randomId() {
    if (window.crypto && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID().replace(/-/g, '');
    }
    return Date.now().toString(36) + Math.random().toString(36).slice(2) +
      Math.random().toString(36).slice(2);
  }

  function getClientId() {
    try {
      const savedId = localStorage.getItem(CLIENT_ID_KEY);
      if (savedId && CLIENT_ID_PATTERN.test(savedId)) {
        return savedId;
      }
      const newId = randomId();
      localStorage.setItem(CLIENT_ID_KEY, newId);
      return newId;
    } catch (error) {
      return 'temporary-' + Date.now().toString(36) + Math.random().toString(36).slice(2);
    }
  }

  const CLIENT_ID = getClientId();

  // ========================================================
  // ELEMENTS
  // ========================================================

  const $ = (id) => document.getElementById(id);

  const welcomeScreen = $('welcomeScreen');
  const formScreen = $('formScreen');
  const successScreen = $('successScreen');

  const goToFormBtn = $('goToFormBtn');
  const confessionText = $('confessionText');
  const charCounter = $('charCounter');
  const textError = $('textError');
  const submitBtn = $('submitBtn');
  const submitLabel = submitBtn.querySelector('.btn-label');
  const statusLine = $('statusLine');
  const sendAnotherBtn = $('sendAnotherBtn');
  const receipt = $('receipt');
  const receiptId = $('receiptId');
  const motionToggle = $('motionToggle');
  const motionLabel = $('motionLabel');

  // ========================================================
  // SCREENS
  // ========================================================

  function showScreen(screenEl, focusEl) {
    [welcomeScreen, formScreen, successScreen].forEach((s) => {
      const isTarget = s === screenEl;
      s.classList.toggle('active', isTarget);
      if (isTarget) {
        s.removeAttribute('aria-hidden');
      } else {
        s.setAttribute('aria-hidden', 'true');
      }
    });

    window.scrollTo(0, 0);

    const target = focusEl || screenEl.querySelector('textarea, button');
    if (target) {
      target.focus({ preventScroll: true });
    }
  }

  goToFormBtn.addEventListener('click', () => {
    showScreen(formScreen, confessionText);
  });

  sendAnotherBtn.addEventListener('click', () => {
    resetForm();
    showScreen(formScreen, confessionText);
  });

  // ========================================================
  // CHARACTER COUNTER
  // ========================================================

  function updateCounter() {
    const len = confessionText.value.length;
    charCounter.textContent = `${len} / ${MAX_CHARS}`;
    charCounter.classList.toggle('limit-warn', len > MAX_CHARS * WARN_RATIO && len <= MAX_CHARS * NEAR_RATIO);
    charCounter.classList.toggle('limit-near', len > MAX_CHARS * NEAR_RATIO);
  }

  confessionText.addEventListener('input', () => {
    updateCounter();
    clearFieldError(textError, confessionText);
  });

  // ========================================================
  // ERRORS & STATUS
  // ========================================================

  function setMessage(el, message) {
    el.innerHTML = ALERT_ICON;
    const span = document.createElement('span');
    span.textContent = message;
    el.appendChild(span);
  }

  function showFieldError(el, message, inputEl) {
    setMessage(el, message);
    el.classList.add('active');
    if (inputEl) {
      inputEl.classList.add('input-error');
      inputEl.setAttribute('aria-invalid', 'true');
    }
  }

  function clearFieldError(el, inputEl) {
    el.textContent = '';
    el.classList.remove('active');
    if (inputEl) {
      inputEl.classList.remove('input-error');
      inputEl.setAttribute('aria-invalid', 'false');
    }
  }

  function showStatus(message) {
    setMessage(statusLine, message);
    statusLine.classList.add('active');
  }

  function clearStatus() {
    statusLine.classList.remove('active');
    statusLine.textContent = '';
  }

  // ========================================================
  // SUBMIT
  // ========================================================

  function setSubmitting(isSubmitting) {
    submitBtn.disabled = isSubmitting;
    submitBtn.classList.toggle('loading', isSubmitting);
    submitBtn.setAttribute('aria-busy', String(isSubmitting));
    submitLabel.textContent = isSubmitting ? 'Đang gửi...' : 'Gửi Confession';
  }

  async function submitConfession(content) {
    const response = await fetch(GOOGLE_SCRIPT_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      body: JSON.stringify({
        content: content,
        clientId: CLIENT_ID,
        website: ''
      })
    });

    if (!response.ok) {
      throw new Error('Không thể kết nối đến máy chủ.');
    }

    const responseText = await response.text();

    let result;
    try {
      result = JSON.parse(responseText);
    } catch (error) {
      throw new Error('Máy chủ trả về dữ liệu không hợp lệ.');
    }

    if (!result || !result.success) {
      throw new Error((result && result.error) || 'Gửi confession thất bại.');
    }

    return result;
  }

  submitBtn.addEventListener('click', async () => {
    if (submitBtn.disabled) return;

    clearFieldError(textError, confessionText);
    clearStatus();

    const content = confessionText.value;
    const trimmed = content.trim();

    if (trimmed.length === 0) {
      showFieldError(textError, 'Bạn chưa viết nội dung confession.', confessionText);
      confessionText.focus();
      return;
    }

    if (content.length > MAX_CHARS) {
      showFieldError(textError, `Nội dung vượt quá giới hạn ${MAX_CHARS} ký tự.`, confessionText);
      confessionText.focus();
      return;
    }

    setSubmitting(true);

    try {
      const result = await submitConfession(trimmed);

      if (result.id && typeof result.id === 'string') {
        receiptId.textContent = result.id;
        receipt.hidden = false;
      } else {
        receipt.hidden = true;
      }

      resetForm();
      showScreen(successScreen, sendAnotherBtn);
    } catch (error) {
      console.error(error);
      const message =
        error instanceof TypeError
          ? 'Không thể kết nối đến máy chủ.'
          : error.message || 'Có lỗi xảy ra, vui lòng thử lại.';
      showStatus(message);
    } finally {
      setSubmitting(false);
    }
  });

  // ========================================================
  // RESET
  // ========================================================

  function resetForm() {
    confessionText.value = '';
    updateCounter();
    clearFieldError(textError, confessionText);
    clearStatus();
  }

  // ========================================================
  // MOTION TOGGLE
  // ========================================================

  function setMotionDisabled(isDisabled) {
    document.documentElement.classList.toggle('no-motion', isDisabled);
    motionToggle.setAttribute('aria-pressed', String(isDisabled));
    const label = isDisabled ? 'Bật animation' : 'Tắt animation';
    motionToggle.setAttribute('aria-label', label);
    motionToggle.setAttribute('title', label);
    motionLabel.textContent = label;
  }

  let motionDisabled = false;
  try {
    motionDisabled = localStorage.getItem(MOTION_KEY) === 'true';
  } catch (error) {
    motionDisabled = false;
  }
  setMotionDisabled(motionDisabled);

  motionToggle.addEventListener('click', () => {
    motionDisabled = !motionDisabled;
    setMotionDisabled(motionDisabled);
    try {
      localStorage.setItem(MOTION_KEY, String(motionDisabled));
    } catch (error) {
      /* storage unavailable — preference lasts for this session only */
    }
  });

  // Initial a11y state for hidden screens
  [formScreen, successScreen].forEach((s) => s.setAttribute('aria-hidden', 'true'));
})();
