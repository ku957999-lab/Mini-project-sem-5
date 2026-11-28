require("dotenv").config();
const express = require("express");
const cors = require("cors");

const connectoDB = require("./config/db");
const authRoutes = require("./routes/auth");
const loanRoutes = require("./routes/loan");
const { notFound, errorHandler } = require("./middleware/errorHandler");
const dns = require("dns");
dns.setServers(["0.0.0.0", "1.1.1.1"]);

// Login needs a secret key to sign tokens. Put JWT_SECRET in the .env file.
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error("JWT_SECRET is missing or too short (use at least 32 characters). Add it to the .env file.");
  process.exit(1);
}

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api", loanRoutes);

app.use(notFound);
app.use(errorHandler);

connectoDB().then(() => {
  app.listen(PORT, () => console.log(`Backend running on port ${PORT}`));
});