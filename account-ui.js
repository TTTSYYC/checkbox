import { CalendarAccount, calendarRecords } from './account-sync.js';
import { calendarBackend } from './firebase-calendar.js';

const copy = {
  guest: ['使用 Google 帳號，讓手機和電腦同步。', 'Sign in with Google to sync across devices.'],
  loading: ['正在讀取帳號資料。', 'Loading your calendar.'],
  ready: ['已同步。', 'Synced.'],
  saving: ['正在同步變更。', 'Syncing changes.'],
  offline: ['目前離線，重新連線後會繼續同步。', 'Offline. Sync will resume when connected.'],
  error: ['同步失敗。請保留此頁面並檢查連線。', 'Sync failed. Keep this page open and check your connection.'],
  signInError: ['登入失敗。請確認瀏覽器允許 Google 登入視窗後再試。', 'Sign-in failed. Allow the Google sign-in popup and try again.'],
  switchError: ['帳號切換失敗，請重試。', 'Could not change accounts. Please try again.'],
  signOutError: ['登出失敗，請重試。', 'Sign-out failed. Please try again.'],
  importing: ['正在匯入此瀏覽器的資料。', 'Importing data from this browser.'],
  imported: ['匯入完成。', 'Import complete.'],
  importError: ['匯入中斷，重新連線後可再試。', 'Import interrupted. Reconnect and try again.'],
};

function localText(zh, en) {
  return document.documentElement.lang === 'en' ? en : zh;
}

function googleAvatarUrl(account) {
  const photo = account?.providerData?.find(provider => provider.providerId === 'google.com')?.photoURL || account?.photoURL;
  if (!photo) return null;
  try {
    const url = new URL(photo);
    if (url.protocol === 'https:' && /(^|\.)googleusercontent\.com$/i.test(url.hostname)) return url.href;
  } catch {}
  return null;
}

async function initializeAccountUi(config) {
  const version = 'https://www.gstatic.com/firebasejs/13.4.0/';
  const [firebase, authSdk, firestore] = await Promise.all([
    import(version + 'firebase-app.js'),
    import(version + 'firebase-auth.js'),
    import(version + 'firebase-firestore.js'),
  ]);
  const app = firebase.initializeApp(config);
  const auth = authSdk.getAuth(app);
  const db = firestore.initializeFirestore(app, {
    localCache: firestore.persistentLocalCache({ tabManager: firestore.persistentMultipleTabManager() }),
  });
  const button = document.getElementById('account-button');
  const buttonLabel = document.getElementById('account-button-label');
  const avatar = document.getElementById('account-avatar');
  const avatarFallback = document.getElementById('account-avatar-fallback');
  const dialog = document.getElementById('account-dialog');
  const email = document.getElementById('account-email');
  const signIn = document.getElementById('account-sign-in');
  const switchAccount = document.getElementById('account-switch');
  const signOut = document.getElementById('account-sign-out');
  const importButton = document.getElementById('account-import');
  const message = document.getElementById('account-status');
  let session = null;
  let user = null;
  let mode = 'guest';
  let busy = false;

  function showAvatar(loaded) {
    avatar.hidden = !user || !loaded;
    avatarFallback.hidden = !user || loaded;
  }

  avatar.addEventListener('load', () => showAvatar(avatar.naturalWidth > 0));
  avatar.addEventListener('error', () => showAvatar(false));

  function render(status = mode) {
    mode = status;
    const accountLabel = localText('帳號與同步', 'Account and sync');
    const signInLabel = localText('登入同步', 'Sign in to sync');
    button.toggleAttribute('data-signed-in', !!user);
    buttonLabel.hidden = !!user;
    buttonLabel.textContent = signInLabel;
    button.setAttribute('aria-label', user ? accountLabel : signInLabel);
    button.dataset.syncStatus = status;
    document.getElementById('account-title').textContent = user ? accountLabel : signInLabel;
    signIn.hidden = !!user;
    signIn.disabled = busy;
    signIn.setAttribute('aria-label', localText('使用 Google 登入', 'Sign in with Google'));
    switchAccount.textContent = localText('變更帳號', 'Change account');
    switchAccount.hidden = !user;
    signOut.textContent = localText('登出', 'Sign out');
    importButton.textContent = localText('匯入此瀏覽器的資料', 'Import data from this browser');
    email.hidden = !user?.email;
    email.textContent = user?.email || '';
    signOut.hidden = !user;
    signOut.disabled = busy || status === 'saving' || !!session?.pending;
    switchAccount.disabled = signOut.disabled;
    importButton.hidden = !session?.current || !calendarRecords(loadLocal().state).size;
    importButton.disabled = busy || mode === 'saving' || mode === 'offline';
    message.hidden = status === 'guest';
    message.textContent = localText(...copy[status]);
  }

  authSdk.onAuthStateChanged(auth, account => {
    session?.close();
    session = null;
    if (cloud.account) cloud.showAccount(null);
    user = account;
    showAvatar(false);
    const photo = googleAvatarUrl(account);
    if (photo) {
      avatar.src = photo;
      if (avatar.complete) showAvatar(avatar.naturalWidth > 0);
    } else {
      avatar.removeAttribute('src');
    }
    button.hidden = false;
    if (!account) {
      render('guest');
      return;
    }
    render('loading');
    session = new CalendarAccount(account.uid, calendarBackend(db, firestore, account.uid), (nextAccount, state) => {
      if (!QuietDays.validBackup(state)) return false;
      cloud.showAccount(nextAccount, state);
      return true;
    }, status => render(mode === 'importing' ? mode : status));
    session.start();
  });

  async function chooseGoogleAccount(switching) {
    if (busy || (switching && switchAccount.disabled)) return;
    busy = true;
    render();
    try {
      const provider = new authSdk.GoogleAuthProvider();
      if (switching) provider.setCustomParameters({ prompt: 'select_account' });
      await authSdk.signInWithPopup(auth, provider);
      dialog.close();
    } catch (error) {
      if (error.code !== 'auth/popup-closed-by-user' && error.code !== 'auth/cancelled-popup-request') {
        render(switching ? 'switchError' : 'signInError');
      }
    } finally {
      busy = false;
      render();
      if (!dialog.open) button.focus();
    }
  }
  button.onclick = () => {
    render();
    dialog.showModal();
  };
  signIn.onclick = () => chooseGoogleAccount(false);
  switchAccount.onclick = () => chooseGoogleAccount(true);
  signOut.onclick = async () => {
    busy = true;
    render();
    try {
      await authSdk.signOut(auth);
      dialog.close();
    } catch {
      render('signOutError');
    } finally {
      busy = false;
      render();
      if (!dialog.open) button.focus();
    }
  };
  importButton.onclick = async () => {
    busy = true;
    render('importing');
    try {
      await session.importGuest(loadLocal().state);
      render('imported');
    } catch {
      render('importError');
    } finally {
      busy = false;
      render();
    }
  };
  document.addEventListener('quiet-language-change', () => render());
}

async function initializeConfiguredAccountUi() {
  const response = await fetch(new URL('./firebase-config.json', import.meta.url));
  if (!response.ok) throw new Error('Firebase Web App configuration is unavailable');
  const config = await response.json();
  if (!config) return;
  if (!['apiKey', 'authDomain', 'projectId', 'appId'].every(key => typeof config[key] === 'string' && config[key].trim())) {
    throw new Error('Incomplete Firebase Web App configuration');
  }
  await initializeAccountUi(config);
}

initializeConfiguredAccountUi().catch(error => console.error('Checkbox sync initialization failed:', error.code || error.message));
