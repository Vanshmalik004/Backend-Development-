const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');

/**
 * File-backed JSON store for Todo items inside DATA_DIR.
 */
class TodoStore {
  constructor(dataDir) {
    this.dataDir = dataDir;
    this.filePath = path.join(dataDir, 'todos.json');
    this._writeQueue = Promise.resolve();
  }

  async ensureInitialized() {
    await fs.mkdir(this.dataDir, { recursive: true });
    try {
      await fs.access(this.filePath);
    } catch {
      await fs.writeFile(this.filePath, '[]\n', 'utf8');
    }
  }

  async _readAll() {
    await this.ensureInitialized();
    const raw = await fs.readFile(this.filePath, 'utf8');
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  _enqueueWrite(fn) {
    const next = this._writeQueue.then(fn, fn);
    this._writeQueue = next.catch(() => {});
    return next;
  }

  async _writeAll(todos) {
    await this.ensureInitialized();
    const tmpPath = `${this.filePath}.tmp`;
    await fs.writeFile(tmpPath, `${JSON.stringify(todos, null, 2)}\n`, 'utf8');
    await fs.rename(tmpPath, this.filePath);
  }

  async list() {
    return this._readAll();
  }

  async create({ title, description = '' }) {
    return this._enqueueWrite(async () => {
      const todos = await this._readAll();
      const now = new Date().toISOString();
      const todo = {
        id: crypto.randomUUID(),
        title: title.trim(),
        description: String(description || '').trim(),
        completed: false,
        createdAt: now,
        updatedAt: now,
      };
      todos.unshift(todo);
      await this._writeAll(todos);
      return todo;
    });
  }

  async update(id, patch) {
    return this._enqueueWrite(async () => {
      const todos = await this._readAll();
      const idx = todos.findIndex((item) => item.id === id);
      if (idx === -1) return null;

      const existing = todos[idx];
      const updated = {
        ...existing,
        ...(patch.title !== undefined ? { title: String(patch.title).trim() } : {}),
        ...(patch.description !== undefined
          ? { description: String(patch.description).trim() }
          : {}),
        ...(patch.completed !== undefined ? { completed: Boolean(patch.completed) } : {}),
        updatedAt: new Date().toISOString(),
      };
      todos[idx] = updated;
      await this._writeAll(todos);
      return updated;
    });
  }

  async remove(id) {
    return this._enqueueWrite(async () => {
      const todos = await this._readAll();
      const next = todos.filter((item) => item.id !== id);
      if (next.length === todos.length) return false;
      await this._writeAll(next);
      return true;
    });
  }
}

module.exports = { TodoStore };
