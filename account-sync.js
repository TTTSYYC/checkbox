const kinds = { task: 'tasks', note: 'notes', plant: 'plants' };

export function calendarRecords(state) {
  const records = new Map();
  for (const [kind, list] of Object.entries(kinds)) {
    for (const { id, ...data } of state[list]) {
      records.set(kind + ':' + id, { kind, id, data, deleted: false });
    }
  }
  if (state.rewardBag?.length) {
    records.set('settings:rewardBag', {
      kind: 'settings', id: 'rewardBag', data: { values: state.rewardBag }, deleted: false,
    });
  }
  return records;
}

function calendarState(records) {
  const state = { version: 1, tasks: [], notes: [], plants: [], rewardBag: [] };
  for (const record of records) {
    if (record.deleted) continue;
    if (Object.hasOwn(kinds, record.kind)) state[kinds[record.kind]].push({ ...record.data, id: record.id });
    if (record.kind === 'settings' && record.id === 'rewardBag') state.rewardBag = record.data.values;
  }
  return state;
}

export function changedRecords(previous, next) {
  const changes = [];
  for (const [key, record] of next) {
    const old = previous.get(key);
    if (!old) {
      changes.push({ key, create: record });
      continue;
    }
    const fields = new Set([...Object.keys(old.data), ...Object.keys(record.data)]);
    const patch = [...fields]
      .filter(field => JSON.stringify(old.data[field]) !== JSON.stringify(record.data[field]))
      .map(field => [field, record.data[field]]);
    if (patch.length) changes.push({ key, patch });
  }
  for (const key of previous.keys()) {
    if (!next.has(key)) changes.push({ key, remove: true });
  }
  return changes;
}

export class CalendarAccount {
  constructor(uid, backend, show, status, guest = null) {
    this.uid = uid;
    this.backend = backend;
    this.show = show;
    this.status = status;
    this.guest = guest;
    this.pending = 0;
    this.closed = false;
    this.current = null;
    this.signature = null;
  }

  start() {
    this.unwatch = this.backend.watch(snapshot => {
      if (this.closed) return;
      this.snapshot = snapshot;
      this.reconcile();
    }, () => {
      if (!this.closed) this.status('error');
    });
  }

  reconcile() {
    const snapshot = this.snapshot;
    if (!snapshot || this.pending || this.failed) return;
    if (!this.current && snapshot.fromCache && !snapshot.records.length) return;
    const state = calendarState(snapshot.records);
    const signature = JSON.stringify(state);
    if (signature !== this.signature) {
      if (!this.show(this, state)) {
        this.status('error');
        return;
      }
      this.signature = signature;
      this.current = calendarRecords(state);
    }
    if (this.importing) return;
    const status = snapshot.hasPendingWrites ? 'saving' : snapshot.fromCache ? 'offline' : 'ready';
    if (status === 'ready' && this.guest && !this.importRetry) {
      this.importGuest();
      return;
    }
    this.status(status === 'ready' && this.importFailed ? 'importError' : status);
  }

  update(state) {
    if (!this.current || this.closed) return;
    const next = calendarRecords(JSON.parse(JSON.stringify(state)));
    const changes = changedRecords(this.current, next);
    if (!changes.length) return;
    this.current = next;
    this.pending++;
    this.status('saving');
    this.backend.write(changes).catch(() => {
      this.failed = true;
      if (!this.closed) this.status('error');
    }).finally(() => {
      this.pending--;
      if (!this.closed) this.reconcile();
    });
  }

  async importGuest() {
    this.importing = true;
    this.status('importing');
    try {
      const records = await this.guest.claim(this);
      if (this.closed) return;
      if (records.size) {
        await this.backend.importMissing(records);
        await this.guest.complete(this.uid, records);
      }
      this.importFailed = false;
      this.guest = null;
    } catch (error) {
      if (this.closed) return;
      this.importFailed = true;
      if (['aborted', 'deadline-exceeded', 'unavailable'].includes(error.code)) {
        this.importRetry = setTimeout(() => {
          this.importRetry = null;
          this.reconcile();
        }, 15000);
      } else {
        this.guest = null;
      }
    } finally {
      this.importing = false;
      if (!this.closed) this.reconcile();
    }
  }

  close() {
    this.closed = true;
    clearTimeout(this.importRetry);
    this.unwatch?.();
  }
}
