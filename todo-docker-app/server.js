const path = require('node:path');
const express = require('express');
const { TodoStore } = require('./src/storage');

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'docker-data');

const app = express();
const store = new TodoStore(DATA_DIR);

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', dataDir: DATA_DIR });
});

app.get('/api/todos', async (_req, res, next) => {
  try {
    const todos = await store.list();
    res.json({ todos });
  } catch (err) {
    next(err);
  }
});

app.post('/api/todos', async (req, res, next) => {
  try {
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const description =
      typeof req.body?.description === 'string' ? req.body.description.trim() : '';

    if (!title) {
      return res.status(400).json({ error: 'Title is required.' });
    }

    const todo = await store.create({ title, description });
    res.status(201).json({ todo });
  } catch (err) {
    next(err);
  }
});

async function handleUpdate(req, res, next) {
  try {
    const { id } = req.params;
    const patch = {};

    if (req.body?.title !== undefined) {
      if (typeof req.body.title !== 'string' || !req.body.title.trim()) {
        return res.status(400).json({ error: 'Title must be a non-empty string.' });
      }
      patch.title = req.body.title;
    }

    if (req.body?.description !== undefined) {
      patch.description = String(req.body.description);
    }

    if (req.body?.completed !== undefined) {
      patch.completed = Boolean(req.body.completed);
    }

    const todo = await store.update(id, patch);
    if (!todo) {
      return res.status(404).json({ error: 'Todo not found.' });
    }

    res.json({ todo });
  } catch (err) {
    next(err);
  }
}

app.patch('/api/todos/:id', handleUpdate);
app.put('/api/todos/:id', handleUpdate);

app.delete('/api/todos/:id', async (req, res, next) => {
  try {
    const deleted = await store.remove(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Todo not found.' });
    }
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error.' });
});

async function start() {
  await store.ensureInitialized();
  app.listen(PORT, HOST, () => {
    console.log(`Todo app listening on http://${HOST}:${PORT}`);
    console.log(`Persisting data in: ${DATA_DIR}`);
  });
}

if (require.main === module) {
  start().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}

module.exports = { app, store, start };
