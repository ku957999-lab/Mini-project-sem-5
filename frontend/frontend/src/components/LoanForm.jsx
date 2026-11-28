import { useState } from "react";
import { fetchCreditReport } from "../api";
import { inr } from "../format";
import CreditReport from "./CreditReport.jsx";

const initial = {
  Education: "Graduate",
  Self_Employed: "No",
  Dependents: "0",
  Annual_Income: "",
  Loan_Amount: "",
  Loan_Term_Years: "10",
  Residential_Assets: "0",
  Commercial_Assets: "0",
  Luxury_Assets: "0",
  Bank_Assets: "0",
  Credit_Score: "",
};

export default function LoanForm({ onSubmit, loading }) {
  const [form, setForm] = useState(initial);
  const [pan, setPan] = useState("");
  const [report, setReport] = useState(null);
  const [reportError, setReportError] = useState("");
  const [fetching, setFetching] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
    // The report depends on income, so ask for a fresh one if income changes
    if (report && name === "Annual_Income") setReport(null);
  };

  const handlePanChange = (e) => {
    setPan(e.target.value.toUpperCase());
    setReport(null); // a different PAN needs a new report
    setReportError("");
  };

  const handleFetch = async () => {
    setReportError("");
    const annual = Number(form.Annual_Income);
    if (!(annual > 0)) {
      setReportError("Enter the annual income first.");
      return;
    }
    if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan)) {
      setReportError("PAN must look like ABCDE1234F.");
      return;
    }
    setFetching(true);
    try {
      // The report works with monthly income
      const res = await fetchCreditReport(pan, annual / 12);
      setReport(res.data);
      // The report decides the credit score field
      setForm((f) => ({ ...f, Credit_Score: String(res.data.Credit_Score) }));
    } catch (err) {
      setReport(null);
      setReportError(err.response?.data?.error || "Cannot reach the server");
    } finally {
      setFetching(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    // Send the PAN only if a report was fetched. The server fetches it again to be safe.
    onSubmit(report ? { ...form, PAN: pan } : form);
  };

  // A small helper that shows the amount in rupees (and the range the model knows) under a number field
  const money = (name, label, range) => (
    <label>{label}
      <input type="number" min="0" name={name} value={form[name]}
        onChange={handleChange} required />
      <small className="hint">{inr(form[name])}</small>
      {range && <small className="hint">Model data: {range}</small>}
    </label>
  );

  return (
    <form onSubmit={handleSubmit} className="form">
      <label>Education
        <select name="Education" value={form.Education} onChange={handleChange}>
          <option>Graduate</option>
          <option>Not Graduate</option>
        </select>
      </label>

      <label>Self employed
        <select name="Self_Employed" value={form.Self_Employed} onChange={handleChange}>
          <option>Yes</option>
          <option>No</option>
        </select>
      </label>

      <label>Dependents
        <select name="Dependents" value={form.Dependents} onChange={handleChange}>
          {[0, 1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      </label>

      {money("Annual_Income", "Annual income (₹)", "₹2,00,000 to ₹99,00,000")}
      {money("Loan_Amount", "Loan amount (₹)", "₹3,00,000 to ₹3.95 crore")}

      <label>Loan term (years)
        <input type="number" min="1" max="40" name="Loan_Term_Years"
          value={form.Loan_Term_Years} onChange={handleChange} required />
        <small className="hint">Model data: 2 to 20 years</small>
      </label>
            <p className="hint">
        Assets matter a lot to the model. In its data the total assets start at
        ₹5,00,000 (a typical applicant has about ₹3 crore). Very low assets give a very low chance.
      </p>
      
      {money("Residential_Assets", "Residential assets value (₹)")}
      {money("Commercial_Assets", "Commercial assets value (₹)")}
      {money("Luxury_Assets", "Luxury assets value (₹)")}
      {money("Bank_Assets", "Bank balance and deposits (₹)")}

      <div className="pan-box">
        <label>PAN number (to fetch credit report)
          <input type="text" name="PAN" maxLength="10" placeholder="ABCDE1234F"
            value={pan} onChange={handlePanChange} />
        </label>
        <button type="button" className="secondary" onClick={handleFetch} disabled={fetching}>
          {fetching ? "Fetching..." : "Fetch credit report"}
        </button>
        <small>Demo mode: reports come from a simulated credit bureau.</small>
        {reportError && <p className="error">{reportError}</p>}
        {report && <CreditReport report={report} />}
      </div>

      <label>Credit score (300 to 900){report && " (from credit report)"}
        <input type="number" min="300" max="900" name="Credit_Score"
          value={form.Credit_Score} onChange={handleChange}
          readOnly={!!report} required />
      </label>

      <button type="submit" disabled={loading}>
        {loading ? "Checking..." : "Check eligibility"}
      </button>
    </form>
  );
}