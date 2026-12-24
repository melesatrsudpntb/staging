/* C13 web hosting boundary. No app/network mutation before scope and config checks. */
(async () => {
  'use strict';
  const o = "https://melesatrsudpntb.github.io", ref = "tcdafjthpwkygtcbrume", scope = "/staging/pasien/", worker = "/staging/pasien/sw.js", entry = "/staging/pasien/app-9c15067473a63a95.js", kind = "patient", revision = "2045a57bab8c716d";
  const notice = document.getElementById('web-staging-bootstrap');
  const mount = document.getElementById('web-staging-content');
  const fail = () => {
    notice.textContent = 'Staging belum siap atau koneksi bermasalah. Pastikan internet aktif, lalu muat ulang. Jangan lanjutkan transaksi pada halaman ini.';
    const button = document.createElement('button'); button.type = 'button'; button.textContent = 'Muat ulang';
    button.addEventListener('click', () => location.reload()); notice.append(' ', button);
  };
  try {
    if (location.origin !== o || ![scope, scope+'index.html'].includes(location.pathname)) throw Error('path');
    if (location.pathname !== scope) { location.replace(scope+location.search+location.hash); return; }
    if (!isSecureContext || !navigator.serviceWorker) throw Error('sw');
    const sw = navigator.serviceWorker;
    const scriptURL = new URL(worker, o).href;
    const reg = await sw.register(scriptURL, {scope, updateViaCache:'none'});
    if (reg.scope !== o+scope) throw Error('scope');
    // First navigation may be under the root production worker. Do not start app until the exact staging worker controls this page.
    await new Promise((resolve,reject) => {
      const timeout = setTimeout(() => finish(false), 15000);
      const check = () => { if (sw.controller?.scriptURL === scriptURL && sw.controller.state === 'activated') finish(true); };
      const changed = () => { check(); sw.controller?.addEventListener('statechange', check, {once:true}); };
      function finish(ok){ clearTimeout(timeout); sw.removeEventListener('controllerchange',changed); ok?resolve():reject(Error('worker_not_ready')); }
      sw.addEventListener('controllerchange',changed); changed();
    });
    const response = await fetch('/staging/melesat-config.json', {cache:'no-store',redirect:'error',credentials:'omit'});
    if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) throw Error('config');
    const conf = await response.json();
    const token = String(conf.publishableKey || '').split('.');
    if(token.length!==3) throw Error('key');
    const claims=JSON.parse(atob(token[1].replace(/-/g,'+').replace(/_/g,'/')));
    if (conf.backendProvider!=='supabase'||conf.environment!=='QA'||conf.origin!==o||conf.projectRef!==ref||
        conf.apiUrl!=='https://'+ref+'.supabase.co/functions/v1/melesat'||claims.ref!==ref||claims.role!=='anon'||claims.iss!=='supabase'||claims.exp<=Date.now()/1000) throw Error('target');
    Object.defineProperty(window,'MELESAT_CONFIG',{value:Object.freeze(conf),writable:false,configurable:false});
    const load = (src,module=false) => new Promise((resolve,reject) => {
      const el=document.createElement('script'); if(module)el.type='module'; el.src=src; el.onload=resolve; el.onerror=reject; document.body.append(el);
    });
    if (kind==='staff') await load('/staging/vendor/qrcode.min.js');
    // Patient workflow initializes its DOM synchronously. Reveal shell only after configuration validation.
    if (mount) mount.hidden=false;
    await load(entry,kind==='staff');
    notice.hidden=true;
    document.documentElement.dataset.melesatWebReady=revision;
  } catch { if(mount)mount.hidden=true; fail(); }
})();
