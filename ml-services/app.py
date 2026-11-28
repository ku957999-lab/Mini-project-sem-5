import seaborn as sns
import numpy as np
import pandas as pd
import os
import matplotlib.pyplot as plt



BASE_DIR = os.path.dirname(os.path.abspath(__file__))
df = pd.read_csv(os.path.join(BASE_DIR, "train.csv"))

print(df.shape)                 # should be (614, 13)
print(df.isnull().sum())        # missing values per column
print(df["Loan_Status"].value_counts())
print(df["Dependents"].unique())  # you'll see '3+' here