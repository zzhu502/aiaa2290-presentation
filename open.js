'use strict';
(async () => {
  const state = document.querySelector('#status');
  const params = new URLSearchParams(location.hash.slice(1));
  const path = params.get('open');
  const keyText = params.get('k') || '';
  const pages = new Map([
    ['slides', 'index.html'],
    ['lab', 'demo/interactive_demo.html#perception'],
    ['safeguards', 'demo/interactive_demo.html#safeguards']
  ]);
  if (!pages.has(path) || !/^[A-Za-z0-9_-]{43}$/.test(keyText)) {
    state.textContent = 'Open a full link from the final page of the presentation PDF.';
    return;
  }
  if (!navigator.serviceWorker || !window.caches || !window.crypto?.subtle) {
    state.textContent = 'Open this link in a current Chrome, Edge, Firefox or Safari browser. The PDF also contains an offline copy of the slides and lab.';
    return;
  }
  const site = new URL('./', location.href);
  const contentRoot = new URL('classroom-196ce9483446b217/', site);
  function waitForControl() {
    if (navigator.serviceWorker.controller) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => { navigator.serviceWorker.removeEventListener('controllerchange', change); reject(new Error('Worker activation timed out.')); }, 18000);
      function change() {
        if (!navigator.serviceWorker.controller) return;
        clearTimeout(timeout);
        navigator.serviceWorker.removeEventListener('controllerchange', change);
        resolve();
      }
      navigator.serviceWorker.addEventListener('controllerchange', change);
      change();
    });
  }
  const decode = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  try {
    await navigator.serviceWorker.register(new URL('reader.js',site), {scope:site.pathname});
    await navigator.serviceWorker.ready;
    await waitForControl();
    const key = await crypto.subtle.importKey('raw',decode(keyText.replace(/-/g,'+').replace(/_/g,'/')+'='),'AES-GCM',false,['decrypt']);
    const response = await fetch(new URL('course.bin',site));
    if (!response.ok) throw new Error('Classroom package unavailable.');
    const enc = new Uint8Array(await response.arrayBuffer());
    const data = new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:enc.subarray(0,12)},key,enc.subarray(12)));
    const manifestBytes = new DataView(data.buffer).getUint32(0);
    const items = JSON.parse(new TextDecoder().decode(data.subarray(4,4+manifestBytes)));
    let offset = 4 + manifestBytes;
    const cache = await caches.open(contentRoot.href);
    const writes = items.map(([name,type,size]) => {
      const body = data.slice(offset,offset+size);
      offset += size;
      return cache.put(new URL(name,contentRoot),new Response(body,{headers:{'Content-Type':type,'Referrer-Policy':'no-referrer'}}));
    });
    if (offset !== data.length) throw new Error('Incomplete package.');
    await Promise.all(writes);
    const frame = document.createElement('iframe');
    frame.title = path === 'slides' ? 'Interactive presentation' : 'Classroom decision lab';
    frame.allow = 'fullscreen';
    frame.allowFullscreen = true;
    frame.addEventListener('load', () => { document.querySelector('main').hidden = true; frame.focus(); });
    frame.src = new URL(pages.get(path),contentRoot);
    document.body.appendChild(frame);
  } catch {
    state.textContent = 'The classroom materials could not open. Try the complete PDF link in a regular browser window, or use the offline copy attached to the PDF.';
  }
})();
