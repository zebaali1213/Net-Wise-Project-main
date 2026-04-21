/**
 * PRISCILA — Vulnerability Assessment Tool
 * =========================================
 * When you click "Start Vulnerability Assessment", a popup asks if you
 * want to proceed. If you click "Yes", a brief "please wait" message
 * appears, then the assessment runs in the background and the results
 * show in a centred popup (with email + close options).
 */
(function () {
  'use strict';

  const popup = document.getElementById('priscila-popup');
  const startBtn = document.getElementById('priscila-start-btn');
  const confirmBtn = document.getElementById('priscila-confirm-btn');
  const cancelBtn = document.getElementById('priscila-cancel-btn');

  const toolRunningOverlay = document.getElementById('tool-running-overlay');
  const toolRunningText = document.getElementById('tool-running-text');
  const toolRunningProgressBar = document.querySelector('#tool-running-overlay .tool-running-progress-bar');

  const resultsPopup = document.getElementById('priscila-results-popup');
  const resultsLoading = document.getElementById('priscila-results-loading');
  const resultsBody = document.getElementById('priscila-results-body');
  const resultsCloseBtn = document.getElementById('priscila-results-close-btn');
  const emailForm = document.getElementById('priscila-email-form');
  const emailBtn = document.getElementById('priscila-email-btn');
  const emailInput = document.getElementById('priscila-email-input');
  const inlineResults = document.getElementById('priscila-results');

  // Note: `priscila-results-content` appears twice (popup + inline). We update them together.
  const resultsContentEls = document.querySelectorAll('#priscila-results-content');

  if (!popup || !startBtn || !confirmBtn || !cancelBtn || !resultsPopup) return;

  let progressTimer = null;
  let progressValue = 0;
  let scanStartMs = 0;
  let avgScanMs = 20000; // default until we collect real runs

  const STORAGE_TOTAL_MS_KEY = 'netwise_priscila_scan_total_ms';
  const STORAGE_COUNT_KEY = 'netwise_priscila_scan_count';

  const PROGRESS_STOP_AT = 95;
  const FINAL_DELAY_MIN_MS = 500;
  const FINAL_DELAY_MAX_MS = 1000;

  function sleep(ms) {
    return new Promise(function (resolve) {
      setTimeout(resolve, ms);
    });
  }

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
      return Math.max(2000, Math.min(120000, computed));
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
    avgScanMs = getAverageScanMs();
    scanStartMs = Date.now();
    if (progressTimer) clearInterval(progressTimer);
    setToolRunningProgress(0);

    progressTimer = setInterval(function () {
      const elapsedMs = Date.now() - scanStartMs;
      const frac = avgScanMs > 0 ? Math.min(1, elapsedMs / avgScanMs) : 0;
      const value = frac * PROGRESS_STOP_AT;
      setToolRunningProgress(value);
    }, 60);
  }

  function showToolRunning(message) {
    if (!toolRunningOverlay || !toolRunningText) return;
    toolRunningText.textContent = message || 'Running vulnerability assessment, please wait…';
    startDurationProgress();
    toolRunningOverlay.removeAttribute('hidden');
  }

  function hideToolRunning() {
    if (!toolRunningOverlay) return;
    toolRunningOverlay.setAttribute('hidden', '');
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text == null ? '' : String(text);
    return div.innerHTML;
  }

  function buildResultsHTML(data) {
    // Backend returns: { results: {...}, report_text: '...' }
    const results = data && data.results ? data.results : (data || {});
    const reportText = data && data.report_text ? data.report_text : '';

    const osName = results.operating_system?.os_name || 'Unknown';
    const osVersion = results.operating_system?.os_version || 'Unknown';
    const firewall = results.firewall_status || 'Unknown';
    const antivirus = results.antivirus_status || 'Unknown';
    const overallRisk = results.overall_risk || 'Unknown';

    const statusClass =
      overallRisk === 'High' ? 'device-status--danger'
        : overallRisk === 'Medium' ? 'device-status--warn'
          : 'device-status--ok';

    let html = '';
    html += '<p><strong>Summary</strong></p>';
    html += '<ul>';
    html += `<li><strong>Operating system:</strong> ${escapeHtml(osName)} ${escapeHtml(osVersion)}</li>`;
    html += `<li><strong>Firewall:</strong> ${escapeHtml(firewall)}</li>`;
    html += `<li><strong>Antivirus:</strong> ${escapeHtml(antivirus)}</li>`;
    html += `<li><strong>Overall risk:</strong> <span class="device-status ${statusClass}">${escapeHtml(overallRisk)}</span></li>`;
    html += '</ul>';

    if (reportText) {
      html += '<p><strong>Security Advisory Report</strong></p>';
      html += `<div class="priscila-report-text">${escapeHtml(reportText).replace(/\n/g, '<br/>')}</div>`;
    }

    return html;
  }

  function resetEmailForm() {
    if (emailForm) emailForm.setAttribute('hidden', '');
    if (emailInput) emailInput.value = '';
    if (emailBtn) emailBtn.removeAttribute('hidden');
  }

  function closeResultsPopup() {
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

  function showResultsPopup(data, errorMessage) {
    const safeMessage = errorMessage ? escapeHtml(errorMessage) : '';
    const html = errorMessage
      ? '<p class="text-danger">Error: ' + safeMessage + '</p>'
      : buildResultsHTML(data);

    resultsContentEls.forEach((el) => {
      el.innerHTML = html;
    });

    if (inlineResults) inlineResults.removeAttribute('hidden');

    if (resultsLoading && resultsBody) {
      resultsLoading.setAttribute('hidden', '');
      resultsBody.removeAttribute('hidden');
    }

    if (resultsBody) resultsBody.removeAttribute('hidden');
    resultsPopup.removeAttribute('hidden');

    if (resultsCloseBtn) resultsCloseBtn.focus();
    document.addEventListener('keydown', handleResultsEscape);
    resultsPopup.addEventListener('click', handleResultsBackdropClick);

    resetEmailForm();
  }

  startBtn.addEventListener('click', openPopup);
  cancelBtn.addEventListener('click', closePopup);

  confirmBtn.addEventListener('click', async function () {
    closePopup();
    showToolRunning('Running vulnerability assessment, please wait…');

    try {
      const response = await fetch('/api/scan/vulnerability', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      });

      const result = await response.json();

      if (progressTimer) clearInterval(progressTimer);
      progressTimer = null;

      const durationMs = Date.now() - scanStartMs;
      recordScanDurationMs(durationMs);
      setToolRunningProgress(100);

      const delayMs = Math.floor(FINAL_DELAY_MIN_MS + Math.random() * (FINAL_DELAY_MAX_MS - FINAL_DELAY_MIN_MS));
      await sleep(delayMs);

      hideToolRunning();

      if (result.status === 'success') showResultsPopup(result.data);
      else showResultsPopup(null, result.message || 'Vulnerability assessment failed');
    } catch (err) {
      if (progressTimer) clearInterval(progressTimer);
      progressTimer = null;

      const durationMs = Date.now() - scanStartMs;
      recordScanDurationMs(durationMs);
      setToolRunningProgress(100);

      const delayMs = Math.floor(FINAL_DELAY_MIN_MS + Math.random() * (FINAL_DELAY_MAX_MS - FINAL_DELAY_MIN_MS));
      await sleep(delayMs);

      hideToolRunning();
      showResultsPopup(null, 'Could not connect to the scan service. Make sure the Flask server is running.');
    }
  });

  if (resultsCloseBtn) {
    resultsCloseBtn.addEventListener('click', closeResultsPopup);
  }

  if (emailBtn && emailForm) {
    emailBtn.addEventListener('click', function () {
      emailForm.removeAttribute('hidden');
      emailBtn.setAttribute('hidden', '');
      if (emailInput) emailInput.focus();
    });

    emailForm.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!emailInput) return;

      const address = emailInput.value.trim();
      const subject = encodeURIComponent('My Net-Wise Priscila Vulnerability Results');

      // Use the popup content for emailing (avoid picking the wrong duplicate id).
      const popupContent = resultsPopup.querySelector('#priscila-results-content');
      const rawText = popupContent ? popupContent.innerText : (resultsContentEls[0]?.innerText || '');

      const truncated = rawText.length > 1800
        ? rawText.substring(0, 1800) + '\n\n[Full results available in your browser]'
        : rawText;

      window.location.href = 'mailto:' + address + '?subject=' + subject + '&body=' + encodeURIComponent(truncated);
    });
  }
})();
