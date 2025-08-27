use anyhow::Result;
use rusqlite::Connection;
use std::sync::Mutex;

pub fn create_connection(db_path: &str) -> Result<Mutex<Connection>> {
    let conn = Connection::open(db_path)?;
    conn.execute_batch(
        r"
        PRAGMA foreign_keys = ON;

        CREATE TABLE IF NOT EXISTS settings (
          id INTEGER PRIMARY KEY CHECK (id = 1),
          items_label TEXT NOT NULL DEFAULT 'People',
          title TEXT NOT NULL DEFAULT 'FlexLister List'
        );

        INSERT INTO settings (id, items_label, title)
        VALUES (1, 'People', 'FlexLister List')
        ON CONFLICT(id) DO NOTHING;

        CREATE TABLE IF NOT EXISTS items (
          position INTEGER NOT NULL,
          name     TEXT    NOT NULL
        );
        ",
    )?;
    Ok(Mutex::new(conn))
}
