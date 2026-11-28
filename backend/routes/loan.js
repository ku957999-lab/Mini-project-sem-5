const express = require("express");
const axios = require("axios");
const mongoose = require("mongoose");
const Application = require("../models/application");   // lowercase: matches the file name
const User = require("../models/user");
const requireAuth = require("../middleware/auth");
const validateLoan = require("../middleware/validate");

const router = express.Router();
const ML_URL = process.env.ML_URL || "http://localhost:5001/predict";
const REPORT_URL = ML_URL.replace(/\/predict\/?$/, "") + "/credit-report";
const { PAN_REGEX } = validateLoan;

// Bank rule: the applicant's age at the end of the loan cannot be more than this
const MAX_AGE_AT_END = 70;

const dbConnected = () => mongoose.connection.readyState === 1;

// ABCDE1234F -> ABCDE****F (we never store or return the full PAN)
const maskPan = (pan) => `${pan.slice(0, 5)}****${pan.slice(-1)}`;

// Turn an error from the ML service into a clean response
function sendMlError(err, res, next) {
  if (err.response) {
    // Flask replied with an error (for example a 400)
    return res.status(err.response.status).json(err.response.data);
  }
  if (err.code === "ECONNREFUSED" || err.code === "ECONNABORTED") {
    return res.status(503).json({ error: "ML service is not running" });
  }
  next(err);
}

// POST /api/credit-report   body: { pan, income }  (income = monthly income)
router.post("/credit-report", requireAuth, async (req, res, next) => {
  const pan = String(req.body?.pan || "").trim().toUpperCase();
  if (!PAN_REGEX.test(pan)) {
    return res.status(400).json({ error: "PAN must look like ABCDE1234F" });
  }
  const income = Number(req.body?.income) || 0;

  try {
    const { data } = await axios.post(REPORT_URL, { pan, income }, { timeout: 10000 });
    res.json({ ...data, PAN: maskPan(data.PAN) });
  } catch (err) {
    sendMlError(err, res, next);
  }
});

// POST /api/check-loan
router.post("/check-loan", requireAuth, validateLoan, async (req, res, next) => {
  try {
    // 0. Find the logged-in user (we need the age for the age rule)
    if (!dbConnected()) {
      return res.status(503).json({ error: "Database is not connected. Please try again later." });
    }
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(401).json({ error: "Account not found. Please log in again." });
    }

    const { PAN, ...features } = req.body;

    // Age rule: age + loan term must not go past the maximum age
    const ageAtEnd = user.age + features.Loan_Term_Years;
    if (ageAtEnd > MAX_AGE_AT_END) {
      return res.status(400).json({
        error: `Your age (${user.age}) plus the loan term (${features.Loan_Term_Years} years) is ${ageAtEnd}. Banks usually allow at most ${MAX_AGE_AT_END}. Choose a shorter term.`,
      });
    }

    // 1. If a PAN was sent, fetch the credit report again on the server, so the
    //    browser cannot fake its own credit score.
    let report = null;
    if (PAN) {
      const income = features.Annual_Income / 12;   // the report works with monthly income
      const r = await axios.post(REPORT_URL, { pan: PAN, income }, { timeout: 10000 });
      report = r.data;
      features.Credit_Score = report.Credit_Score;
    }

    // 2. Ask the Flask ML service for a prediction
    const mlResponse = await axios.post(
      ML_URL,
      { ...features, Monthly_Existing_EMI: report ? report.Monthly_Existing_EMI : 0 },
      { timeout: 10000 }
    );
    const { eligible, probability, new_emi, foir, out_of_range } = mlResponse.data;

    // 3. Try to save to MongoDB. A save failure must not hide the prediction.
    let id = null;
    try {
      const saved = await Application.create({
        ...features,
        user: user._id,   // always the logged-in user, never taken from the request
        Age: user.age,
        eligible: eligible === 1,
        probability,
        New_EMI: new_emi,
        FOIR: foir,
        ...(report && { PAN: maskPan(PAN), Credit_Band: report.Band }),
      });
      id = saved._id;
    } catch (dbErr) {
      console.error("Could not save application:", dbErr.message);
    }

    // 4. Return the result to React
    res.json({
      eligible,
      probability,
      new_emi,
      foir,
      out_of_range,
      report: report ? { ...report, PAN: maskPan(PAN) } : null,
      id,
    });
  } catch (err) {
    sendMlError(err, res, next);
  }
});

// GET /api/applications  (the last 20 checks of the logged-in user)
router.get("/applications", requireAuth, async (req, res, next) => {
  if (!dbConnected()) {
    return res.status(503).json({ error: "Database is not connected, history is unavailable" });
  }
  try {
    const items = await Application.find({ user: req.user.id }).sort({ createdAt: -1 }).limit(20);
    res.json(items);
  } catch (err) {
    next(err);
  }
});

// GET /api/health
router.get("/health", (req, res) => {
  res.json({ status: "ok", database: dbConnected() ? "connected" : "not connected" });
});

module.exports = router;