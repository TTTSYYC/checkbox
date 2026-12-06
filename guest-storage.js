function normalizeState(input){
  const state=JSON.parse(JSON.stringify(input||{version:1,tasks:[],plants:[],notes:[]}));state.version=1;state.notes=state.notes||[];
  for(const note of state.notes)if(note.id==='notes-main'&&note.text&&!note.date)note.date=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  state.rewardBag=Array.isArray(state.rewardBag)?[...new Set(state.rewardBag.filter(t=>QuietRewards.INGREDIENTS.includes(t)))]:[];
  const ordered=[...state.tasks].sort((a,b)=>(a.start||'9999').localeCompare(b.start||'9999')||(a.createdAt||0)-(b.createdAt||0));
  state.tasks.forEach(t=>{t.color=t.color||'gray';t.pos=t.pos||{row:t.id,rank:ordered.indexOf(t)*1024,col:0};t.createdAt=t.createdAt||0});
  const slots=new Set();state.plants.sort((a,b)=>a.slot-b.slot||a.id.localeCompare(b.id)).forEach(p=>{if(slots.has(p.slot)){let next=0;while(slots.has(next))next++;p.slot=next}slots.add(p.slot)});return state;
}
function stableValue(value){if(Array.isArray(value))return value.map(stableValue);if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().map(k=>[k,stableValue(value[k])]));return value}
function recordSignature(records,fields){return JSON.stringify(records.map(r=>fields?Object.fromEntries(['id',...fields].map(k=>[k,r[k]])):r).sort((a,b)=>a.id.localeCompare(b.id)).map(stableValue))}
const guestStorageKey = 'quiet-days-guest-v1';

function loadLocal() {
  try {
    const saved = JSON.parse(localStorage.getItem(guestStorageKey) || 'null');
    if (QuietDays.validBackup(saved)) return { state: normalizeState(saved) };
  } catch {}
  return { state: normalizeState() };
}

const guestImportKey = guestStorageKey + '-imports';

function updateGuestImports(update) {
  // Claim records before the network write, so other tabs cannot send them to a different account.
  return navigator.locks.request(guestImportKey, () => {
    const imports = new Map(JSON.parse(localStorage.getItem(guestImportKey) || '[]'));
    const result = update(imports);
    if (result.changed) localStorage.setItem(guestImportKey, JSON.stringify([...imports]));
    return result.records;
  });
}

function claimGuestImport(account, records) {
  if (!records.size) return records;
  return updateGuestImports(imports => {
    const pending = new Map();
    if (account.closed) return { records: pending };
    let changed = false;
    for (const [key, record] of records) {
      if (!imports.has(key)) {
        imports.set(key, { uid: account.uid, imported: false });
        changed = true;
      }
      const receipt = imports.get(key);
      if (receipt.uid === account.uid && !receipt.imported) pending.set(key, record);
    }
    return { changed, records: pending };
  });
}

function completeGuestImport(uid, records) {
  return updateGuestImports(imports => {
    let changed = false;
    for (const key of records.keys()) {
      const receipt = imports.get(key);
      if (receipt?.uid === uid && !receipt.imported) {
        receipt.imported = true;
        changed = true;
      }
    }
    return { changed };
  });
}

class QuietGuestStorage {
  constructor(_cache, getState, onState, onStatus) {
    this.getState = getState;
    this.onState = onState;
    this.onStatus = onStatus;
    this.account = null;
    window.addEventListener('storage', event => {
      if (!this.account && event.key === guestStorageKey) onState(loadLocal().state);
    });
    try {
      const key = guestStorageKey + '-check';
      localStorage.setItem(key, '1');
      localStorage.removeItem(key);
    } catch {
      this.onStatus('storage');
    }
  }

  get owner() {
    return this.account?.uid ?? null;
  }

  showAccount(account, nextState) {
    const switching = this.account !== account;
    this.switchingAccount = switching;
    this.account = account;
    try {
      this.onState(account ? normalizeState(nextState) : loadLocal().state, switching);
    } finally {
      this.switchingAccount = false;
    }
  }

  update() {
    if (this.switchingAccount) return;
    if (this.account) {
      this.account.update(this.getState());
      return;
    }
    try {
      localStorage.setItem(guestStorageKey, JSON.stringify(this.getState()));
      this.onStatus('ready');
    } catch {
      this.onStatus('storage');
    }
  }

  rollForward(today) {
    let changed = false;
    for (const task of this.getState().tasks) {
      const dates = QuietTaskRules.rolled(task, today);
      if (dates) {
        Object.assign(task, dates);
        changed = true;
      }
    }
    if (changed) this.update();
    return changed;
  }

  upgrade() {
    this.update();
  }
}
