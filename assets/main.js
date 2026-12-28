(() => {
  const toggle = document.getElementById('toggle');
  const nav = document.getElementById('nav');
  const modal = document.getElementById('window');
  const pane = modal.querySelector('.pane');
  const closeButton = modal.querySelector('.close');
  let opener;

  function showMenu(open) {
    nav.classList.toggle('visible', open);
    toggle.setAttribute('aria-expanded', open);
    toggle.textContent = open ? 'Close' : 'Menu';
  }
  toggle.addEventListener('click', () => showMenu(!nav.classList.contains('visible')));
  document.addEventListener('click', e => {
    if (!toggle.contains(e.target)) showMenu(false);
    if (e.target.closest('a[href^="#"]') && !modal.open) opener = e.target.closest('a');
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('visible')) {
      showMenu(false);
      toggle.focus();
    }
  });
  matchMedia('(max-width:900px)').addEventListener('change', () => showMenu(false));

  function render() {
    const key = location.hash.slice(1);
    const section = document.getElementById(key);
    if (!(section instanceof HTMLTemplateElement)) {
      if (modal.open) modal.close();
      return;
    }
    const link = document.querySelector('nav a[href="#' + key + '"]');
    modal.className = link.classList[1] || 'lilac';
    document.getElementById('title').textContent = link.lastElementChild?.textContent || link.textContent;
    pane.replaceChildren(section.content.cloneNode(true));
    pane.querySelectorAll('a[href^="https:"]').forEach(el => {
      el.target = '_blank';
      el.rel = 'noopener noreferrer';
    });
    pane.scrollTop = 0;
    if (!modal.open) modal.showModal();
    closeButton.focus({preventScroll:true});
  }
  function dismiss() {
    if (location.hash) history.replaceState(null,'',location.pathname + location.search);
    modal.close();
    const focusTarget = opener?.offsetWidth ? opener : toggle.offsetWidth ? toggle : document.querySelector('.brand');
    focusTarget.focus({preventScroll:true});
  }
  modal.addEventListener('cancel', e => {e.preventDefault(); dismiss()});
  closeButton.addEventListener('click', dismiss);
  modal.addEventListener('click', e => {
    if (e.target !== modal) return;
    const rect = modal.getBoundingClientRect();
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) dismiss();
  });
  pane.addEventListener('click', async e => {
    if (e.target.id !== 'copy') return;
    const mail = pane.querySelector('.mail');
    const notice = pane.querySelector('#notice');
    try {
      await navigator.clipboard.writeText(mail.textContent);
      notice.textContent = 'Email copied.';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(mail);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      notice.textContent = 'Email selected. Use your device’s copy command.';
    }
  });
  window.addEventListener('hashchange', render);
  render();
})();

// Draw a matching pair of native cursors on a two-pixel grid. The browser
// handles tracking and hit testing, including inside the modal dialog.
(() => {
  const colors = {x:'#24132f', w:'#fffbff', l:'#d9b4ff', p:'#fa94cb'};
  function cursor(name, rows, tipX, fallback) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 32;
    const ctx = canvas.getContext('2d');
    rows.forEach((row, y) => [...row].forEach((cell, x) => {
      if (!colors[cell]) return;
      ctx.fillStyle = colors[cell];
      ctx.fillRect(x * 2, y * 2, 2, 2);
    }));
    const value = 'url("' + canvas.toDataURL() + '") ' + tipX + ' 1, ' + fallback;
    document.documentElement.style.setProperty('--' + name, value);
  }
  cursor('arrow', [
    'x',
    'xx',
    'xwx',
    'xwwx',
    'xwwwx',
    'xwwwwx',
    'xwwwwwx',
    'xwwwwwwx',
    'xwwwwwwwx',
    'xwwwwwwllx',
    'xwwwlxxxxxx',
    'xwwxwlx',
    'xlxxwlx',
    'xx..xwlx',
    '....xllx',
    '.....xx'
  ], 1, 'default');
  cursor('hand', [
    '.....xx',
    '....xwwx',
    '....xwlx',
    '....xwlx',
    '....xwlxxx',
    '....xwlxwwxxx',
    '....xwwxwwxwwxx',
    '.xx.xwwwwwwwwwwx',
    'xwwxxwwwwwwwwwlx',
    'xlwwwwwwwwwwwwlx',
    '.xlwwwwwwwwwwllx',
    '..xlwwwwwwwwllx',
    '...xlllllllllx',
    '....xxxxxxxxx',
    '....xplllwwpx',
    '....xxxxxxxxx'
  ], 12, 'pointer');
})();
