// Sube lo pendiente y descarga lo nuevo. Una sola sincronización a la vez.
const PAGE = 500;

export class Sync {
  constructor(client, store, { onStatus = () => {}, onRemote = () => {} } = {}) {
    Object.assign(this, { client, store, onStatus, onRemote });
    this.running = null;
    this.again = false;
    this.stopped = false;
  }

  schedule() {
    this.onStatus('pending');
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.run(), 1200);
  }

  run() {
    if (this.stopped) return Promise.resolve(false);
    if (this.running) { this.again = true; return this.running; }
    this.running = this.#loop().finally(() => { this.running = null; });
    return this.running;
  }

  async #loop() {
    try {
      do { this.again = false; await this.#once(); } while (this.again && !this.stopped);
      if (!this.stopped) this.onStatus(this.store.dirty.size ? 'pending' : 'ok');
      return this.store.dirty.size === 0;
    } catch (e) {
      console.warn('Sincronización fallida', e);
      if (!this.stopped) this.onStatus(globalThis.navigator?.onLine === false ? 'offline' : 'error');
      return false;
    }
  }

  async #once() {
    const pending = this.store.pending();
    for (let i = 0; i < pending.length; i += PAGE) {
      const rows = pending.slice(i, i + PAGE);
      const { error } = await this.client.from('records')
        .upsert(rows.map((r) => ({ ...r, user_id: this.store.userId })), { onConflict: 'user_id,kind,id' });
      if (error) throw error;
      if (this.stopped) return;
      this.store.markSynced(rows);
    }
    const remote = [];
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await this.client.from('records')
        .select('kind,id,data,deleted,updated_at').order('kind').order('id').range(from, from + PAGE - 1);
      if (error) throw error;
      remote.push(...data);
      if (data.length < PAGE) break;
    }
    if (!this.stopped && this.store.merge(remote)) this.onRemote();
  }

  stop() { this.stopped = true; clearTimeout(this.timer); }
}
