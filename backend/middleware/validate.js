const CHOICES = {
  Education: ["Graduate", "Not Graduate"],
  Self_Employed: ["Yes", "No"],
};

// PAN format: 5 letters, 4 digits, 1 letter (for example ABCDE1234F)
const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/;

// Must be above 0
const POSITIVE = ["Annual_Income", "Loan_Amount", "Loan_Term_Years"];
// Can be 0 (a person may have no commercial assets, for example)
const NON_NEGATIVE = ["Residential_Assets", "Commercial_Assets", "Luxury_Assets", "Bank_Assets"];

// Empty values become NaN so they are rejected
const toNumber = (raw) =>
  raw === undefined || raw === null || raw === "" ? NaN : Number(raw);

function validateLoan(req, res, next) {
  const body = req.body || {};
  const clean = {};

  // 1. Dropdown fields must be one of the allowed values
  for (const [field, allowed] of Object.entries(CHOICES)) {
    if (!allowed.includes(body[field])) {
      return res.status(400).json({
        error: `${field} is required and must be one of: ${allowed.join(", ")}`,
      });
    }
    clean[field] = body[field];
  }

  // 2. Money and term fields that must be above 0
  for (const field of POSITIVE) {
    const value = toNumber(body[field]);
    if (Number.isNaN(value) || value <= 0) {
      return res.status(400).json({ error: `${field} is required and must be greater than 0` });
    }
    clean[field] = value;
  }
  if (clean.Loan_Term_Years > 40) {
    return res.status(400).json({ error: "Loan_Term_Years cannot be more than 40" });
  }

  // 3. Asset fields: 0 or more
  for (const field of NON_NEGATIVE) {
    const value = toNumber(body[field]);
    if (Number.isNaN(value) || value < 0) {
      return res.status(400).json({ error: `${field} is required and cannot be negative` });
    }
    clean[field] = value;
  }

  // 4. Dependents: a whole number from 0 to 10
  const dependents = toNumber(body.Dependents);
  if (!Number.isInteger(dependents) || dependents < 0 || dependents > 10) {
    return res.status(400).json({ error: "Dependents must be a whole number from 0 to 10" });
  }
  clean.Dependents = dependents;

  // 5. Credit score: 300 to 900
  const score = toNumber(body.Credit_Score);
  if (Number.isNaN(score) || score < 300 || score > 900) {
    return res.status(400).json({ error: "Credit_Score must be between 300 and 900" });
  }
  clean.Credit_Score = Math.round(score);

  // 6. PAN is optional. If it is sent, it must be in the right format
  if (body.PAN !== undefined && body.PAN !== null && body.PAN !== "") {
    const pan = String(body.PAN).trim().toUpperCase();
    if (!PAN_REGEX.test(pan)) {
      return res.status(400).json({ error: "PAN must look like ABCDE1234F" });
    }
    clean.PAN = pan;
  }

  // Replace the body with the cleaned version (proper types, no extra fields)
  req.body = clean;
  next();
}

validateLoan.PAN_REGEX = PAN_REGEX;
module.exports = validateLoan;