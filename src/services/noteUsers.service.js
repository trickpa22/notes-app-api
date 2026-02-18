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

async function getRole(noteId, userId) {
  const row = await get(
    `SELECT role FROM note_users WHERE note_id = ? AND user_id = ?`,
    [noteId, userId]
  );
  return row ? row.role : null;
}

async function listUsers(noteId) {
  return all(
    `SELECT u.id, u.email, nu.role, nu.created_at
     FROM note_users nu
     JOIN users u ON u.id = nu.user_id
     WHERE nu.note_id = ?
     ORDER BY nu.created_at ASC`,
    [noteId]
  );
}

async function addUser(noteId, userId, role, createdAt) {
  const result = await run(
    `INSERT INTO note_users (note_id, user_id, role, created_at)
     VALUES (?, ?, ?, ?)`,
    [noteId, userId, role, createdAt]
  );
  return result.changes;
}

async function updateRole(noteId, userId, role) {
  const result = await run(
    `UPDATE note_users SET role = ? WHERE note_id = ? AND user_id = ?`,
    [role, noteId, userId]
  );
  return result.changes;
}

async function removeUser(noteId, userId) {
  const result = await run(
    `DELETE FROM note_users WHERE note_id = ? AND user_id = ?`,
    [noteId, userId]
  );
  return result.changes;
}

async function getOwner(noteId) {
  return get(
    `SELECT user_id FROM note_users WHERE note_id = ? AND role = 'owner'`,
    [noteId]
  );
}

module.exports = {
  getRole,
  listUsers,
  addUser,
  updateRole,
  removeUser,
  getOwner
};
