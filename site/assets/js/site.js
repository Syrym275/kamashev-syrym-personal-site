// Progressive enhancement only: menu, reveal, language memory, contact form.
(function () {
  'use strict';
  var doc = document;
  doc.documentElement.classList.add('js');

  // ----- mobile menu -----
  var btn = doc.querySelector('.menu-btn');
  var nav = doc.getElementById('site-nav');
  if (btn && nav) {
    var labels = btn.querySelectorAll('.menu-label');
    function setMenu(open) {
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      nav.classList.toggle('open', open);
      if (labels.length === 2) {
        labels[0].hidden = open;
        labels[1].hidden = !open;
      }
    }
    btn.addEventListener('click', function () {
      setMenu(btn.getAttribute('aria-expanded') !== 'true');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false);
    });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') {
        setMenu(false);
        btn.focus();
      }
    });
  }

  // ----- language switch: remember the choice -----
  doc.querySelectorAll('.lang-switch a').forEach(function (a) {
    a.addEventListener('click', function () {
      var lang = a.getAttribute('lang');
      if (lang === 'en' || lang === 'ru' || lang === 'kk') {
        try { localStorage.setItem('lang', lang); } catch (err) { /* storage unavailable */ }
      }
    });
  });

  // ----- reveal on scroll -----
  var reveals = Array.prototype.slice.call(doc.querySelectorAll('.reveal'));
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('in-view'); });
  }

  // ----- contact form -----
  var form = doc.getElementById('contact-form');
  if (!form) return;

  var requiredMsg = form.dataset.required || '';
  var emailMsg = form.dataset.emailInvalid || '';
  var summaryMsg = form.dataset.summary || '';
  var afterSubmitMsg = form.dataset.afterSubmit || '';
  var subjectPrefix = form.dataset.subject || '';
  var bodyName = form.dataset.bodyName || '';
  var bodyEmail = form.dataset.bodyEmail || '';
  var mailTo = (form.dataset.mailUser || '') + '@' + (form.dataset.mailDomain || '');

  var fields = {
    name: doc.getElementById('cf-name'),
    email: doc.getElementById('cf-email'),
    message: doc.getElementById('cf-message'),
  };
  var status = form.querySelector('.form-status');
  var sent = form.querySelector('.form-sent');

  function emailValid(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }

  function setError(field, errorEl, message) {
    if (message) {
      field.setAttribute('aria-invalid', 'true');
      errorEl.textContent = message;
      errorEl.hidden = false;
      field.setAttribute('aria-describedby', errorEl.id);
    } else {
      field.removeAttribute('aria-invalid');
      errorEl.textContent = '';
      errorEl.hidden = true;
      field.removeAttribute('aria-describedby');
    }
  }

  function validate() {
    var firstBad = null;
    ['name', 'email', 'message'].forEach(function (key) {
      var field = fields[key];
      var errorEl = doc.getElementById(field.id + '-error');
      var value = field.value.trim();
      var message = '';
      if (value === '') message = requiredMsg;
      else if (key === 'email' && !emailValid(value)) message = emailMsg;
      setError(field, errorEl, message);
      if (message && !firstBad) firstBad = field;
    });
    return firstBad;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (sent) { sent.hidden = true; sent.textContent = ''; }
    var firstBad = validate();
    if (firstBad) {
      if (status) {
        status.textContent = summaryMsg;
        status.hidden = false;
      }
      firstBad.focus();
      return;
    }
    if (status) { status.hidden = true; status.textContent = ''; }
    var subject = subjectPrefix;
    var body = bodyName + ': ' + fields.name.value.trim() + '\n' +
               bodyEmail + ': ' + fields.email.value.trim() + '\n\n' +
               fields.message.value.trim();
    var href = 'mailto:' + mailTo +
      '?subject=' + encodeURIComponent(subject) +
      '&body=' + encodeURIComponent(body);
    window.location.href = href;
    // A mail draft is only prepared; say so, and say what to do if no mail program opened.
    if (sent) { sent.textContent = afterSubmitMsg; sent.hidden = false; }
  });
})();
