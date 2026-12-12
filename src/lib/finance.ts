/** Fixed-rate instalment; a zero rate splits the principal evenly. */
export function monthlyPayment(principal: number, annualRatePct: number, years: number): number {
  const months = Math.round(years * 12);
  if (principal <= 0 || months <= 0) return 0;
  const r = annualRatePct / 100 / 12;
  if (r === 0) return principal / months;
  return (principal * r) / (1 - Math.pow(1 + r, -months));
}

export function purchaseCost(input: {
  price: number; transferPct: number; commissionPct: number; renovation: number; other: number;
}) {
  const transfer = (input.price * input.transferPct) / 100;
  const commission = (input.price * input.commissionPct) / 100;
  return { transfer, commission, total: input.price + transfer + commission + input.renovation + input.other };
}

export function rentalYield(price: number, monthlyRent: number, annualExpenses: number) {
  if (price <= 0) return { gross: 0, net: 0 };
  const annual = monthlyRent * 12;
  return { gross: (annual / price) * 100, net: ((annual - annualExpenses) / price) * 100 };
}
