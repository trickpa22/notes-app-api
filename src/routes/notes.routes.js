const router = require("express").Router();
const bcrypt = require("bcrypt");
const { v4: uuidv4 } = require("uuid");

const NoteService = require("../services/note.service");
const NoteUsersService = require("../services/noteUsers.service");
const UserService = require("../services/user.service");
const { requireRole, requireOwner } = require("../middlewares/rbac");
const { ensureUnlocked, markUnlocked } = require("../middlewares/noteLock");

const ROLE_READ = ["owner", "editor", "reader"];
const ROLE_WRITE = ["owner", "editor"];
const ROLE_MEMBER = ["reader", "editor"];

function validateNoteInput(title, content) {
  if (!title || title.trim().length < 2) {
    return "Titre requis (min 2 caracteres)";
  }
  if (!content || !content.trim()) {
    return "Contenu requis";
  }
  return null;
}

// GET /api/notes
router.get("/", async (req, res) => {
  try {
    const notes = await NoteService.listByUser(req.session.userId);
    const sanitized = notes.map((n) => {
      const copy = { ...n };
      if (copy.is_locked) {
        copy.content = "";
      }
      return copy;
    });
    return res.json({ success: true, data: sanitized });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, error: { message: "Erreur serveur" } });
  }
});

// GET /api/notes/:id
router.get("/:id", requireRole(ROLE_READ), ensureUnlocked, async (req, res) => {
  try {
    const data = { ...req.note, role: req.userRole };
    return res.json({ success: true, data });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, error: { message: "Erreur serveur" } });
  }
});

// POST /api/notes
router.post("/", async (req, res) => {
  try {
    const { title, content } = req.body || {};
    const error = validateNoteInput(title, content);
    if (error) {
      return res.status(400).json({ success: false, error: { message: error } });
    }

    const now = new Date().toISOString();
    const note = {
      id: uuidv4(),
      title: title.trim(),
      content: content.trim(),
      is_locked: 0,
      lock_hash: null,
      created_at: now,
      updated_at: now
    };

    await NoteService.createNoteWithOwner(note, req.session.userId);
    return res.status(201).json({ success: true, data: note });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, error: { message: "Erreur serveur" } });
  }
});

// PUT /api/notes/:id
router.put("/:id", requireRole(ROLE_WRITE), ensureUnlocked, async (req, res) => {
  try {
    const { title, content } = req.body || {};
    const error = validateNoteInput(title, content);
    if (error) {
      return res.status(400).json({ success: false, error: { message: error } });
    }

    const updatedAt = new Date().toISOString();
    const changes = await NoteService.updateNote(req.params.id, {
      title: title.trim(),
      content: content.trim(),
      updated_at: updatedAt
    });

    if (!changes) {
      return res.status(404).json({ success: false, error: { message: "Note introuvable" } });
    }

    const updated = await NoteService.getById(req.params.id);
    return res.json({ success: true, data: updated });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, error: { message: "Erreur serveur" } });
  }
});

// DELETE /api/notes/:id
router.delete("/:id", requireRole(ROLE_WRITE), ensureUnlocked, async (req, res) => {
  try {
    const changes = await NoteService.deleteNote(req.params.id);
    if (!changes) {
      return res.status(404).json({ success: false, error: { message: "Note introuvable" } });
    }
    return res.json({ success: true, data: { id: req.params.id } });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, error: { message: "Erreur serveur" } });
  }
});

// POST /api/notes/:id/lock
router.post("/:id/lock", requireRole(ROLE_WRITE), async (req, res) => {
  try {
    const { pin } = req.body || {};
    if (!pin || !pin.trim()) {
      return res.status(400).json({ success: false, error: { message: "PIN requis" } });
    }

    const note = await NoteService.getById(req.params.id);
    if (!note) {
      return res.status(404).json({ success: false, error: { message: "Note introuvable" } });
    }

    const hash = await bcrypt.hash(pin.trim(), 10);
    await NoteService.updateNote(req.params.id, {
      is_locked: 1,
      lock_hash: hash,
      updated_at: new Date().toISOString()
    });

    return res.json({ success: true, data: { id: req.params.id, is_locked: 1 } });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, error: { message: "Erreur serveur" } });
  }
});

// POST /api/notes/:id/unlock
router.post("/:id/unlock", requireRole(ROLE_READ), async (req, res) => {
  try {
    const { pin } = req.body || {};
    if (!pin || !pin.trim()) {
      return res.status(400).json({ success: false, error: { message: "PIN requis" } });
    }

    const note = await NoteService.getById(req.params.id);
    if (!note) {
      return res.status(404).json({ success: false, error: { message: "Note introuvable" } });
    }

    if (!note.is_locked || !note.lock_hash) {
      markUnlocked(req, req.params.id);
      return res.json({ success: true, data: { id: req.params.id, unlocked: true } });
    }

    const ok = await bcrypt.compare(pin.trim(), note.lock_hash);
    if (!ok) {
      return res.status(403).json({ success: false, error: { message: "PIN invalide" } });
    }

    markUnlocked(req, req.params.id);
    return res.json({ success: true, data: { id: req.params.id, unlocked: true } });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, error: { message: "Erreur serveur" } });
  }
});

// GET /api/notes/:id/users
router.get("/:id/users", requireOwner, async (req, res) => {
  try {
    const members = await NoteUsersService.listUsers(req.params.id);
    return res.json({ success: true, data: members });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, error: { message: "Erreur serveur" } });
  }
});

// POST /api/notes/:id/users
router.post("/:id/users", requireOwner, async (req, res) => {
  try {
    const { email, role } = req.body || {};
    if (!email || !role || !ROLE_MEMBER.includes(role)) {
      return res.status(400).json({ success: false, error: { message: "Email ou role invalide" } });
    }

    const user = await UserService.getByEmail(email);
    if (!user) {
      return res.status(404).json({ success: false, error: { message: "Utilisateur introuvable" } });
    }

    const createdAt = new Date().toISOString();
    await NoteUsersService.addUser(req.params.id, user.id, role, createdAt);

    return res.status(201).json({ success: true, data: { user_id: user.id, role } });
  } catch (err) {
    if (String(err).includes("SQLITE_CONSTRAINT")) {
      return res.status(400).json({ success: false, error: { message: "Utilisateur deja membre" } });
    }
    console.error(err);
    return res.status(500).json({ success: false, error: { message: "Erreur serveur" } });
  }
});

// PATCH /api/notes/:id/users/:userId
router.patch("/:id/users/:userId", requireOwner, async (req, res) => {
  try {
    const { role } = req.body || {};
    if (!role || !ROLE_MEMBER.includes(role)) {
      return res.status(400).json({ success: false, error: { message: "Role invalide" } });
    }

    const currentRole = await NoteUsersService.getRole(req.params.id, req.params.userId);
    if (!currentRole) {
      return res.status(404).json({ success: false, error: { message: "Utilisateur introuvable" } });
    }
    if (currentRole === "owner") {
      return res.status(400).json({ success: false, error: { message: "Impossible de changer le owner" } });
    }

    await NoteUsersService.updateRole(req.params.id, req.params.userId, role);
    return res.json({ success: true, data: { user_id: req.params.userId, role } });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, error: { message: "Erreur serveur" } });
  }
});

// DELETE /api/notes/:id/users/:userId
router.delete("/:id/users/:userId", requireOwner, async (req, res) => {
  try {
    const currentRole = await NoteUsersService.getRole(req.params.id, req.params.userId);
    if (!currentRole) {
      return res.status(404).json({ success: false, error: { message: "Utilisateur introuvable" } });
    }
    if (currentRole === "owner") {
      return res.status(400).json({ success: false, error: { message: "Impossible de retirer le owner" } });
    }

    await NoteUsersService.removeUser(req.params.id, req.params.userId);
    return res.json({ success: true, data: { user_id: req.params.userId } });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, error: { message: "Erreur serveur" } });
  }
});

// POST /api/notes/:id/transfer-owner (bonus)
router.post("/:id/transfer-owner", requireOwner, async (req, res) => {
  try {
    const { userId } = req.body || {};
    if (!userId) {
      return res.status(400).json({ success: false, error: { message: "userId requis" } });
    }

    const targetRole = await NoteUsersService.getRole(req.params.id, userId);
    if (!targetRole) {
      return res.status(404).json({ success: false, error: { message: "Utilisateur introuvable" } });
    }

    const owner = await NoteUsersService.getOwner(req.params.id);
    if (!owner) {
      return res.status(400).json({ success: false, error: { message: "Owner introuvable" } });
    }

    await NoteUsersService.updateRole(req.params.id, owner.user_id, "editor");
    await NoteUsersService.updateRole(req.params.id, userId, "owner");

    return res.json({ success: true, data: { old_owner: owner.user_id, new_owner: userId } });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, error: { message: "Erreur serveur" } });
  }
});

module.exports = router;
