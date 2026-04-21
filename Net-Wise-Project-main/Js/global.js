/**
 * GLOBAL SCRIPT — Runs on every page
 * ===================================
 * Shows the cookie / privacy consent popup on first visit.
 * Remembers if you clicked "Accept" so it doesn't show again
 * until you close the browser.
 * Subtle GSAP ease-in on #main-content when motion is allowed.
 */
(function () {
  'use strict';

  /* Name we use to remember "user accepted" in the browser */
  const GDPR_STORAGE_KEY = 'gdpr-accepted';
  /* File that contains the consent popup text */
  const GDPR_COMPONENT_PATH = 'components/gdpr-popup.html';

  function prefersReducedMotion() {
    try {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      return false;
    }
  }

  function clearPageEnterPending() {
    document.documentElement.classList.remove('page-enter-pending');
  }

  function initPageEnter() {
    const main = document.getElementById('main-content');
    if (!main) {
      clearPageEnterPending();
      return;
    }

    if (typeof gsap === 'undefined') {
      clearPageEnterPending();
      return;
    }

    if (prefersReducedMotion()) {
      clearPageEnterPending();
      return;
    }

    gsap.fromTo(
      main,
      { opacity: 0, y: 12 },
      {
        opacity: 1,
        y: 0,
        duration: 0.55,
        ease: 'power2.out',
        onComplete: clearPageEnterPending,
      }
    );
  }

  /* Check if the user already accepted this session */
  function hasAcceptedGDPR() {
    try {
      return sessionStorage.getItem(GDPR_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  }

  /* Save that the user accepted (so we don't show the popup again) */
  function setGDPRAccepted() {
    try {
      sessionStorage.setItem(GDPR_STORAGE_KEY, 'true');
    } catch (_) {}
  }

  function hideGDPRPopup(overlay) {
    if (overlay) overlay.setAttribute('hidden', '');
  }

  function showGDPRPopup(overlay) {
    if (overlay) overlay.removeAttribute('hidden');
  }

  /* Load the consent popup and wire up the Accept / Decline buttons */
  function initGDPR() {
    const container = document.getElementById('gdpr-container');
    if (!container) return;

    if (hasAcceptedGDPR()) return;

    fetch(GDPR_COMPONENT_PATH)
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load GDPR component');
        return res.text();
      })
      .then((html) => {
        container.innerHTML = html;

        const overlay = document.getElementById('gdpr-overlay');
        const acceptBtn = document.getElementById('gdpr-accept-btn');
        const declineBtn = document.getElementById('gdpr-decline-btn');

        if (!overlay || !acceptBtn) return;

        acceptBtn.addEventListener('click', function () {
          setGDPRAccepted();
          hideGDPRPopup(overlay);
        });

        if (declineBtn) {
          declineBtn.addEventListener('click', function () {
            acceptBtn.focus();
          });
        }
      })
      .catch(() => {});
  }

  function init() {
    initGDPR();
    initPageEnter();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
