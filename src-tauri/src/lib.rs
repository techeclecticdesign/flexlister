use anyhow::{Context, Result};
use rand::{seq::SliceRandom, thread_rng};
use rusqlite::{params, Connection};
use serde::Serialize;
use std::path::PathBuf;
use std::sync::{Arc, Mutex};
use tauri::path::BaseDirectory;
use tauri::{command, Manager};

mod db;
use db::create_connection;

#[derive(Serialize)]
struct ItemRow {
    position: i64,
    name: String,
}

#[derive(Serialize)]
struct Settings {
    title: String,
    items_label: String,
}

#[command]
fn move_item(
    source: i64,
    dest_hover: i64,
    state: tauri::State<Arc<Mutex<Connection>>>,
) -> Result<(), String> {
    let mut conn = state.lock().map_err(|e| e.to_string())?;
    let tx = conn.transaction().map_err(|e| e.to_string())?;
    let n: i64 = tx
        .query_row("SELECT COUNT(*) FROM items", [], |row| row.get(0))
        .map_err(|e| e.to_string())?;

    if n == 0 {
        return Ok(());
    }

    if !(1..=n).contains(&source) {
        return Err(format!("source position {} out of range 1..{}", source, n));
    }

    if !(0..=n + 1).contains(&dest_hover) {
        return Err(format!(
            "dest_hover {} out of allowed range 0..{}",
            dest_hover,
            n + 1
        ));
    }

    let r: i64 = if dest_hover == 0 {
        1
    } else if dest_hover == n + 1 {
        n
    } else {
        dest_hover
    };

    if r == source {
        return Ok(());
    }

    let moved_rowid: i64 = tx
        .query_row(
            "SELECT rowid FROM items WHERE position = ?1",
            params![source],
            |row| row.get(0),
        )
        .map_err(|e| e.to_string())?;

    if r < source {
        tx.execute(
            "UPDATE items SET position = position + 1 WHERE position >= ?1 AND position < ?2",
            params![r, source],
        )
        .map_err(|e| e.to_string())?;

        tx.execute(
            "UPDATE items SET position = ?1 WHERE rowid = ?2",
            params![r, moved_rowid],
        )
        .map_err(|e| e.to_string())?;
    } else {
        tx.execute(
            "UPDATE items SET position = position - 1 WHERE position > ?1 AND position <= ?2",
            params![source, r],
        )
        .map_err(|e| e.to_string())?;

        tx.execute(
            "UPDATE items SET position = ?1 WHERE rowid = ?2",
            params![r, moved_rowid],
        )
        .map_err(|e| e.to_string())?;
    }

    tx.commit().map_err(|e| e.to_string())?;
    Ok(())
}

#[command]
fn shuffle_items(state: tauri::State<Arc<Mutex<Connection>>>) -> Result<(), String> {
    let mut conn = state.lock().map_err(|e| e.to_string())?;
    let tx = conn.transaction().map_err(|e| e.to_string())?;

    let mut rowids: Vec<i64> = {
        let mut stmt = tx
            .prepare("SELECT rowid FROM items")
            .map_err(|e| e.to_string())?;

        let rows = stmt
            .query_map([], |row| Ok(row.get::<_, i64>(0)?))
            .map_err(|e| e.to_string())?;

        let mut v = Vec::new();
        for r in rows {
            v.push(r.map_err(|e| e.to_string())?);
        }
        v
    };

    if rowids.is_empty() {
        return Ok(());
    }

    let mut rng = thread_rng();
    rowids.shuffle(&mut rng);

    for (idx, &rowid) in rowids.iter().enumerate() {
        let new_pos = (idx as i64) + 1;
        tx.execute(
            "UPDATE items SET position = ?1 WHERE rowid = ?2",
            params![new_pos, rowid],
        )
        .map_err(|e| e.to_string())?;
    }

    tx.commit().map_err(|e| e.to_string())?;
    Ok(())
}

#[command]
fn remove_item(position: i64, state: tauri::State<Arc<Mutex<Connection>>>) -> Result<(), String> {
    let mut conn = state.lock().map_err(|e| e.to_string())?;

    let tx = conn.transaction().map_err(|e| e.to_string())?;

    tx.execute("DELETE FROM items WHERE position = ?1", params![position])
        .map_err(|e| e.to_string())?;
    tx.execute(
        "UPDATE items SET position = position - 1 WHERE position > ?1",
        params![position],
    )
    .map_err(|e| e.to_string())?;

    tx.commit().map_err(|e| e.to_string())?;
    Ok(())
}

#[command]
fn add_item(name: String, state: tauri::State<Arc<Mutex<Connection>>>) -> Result<(), String> {
    let mut conn = state.lock().map_err(|e| e.to_string())?;
    let tx = conn.transaction().map_err(|e| e.to_string())?;
    let next_pos: i64 = tx
        .query_row(
            "SELECT COALESCE(MAX(position), 0) + 1 FROM items",
            [],
            |row| row.get(0),
        )
        .map_err(|e| e.to_string())?;

    tx.execute(
        "INSERT INTO items (position, name) VALUES (?1, ?2)",
        (next_pos, name),
    )
    .map_err(|e| e.to_string())?;

    tx.commit().map_err(|e| e.to_string())?;
    Ok(())
}

#[command]
fn get_settings(state: tauri::State<Arc<Mutex<Connection>>>) -> Result<Settings, String> {
    let conn = state.lock().map_err(|e| e.to_string())?;
    let mut stmt = conn
        .prepare("SELECT title, items_label FROM settings WHERE id = 1")
        .map_err(|e| e.to_string())?;
    stmt.query_row([], |row| {
        Ok(Settings {
            title: row.get(0)?,
            items_label: row.get(1)?,
        })
    })
    .map_err(|e| e.to_string())
}

#[command]
fn update_settings(
    state: tauri::State<Arc<Mutex<Connection>>>,
    title: String,
    items_label: String,
) -> Result<(), String> {
    let conn = state.lock().map_err(|e| e.to_string())?;
    conn.execute(
        "UPDATE settings SET title = ?, items_label = ? WHERE id = 1",
        params![title, items_label],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

#[command]
fn list_items(state: tauri::State<Arc<Mutex<Connection>>>) -> Result<Vec<ItemRow>, String> {
    let conn = state.lock().map_err(|e| e.to_string())?;
    let mut stmt = conn
        .prepare("SELECT position, name FROM items ORDER BY position ASC")
        .map_err(|e| e.to_string())?;

    let rows = stmt
        .query_map([], |row| {
            Ok(ItemRow {
                position: row.get(0)?,
                name: row.get(1)?,
            })
        })
        .map_err(|e| e.to_string())?;

    let mut out = Vec::new();
    for row in rows {
        out.push(row.map_err(|e| e.to_string())?);
    }
    Ok(out)
}

pub fn run() -> anyhow::Result<()> {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            let app_data_dir: PathBuf = app
                .path()
                .resolve("app.db", BaseDirectory::AppData)
                .context("failed to resolve app data dir")?;

            if let Some(parent) = app_data_dir.parent() {
                std::fs::create_dir_all(parent).context("failed to create app data dir")?;
            }

            let conn = Arc::new(
                crate::create_connection(&app_data_dir.to_string_lossy())
                    .context("failed to initialize SQLite connection")?,
            );

            app.manage(conn);
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            list_items,
            get_settings,
            update_settings,
            add_item,
            remove_item,
            shuffle_items,
            move_item,
        ])
        .run(tauri::generate_context!())
        .map_err(|e| anyhow::anyhow!("tauri runtime error: {}", e))?;

    Ok(())
}
