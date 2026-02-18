const NoteService = require("../services/note.service");

function isUnlocked(req, noteId) {
  const unlocked = req.session?.unlocked_note_ids || [];
  return Array.isArray(unlocked) && unlocked.includes(noteId);
}

async function ensureUnlocked(req, res, next) {
  try {
    const noteId = req.params.id;
    const note = await NoteService.getById(noteId);
    if (!note) {
      return res.status(404).json({ success: false, error: { message: "Note introuvable" } });
    }

    if (!note.is_locked) {
      req.note = note;
      return next();
    }

    if (!isUnlocked(req, noteId)) {
      return res.status(403).json({ success: false, error: { message: "Note verrouillee" } });
    }

    req.note = note;
    return next();
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, error: { message: "Erreur serveur" } });
  }
}

function markUnlocked(req, noteId) {
  if (!req.session) return;
  const unlocked = req.session.unlocked_note_ids || [];
  if (!unlocked.includes(noteId)) {
    unlocked.push(noteId);
    req.session.unlocked_note_ids = unlocked;
  }
}

module.exports = { ensureUnlocked, markUnlocked, isUnlocked };
