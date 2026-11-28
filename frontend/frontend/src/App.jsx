import { useEffect, useState } from "react";
import { checkLoan, getHistory, getMe, getToken, saveToken, clearToken } from "./api";
import AuthForm from "./components/AuthForm.jsx";
import LoanForm from "./components/LoanForm.jsx";
import ResultCard from "./components/ResultCard.jsx";
import History from "./components/History.jsx";
import "./App.css";

export default function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(!!getToken()); // true while a saved token is being checked
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState([]);

  const logout = () => {
    clearToken();
    setUser(null);
    setResult(null);
    setHistory([]);
    setError("");
  };

  // After login, remember the token and show the app
  const handleAuth = (token, loggedInUser) => {
    saveToken(token);
    setUser(loggedInUser);
  };

  // On the first load, check if the saved token is still valid
  useEffect(() => {
    if (!getToken()) return;
    getMe()
      .then((res) => setUser(res.data.user))
      .catch(() => clearToken())
      .finally(() => setChecking(false));
  }, []);

  const loadHistory = async () => {
    try {
      const res = await getHistory();
      setHistory(res.data);
    } catch {
      setHistory([]); // history is optional, ignore errors
    }
  };

  useEffect(() => { if (user) loadHistory(); }, [user]);

  const handleSubmit = async (data) => {
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const res = await checkLoan(data);
      setResult(res.data);
      loadHistory();
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        setError("Your session expired. Please log in again.");
      } else {
        setError(err.response?.data?.error || "Cannot reach the server");
      }
    } finally {
      setLoading(false);
    }
  };

  if (checking) {
    return <div className="container"><p>Loading...</p></div>;
  }

  if (!user) {
    return (
      <div className="container">
        <h1>Loan Eligibility Predictor</h1>
        {error && <p className="error">{error}</p>}
        <AuthForm onAuth={handleAuth} />
      </div>
    );
  }

  return (
    <div className="container">
      <div className="topbar">
        <span>Hello, <b>{user.name}</b> (age {user.age})</span>
        <button type="button" className="secondary small" onClick={logout}>Log out</button>
      </div>
      <h1>Loan Eligibility Predictor</h1>
      <LoanForm onSubmit={handleSubmit} loading={loading} />
      {error && <p className="error">{error}</p>}
      {result && <ResultCard result={result} />}
      <History items={history} />
    </div>
  );
}