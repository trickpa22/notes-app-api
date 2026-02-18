const bcrypt = require("bcrypt");
const db = require("../db/sqlite");

async function seedAdmin() {
  const email = "admin@notes.local";
  const password = "admin123";

  // 1) Créer la table users si elle n'existe pas
  db.run(
    `
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL
    );
    `,
    async (err) => {
      if (err) {
        console.error("Erreur création table users:", err);
        return;
      }

      // 2) Vérifier si admin existe déjà
      db.get("SELECT id FROM users WHERE email = ?", [email], async (err, row) => {
        if (err) {
          console.error("Erreur DB:", err);
          return;
        }

        if (row) {
          console.log("⚠️ Admin existe déjà (id =", row.id + ")");
          return;
        }

        // 3) Hasher le mot de passe
        const password_hash = await bcrypt.hash(password, 10);

        // 4) Insérer admin
        db.run(
          "INSERT INTO users (email, password_hash) VALUES (?, ?)",
          [email, password_hash],
          function (err) {
            if (err) {
              console.error("Erreur insertion admin:", err);
            } else {
              console.log("✅ Admin créé !");
              console.log("Email:", email);
              console.log("Password:", password);
              console.log("User ID:", this.lastID);
            }
          }
        );
      });
    }
  );
}

seedAdmin();
