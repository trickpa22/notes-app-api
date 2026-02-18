require("dotenv").config({ quiet: true });

const express = require("express");
const path = require("path");
const session = require("express-session");

const authRouter = require("./src/routes/auth.routes");
const notesRouter = require("./src/routes/notes.routes");
const requireAuth = require("./src/middlewares/requireAuth");

const app = express();

// ✅ body parser (sinon req.body = undefined)
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// ✅ session AVANT les routes
app.use(
  session({
    secret: process.env.SESSION_SECRET || "change-me",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: false,
    },
  })
);

// ✅ routes APRÈS session
app.use("/api/auth", authRouter);
app.use("/api/notes", requireAuth, notesRouter);

// (optionnel) static files front
app.use(express.static(path.join(__dirname, "../public")));

// ✅ Configuration EJS (utile surtout pour le FRONT)
app.engine("ejs", require("express-ejs-extend"));
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "../views"));

module.exports = app;
