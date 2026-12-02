// ==UserScript==
// @name         Gmail Code Viewer
// @namespace    gmail-code-viewer
// @version      2.0
// @description  একাধিক Gmail অ্যাকাউন্টের মেইল ও কোড GitHub Pages সাইটে দেখায়
// @match        https://mail.google.com/*
// @match        https://almamun157484.github.io/git-code/*
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_addValueChangeListener
// @run-at       document-idle
// ==/UserScript==

(function () {
  'use strict';
  const KEY = 'gmail_accounts_v2';

  // ---------- Gmail পেজে ----------
  if (location.hostname === 'mail.google.com') {
    const findCode = (t) => (t.match(/\b\d{4,8}\b/) || [null])[0];

    // কোন Gmail অ্যাকাউন্ট খোলা আছে তা পেজের টাইটেল থেকে বের করা
    function accountEmail() {
      const m = document.title.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/);
      return m ? m[0].toLowerCase() : null;
    }

    function scan() {
      const email = accountEmail();
      const rows = document.querySelectorAll('tr.zA');
      if (!email || !rows.length) return;

      const mails = [];
      rows.forEach((row, i) => {
        if (i >= 15) return;
        const fromEl = row.querySelector('.yW span[email], .yW span, .yP, .zF');
        const subject = ((row.querySelector('.bog, .bqe') || {}).textContent || '').trim();
        const snippet = ((row.querySelector('.y2') || {}).textContent || '').replace(/^\s*-\s*/, '').trim();
        const time = ((row.querySelector('.xW span, .xW') || {}).textContent || '').trim();
        mails.push({
          from: fromEl ? fromEl.textContent : '',
          subject, snippet, time,
          unread: row.classList.contains('zE'),
          code: findCode(subject + ' ' + snippet),
        });
      });

      const all = GM_getValue(KEY, { accounts: {} });
      const prev = all.accounts[email];
      if (!prev || JSON.stringify(prev.mails) !== JSON.stringify(mails)) {
        all.accounts[email] = { mails, updated: Date.now() };
        GM_setValue(KEY, all);
      }
    }

    scan();
    setInterval(scan, 4000);
    return;
  }

  // ---------- GitHub Pages সাইটে ----------
  function send(data) {
    window.postMessage({ source: 'gmail-code-viewer', payload: data }, '*');
  }
  window.addEventListener('message', (e) => {
    if (e.source === window && e.data && e.data.source === 'gmail-code-page') {
      if (e.data.type === 'request') send(GM_getValue(KEY, { accounts: {} }));
      if (e.data.type === 'forget') {
        const all = GM_getValue(KEY, { accounts: {} });
        delete all.accounts[e.data.email];
        GM_setValue(KEY, all);
      }
    }
  });
  GM_addValueChangeListener(KEY, (_n, _o, v) => send(v));
  send(GM_getValue(KEY, { accounts: {} }));
})();
