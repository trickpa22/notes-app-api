const router = require("express").Router();
const bcrypt = require("bcrypt");

// login
router.post("/login", async (req, res) => {
  // 1) lire email/password
  // 2) récupérer user en base par email
  // 3) bcrypt.compare
  // 4) si OK => req.session.userId = user.id
  // 5) renvoyer success:true
  return res.json({ success: true, data: "TODO" });
});

// logout
router.post("/logout", (req, res) => {
  req.session.destroy(() => {
    res.clearCookie("connect.sid");
    return res.json({ success: true });
  });
});

// me
router.get("/me", (req, res) => {
  if (!req.session?.userId) {
    return res.status(401).json({ success: false, error: { message: "Non authentifié" } });
  }
  return res.json({ success: true, data: { id: req.session.userId } });
});

module.exports = router;
