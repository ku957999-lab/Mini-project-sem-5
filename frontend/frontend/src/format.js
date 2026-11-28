// Show a number as rupees in the Indian style, for example 1250000 -> ₹12,50,000
export const inr = (n) =>
  n === "" || n === null || n === undefined || Number.isNaN(Number(n))
    ? ""
    : "₹" + Number(n).toLocaleString("en-IN", { maximumFractionDigits: 0 });