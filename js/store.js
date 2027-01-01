// Datos locales de una persona. Cada cambio se guarda en el móvil y queda pendiente de subir.
const time = (r) => Date.parse(r.updated_at);

export class Store {
  constructor(userId, storage = globalThis.localStorage) {
    this.userId = userId;
    this.storage = storage;
    this.key = `gym.v1.${userId}`;
    this.onChange = () => {};
    this.onError = () => {};
    this.reload();
  }

  reload() {
    let saved = null;
    try { saved = JSON.parse(this.storage.getItem(this.key)); } catch { /* dato dañado: se descarga de nuevo */ }
    this.rows = saved?.rows || {};   // 'tipo/id' -> { kind, id, data, deleted, updated_at }
    this.dirty = new Set(saved?.dirty || []);
  }

  save() {
    try { this.storage.setItem(this.key, JSON.stringify({ rows: this.rows, dirty: [...this.dirty] })); }
    catch (e) { this.onError(e); }
  }

  get(kind, id) {
    const r = this.rows[`${kind}/${id}`];
    return r && !r.deleted ? structuredClone(r.data) : null;
  }

  list(kind) {
    return Object.values(this.rows).filter((r) => r.kind === kind && !r.deleted)
      .map((r) => ({ id: r.id, ...structuredClone(r.data) }));
  }

  workouts() { return this.list('workout').map(({ id, ...w }) => ({ date: id, ...w })); }

  write(kind, id, data, deleted) {
    const k = `${kind}/${id}`;
    // Siempre posterior a la versión conocida, aunque el reloj del móvil vaya atrasado.
    const at = Math.max(Date.now(), this.rows[k] ? time(this.rows[k]) + 1 : 0);
    this.rows[k] = { kind, id, data: structuredClone(data), deleted, updated_at: new Date(at).toISOString() };
    this.dirty.add(k);
    this.save();
    this.onChange();
  }

  put(kind, id, data) { this.write(kind, id, data, false); }
  remove(kind, id) { if (this.get(kind, id)) this.write(kind, id, {}, true); }

  pending() { return [...this.dirty].map((k) => this.rows[k]).filter(Boolean); }

  // Solo deja de estar pendiente si no cambió mientras se subía.
  markSynced(rows) {
    for (const r of rows) {
      const k = `${r.kind}/${r.id}`;
      if (this.rows[k]?.updated_at === r.updated_at) this.dirty.delete(k);
    }
    this.save();
  }

  merge(remote) {
    let changed = false;
    for (const { kind, id, data, deleted, updated_at } of remote) {
      const k = `${kind}/${id}`, local = this.rows[k];
      if (local && time(local) >= Date.parse(updated_at)) continue;
      this.rows[k] = { kind, id, data, deleted, updated_at };
      this.dirty.delete(k);
      changed = true;
    }
    if (changed) this.save();
    return changed;
  }

  clear() { this.rows = {}; this.dirty.clear(); this.storage.removeItem(this.key); }
}
