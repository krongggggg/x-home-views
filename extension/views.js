(() => {
  'use strict';

  const ARTICLE = 'article[data-testid="tweet"]';
  const BADGE = '.xh-views';
  const exact = new Intl.NumberFormat('en-US');
  const compact = new Intl.NumberFormat('en-US', {
    notation: 'compact', maximumFractionDigits: 1
  });

  // React keeps two trees. Use the committed one when the DOM node points
  // at an older render (for instance, after X recycles a timeline cell).
  function currentFiber(element) {
    const key = Object.keys(element).find(k => k.startsWith('__reactFiber$'));
    const fiber = key && element[key];
    if (!fiber?.alternate) return fiber;
    let root = fiber;
    while (root.return) root = root.return;
    return root.stateNode?.current === root.alternate ? fiber.alternate : fiber;
  }

  function readCount(article, id) {
    // Never borrow the count from a quoted post, thread or adjacent card.
    let node = currentFiber(article);
    for (let i = 0; node && i < 36; i++, node = node.return) {
      const tweet = node.memoizedProps?.tweet;
      if (!tweet) continue;
      for (const post of [tweet, tweet.retweeted_status]) {
        if ((post?.id_str ?? post?.rest_id) !== id) continue;
        const value = post.views?.count;
        if (typeof value === 'string' && !/^\d+$/.test(value)) continue;
        if (typeof value !== 'number' && typeof value !== 'string') continue;
        const count = Number(value);
        if (Number.isSafeInteger(count) && count >= 0) return count;
      }
    }
  }

  // Render outside the timeline so X's clipped, translated cells cannot hide it.
  const tooltip = document.createElement('div');
  tooltip.className = 'xh-views-tooltip';
  tooltip.setAttribute('role', 'tooltip');
  tooltip.lang = 'en';
  tooltip.dir = 'ltr';
  let activeBadge;

  function hideTooltip() {
    if (!activeBadge) return;
    activeBadge = undefined;
    tooltip.remove();
  }

  function showTooltip(badge) {
    activeBadge = badge;
    tooltip.textContent = badge.getAttribute('aria-label');
    if (!tooltip.isConnected) document.body.append(tooltip);
    const rect = badge.lastElementChild.getBoundingClientRect();
    const { width, height } = tooltip.getBoundingClientRect();
    const left = rect.left + (rect.width - width) / 2;
    const top = rect.top - height - 8;
    tooltip.style.left = Math.max(8, Math.min(left, document.documentElement.clientWidth - width - 8)) + 'px';
    tooltip.style.top = (top >= 8 ? top : rect.bottom + 8) + 'px';
  }

  function createBadge() {
    const badge = document.createElement('div');
    badge.className = 'xh-views';
    badge.setAttribute('role', 'img');
    badge.lang = 'en';
    badge.dir = 'ltr';
    badge.tabIndex = 0;
    const show = () => showTooltip(badge);
    const hide = () => { if (activeBadge === badge) hideTooltip(); };
    badge.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'touch') show();
    });
    badge.addEventListener('pointerleave', hide);
    badge.addEventListener('pointercancel', hide);
    badge.addEventListener('focus', show);
    badge.addEventListener('blur', hide);
    const ns = 'http://www.w3.org/2000/svg';
    const chart = document.createElementNS(ns, 'svg');
    chart.setAttribute('viewBox', '0 0 24 24');
    chart.setAttribute('aria-hidden', 'true');
    const bars = document.createElementNS(ns, 'path');
    bars.setAttribute('d', 'M3 10h2.5v11H3zM8.2 3h2.5v18H8.2zM13.4 13h2.5v8h-2.5zM18.6 7h2.5v14h-2.5z');
    chart.append(bars);
    badge.append(chart, document.createElement('span'));
    return badge;
  }

  function update(article) {
    const existing = article.querySelector(BADGE);
    const time = article.querySelector('a[href*="/status/"] time');
    const id = time?.closest('a').pathname.match(/\/status\/(\d+)(?:\/|$)/)?.[1];
    const like = article.querySelector('[data-testid="like"], [data-testid="unlike"]');
    const bar = like?.closest('[role="group"]');
    if (!id || !bar || bar.querySelector('a[href*="/analytics"], [data-testid="views"]')) {
      existing?.remove();
      return;
    }
    const count = readCount(article, id);
    if (count === undefined) {
      existing?.remove();
      return;
    }

    let slot = like;
    while (slot.parentElement !== bar) slot = slot.parentElement;
    const badge = existing ?? createBadge();
    const label = `${exact.format(count)} ${count === 1 ? 'view' : 'views'}`;
    if (badge.getAttribute('aria-label') !== label) {
      badge.setAttribute('aria-label', label);
      badge.lastElementChild.textContent = count < 1000 ? exact.format(count) : compact.format(count);
    }
    const icon = bar.querySelector('[data-testid="reply"] svg, [data-testid="bookmark"] svg');
    if (icon) badge.style.color = getComputedStyle(icon).color;
    if (slot.nextElementSibling !== badge) slot.after(badge);
    if (activeBadge === badge) showTooltip(badge);
  }

  const pending = new Set();
  let frame;
  let home = false;
  function schedule() {
    if (!frame) frame = requestAnimationFrame(flush);
  }
  function flush() {
    frame = 0;
    const onHome = /^\/home\/?$/.test(location.pathname);
    if (home !== onHome) {
      home = onHome;
      if (home) document.querySelectorAll(ARTICLE).forEach(a => pending.add(a));
      else document.querySelectorAll(BADGE).forEach(el => el.remove());
    }
    if (home) {
      for (const article of pending) {
        if (article.isConnected) update(article);
      }
    }
    if (activeBadge && !activeBadge.isConnected) hideTooltip();
    pending.clear();
  }

  // X navigates without a full page reload and mounts more posts on scroll.
  const observer = new MutationObserver(records => {
    if (!home) {
      if (location.pathname.startsWith('/home')) schedule();
      return;
    }
    for (const record of records) {
      const article = record.target.closest(ARTICLE);
      if (article) pending.add(article);
      else for (const node of record.addedNodes) {
        if (node.nodeType !== Node.ELEMENT_NODE) continue;
        if (node.matches(ARTICLE)) pending.add(node);
        else node.querySelectorAll(ARTICLE).forEach(a => pending.add(a));
      }
    }
    if (activeBadge && !activeBadge.isConnected) hideTooltip();
    if (pending.size || !location.pathname.startsWith('/home')) schedule();
  });
  window.addEventListener('scroll', hideTooltip, { capture: true, passive: true });
  window.addEventListener('resize', hideTooltip);
  window.addEventListener('blur', hideTooltip);
  window.addEventListener('keydown', event => {
    if (activeBadge && event.key === 'Escape') hideTooltip();
  });
  observer.observe(document.documentElement, {
    subtree: true, childList: true, attributeFilter: ['href', 'data-testid', 'aria-label']
  });
  window.navigation?.addEventListener('navigatesuccess', schedule);
  window.addEventListener('popstate', schedule);
  schedule();
})();
