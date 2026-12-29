/* ============================================================
   Site-wide Christmas kickoff modal — 30 Nov to 25 Dec.
   Waits for the cookie notice, shows once per browser, and
   links to the localized advent calendar (or scrolls to it on
   the advent page itself). ES5, no dependencies.
   ============================================================ */

(function () {
  'use strict';

  function onReady(fn) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', fn);
    } else {
      fn();
    }
  }

  function init() {
    var intro = document.querySelector('[data-adv-intro]');
    if (!intro) return;

    var year = parseInt(intro.getAttribute('data-year'), 10);
    var now = new Date();
    var start;
    var end;
    var key;
    var dismissed = false;
    var lastFocus = null;
    var closeBtn;
    var openLink;

    if (isNaN(year)) year = new Date().getFullYear();
    start = new Date(year, 10, 30, 0, 0, 0, 0); /* 30 November */
    end = new Date(year, 11, 26, 0, 0, 0, 0);   /* day after Christmas */

    if (now.getTime() < start.getTime() || now.getTime() >= end.getTime()) return;

    key = 'wombat-advent-intro-' + year;
    try {
      if (window.localStorage.getItem(key)) return;
    } catch (e) {
      /* storage disabled — still show the greeting once per visit */
    }

    closeBtn = intro.querySelector('.adv-intro__close');
    openLink = intro.querySelector('[data-adv-intro-open]');

    function dismiss() {
      if (dismissed) return;
      dismissed = true;
      intro.hidden = true;
      document.documentElement.classList.remove('adv-modal-open');
      try {
        window.localStorage.setItem(key, '1');
      } catch (e) {
        /* ignore */
      }
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    function show() {
      var doorModal;
      if (dismissed) return;

      /* Never stack on top of the advent door dialog. */
      doorModal = document.querySelector('[data-adv-modal]');
      if (doorModal && !doorModal.hidden) {
        window.setTimeout(show, 800);
        return;
      }

      lastFocus = document.activeElement;
      intro.hidden = false;
      document.documentElement.classList.add('adv-modal-open');
      if (closeBtn) closeBtn.focus();
    }

    intro.addEventListener('click', function (event) {
      var node = event.target;
      while (node && node !== intro) {
        if (node.getAttribute && node.getAttribute('data-adv-intro-close') !== null) {
          dismiss();
          return;
        }
        node = node.parentNode;
      }
    });

    if (openLink) {
      openLink.addEventListener('click', function () {
        dismiss();
      });
    }

    document.addEventListener('keydown', function (event) {
      var card;
      var focusables;
      var first;
      var last;

      if (intro.hidden) return;

      if (event.key === 'Escape') {
        dismiss();
        return;
      }

      if (event.key !== 'Tab') return;

      card = intro.querySelector('.adv-intro__card');
      if (!card) return;
      focusables = card.querySelectorAll('a[href], button:not([disabled])');
      if (!focusables.length) return;
      first = focusables[0];
      last = focusables[focusables.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });

    function whenCookieSettled(callback) {
      var consent = document.getElementById('cookie-consent');
      var ticks = 0;

      if (!consent) {
        callback();
        return;
      }

      function poll() {
        var stored = false;
        try {
          stored = !!window.localStorage.getItem('wafpp-cookie-consent');
        } catch (e) {
          /* ignore */
        }

        /* The notice is open (or still closing): wait for it. */
        if (!consent.hidden) {
          window.setTimeout(poll, 250);
          return;
        }

        /* No choice stored yet: give the cookie script time to open it. */
        if (!stored && ticks < 8) {
          ticks += 1;
          window.setTimeout(poll, 300);
          return;
        }

        callback();
      }

      window.setTimeout(poll, 900);
    }

    whenCookieSettled(function () {
      window.setTimeout(show, 350);
    });
  }

  onReady(init);
})();
