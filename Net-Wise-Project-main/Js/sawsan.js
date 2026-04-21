/**
 * SAWSAN — Password strength & common-password check (client-side only)
 * Dictionary matching for common weak patterns. No popup or scan flow.
 */
(function () {
  'use strict';

  const passwordInput = document.getElementById('password-input');
  const passwordToggleBtn = document.getElementById('password-toggle-btn');
  const passwordCheckBtn = document.getElementById('password-check-btn');
  const strengthMeter = document.getElementById('password-strength-meter');
  const strengthFill = document.getElementById('password-strength-fill');
  const strengthLabel = document.getElementById('password-strength-label');
  const listVerdict = document.getElementById('password-list-verdict');

  if (!passwordInput || !passwordToggleBtn) return;

  /** @type {string[]|null} */
  let commonPasswordList = null;
  /** @type {Promise<void>|null} */
  let loadListPromise = null;

  function loadCommonPasswords() {
    if (loadListPromise) return loadListPromise;
    loadListPromise = fetch('project_files/password.txt')
      .then(function (res) {
        if (!res.ok) throw new Error('Could not load the pattern list.');
        return res.text();
      })
      .then(function (text) {
        const set = new Set();
        const lines = text.split(/\r?\n/);
        for (let i = 0; i < lines.length; i++) {
          const w = lines[i].trim().toLowerCase();
          if (w) set.add(w);
        }
        commonPasswordList = Array.from(set);
        commonPasswordList.sort(function (a, b) {
          return b.length - a.length;
        });
      })
      .catch(function () {
        loadListPromise = null;
        return Promise.reject(new Error('Could not load the pattern list.'));
      });
    return loadListPromise;
  }

  /**
   * @param {string} normalizedPassword lowercase trimmed user password
   * @returns {string|null} first matching banned substring, or null
   */
  function findCommonSubstring(normalizedPassword) {
    if (!commonPasswordList || !normalizedPassword) return null;
    const len = normalizedPassword.length;
    for (let i = 0; i < commonPasswordList.length; i++) {
      const w = commonPasswordList[i];
      if (w.length > len) continue;
      if (normalizedPassword.indexOf(w) !== -1) return w;
    }
    return null;
  }

  /**
   * @returns {{ level: string, pct: number, label: string, ariaText: string }}
   */
  function computeStrength(password) {
    if (!password) {
      return { level: 'none', pct: 0, label: 'No password entered', ariaText: 'No password entered' };
    }

    const hasDigit = /\d/.test(password);
    const hasLower = /[a-z]/.test(password);
    const hasUpper = /[A-Z]/.test(password);
    const hasSymbol = /[^A-Za-z0-9]/.test(password);
    const n = password.length;

    if (n < 6 || (!hasDigit && n < 8)) {
      return {
        level: 'weak',
        pct: 25,
        label: 'Weak — use at least 6 characters and add a number',
        ariaText: 'Weak password, 25 percent strength'
      };
    }

    if (n >= 6 && n <= 8 && hasDigit && !hasSymbol) {
      return {
        level: 'medium',
        pct: 50,
        label: 'Medium — add length and a symbol for a stronger password',
        ariaText: 'Medium password strength, 50 percent'
      };
    }

    if (n >= 6 && n < 8 && hasDigit && hasSymbol) {
      return {
        level: 'medium',
        pct: 55,
        label: 'Medium — good mix; aim for 8+ characters',
        ariaText: 'Medium password strength, 55 percent'
      };
    }

    if (n >= 8 && hasDigit && hasSymbol) {
      if (n >= 12 && hasLower && hasUpper) {
        return {
          level: 'verystrong',
          pct: 100,
          label: 'Very strong — long password with mixed case, numbers, and symbols',
          ariaText: 'Very strong password, 100 percent'
        };
      }
      return {
        level: 'strong',
        pct: 80,
        label: 'Strong — length, number, and symbol',
        ariaText: 'Strong password, 80 percent'
      };
    }

    if (n >= 8 && hasDigit) {
      return {
        level: 'medium',
        pct: 60,
        label: 'Medium — add a special character',
        ariaText: 'Medium password strength, 60 percent'
      };
    }

    return {
      level: 'weak',
      pct: 30,
      label: 'Weak — add numbers and symbols, and use 8+ characters',
      ariaText: 'Weak password, 30 percent strength'
    };
  }

  function applyStrengthUI(s) {
    if (!strengthMeter || !strengthFill || !strengthLabel) return;

    strengthMeter.className = 'sawsan-strength sawsan-strength--' + s.level;
    strengthFill.style.width = s.pct + '%';
    strengthLabel.textContent = s.label;

    strengthMeter.setAttribute('aria-valuenow', String(s.pct));
    strengthMeter.setAttribute('aria-valuetext', s.ariaText);
  }

  function clearVerdict() {
    if (!listVerdict) return;
    listVerdict.textContent = '';
    listVerdict.className = 'sawsan-verdict sawsan-verdict--empty';
  }

  function showVerdictDenied() {
    if (!listVerdict) return;
    listVerdict.className = 'sawsan-verdict sawsan-verdict--denied';
    listVerdict.textContent =
      'Unsuitable password: it matches a commonly used pattern. Choose a different password that avoids predictable sequences.';
  }

  function showVerdictApproved() {
    if (!listVerdict) return;
    listVerdict.className = 'sawsan-verdict sawsan-verdict--approved';
    listVerdict.textContent =
      'Approved for this check: your password does not match any of the common weak patterns we look for.';
  }

  function showVerdictError(message) {
    if (!listVerdict) return;
    listVerdict.className = 'sawsan-verdict sawsan-verdict--error';
    listVerdict.textContent = message;
  }

  function onPasswordInput() {
    const raw = passwordInput.value;
    applyStrengthUI(computeStrength(raw));
    clearVerdict();
  }

  function onPasswordCheck() {
    const raw = passwordInput.value;
    if (!raw.trim()) {
      showVerdictError('Enter a password before checking.');
      applyStrengthUI(computeStrength(raw));
      return;
    }

    if (!passwordCheckBtn) return;
    passwordCheckBtn.disabled = true;

    loadCommonPasswords()
      .then(function () {
        const normalized = raw.toLowerCase();
        const hit = findCommonSubstring(normalized);
        if (hit) showVerdictDenied();
        else showVerdictApproved();
      })
      .catch(function (err) {
        showVerdictError(err.message || 'Could not complete the check. Please try again.');
      })
      .then(function () {
        passwordCheckBtn.disabled = false;
      });
  }

  passwordToggleBtn.addEventListener('click', function () {
    const isPwd = passwordInput.getAttribute('type') === 'password';
    passwordInput.setAttribute('type', isPwd ? 'text' : 'password');
    passwordToggleBtn.textContent = isPwd ? 'Hide' : 'Show';
    passwordToggleBtn.setAttribute('aria-label', isPwd ? 'Hide password' : 'Show password');
  });

  passwordInput.addEventListener('input', onPasswordInput);
  if (passwordCheckBtn) passwordCheckBtn.addEventListener('click', onPasswordCheck);

  applyStrengthUI(computeStrength(''));

  loadCommonPasswords().catch(function () {
    /* User sees error on first Check if load failed */
  });
})();
