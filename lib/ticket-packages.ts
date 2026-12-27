export type TicketPackage = {
  id: string;
  category: "standard" | "premium";
  price: number;
  tickets: number;
  label: string;
};

export const UNIT_PRICE = 1000;
export function nyang(count: number) {
  const units: Record<number, string> = {1:"한", 2:"두", 3:"세", 4:"네", 5:"다섯", 10:"열"};
  return (units[count] ?? count.toLocaleString("ko-KR")) + " 냥";
}
export const STANDARD_PACKAGES: TicketPackage[] = [
  {id:"bokchae-1", category:"standard", label:"복채 한 냥", tickets:1, price:1000},
  {id:"bokchae-3", category:"standard", label:"복채 주머니", tickets:3, price:3000},
  {id:"bokchae-6", category:"standard", label:"복채 은주머니", tickets:6, price:5000},
  {id:"bokchae-13", category:"standard", label:"복채 금주머니", tickets:13, price:10000},
];

export function discountPercent(pkg: TicketPackage) {
  return Math.round((1 - pkg.price / (pkg.tickets * UNIT_PRICE)) * 1000) / 10;
}

export function packageForShortage(needed: number) {
  return STANDARD_PACKAGES.find(pkg => pkg.tickets >= needed) ?? STANDARD_PACKAGES[0];
}

// All consultations debit the same bokchae balance, including older accounts.
export function ticketCost(life: boolean, annual: boolean) {
  const amount = life ? 5 : annual ? 3 : 1;
  return { amount, label: "복채 " + nyang(amount) };
}

export function getTicketPackageById(id: string): TicketPackage | undefined {
  return STANDARD_PACKAGES.find((pkg) => pkg.id === id);
}
