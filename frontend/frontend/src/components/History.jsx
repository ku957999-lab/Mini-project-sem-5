import { inr } from "../format";

export default function History({ items }) {
  if (!items.length) return null;

  return (
    <div className="history">
      <h3>Recent checks</h3>
      <table>
        <thead>
          <tr><th>Annual income</th><th>Loan</th><th>Score</th><th>Result</th><th>Chance</th></tr>
        </thead>
        <tbody>
          {items.map((a) => (
            <tr key={a._id}>
              <td>{inr(a.Annual_Income)}</td>
              <td>{inr(a.Loan_Amount)}</td>
              <td>{a.Credit_Score}</td>
              <td>{a.eligible ? "Eligible" : "Not eligible"}</td>
              <td>{Math.round(a.probability * 100)}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}