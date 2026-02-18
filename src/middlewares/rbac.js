const NoteService = require("../services/note.service");
const NoteUsersService = require("../services/noteUsers.service");

function requireRole(allowedRoles) {
  return async function (req, res, next) {
    try {
      const noteId = req.params.id;
      const userId = req.session.userId;

      const role = await NoteUsersService.getRole(noteId, userId);
      if (!role) {
        const note = await NoteService.getById(noteId);
        if (!note) {
          return res.status(404).json({ success: false, error: { message: "Note introuvable" } });
        }
        return res.status(403).json({ success: false, error: { message: "Acces refuse" } });
      }

      if (!allowedRoles.includes(role)) {
        return res.status(403).json({ success: false, error: { message: "Acces refuse" } });
      }

      req.userRole = role;
      next();
    } catch (err) {
      console.error(err);
      return res.status(500).json({ success: false, error: { message: "Erreur serveur" } });
    }
  };
}

function requireOwner(req, res, next) {
  return requireRole(["owner"])(req, res, next);
}

module.exports = { requireRole, requireOwner };
