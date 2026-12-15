// Migration: preserve the cause of a cooldown independently of its provenance
// Created: 2026-12-15
// DOWN: reversible
import type { Db } from '../types.js';

export function up(db: Db): void {
  // Old rows cannot establish a quota hit; do not guess from 'heuristic'.
  db.prepare("ALTER TABLE rate_limit_cooldowns ADD COLUMN reason TEXT NOT NULL DEFAULT 'unknown'").run();
}

export function down(db: Db): void {
  db.prepare('ALTER TABLE rate_limit_cooldowns DROP COLUMN reason').run();
}
