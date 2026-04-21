/**
 * HOME PAGE — Smooth in-page navigation for hero secondary CTA;
 * ScrollTrigger fades for sections below the hero (global.js handles initial page ease-in).
 */
(function () {
  'use strict';

  document.addEventListener('click', function (e) {
    const a = e.target.closest('a[href^="#"]');
    if (!a || a.getAttribute('href') === '#') return;
    const id = a.getAttribute('href').slice(1);
    const el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  function prefersReducedMotion() {
    try {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      return false;
    }
  }

  function initHomeScrollAnimations() {
    if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
    if (prefersReducedMotion()) return;

    gsap.registerPlugin(ScrollTrigger);

    /* Sections below hero — hero is covered by global page entrance only */
    const sections = gsap.utils.toArray(
      '#main-content section:not(#hero):not(#tools-overview)'
    );

    sections.forEach(function (section) {
      gsap.from(section, {
        opacity: 0,
        y: 28,
        duration: 0.75,
        ease: 'power2.out',
        immediateRender: false,
        scrollTrigger: {
          trigger: section,
          start: 'top 85%',
          toggleActions: 'play none none none',
        },
      });
    });

    const toolsOverview = document.getElementById('tools-overview');
    if (toolsOverview) {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: toolsOverview,
          start: 'top 85%',
          toggleActions: 'play none none none',
        },
      });

      tl.from('#tools-overview > h2', {
        opacity: 0,
        y: 22,
        duration: 0.55,
        ease: 'power2.out',
      })
        .from(
          '#tools-overview > p',
          {
            opacity: 0,
            y: 22,
            duration: 0.55,
            ease: 'power2.out',
          },
          '-=0.35'
        )
        .from(
          '#tools-overview .tool-card',
          {
            opacity: 0,
            y: 24,
            duration: 0.65,
            stagger: 0.07,
            ease: 'power2.out',
          },
          '-=0.25'
        );
    }

    window.addEventListener(
      'load',
      function () {
        ScrollTrigger.refresh();
      },
      { once: true }
    );
  }

  document.addEventListener('DOMContentLoaded', initHomeScrollAnimations);
})();
