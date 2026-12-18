(() => {
  const dialog = document.querySelector('#bookmark-account');
  const openers = document.querySelectorAll('[data-bookmark-account]');
  const signIn = dialog.querySelector('#bookmark-sign-in');
  const verify = dialog.querySelector('#bookmark-verify');
  const profile = dialog.querySelector('#bookmark-profile');
  const status = dialog.querySelector('#bookmark-account-status');
  const serviceUrl = document.querySelector('meta[name="bookmark-service-url"]').content.trim();
  const publicKey = document.querySelector('meta[name="bookmark-publishable-key"]').content.trim();
  const configured = /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(serviceUrl) && publicKey.startsWith('sb_publishable_');
  const prefix = 'svecha-reading-';
  const books = Object.keys(workshopWorks);
  let connection;
  let session;
  let pendingEmail = '';
  let busy = false;
  let syncTimer;
  let syncing;
  let needsSync = false;

  function connect() {
    connection ||= new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.117.1/dist/umd/supabase.js';
      script.integrity = 'sha384-K1nraABOP/zFehpLIUksXebbs7jMpB8gYMlb+uhVKZcWT/9Vkq1+qhv6ndC+1Yuz';
      script.crossOrigin = 'anonymous';
      script.onload = () => {
        try {
          resolve(window.supabase.createClient(serviceUrl, publicKey, {
            auth: { detectSessionInUrl: false, storageKey: 'svecha-bookmark-profile' },
          }));
        } catch (error) { reject(error); }
      };
      script.onerror = reject;
      document.head.append(script);
    }).catch(error => {
      connection = undefined;
      throw error;
    });
    return connection;
  }

  function render() {
    signIn.hidden = Boolean(session || pendingEmail);
    verify.hidden = !pendingEmail || Boolean(session);
    profile.hidden = !session;
    for (const opener of openers) opener.textContent = session ? 'Мои закладки' : 'Сохранить закладки';
    const name = dialog.querySelector('#bookmark-profile-name');
    name.textContent = session ? session.user.user_metadata.nickname || session.user.email : '';
    for (const control of dialog.querySelectorAll('input, button:not([aria-label="Закрыть профиль"])')) {
      control.disabled = !configured || busy;
    }
  }

  function readLocal(work) {
    try {
      return JSON.parse(localStorage.getItem(prefix + work + '-1') || '{}') || {};
    } catch { return {}; }
  }

  function bookmarkDate(state) {
    const date = Number(state.bookmarkChangedAt || state.bookmark?.date);
    return Number.isSafeInteger(date) && date > 0 ? date : 0;
  }

  async function copyBookmarks() {
    const client = await connect();
    const { data: rows, error } = await client.from('svecha_bookmarks').select('work, bookmark, changed_at');
    if (error) throw error;
    const remote = new Map(rows.map(row => [row.work, row]));
    const updates = [];
    for (const work of books) {
      const key = prefix + work + '-1';
      const local = readLocal(work);
      const date = bookmarkDate(local);
      const row = remote.get(work);
      const remoteDate = Number(row?.changed_at || 0);
      if (remoteDate > date) {
        if (row.bookmark) {
          local.bookmark = row.bookmark;
          delete local.skipAutoBookmark;
        } else {
          delete local.bookmark;
          local.skipAutoBookmark = true;
        }
        local.bookmarkChangedAt = remoteDate;
        localStorage.setItem(key, JSON.stringify(local));
      } else if (date > remoteDate) {
        updates.push({ work, bookmark: local.bookmark || null, changed_at: date });
      }
    }
    if (updates.length) {
      const result = await client.rpc('save_svecha_bookmarks', { updates });
      if (result.error) throw result.error;
    }
  }

  function sync() {
    if (!session) return Promise.resolve();
    needsSync = true;
    syncing ||= (async () => {
      while (needsSync && session) {
        needsSync = false;
        await copyBookmarks();
      }
    })().then(() => {
      status.textContent = 'Закладки сохранены в профиле.';
    }).catch(() => {
      status.textContent = 'Синхронизация пока не удалась. Закладки сохранены в этом браузере.';
    }).finally(() => { syncing = undefined; });
    return syncing;
  }

  async function run(action, failure) {
    if (busy) return;
    busy = true;
    status.textContent = '';
    render();
    try {
      const client = await connect();
      await action(client);
    } catch {
      status.textContent = failure;
    } finally {
      busy = false;
      render();
    }
  }

  for (const opener of openers) opener.addEventListener('click', () => {
    render();
    dialog.showModal();
    if (!configured) {
      status.textContent = 'В этой версии закладки сохраняются в браузере. Вход по почте появится после подключения сервиса.';
      return;
    }
    void run(async client => {
      const result = await client.auth.getSession();
      if (result.error) throw result.error;
      session = result.data.session;
      if (session) await sync();
    }, 'Профиль пока недоступен. Попробуй позже.');
  });
  signIn.addEventListener('submit', event => {
    event.preventDefault();
    if (!configured) return;
    const email = signIn.elements.email.value.trim();
    const nickname = signIn.elements.nickname.value.trim();
    void run(async client => {
      const { error } = await client.auth.signInWithOtp({
        email,
        options: { shouldCreateUser: Boolean(nickname), data: nickname ? { nickname } : {} },
      });
      if (error) throw error;
      pendingEmail = email;
      verify.elements.code.value = '';
      status.textContent = 'Код отправлен. Проверь почту.';
    }, 'Код не отправлен. Проверь почту. Для первого входа укажи никнейм.');
  });
  verify.addEventListener('submit', event => {
    event.preventDefault();
    const token = verify.elements.code.value.trim();
    if (!pendingEmail) return;
    void run(async client => {
      const { data, error } = await client.auth.verifyOtp({ email: pendingEmail, token, type: 'email' });
      if (error || !data.session) throw error || new Error('Missing account session');
      session = data.session;
      pendingEmail = '';
      verify.reset();
      signIn.reset();
      await sync();
    }, 'Проверь код. Если срок действия истёк, запроси новый.');
  });
  dialog.querySelector('#bookmark-change-email').addEventListener('click', () => {
    pendingEmail = '';
    verify.reset();
    status.textContent = '';
    render();
    signIn.elements.email.focus();
  });
  dialog.querySelector('#sync-bookmarks').addEventListener('click', () => void sync());
  dialog.querySelector('#bookmark-sign-out').addEventListener('click', () => {
    void run(async client => {
      await syncing;
      const { error } = await client.auth.signOut({ scope: 'local' });
      if (error) throw error;
      session = undefined;
      status.textContent = 'Ты вышел из профиля. Закладки доступны в этом браузере.';
    }, 'Не удалось выйти из профиля. Попробуй ещё раз.');
  });
  window.addEventListener('storage', event => {
    if (!session || !event.key?.startsWith(prefix)) return;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(sync, 500);
  });
  window.addEventListener('online', () => void sync());
})();
