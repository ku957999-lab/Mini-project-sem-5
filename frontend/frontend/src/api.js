import axios from "axios";

const API = axios.create({ baseURL: "http://localhost:5000/api" });

// The login token is kept in the browser so the user stays logged in after a refresh
const TOKEN_KEY = "loan_token";
export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const saveToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

// Send the token with every request
API.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const registerUser = (data) => API.post("/auth/register", data);
export const loginUser = (data) => API.post("/auth/login", data);
export const getMe = () => API.get("/auth/me");

export const checkLoan = (data) => API.post("/check-loan", data);
export const getHistory = () => API.get("/applications");
export const fetchCreditReport = (pan, income) =>
  API.post("/credit-report", { pan, income });