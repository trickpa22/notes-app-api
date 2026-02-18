const router = require("express").Router();
const apiClient = require("../services/apiClient");

router.get("/login", (req, res) => {
  res.render("login", { title: "Login", error: null, showLogout: false });
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.render("login", { title: "Login", error: "Email et mot de passe requis", showLogout: false });
  }

  const response = await apiClient.request(req, res, "post", "/api/auth/login", { email, password });
  if (response.status === 200 && response.data?.success) {
    return res.redirect("/");
  }

  const message = response.data?.error?.message || "Login invalide";
  return res.render("login", { title: "Login", error: message, showLogout: false });
});

router.post("/logout", async (req, res) => {
  await apiClient.request(req, res, "post", "/api/auth/logout");
  res.redirect("/login");
});

module.exports = router;
