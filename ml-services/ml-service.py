import os
import json
import joblib
import pandas as pd
from flask import Flask, request, jsonify
from bureau import fetch_credit_report, valid_pan, emi

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
model = joblib.load(os.path.join(BASE_DIR, "loan_model.pkl"))
columns = joblib.load(os.path.join(BASE_DIR, "columns.pkl"))
with open(os.path.join(BASE_DIR, "limits.json")) as f:
    LIMITS = json.load(f)   # min and max of every number column in the training data

app = Flask(__name__)


@app.route("/credit-report", methods=["POST"])
def credit_report():
    """Simulated credit bureau lookup by PAN. income = monthly income."""
    d = request.get_json(silent=True) or {}
    pan = str(d.get("pan", "")).strip().upper()
    if not valid_pan(pan):
        return jsonify({"error": "Invalid PAN. Expected format: ABCDE1234F"}), 400
    try:
        income = max(0.0, float(d.get("income", 0)))
    except (TypeError, ValueError):
        return jsonify({"error": "income must be a number"}), 400
    return jsonify(fetch_credit_report(pan, income))


def read_inputs(d):
    """Read and check the request. Raises ValueError with a clear message."""
    if d["Education"] not in ("Graduate", "Not Graduate"):
        raise ValueError("Education must be Graduate or Not Graduate")
    if d["Self_Employed"] not in ("Yes", "No"):
        raise ValueError("Self_Employed must be Yes or No")

    x = {
        "Dependents": int(d["Dependents"]),
        "Annual_Income": float(d["Annual_Income"]),
        "Loan_Amount": float(d["Loan_Amount"]),
        "Loan_Term_Years": float(d["Loan_Term_Years"]),
        "Credit_Score": float(d["Credit_Score"]),
        "Residential_Assets": float(d["Residential_Assets"]),
        "Commercial_Assets": float(d["Commercial_Assets"]),
        "Luxury_Assets": float(d["Luxury_Assets"]),
        "Bank_Assets": float(d["Bank_Assets"]),
    }
    if x["Annual_Income"] <= 0 or x["Loan_Amount"] <= 0 or x["Loan_Term_Years"] <= 0:
        raise ValueError("Annual_Income, Loan_Amount and Loan_Term_Years must be above 0")
    if not 300 <= x["Credit_Score"] <= 900:
        raise ValueError("Credit_Score must be between 300 and 900")
    if min(x["Residential_Assets"], x["Commercial_Assets"], x["Luxury_Assets"], x["Bank_Assets"]) < 0:
        raise ValueError("Asset values cannot be negative")
    x["Education_Graduate"] = 1 if d["Education"] == "Graduate" else 0
    x["Self_Employed_Yes"] = 1 if d["Self_Employed"] == "Yes" else 0
    return x


@app.route("/predict", methods=["POST"])
def predict():
    d = request.get_json()
    try:
        row = read_inputs(d)
        existing_emi = float(d.get("Monthly_Existing_EMI", 0))   # from the credit report
        new_emi = emi(row["Loan_Amount"], row["Loan_Term_Years"] * 12)
    except (KeyError, ValueError, TypeError) as e:
        return jsonify({"error": f"Invalid or missing field: {e}"}), 400

    total_assets = (row["Residential_Assets"] + row["Commercial_Assets"]
                    + row["Luxury_Assets"] + row["Bank_Assets"])
    checked = {**row, "Total_Assets": total_assets}
    out_of_range = [k for k, (lo, hi) in LIMITS.items() if not lo <= checked[k] <= hi]

    X = pd.DataFrame([row])[columns]   # same column order as training
    eligible = int(model.predict(X)[0])
    probability = float(model.predict_proba(X)[0][1])

    # FOIR = (existing EMIs + new EMI) / monthly income
    foir = round((existing_emi + new_emi) / (row["Annual_Income"] / 12), 3)

    return jsonify({
        "eligible": eligible,
        "probability": round(probability, 3),
        "new_emi": round(new_emi),
        "foir": foir,
        "out_of_range": out_of_range,
    })


if __name__ == "__main__":
    app.run(port=5001, debug=True)