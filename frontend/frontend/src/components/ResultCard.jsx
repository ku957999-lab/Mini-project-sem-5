import { inr } from "../format";

const LABELS = {
  Dependents: "dependents",
  Annual_Income: "annual income",
  Loan_Amount: "loan amount",
  Loan_Term_Years: "loan term",
  Credit_Score: "credit score",
  Residential_Assets: "residential assets",
  Commercial_Assets: "commercial assets",
  Luxury_Assets: "luxury assets",
  Bank_Assets: "bank balance",
  Total_Assets: "total assets (the model has only seen applicants with at least ₹5,00,000)",
};

export default function ResultCard({ result }) {
  const percent = Math.round(result.probability * 100);
  const eligible = result.eligible === 1;
  const foirPercent = result.foir == null ? null : Math.round(result.foir * 100);
  const report = result.report;
  const lowConfidence = (result.out_of_range || []).length > 0;

  // Things the person should know, whatever the model says
  const warnings = [];
  if (foirPercent !== null && foirPercent > 100) {
    warnings.push("The EMIs would be more than the monthly income. A real bank would almost certainly decline this loan, whatever the model says.");
  } else if (foirPercent !== null && foirPercent > 50) {
    warnings.push("The EMIs would take over 50% of income, which most banks think is too high.");
  }
  if (result.out_of_range?.length) {
    const names = result.out_of_range.map((f) => LABELS[f] || f).join(", ");
    warnings.push(`These values are outside the range the model learned from: ${names}. The prediction may not be reliable.`);
  }

  // Simple advice, shown only when the loan is not likely to be approved
  const tips = [];
  if (!eligible) {
    if (report && report.Credit_Score < 700) tips.push("Improve your credit score (700+ is safer).");
    if (report && report.Missed_Payments > 0) tips.push("Pay every EMI and card bill on time.");
    if (report && report.Credit_Utilization > 0.5) tips.push("Keep credit card usage under 30% of the limit.");
    if (report && report.Enquiries_6M > 3) tips.push("Avoid applying to many lenders at the same time.");
    if (foirPercent !== null && foirPercent > 50) tips.push("Try a smaller loan or a longer term to lower the EMI.");
  }

  return (
    <div className={`result ${eligible ? "yes" : "no"}`}>
      <h2>
        {eligible ? "Likely eligible" : "Likely not eligible"}
        {lowConfidence && <span className="badge">Low confidence</span>}
      </h2>
      <p>Estimated approval chance: <strong>{percent}%</strong></p>
      <div className="bar"><div style={{ width: `${percent}%` }} /></div>

      <div className="stats">
        {report && <div>Credit score<b>{report.Credit_Score} ({report.Band})</b></div>}
        {result.new_emi != null && <div>New loan EMI (per month)<b>{inr(result.new_emi)}</b></div>}
        {foirPercent !== null && (
          <div>FOIR (EMI burden)<b className={foirPercent > 50 ? "warn" : ""}>{foirPercent}%</b></div>
        )}
      </div>

      {warnings.map((w) => <p key={w} className="note">{w}</p>)}

      {tips.length > 0 && (
        <ul className="tips">
          {tips.map((t) => <li key={t}>{t}</li>)}
        </ul>
      )}

      <small>
        This is a prediction from a machine learning model trained on a sample
        dataset. The credit report is simulated. It is not a real bank decision.
      </small>
    </div>
  );
}