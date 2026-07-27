import { DatabaseSync } from 'node:sqlite'
import fs from 'node:fs'
import path from 'node:path'
import { config } from './config.js'

export type MemoryRow = {
  id: number
  kind: string
  content: string
  metadata: string | null
  created_at: string
}

export type TaskRow = {
  id: number
  title: string
  due_at: string | null
  status: string
  created_at: string
}

export type MessageRow = {
  id: number
  channel: string
  role: string
  content: string
  created_at: string
}

fs.mkdirSync(config.dataDir, { recursive: true })

const dbPath = path.join(config.dataDir, 'allmind.sqlite')
export const db = new DatabaseSync(dbPath)

db.exec(`
  PRAGMA journal_mode = WAL;

  CREATE TABLE IF NOT EXISTS memories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kind TEXT NOT NULL DEFAULT 'fact',
    content TEXT NOT NULL,
    metadata TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    due_at TEXT,
    status TEXT NOT NULL DEFAULT 'open',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    channel TEXT NOT NULL,
    role TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`)

export function addMemory(kind: string, content: string, metadata?: Record<string, unknown>) {
  const stmt = db.prepare(
    'INSERT INTO memories (kind, content, metadata) VALUES (?, ?, ?) RETURNING id, kind, content, metadata, created_at',
  )
  return stmt.get(kind, content, metadata ? JSON.stringify(metadata) : null) as MemoryRow
}

export function searchMemories(query: string, limit = 8): MemoryRow[] {
  const q = `%${query.replace(/%/g, '')}%`
  return db
    .prepare(
      `SELECT id, kind, content, metadata, created_at
       FROM memories
       WHERE content LIKE ? OR kind LIKE ?
       ORDER BY id DESC
       LIMIT ?`,
    )
    .all(q, q, limit) as MemoryRow[]
}

export function listMemories(limit = 20): MemoryRow[] {
  return db
    .prepare(
      `SELECT id, kind, content, metadata, created_at FROM memories ORDER BY id DESC LIMIT ?`,
    )
    .all(limit) as MemoryRow[]
}

export function addTask(title: string, dueAt?: string | null) {
  return db
    .prepare(
      `INSERT INTO tasks (title, due_at) VALUES (?, ?)
       RETURNING id, title, due_at, status, created_at`,
    )
    .get(title, dueAt ?? null) as TaskRow
}

export function listTasks(status: 'open' | 'done' | 'all' = 'open'): TaskRow[] {
  if (status === 'all') {
    return db
      .prepare(`SELECT id, title, due_at, status, created_at FROM tasks ORDER BY id DESC LIMIT 50`)
      .all() as TaskRow[]
  }
  return db
    .prepare(
      `SELECT id, title, due_at, status, created_at FROM tasks WHERE status = ? ORDER BY id DESC LIMIT 50`,
    )
    .all(status) as TaskRow[]
}

export function completeTask(id: number) {
  return db
    .prepare(
      `UPDATE tasks SET status = 'done' WHERE id = ?
       RETURNING id, title, due_at, status, created_at`,
    )
    .get(id) as TaskRow | undefined
}

export function saveMessage(channel: string, role: string, content: string) {
  db.prepare(`INSERT INTO messages (channel, role, content) VALUES (?, ?, ?)`).run(
    channel,
    role,
    content,
  )
}

export function recentMessages(channel: string, limit = 16): MessageRow[] {
  return db
    .prepare(
      `SELECT id, channel, role, content, created_at
       FROM messages
       WHERE channel = ?
       ORDER BY id DESC
       LIMIT ?`,
    )
    .all(channel, limit)
    .reverse() as MessageRow[]
}

export function dueTasks(nowIso = new Date().toISOString()): TaskRow[] {
  return db
    .prepare(
      `SELECT id, title, due_at, status, created_at
       FROM tasks
       WHERE status = 'open' AND due_at IS NOT NULL AND due_at <= ?
       ORDER BY due_at ASC
       LIMIT 20`,
    )
    .all(nowIso) as TaskRow[]
}
