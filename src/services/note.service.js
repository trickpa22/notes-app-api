const db = require("../db/sqlite");

function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) return reject(err);
      resolve({ lastID: this.lastID, changes: this.changes });
    });
  });
}

function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) return reject(err);
      resolve(row || null);
    });
  });
}

function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) return reject(err);
      resolve(rows || []);
    });
  });
}

async function listByUser(userId) {
  return all(
    `SELECT n.id, n.title, n.content, n.is_locked, n.created_at, n.updated_at, nu.role
     FROM notes n
     JOIN note_users nu ON nu.note_id = n.id
     WHERE nu.user_id = ?
     ORDER BY n.updated_at DESC`,
    [userId]
  );
}

async function getById(id) {
  return get(
    `SELECT id, title, content, is_locked, lock_hash, created_at, updated_at
     FROM notes
     WHERE id = ?`,
    [id]
  );
}

async function createNoteWithOwner(note, userId) {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      db.run("BEGIN TRANSACTION");
      db.run(
        `INSERT INTO notes (id, title, content, is_locked, lock_hash, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)` ,
        [
          note.id,
          note.title,
          note.content,
          note.is_locked,
          note.lock_hash,
          note.created_at,
          note.updated_at
        ],
        (err) => {
          if (err) {
            db.run("ROLLBACK");
            return reject(err);
          }
          db.run(
            `INSERT INTO note_users (note_id, user_id, role, created_at)
             VALUES (?, ?, 'owner', ?)` ,
            [note.id, userId, note.created_at],
            (err2) => {
              if (err2) {
                db.run("ROLLBACK");
                return reject(err2);
              }
              db.run("COMMIT", (err3) => {
                if (err3) return reject(err3);
                resolve(note);
              });
            }
          );
        }
      );
    });
  });
}

async function updateNote(id, fields) {
  const updates = [];
  const params = [];

  if (typeof fields.title !== "undefined") {
    updates.push("title = ?");
    params.push(fields.title);
  }
  if (typeof fields.content !== "undefined") {
    updates.push("content = ?");
    params.push(fields.content);
  }
  if (typeof fields.is_locked !== "undefined") {
    updates.push("is_locked = ?");
    params.push(fields.is_locked);
  }
  if (typeof fields.lock_hash !== "undefined") {
    updates.push("lock_hash = ?");
    params.push(fields.lock_hash);
  }

  updates.push("updated_at = ?");
  params.push(fields.updated_at);

  params.push(id);

  const sql = `UPDATE notes SET ${updates.join(", ")} WHERE id = ?`;
  const result = await run(sql, params);
  return result.changes;
}

async function deleteNote(id) {
  const result = await run(`DELETE FROM notes WHERE id = ?`, [id]);
  return result.changes;
}

module.exports = {
  listByUser,
  getById,
  createNoteWithOwner,
  updateNote,
  deleteNote
};
