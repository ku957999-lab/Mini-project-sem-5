# clean.py
import os
import pandas as pd

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_FILE = os.path.join(BASE_DIR, "loan_approval_dataset.csv")

# Columns the model uses, in this exact order (ml-service.py builds the same columns)
FEATURES = [
    "Dependents", "Education_Graduate", "Self_Employed_Yes",
    "Annual_Income", "Loan_Amount", "Loan_Term_Years", "Credit_Score",
    "Residential_Assets", "Commercial_Assets", "Luxury_Assets", "Bank_Assets",
]

# Number columns. We save their min and max from the training data, so the
# service can warn when a user enters something the model has never seen.
NUMERIC_INPUTS = [
    "Dependents", "Annual_Income", "Loan_Amount", "Loan_Term_Years", "Credit_Score",
    "Residential_Assets", "Commercial_Assets", "Luxury_Assets", "Bank_Assets",
]


def load_and_clean():
    df = pd.read_csv(DATA_FILE)

    # 1. Column names and text values have stray spaces (" education", " Graduate")
    df.columns = df.columns.str.strip()
    for col in ["education", "self_employed", "loan_status"]:
        df[col] = df[col].str.strip()

    # 2. Check the target has only the two expected values
    assert set(df["loan_status"].unique()) == {"Approved", "Rejected"}, "Unexpected loan_status values"

    # 3. Rename to the names used by the whole project, and turn text into 0/1
    out = pd.DataFrame({
        "Dependents": df["no_of_dependents"],
        "Education_Graduate": (df["education"] == "Graduate").astype(int),
        "Self_Employed_Yes": (df["self_employed"] == "Yes").astype(int),
        "Annual_Income": df["income_annum"],
        "Loan_Amount": df["loan_amount"],
        "Loan_Term_Years": df["loan_term"],
        "Credit_Score": df["cibil_score"],
        # 28 rows have a small negative residential asset value, which is a data error
        "Residential_Assets": df["residential_assets_value"].clip(lower=0),
        "Commercial_Assets": df["commercial_assets_value"],
        "Luxury_Assets": df["luxury_assets_value"],
        "Bank_Assets": df["bank_asset_value"],
        "Loan_Status": (df["loan_status"] == "Approved").astype(int),
    })
    return out


if __name__ == "__main__":
    df = load_and_clean()
    print(df.shape)
    print("Missing values:", df.isnull().sum().sum())
    print(df.columns.tolist())