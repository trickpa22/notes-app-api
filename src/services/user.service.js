const db = require("../db/sqlite");

function getByEmail(email) {
  return new Promise((resolve, reject) => {
    db.get("SELECT id, email, password_hash FROM users WHERE email = ?", [email], (err, row) => {
      if (err) return reject(err);
      resolve(row || null);
    });
  });
}

function getById(id) {
  return new Promise((resolve, reject) => {
    db.get("SELECT id, email FROM users WHERE id = ?", [id], (err, row) => {
      if (err) return reject(err);
      resolve(row || null);
    });
  });
}

module.exports = { getByEmail, getById };
