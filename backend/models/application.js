const mongoose = require("mongoose");

const applicationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    Age: { type: Number, min: 18, max: 70 },
    Dependents: { type: Number, min: 0, max: 10, required: true },
    Education: { type: String, enum: ["Graduate", "Not Graduate"], required: true },
    Self_Employed: { type: String, enum: ["Yes", "No"], required: true },
    Annual_Income: { type: Number, min: 1, required: true },
    Loan_Amount: { type: Number, min: 1, required: true },
    Loan_Term_Years: { type: Number, min: 1, max: 40, required: true },
    Credit_Score: { type: Number, min: 300, max: 900, required: true },
    Residential_Assets: { type: Number, min: 0, required: true },
    Commercial_Assets: { type: Number, min: 0, required: true },
    Luxury_Assets: { type: Number, min: 0, required: true },
    Bank_Assets: { type: Number, min: 0, required: true },

    // Credit report details (only when the credit report was fetched)
    PAN: { type: String },                       // stored masked, e.g. ABCDE****F
    Credit_Band: { type: String },

    // Extra numbers from the ML service
    New_EMI: { type: Number },
    FOIR: { type: Number },

    // Result from the ML model
    eligible: { type: Boolean, required: true },
    probability: { type: Number, min: 0, max: 1, required: true },
  },
  { timestamps: true } // adds createdAt and updatedAt automatically
);

// Third argument = collection name. A new name keeps these records apart from the
// old checks, which used different fields.
module.exports = mongoose.model("Application", applicationSchema, "loan_applications");