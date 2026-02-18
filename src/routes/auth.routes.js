const router = require("express").Router();
const bcrypt = require("bcrypt");
const UserService = require("../services/user.service");

// POST /api/auth/login
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ success: false, error: { message: "Email et mot de passe requis" } });
    }

    const user = await UserService.getByEmail(email);
    if (!user) {
      return res.status(401).json({ success: false, error: { message: "Identifiants invalides" } });
    }

    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) {
      return res.status(401).json({ success: false, error: { message: "Identifiants invalides" } });
    }

    req.session.userId = user.id;

    return res.json({ success: true, data: { id: user.id, email: user.email } });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, error: { message: "Erreur serveur" } });
  }
});

// POST /api/auth/logout
router.post("/logout", (req, res) => {
  req.session.destroy(() => {
    res.clearCookie("connect.sid");
    return res.json({ success: true });
  });
});

// GET /api/auth/me
router.get("/me", async (req, res) => {
  try {
    if (!req.session?.userId) {
      return res.status(401).json({ success: false, error: { message: "Non authentifie" } });
    }

    const me = await UserService.getById(req.session.userId);
    if (!me) {
      return res.status(401).json({ success: false, error: { message: "Non authentifie" } });
    }

    return res.json({ success: true, data: me });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, error: { message: "Erreur serveur" } });
  }
});

module.exports = router;
