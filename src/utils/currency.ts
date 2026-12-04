const nprFormatter = new Intl.NumberFormat("en-NP", {
  style: "currency",
  currency: "NPR",
  maximumFractionDigits: 2,
});

export const formatNpr = (amount: number) => nprFormatter.format(amount);
