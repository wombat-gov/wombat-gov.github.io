/* ============================================================
   Wombat Advent Calendar — /advent/
   ES5-compatible. Handles door state (locked / open / opened),
   localStorage persistence, the door dialog and the reveal
   animation for .dl-rise elements on this page.

   Demo mode is decided at build time (Jekyll environment) and
   passed in via data-demo. Locked doors compare the visitor's
   local date against December <day> of the configured year.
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

  function revealRise() {
    var items = document.querySelectorAll('.adv-page .dl-rise');
    var i;

    if (!items.length) return;

    if (!('IntersectionObserver' in window)) {
      for (i = 0; i < items.length; i++) {
        items[i].classList.add('is-visible');
      }
      return;
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });

    for (i = 0; i < items.length; i++) {
      io.observe(items[i]);
    }
  }

  function readJson(selector) {
    var el = document.querySelector(selector);
    if (!el) return {};
    try {
      return JSON.parse(el.textContent);
    } catch (e) {
      return {};
    }
  }

  function format(template, values) {
    var out = String(template);
    for (var key in values) {
      if (Object.prototype.hasOwnProperty.call(values, key)) {
        out = out.split('{' + key + '}').join(String(values[key]));
      }
    }
    return out;
  }

  function initCalendar() {
    var board = document.querySelector('[data-adv-board]');
    if (!board) return;

    var doors = board.querySelectorAll('[data-adv-door]');
    if (!doors.length) return;

    var modal = document.querySelector('[data-adv-modal]');
    var live = document.querySelector('[data-adv-live]');
    var countEl = document.querySelector('[data-adv-count]');
    var demo = board.getAttribute('data-demo') === 'true';
    var year = parseInt(board.getAttribute('data-year'), 10);
    var i18n = readJson('[data-adv-i18n]');
    var t = {
      locked: i18n.locked || 'Locked',
      open: i18n.open || 'Open',
      opened: i18n.opened || 'Opened',
      today: i18n.today || 'Today',
      modalDay: i18n.modal_day || 'December {day}',
      ariaDoor: i18n.aria_door || 'Door {day}, {state}. {title}',
      ariaOpens: i18n.aria_opens || 'Opens on {date}.',
      announceLocked: i18n.announce_locked || 'Door {day} opens on {date}.',
      announceOpenAll: i18n.announce_openall || 'Demo mode: all doors are open.',
      announceReset: i18n.announce_reset || 'Calendar reset.'
    };
    var storageKey;
    var opened;
    var lastFocus = null;
    var modalOpen = false;

    if (isNaN(year)) year = new Date().getFullYear();
    storageKey = 'wombat-advent-' + year;
    opened = readOpened();

    function readOpened() {
      try {
        var raw = window.localStorage.getItem(storageKey);
        var parsed;
        if (!raw) return [];
        parsed = JSON.parse(raw);
        return Object.prototype.toString.call(parsed) === '[object Array]' ? parsed : [];
      } catch (e) {
        return [];
      }
    }

    function saveOpened() {
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(opened));
      } catch (e) {
        /* private mode / storage disabled — the calendar still works per visit */
      }
    }

    function hasOpened(day) {
      for (var i = 0; i < opened.length; i++) {
        if (opened[i] === day) return true;
      }
      return false;
    }

    function addOpened(day) {
      if (!hasOpened(day)) {
        opened.push(day);
        saveOpened();
      }
    }

    function isUnlocked(day) {
      if (demo) return true;
      var unlock = new Date(year, 11, day, 0, 0, 0, 0);
      return new Date().getTime() >= unlock.getTime();
    }

    function isToday(day) {
      var now = new Date();
      return now.getFullYear() === year && now.getMonth() === 11 && now.getDate() === day;
    }

    function isPast(day) {
      var nextMidnight = new Date(year, 11, day + 1, 0, 0, 0, 0);
      return new Date().getTime() >= nextMidnight.getTime();
    }

    function updateCount() {
      var n = 0;
      for (var i = 0; i < doors.length; i++) {
        if (doors[i].getAttribute('data-adv-opened') === 'true') n++;
      }
      if (countEl) countEl.textContent = String(n);
    }

    function render() {
      for (var i = 0; i < doors.length; i++) {
        var door = doors[i];
        var day = parseInt(door.getAttribute('data-adv-door'), 10);
        var title = door.getAttribute('data-title') || '';
        var locked = !isUnlocked(day);
        var revealed = hasOpened(day) || isPast(day);
        var today = isToday(day);
        var stateEl = door.querySelector('[data-adv-state]');
        var dateLabel = format(t.modalDay, { day: day });
        var state;

        door.classList.remove('is-locked');
        door.classList.remove('is-open');
        door.classList.remove('is-opened');
        door.classList.remove('is-today');

        if (locked) {
          door.classList.add('is-locked');
          state = t.locked;
        } else if (revealed) {
          door.classList.add('is-opened');
          state = t.opened;
        } else {
          door.classList.add('is-open');
          state = today ? t.today : t.open;
        }

        if (today) door.classList.add('is-today');

        door.setAttribute('data-adv-opened', revealed ? 'true' : 'false');
        door.setAttribute('aria-label', format(t.ariaDoor, { day: day, state: state, title: title }) +
          (locked ? ' ' + format(t.ariaOpens, { date: dateLabel }) : ''));

        if (stateEl) stateEl.textContent = state;
      }
      updateCount();
    }

    function announce(message) {
      if (!live) return;
      live.textContent = '';
      window.setTimeout(function () {
        live.textContent = message;
      }, 20);
    }

    function openModal(day, title) {
      var tpl;
      var body;
      var dayEl;
      var titleEl;
      var closeBtn;

      if (!modal) {
        announce(title + '. ' + t.open);
        return;
      }

      tpl = document.querySelector('[data-adv-template="' + day + '"]');
      body = modal.querySelector('[data-adv-modal-body]');
      dayEl = modal.querySelector('[data-adv-modal-day]');
      titleEl = modal.querySelector('[data-adv-modal-title]');

      lastFocus = document.activeElement;

      if (dayEl) dayEl.textContent = format(t.modalDay, { day: day });
      if (titleEl) titleEl.textContent = title;
      if (body) {
        body.innerHTML = '';
        if (tpl) {
          if (tpl.content && tpl.content.cloneNode) {
            body.appendChild(tpl.content.cloneNode(true));
          } else {
            body.innerHTML = tpl.innerHTML;
          }
        }
      }

      modal.hidden = false;
      document.documentElement.classList.add('adv-modal-open');
      modalOpen = true;

      closeBtn = modal.querySelector('.adv-modal__close');
      if (closeBtn) closeBtn.focus();
    }

    function closeModal() {
      if (!modal || !modalOpen) return;
      modal.hidden = true;
      document.documentElement.classList.remove('adv-modal-open');
      modalOpen = false;
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    document.addEventListener('keydown', function (event) {
      var card;
      var focusables;
      var first;
      var last;

      if (!modalOpen) return;

      if (event.key === 'Escape') {
        closeModal();
        return;
      }

      if (event.key !== 'Tab') return;

      card = modal.querySelector('.adv-modal__card');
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

    if (modal) {
      modal.addEventListener('click', function (event) {
        var node = event.target;
        while (node && node !== modal) {
          if (node.getAttribute && node.getAttribute('data-adv-close') !== null) {
            closeModal();
            return;
          }
          node = node.parentNode;
        }
      });
    }

    board.addEventListener('click', function (event) {
      var node = event.target;
      var door = null;
      var day;
      var title;

      while (node && node !== board) {
        if (node.getAttribute && node.getAttribute('data-adv-door')) {
          door = node;
          break;
        }
        node = node.parentNode;
      }

      if (!door) return;

      day = parseInt(door.getAttribute('data-adv-door'), 10);
      title = door.getAttribute('data-title') || '';

      if (!isUnlocked(day)) {
        door.classList.add('is-shake');
        window.setTimeout(function () {
          door.classList.remove('is-shake');
        }, 450);
        announce(format(t.announceLocked, { day: day, date: format(t.modalDay, { day: day }) }));
        return;
      }

      addOpened(day);
      render();
      openModal(day, title);
    });

    var openAllBtn = document.querySelector('[data-adv-openall]');
    if (openAllBtn) {
      openAllBtn.addEventListener('click', function () {
        for (var i = 0; i < doors.length; i++) {
          var day = parseInt(doors[i].getAttribute('data-adv-door'), 10);
          if (!hasOpened(day)) opened.push(day);
        }
        saveOpened();
        render();
        announce(t.announceOpenAll);
      });
    }

    var resetBtn = document.querySelector('[data-adv-reset]');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        opened = [];
        saveOpened();
        closeModal();
        render();
        announce(t.announceReset);
      });
    }

    render();
    scheduleMidnightRefresh();

    function scheduleMidnightRefresh() {
      var now = new Date();
      var next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1, 0);
      var delay = next.getTime() - now.getTime();
      window.setTimeout(function () {
        render();
        scheduleMidnightRefresh();
      }, delay);
    }
  }

  onReady(function () {
    revealRise();
    initCalendar();
  });
})();
