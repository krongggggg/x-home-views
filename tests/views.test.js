const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { JSDOM } = require('jsdom');
const source = readFileSync('extension/views.js', 'utf8');

function setup(t, path = '/home') {
  const { window } = new JSDOM('<main></main>', {
    url: 'https://x.com' + path,
    runScripts: 'outside-only'
  });
  t.after(() => window.close());
  const { document } = window;
  const frames = [];
  window.requestAnimationFrame = cb => frames.push(cb);
  async function flush() {
    for (let i = 0; i < 6; i++) {
      await Promise.resolve();
      if (!frames.length) return;
      frames.shift()();
    }
    assert.fail('DOM did not settle');
  }
  function add(tweet, id = tweet.id_str) {
    const article = document.createElement('article');
    article.dataset.testid = 'tweet';
    article.innerHTML = `<a href="/test/status/${id}"><time></time></a>
      <div role="group">
        <div><button data-testid="reply"><svg></svg></button></div>
        <div><button data-testid="like"></button></div>
        <div><button data-testid="bookmark"></button></div>
      </div>`;
    article.__reactFiber$test = { return: { memoizedProps: {tweet} } };
    document.querySelector('main').append(article);
    return article;
  }
  window.eval(source);
  return {window, add, flush};
}

function post(count, id = '1899000000000000001') {
  return { id_str: id, views: { count } };
}

test('pointer entry shows the exact count immediately outside the article', async t => {
  const {add, flush, window} = setup(t);
  const a = add(post('12345'));
  await flush();
  const badge = a.querySelector('.xh-views');
  assert.equal(badge.previousElementSibling.firstChild.dataset.testid, 'like');
  assert.equal(badge.nextElementSibling.firstChild.dataset.testid, 'bookmark');
  assert.equal(badge.textContent, '1.2만');
  assert.equal(badge.title, '');
  assert.equal(badge.getAttribute('aria-label'), '조회수 12,345회');
  badge.dispatchEvent(new window.Event('pointerenter'));
  const tip = window.document.querySelector('body > .xh-views-tooltip');
  assert.equal(tip.textContent, '조회수 12,345회');
  badge.dispatchEvent(new window.Event('pointerleave'));
  assert.equal(tip.isConnected, false);
});

test('tooltip follows count updates and disappears when a post is removed', async t => {
  const {add, flush, window} = setup(t);
  const tweet = post(329896);
  const a = add(tweet);
  await flush();
  const badge = a.querySelector('.xh-views');
  badge.dispatchEvent(new window.Event('pointerenter'));
  const tip = window.document.querySelector('.xh-views-tooltip');
  assert.equal(tip.textContent, '조회수 329,896회');
  tweet.views.count++;
  a.querySelector('button').setAttribute('aria-label', 'Reply');
  await flush();
  assert.equal(tip.textContent, '조회수 329,897회');
  a.remove();
  await flush();
  assert.equal(tip.isConnected, false);
});

test('focus shows the tooltip, Escape and scrolling dismiss it', async t => {
  const {window, add, flush} = setup(t);
  const a = add(post(0));
  await flush();
  const badge = a.querySelector('.xh-views');
  badge.focus();
  const tip = window.document.querySelector('.xh-views-tooltip');
  assert.equal(tip.textContent, '조회수 0회');
  window.dispatchEvent(new window.KeyboardEvent('keydown', {key:'Escape'}));
  assert.equal(tip.isConnected, false);
  badge.dispatchEvent(new window.Event('pointerenter'));
  assert.equal(tip.isConnected, true);
  window.dispatchEvent(new window.Event('scroll'));
  assert.equal(tip.isConnected, false);
});

test('new posts, recycled cells and action bar rerenders', async t => {
  const {add, flush} = setup(t);
  await flush();
  const a = add(post(0));
  await flush();
  assert.equal(a.querySelector('.xh-views').textContent, '0');
  a.querySelector('a').href = '/writer/status/1899000000000000002';
  await flush();
  assert.equal(a.querySelector('.xh-views'), null);
  a.__reactFiber$test.return.memoizedProps.tweet = post(9999, '1899000000000000002');
  a.querySelector('button[data-testid=like]').dataset.testid = 'unlike';
  await flush();
  assert.equal(a.querySelector('.xh-views').textContent, '9,999');
  a.querySelector('.xh-views').remove();
  await flush();
  assert.equal(a.querySelectorAll('.xh-views').length, 1);
});

test('uses the original for reposts and ignores quotes', async t => {
  const {add, flush} = setup(t);
  const original = { ...post(70), quoted_status: post(450, '456') };
  const repost = add({...post(1, '123'), retweeted_status: original}, original.id_str);
  const quote = add(original);
  await flush();
  for (const a of [repost, quote]) assert.equal(a.querySelector('.xh-views').textContent, '70');
});

test('missing, invalid and already visible counts', async t => {
  const {add, flush} = setup(t);
  const invalid = [null, undefined, '', false, NaN, -3, '4.5', '12k'].map(n => add(post(n)));
  const missing = add(post(75));
  delete missing.__reactFiber$test;
  const native = add(post(75));
  await flush();
  const link = native.ownerDocument.createElement('a');
  link.href = '/test/status/123/analytics';
  native.querySelector('[role=group]').append(link);
  await flush();
  for (const a of [...invalid, missing, native]) assert.equal(a.querySelector('.xh-views'), null);
});

test('respects the currently committed React tree', async t => {
  const {add, flush} = setup(t);
  const a = add(post(100));
  const root = a.__reactFiber$test.return;
  root.alternate = {memoizedProps: {tweet: post(222)}};
  root.stateNode = { current: root.alternate };
  a.__reactFiber$test.alternate = {return: root.alternate};
  await flush();
  assert.equal(a.querySelector('.xh-views').textContent, '222');
});

test('navigation to and from home without reloading the document', async t => {
  const {window, add, flush} = setup(t, '/explore');
  const article = add(post(27));
  await flush();
  assert.equal(article.querySelector('.xh-views'), null);
  for (const path of ['/home?foo=1', '/test/status/123', '/home']) {
    window.history.pushState(null, '', path);
    window.dispatchEvent(new window.PopStateEvent('popstate'));
    await flush();
    assert.equal(article.querySelectorAll('.xh-views').length, path.startsWith('/home') ? 1 : 0);
  }
});
