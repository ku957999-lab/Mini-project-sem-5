const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const User = require("../models/user");
const requireAuth = require("../middleware/auth");

const router = express.Router();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_AGE = 18;
const MAX_AGE = 70;

// Used when the email is unknown, so a wrong email and a wrong password take the same time
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 10);

const dbConnected = () => mongoose.connection.readyState === 1;

function needDb(req, res, next) {
  if (!dbConnected()) {
    return res.status(503).json({ error: "Database is not connected. Login needs the database." });
  }
  next();
}

// What we send to the browser (never the password hash)
const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, age: u.age });

const makeToken = (u) =>
  jwt.sign({ id: String(u._id) }, process.env.JWT_SECRET, { algorithm: "HS256", expiresIn: "2h" });

// POST /api/auth/register   body: { name, email, age, password }
router.post("/register", needDb, async (req, res, next) => {
  // String(...) means an object like {"$ne": null} cannot be used to attack the database
  const name = String(req.body?.name ?? "").trim();
  const email = String(req.body?.email ?? "").trim().toLowerCase();
  const age = Number(req.body?.age);
  const password = String(req.body?.password ?? "");

  if (name.length < 2 || name.length > 60) {
    return res.status(400).json({ error: "Name must be 2 to 60 characters" });
  }
  if (!EMAIL_REGEX.test(email) || email.length > 254) {
    return res.status(400).json({ error: "Enter a valid email address" });
  }
  if (!Number.isInteger(age) || age < MIN_AGE || age > MAX_AGE) {
    return res.status(400).json({ error: `Age must be a whole number from ${MIN_AGE} to ${MAX_AGE}` });
  }
  // bcrypt only reads the first 72 bytes of a password
  if (password.length < 8 || Buffer.byteLength(password) > 72) {
    return res.status(400).json({ error: "Password must be 8 to 72 characters" });
  }

  try {
    if (await User.findOne({ email })) {
      return res.status(409).json({ error: "An account with this email already exists" });
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, age, passwordHash });
    res.status(201).json({ token: makeToken(user), user: publicUser(user) });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: "An account with this email already exists" });
    }
    next(err);
  }
});

// POST /api/auth/login   body: { email, password }
router.post("/login", needDb, async (req, res, next) => {
  const email = String(req.body?.email ?? "").trim().toLowerCase();
  const password = String(req.body?.password ?? "");

  try {
    const user = await User.findOne({ email });
    const ok = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);
    // Same message for a wrong email and a wrong password, so nobody can find out which emails exist
    if (!user || !ok) {
      return res.status(401).json({ error: "Invalid email or password" });
    }
    res.json({ token: makeToken(user), user: publicUser(user) });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me   (checks that a saved token is still valid)
router.get("/me", requireAuth, needDb, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(401).json({ error: "Account not found. Please log in again." });
    res.json({ user: publicUser(user) });
  } catch (err) {
    next(err);
  }
});

module.exports = router;