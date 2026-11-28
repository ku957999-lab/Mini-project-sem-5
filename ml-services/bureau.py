"""Simulated credit bureau (demo only).

A real bureau (CIBIL, Experian, Equifax, CRIF) needs a licensed API agreement and
the customer's consent. To use a real one, replace fetch_credit_report() with a
call to that API and return a dictionary with the same keys.
"""
import re
import hashlib
import numpy as np

PAN_PATTERN = re.compile(r"^[A-Z]{5}[0-9]{4}[A-Z]$")
ANNUAL_RATE = 0.10   # assumed interest rate used for the EMI calculation


def valid_pan(pan):
    return bool(PAN_PATTERN.match(str(pan).strip().upper()))


def score_from_factors(missed, util, years, loans, enquiries):
    """CIBIL-style score (300-900) from the usual weighted factors:
    payment history 35%, utilization 30%, history length 15%, credit mix 10%, enquiries 10%."""
    pay = max(0.0, 1 - 0.18 * missed)
    use = min(1.0, max(0.0, 1 - util))
    hist = min(1.0, years / 15)
    mix = 0.5 + 0.15 * loans if loans <= 3 else 0.4
    inq = max(0.0, 1 - enquiries / 8)
    raw = 0.35 * pay + 0.30 * use + 0.15 * hist + 0.10 * mix + 0.10 * inq
    return int(round(300 + raw * 600))


def score_band(score):
    if score >= 750:
        return "Excellent"
    if score >= 700:
        return "Good"
    if score >= 650:
        return "Fair"
    return "Poor"


def emi(principal, months, annual_rate=ANNUAL_RATE):
    """Monthly instalment for a loan."""
    if months <= 0:
        raise ValueError("Loan term must be greater than 0")
    r = annual_rate / 12
    return principal * r * (1 + r) ** months / ((1 + r) ** months - 1)


def fetch_credit_report(pan, monthly_income=0.0):
    """Mock bureau lookup. The same PAN always gives the same report.

    monthly_income is only used to size the existing EMIs, so they are realistic for
    the applicant's income (the training data uses small monthly incomes).
    """
    pan = str(pan).strip().upper()
    if not valid_pan(pan):
        raise ValueError("Invalid PAN. Expected format: ABCDE1234F")

    seed = int(hashlib.sha256(pan.encode()).hexdigest(), 16) % (2**32)
    rng = np.random.default_rng(seed)

    loans = int(rng.choice([0, 1, 2, 3, 4], p=[0.3, 0.3, 0.2, 0.12, 0.08]))
    emi_share = float(rng.uniform(0.04, 0.12))        # share of monthly income per loan
    missed = int(np.clip(rng.poisson(2.4), 0, 6))
    util = float(round(rng.beta(3, 2), 2))
    years = int(rng.integers(1, 21))
    enquiries = int(np.clip(rng.poisson(3), 0, 8))

    score = score_from_factors(missed, util, years, loans, enquiries)
    return {
        "PAN": pan,
        "Credit_Score": score,
        "Band": score_band(score),
        "Existing_Loans": loans,
        "Monthly_Existing_EMI": round(loans * emi_share * float(monthly_income)),
        "Missed_Payments": missed,
        "Credit_Utilization": util,
        "History_Years": years,
        "Enquiries_6M": enquiries,
    }