const router = require("express").Router();
const apiClient = require("../services/apiClient");

function handleAuthRedirect(res, status, data, noteId) {
  if (status === 401) {
    res.redirect("/login");
    return true;
  }
  if (status === 403 && data?.error?.message === "Note verrouillee" && noteId) {
    res.redirect(`/notes/${noteId}/unlock`);
    return true;
  }
  return false;
}

router.get("/", async (req, res) => {
  const listResp = await apiClient.request(req, res, "get", "/api/notes");
  if (handleAuthRedirect(res, listResp.status, listResp.data)) return;

  const notes = listResp.data?.data || [];
  let selected = null;
  const selectedId = req.query.id || (notes[0] && notes[0].id);
  if (selectedId) {
    const noteResp = await apiClient.request(req, res, "get", `/api/notes/${selectedId}`);
    if (handleAuthRedirect(res, noteResp.status, noteResp.data, selectedId)) return;
    if (noteResp.status === 200) {
      selected = noteResp.data?.data || null;
    }
  }

  return res.render("index", {
    title: "Notes",
    notes,
    selected
  });
});

router.get("/notes/new", (req, res) => {
  res.render("new", { title: "Nouvelle note", error: null });
});

router.post("/notes", async (req, res) => {
  const { title, content } = req.body || {};
  const response = await apiClient.request(req, res, "post", "/api/notes", { title, content });
  if (handleAuthRedirect(res, response.status, response.data)) return;
  if (response.status === 201) {
    return res.redirect(`/notes/${response.data.data.id}`);
  }
  const message = response.data?.error?.message || "Erreur creation";
  return res.render("new", { title: "Nouvelle note", error: message });
});

router.get("/notes/:id", async (req, res) => {
  const response = await apiClient.request(req, res, "get", `/api/notes/${req.params.id}`);
  if (handleAuthRedirect(res, response.status, response.data, req.params.id)) return;
  if (response.status === 200) {
    return res.render("show", { title: "Note", note: response.data.data });
  }
  return res.render("error", { title: "Erreur", message: response.data?.error?.message || "Erreur" });
});

router.get("/notes/:id/edit", async (req, res) => {
  const response = await apiClient.request(req, res, "get", `/api/notes/${req.params.id}`);
  if (handleAuthRedirect(res, response.status, response.data, req.params.id)) return;
  if (response.status === 200) {
    return res.render("edit", { title: "Editer note", note: response.data.data, error: null });
  }
  return res.render("error", { title: "Erreur", message: response.data?.error?.message || "Erreur" });
});

router.post("/notes/:id", async (req, res) => {
  const { title, content } = req.body || {};
  const response = await apiClient.request(req, res, "put", `/api/notes/${req.params.id}`, { title, content });
  if (handleAuthRedirect(res, response.status, response.data, req.params.id)) return;
  if (response.status === 200) {
    return res.redirect(`/notes/${req.params.id}`);
  }
  const message = response.data?.error?.message || "Erreur modification";
  return res.render("edit", { title: "Editer note", note: { id: req.params.id, title, content }, error: message });
});

router.post("/notes/:id/delete", async (req, res) => {
  const response = await apiClient.request(req, res, "delete", `/api/notes/${req.params.id}`);
  if (handleAuthRedirect(res, response.status, response.data, req.params.id)) return;
  return res.redirect("/");
});

router.get("/notes/:id/lock", async (req, res) => {
  res.render("lock", { title: "Verrouiller", noteId: req.params.id, error: null });
});

router.post("/notes/:id/lock", async (req, res) => {
  const { pin } = req.body || {};
  const response = await apiClient.request(req, res, "post", `/api/notes/${req.params.id}/lock`, { pin });
  if (handleAuthRedirect(res, response.status, response.data, req.params.id)) return;
  if (response.status === 200) {
    return res.redirect(`/notes/${req.params.id}`);
  }
  const message = response.data?.error?.message || "Erreur verrouillage";
  return res.render("lock", { title: "Verrouiller", noteId: req.params.id, error: message });
});

router.get("/notes/:id/unlock", (req, res) => {
  res.render("unlock", { title: "Deverrouiller", noteId: req.params.id, error: null });
});

router.post("/notes/:id/unlock", async (req, res) => {
  const { pin } = req.body || {};
  const response = await apiClient.request(req, res, "post", `/api/notes/${req.params.id}/unlock`, { pin });
  if (handleAuthRedirect(res, response.status, response.data, req.params.id)) return;
  if (response.status === 200) {
    return res.redirect(`/notes/${req.params.id}`);
  }
  const message = response.data?.error?.message || "Erreur deverrouillage";
  return res.render("unlock", { title: "Deverrouiller", noteId: req.params.id, error: message });
});

router.get("/notes/:id/share", async (req, res) => {
  const response = await apiClient.request(req, res, "get", `/api/notes/${req.params.id}/users`);
  if (handleAuthRedirect(res, response.status, response.data, req.params.id)) return;
  if (response.status === 200) {
    return res.render("share", {
      title: "Partager",
      noteId: req.params.id,
      members: response.data.data || [],
      error: null
    });
  }
  return res.render("error", { title: "Erreur", message: response.data?.error?.message || "Erreur" });
});

router.post("/notes/:id/share/add", async (req, res) => {
  const { email, role } = req.body || {};
  const response = await apiClient.request(req, res, "post", `/api/notes/${req.params.id}/users`, { email, role });
  if (handleAuthRedirect(res, response.status, response.data, req.params.id)) return;
  if (response.status === 201) {
    return res.redirect(`/notes/${req.params.id}/share`);
  }
  const message = response.data?.error?.message || "Erreur partage";
  const listResp = await apiClient.request(req, res, "get", `/api/notes/${req.params.id}/users`);
  const members = listResp.data?.data || [];
  return res.render("share", { title: "Partager", noteId: req.params.id, members, error: message });
});

router.post("/notes/:id/share/update", async (req, res) => {
  const { userId, role } = req.body || {};
  const response = await apiClient.request(req, res, "patch", `/api/notes/${req.params.id}/users/${userId}`, { role });
  if (handleAuthRedirect(res, response.status, response.data, req.params.id)) return;
  return res.redirect(`/notes/${req.params.id}/share`);
});

router.post("/notes/:id/share/remove", async (req, res) => {
  const { userId } = req.body || {};
  const response = await apiClient.request(req, res, "delete", `/api/notes/${req.params.id}/users/${userId}`);
  if (handleAuthRedirect(res, response.status, response.data, req.params.id)) return;
  return res.redirect(`/notes/${req.params.id}/share`);
});

module.exports = router;
