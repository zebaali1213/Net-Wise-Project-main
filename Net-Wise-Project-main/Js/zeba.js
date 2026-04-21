/**
 * ZEBA — Network Security Scanner
 * ===============================
 * When you click "Start Network Scan", a popup asks if you want to proceed.
 * If you click "Yes", it runs the scan (takes a minute or so), shows a
 * "please wait" message, then displays the results. You can email the
 * results or close the popup.
 */
(function () {
  'use strict';

  /* References to the popup and buttons on the page */
  const popup = document.getElementById('zeba-popup');
  const startBtn = document.getElementById('zeba-start-btn');
  const confirmBtn = document.getElementById('zeba-confirm-btn');
  const cancelBtn = document.getElementById('zeba-cancel-btn');

  const resultsPopup = document.getElementById('zeba-results-popup');
  const resultsLoading = document.getElementById('zeba-results-loading');
  const resultsBody = document.getElementById('zeba-results-body');
  const resultsContent = document.getElementById('zeba-results-content');
  const emailForm = document.getElementById('zeba-email-form');
  const emailBtn = document.getElementById('zeba-email-btn');
  const emailInput = document.getElementById('zeba-email-input');
  const resultsCloseBtn = document.getElementById('zeba-results-close-btn');

  const toolRunningOverlay = document.getElementById('tool-running-overlay');
  const toolRunningText = document.getElementById('tool-running-text');
  const toolRunningProgressBar = document.getElementById('zeba-tool-running-progress-bar');

  if (!popup || !startBtn || !confirmBtn || !cancelBtn) return;

  /* Show the "Do you want to run the scan?" popup */
  function openPopup() {
    popup.removeAttribute('hidden');
    confirmBtn.focus();
    document.addEventListener('keydown', handleEscape);
    popup.addEventListener('click', handleBackdropClick);
  }

  function closePopup() {
    popup.setAttribute('hidden', '');
    document.removeEventListener('keydown', handleEscape);
    popup.removeEventListener('click', handleBackdropClick);
    startBtn.focus();
  }

  function handleEscape(e) {
    if (e.key === 'Escape') closePopup();
  }

  function handleBackdropClick(e) {
    if (e.target === popup) closePopup();
  }

  /* Show the full-screen "please wait" message with coloured border */
  let progressTimer = null;
  let progressValue = 0;
  let scanStartMs = 0;
  let avgScanMs = 60000; // default until we collect real runs

  const STORAGE_TOTAL_MS_KEY = 'netwise_zeba_scan_total_ms';
  const STORAGE_COUNT_KEY = 'netwise_zeba_scan_count';

  const PROGRESS_STOP_AT = 95;
  const FINAL_DELAY_MIN_MS = 500;
  const FINAL_DELAY_MAX_MS = 1000;

  function sleep(ms) {
    return new Promise(function (resolve) {
      setTimeout(resolve, ms);
    });
  }

  function setToolRunningProgress(value) {
    progressValue = Math.max(0, Math.min(100, value));
    if (toolRunningProgressBar) toolRunningProgressBar.style.width = progressValue + '%';
  }

  function getAverageScanMs() {
    try {
      const countRaw = localStorage.getItem(STORAGE_COUNT_KEY);
      const totalRaw = localStorage.getItem(STORAGE_TOTAL_MS_KEY);
      const count = parseInt(countRaw || '0', 10);
      const total = parseInt(totalRaw || '0', 10);
      if (!count || count < 1 || total < 1) return avgScanMs;
      const computed = total / count;
      // Keep it sane so the progress bar doesn't finish instantly.
      return Math.max(3000, Math.min(180000, computed));
    } catch (_) {
      return avgScanMs;
    }
  }

  function recordScanDurationMs(durationMs) {
    try {
      const countRaw = localStorage.getItem(STORAGE_COUNT_KEY);
      const totalRaw = localStorage.getItem(STORAGE_TOTAL_MS_KEY);
      const count = parseInt(countRaw || '0', 10);
      const total = parseInt(totalRaw || '0', 10);
      const safeCount = Number.isFinite(count) && count > 0 ? count : 0;
      const safeTotal = Number.isFinite(total) && total > 0 ? total : 0;
      const newCount = safeCount + 1;
      const newTotal = safeTotal + Math.max(0, durationMs);
      localStorage.setItem(STORAGE_COUNT_KEY, String(newCount));
      localStorage.setItem(STORAGE_TOTAL_MS_KEY, String(newTotal));
    } catch (_) {}
  }

  function startDurationProgress() {
    // Set avg duration once per run.
    avgScanMs = getAverageScanMs();
    scanStartMs = Date.now();
    setToolRunningProgress(0);

    if (progressTimer) clearInterval(progressTimer);
    progressTimer = setInterval(function () {
      const elapsedMs = Date.now() - scanStartMs;
      const frac = avgScanMs > 0 ? Math.min(1, elapsedMs / avgScanMs) : 0;
      const value = frac * PROGRESS_STOP_AT;
      setToolRunningProgress(value);
    }, 60);
  }

  async function finalizeProgressAndHideOverlay(durationMs, thenShowResults) {
    if (progressTimer) clearInterval(progressTimer);
    progressTimer = null;
    setToolRunningProgress(100);

    // Update "average scan time" after the run completes.
    recordScanDurationMs(durationMs);

    // Delay so users clearly see 100% before results appear.
    const delayMs = Math.floor(FINAL_DELAY_MIN_MS + Math.random() * (FINAL_DELAY_MAX_MS - FINAL_DELAY_MIN_MS));
    await sleep(delayMs);

    hideToolRunning();
    thenShowResults();
  }

  function showToolRunning(message) {
    if (!toolRunningOverlay || !toolRunningText) return;
    toolRunningText.textContent = message || 'Running scan, please wait…';
    startDurationProgress();
    toolRunningOverlay.removeAttribute('hidden');
  }

  function hideToolRunning() {
    if (!toolRunningOverlay) return;
    toolRunningOverlay.setAttribute('hidden', '');
  }

  /* Turn the scan data into readable HTML for the results popup */
  function buildResultsHTML(data) {
    if (!data) return '<p>No results available.</p>';

    const devices = data.devices || [];
    const devicesFound = data.devices_found ?? devices.length;
    const unknown = data.unknown_or_unresolved ?? 0;
    const overallRisk = data.overall_risk || 'Unknown';
    const recommendations = data.recommendations || [];

    let html = '<p><strong>Summary</strong></p>';
    html += `<ul><li>Devices found: ${devicesFound}</li>`;
    html += `<li>Unknown/unresolved: ${unknown}</li>`;
    html += `<li>Overall risk: ${overallRisk}</li></ul>`;

    if (devices.length > 0) {
      html += '<p><strong>Devices</strong></p><ul>';
      devices.forEach(function (d) {
        html += `<li><strong>${escapeHtml(d.ip)}</strong> — ${escapeHtml(d.hostname || 'Unknown')} | MAC: ${escapeHtml(d.mac || 'Unknown')} | Ports: ${escapeHtml((d.open_ports || []).join(', ') || 'None')} | Risk: ${escapeHtml(d.risk_level || 'Unknown')}</li>`;
      });
      html += '</ul>';
    }

    if (recommendations.length > 0) {
      html += '<p><strong>Recommendations</strong></p><ul>';
      recommendations.forEach(function (r) {
        html += `<li>${escapeHtml(r)}</li>`;
      });
      html += '</ul>';
    }

    return html;
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  /* Show the results popup (or an error message if something went wrong) */
  function showResultsPopup(data, errorMessage) {
    if (!resultsPopup || !resultsBody || !resultsContent) return;

    if (errorMessage) {
      resultsContent.innerHTML = '<p class="text-danger">Error: ' + escapeHtml(errorMessage) + '</p>';
    } else {
      resultsContent.innerHTML = buildResultsHTML(data);
    }

    resultsBody.removeAttribute('hidden');
    resultsPopup.removeAttribute('hidden');

    resultsCloseBtn.focus();

    document.addEventListener('keydown', handleResultsEscape);
    resultsPopup.addEventListener('click', handleResultsBackdropClick);

    resetEmailForm();
  }

  function closeResultsPopup() {
    if (!resultsPopup) return;
    resultsPopup.setAttribute('hidden', '');
    document.removeEventListener('keydown', handleResultsEscape);
    resultsPopup.removeEventListener('click', handleResultsBackdropClick);
    startBtn.focus();
  }

  function handleResultsEscape(e) {
    if (e.key === 'Escape') closeResultsPopup();
  }

  function handleResultsBackdropClick(e) {
    if (e.target === resultsPopup) closeResultsPopup();
  }

  function resetEmailForm() {
    if (emailForm) {
      emailForm.setAttribute('hidden', '');
      if (emailInput) emailInput.value = '';
    }
    if (emailBtn) emailBtn.removeAttribute('hidden');
  }

  startBtn.addEventListener('click', openPopup);
  cancelBtn.addEventListener('click', closePopup);

  /* When user clicks "Yes, Start Scan": run the scan and show results */
  confirmBtn.addEventListener('click', async function () {
    closePopup();
    showToolRunning('Running network scan, please wait…');

    try {
      const response = await fetch('/api/scan/network', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      });

      const result = await response.json();
      const durationMs = Date.now() - scanStartMs;

      await finalizeProgressAndHideOverlay(durationMs, function () {
        if (result.status === 'success') showResultsPopup(result.data);
        else showResultsPopup(null, result.message || 'Scan failed');
      });
    } catch (err) {
      const durationMs = Date.now() - scanStartMs;

      await finalizeProgressAndHideOverlay(durationMs, function () {
        showResultsPopup(null, 'Could not connect to the scan service. Make sure the Flask server is running.');
      });
    }
  });

  if (resultsCloseBtn) {
    resultsCloseBtn.addEventListener('click', closeResultsPopup);
  }

  if (emailBtn) {
    emailBtn.addEventListener('click', function () {
      emailForm.removeAttribute('hidden');
      emailBtn.setAttribute('hidden', '');
      if (emailInput) emailInput.focus();
    });
  }

  if (emailForm) {
    emailForm.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!emailInput) return;

      const address = emailInput.value.trim();
      const subject = encodeURIComponent('My Net-Wise Network Scan Results');
      const rawText = resultsContent ? resultsContent.innerText : '';

      const truncated = rawText.length > 1800
        ? rawText.substring(0, 1800) + '\n\n[Full results available in your browser]'
        : rawText;

      window.location.href = 'mailto:' + address + '?subject=' + subject + '&body=' + encodeURIComponent(truncated);
    });
  }
})();
