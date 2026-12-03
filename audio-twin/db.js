'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

function open(file) {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS posters (
      id              INTEGER PRIMARY KEY,
      public_id       TEXT NOT NULL UNIQUE,   -- goes in share links
      token           TEXT NOT NULL UNIQUE,   -- private key, only the owner has it

      -- what connects you (shown on both twins' cards)
      artist1         TEXT NOT NULL,
      artist2         TEXT NOT NULL,
      a1_norm         TEXT NOT NULL,
      a2_norm         TEXT NOT NULL,
      genre           TEXT,
      song            TEXT,
      song_artist     TEXT,
      top_common      INTEGER,                -- "top artists in common" number
      played_more     INTEGER,                -- "played more than" number

      -- about you (so your twin can recognise you)
      me_city         TEXT,
      me_age          INTEGER,
      me_sign         TEXT,
      me_listens      TEXT,
      me_joined       TEXT,                   -- 'YYYY-MM' or 'YYYY'

      -- what your card says about your twin
      twin_city       TEXT,
      twin_age        INTEGER,
      twin_sign       TEXT,
      twin_listens    TEXT,
      twin_joined     TEXT,

      -- revealed only after BOTH sides confirm
      contact         TEXT,
      note            TEXT,

      on_wall         INTEGER NOT NULL DEFAULT 0,
      ref_public_id   TEXT,                   -- whose share link brought them here
      created_at      TEXT NOT NULL DEFAULT (datetime('now')),
      last_seen_at    TEXT
    );
    CREATE INDEX IF NOT EXISTS posters_a1 ON posters(a1_norm);
    CREATE INDEX IF NOT EXISTS posters_a2 ON posters(a2_norm);
    CREATE INDEX IF NOT EXISTS posters_ref ON posters(ref_public_id);

    -- "that's my twin": claimer says target is their twin
    CREATE TABLE IF NOT EXISTS claims (
      claimer_id  INTEGER NOT NULL REFERENCES posters(id) ON DELETE CASCADE,
      target_id   INTEGER NOT NULL REFERENCES posters(id) ON DELETE CASCADE,
      created_at  TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (claimer_id, target_id)
    );
    CREATE INDEX IF NOT EXISTS claims_target ON claims(target_id);
  `);
  return db;
}

module.exports = { open };
