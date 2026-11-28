import { inr } from "../format";

export default function CreditReport({ report }) {
  const band = report.Band.toLowerCase();

  return (
    <div className="report">
      <div className="score">
        <span className={`score-num ${band}`}>{report.Credit_Score}</span>
        <span className={`band ${band}`}>{report.Band}</span>
        <small>score range 300 to 900</small>
      </div>
      <ul className="facts">
        <li><span>Active loans</span><b>{report.Existing_Loans}</b></li>
        <li><span>Monthly EMIs</span><b>{inr(report.Monthly_Existing_EMI)}</b></li>
        <li><span>Missed payments</span><b>{report.Missed_Payments}</b></li>
        <li><span>Card utilization</span><b>{Math.round(report.Credit_Utilization * 100)}%</b></li>
        <li><span>History (years)</span><b>{report.History_Years}</b></li>
        <li><span>Enquiries (6 months)</span><b>{report.Enquiries_6M}</b></li>
      </ul>
    </div>
  );
}