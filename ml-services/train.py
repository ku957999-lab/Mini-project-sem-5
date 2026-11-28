import os
import json
import joblib
from clean import load_and_clean, BASE_DIR, FEATURES, NUMERIC_INPUTS

from sklearn.base import clone
from sklearn.model_selection import train_test_split, cross_val_score, StratifiedKFold
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
from sklearn.linear_model import LogisticRegression
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
from sklearn.metrics import (accuracy_score, precision_score, recall_score,
                             f1_score, roc_auc_score, confusion_matrix)

df = load_and_clean()

X = df[FEATURES]
y = df["Loan_Status"]
print("Rows:", len(df), "| Approved:", round(y.mean(), 3))

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42, stratify=y
)

# Simple baseline to compare with: approve if credit score >= 551
baseline = (X_test["Credit_Score"] >= 551).astype(int)
print("\nBaseline rule 'credit score >= 551'")
print("Accuracy :", round(accuracy_score(y_test, baseline), 3))
print("F1       :", round(f1_score(y_test, baseline), 3))

models = {
    "Logistic Regression": make_pipeline(StandardScaler(), LogisticRegression(max_iter=2000)),
    "Decision Tree": DecisionTreeClassifier(max_depth=4, random_state=42),
    "Random Forest": RandomForestClassifier(n_estimators=200, max_depth=8, random_state=42),
    "Gradient Boosting": GradientBoostingClassifier(random_state=42),
}

cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
best_name, best_model, best_cv = None, None, 0

for name, model in models.items():
    # Cross-validation on the training part only, used to choose the model
    cv_f1 = cross_val_score(model, X_train, y_train, cv=cv, scoring="f1").mean()
    model.fit(X_train, y_train)
    pred = model.predict(X_test)
    proba = model.predict_proba(X_test)[:, 1]
    print(f"\n{name}")
    print("CV F1    :", round(cv_f1, 3), "(5-fold, training data)")
    print("Accuracy :", round(accuracy_score(y_test, pred), 3))
    print("Precision:", round(precision_score(y_test, pred), 3))
    print("Recall   :", round(recall_score(y_test, pred), 3))
    print("F1       :", round(f1_score(y_test, pred), 3))
    print("ROC-AUC  :", round(roc_auc_score(y_test, proba), 3))
    print("Confusion matrix:\n", confusion_matrix(y_test, pred))
    if cv_f1 > best_cv:
        best_name, best_model, best_cv = name, model, cv_f1

print("\nBest model (by cross-validation):", best_name)

# Which inputs matter most?
final_step = best_model.steps[-1][1] if hasattr(best_model, "steps") else best_model
if hasattr(final_step, "feature_importances_"):
    print("Feature importance:")
    for col, imp in sorted(zip(FEATURES, final_step.feature_importances_), key=lambda x: -x[1]):
        print(f"  {col:20s} {imp:.3f}")

# The scores above come from the train/test split. For the saved model we train
# the same model again on all rows, so it learns from every example.
final_model = clone(best_model).fit(X, y)

limits = {col: [float(df[col].min()), float(df[col].max())] for col in NUMERIC_INPUTS}
# Zero is a normal value for assets (a person may have no luxury assets), so it is never "out of range"
for col in ["Residential_Assets", "Commercial_Assets", "Luxury_Assets", "Bank_Assets"]:
    limits[col][0] = 0.0
    # The model relies a lot on total assets, so we also save the range of the total
total_assets = df[["Residential_Assets", "Commercial_Assets", "Luxury_Assets", "Bank_Assets"]].sum(axis=1)
limits["Total_Assets"] = [float(total_assets.min()), float(total_assets.max())]
joblib.dump(final_model, os.path.join(BASE_DIR, "loan_model.pkl"))
joblib.dump(list(X.columns), os.path.join(BASE_DIR, "columns.pkl"))
with open(os.path.join(BASE_DIR, "limits.json"), "w") as f:
    json.dump(limits, f, indent=2)
print("\nSaved loan_model.pkl, columns.pkl and limits.json")