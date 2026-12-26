import type { TicketPackage } from "./ticket-packages";

export function orderTitle(pkg: TicketPackage) {
  return `[오늘의사주] ${pkg.label} (이용권 ${pkg.tickets}냥)`;
}

export function paymentHelp(id: string) {
  return `이용권 지급을 확인하지 못했습니다. 다시 결제하지 마세요.\n주문번호 ${id}\n이 번호를 고객센터에 알려 주세요.`;
}

type Payment = {
  id?: string; storeId?: string; status?: string; channel?: { key?: string };
  orderName?: string; currency?: string; amount?: { total?: number }; customData?: string;
};

export function verifiedMethod(payment: Payment, id: string, user: string, pkg: TicketPackage) {
  if (!/^SAJU-[a-f0-9]{24}$/.test(id) || payment.id !== id ||
      payment.storeId !== PORTONE_STORE_ID || payment.status !== "PAID" ||
      payment.amount?.total !== pkg.price || payment.currency !== "KRW" ||
      payment.orderName !== orderTitle(pkg)) return null;
  try {
    const order = JSON.parse(payment.customData ?? "");
    if (order?.service !== "todaysaju" || order.packageId !== pkg.id || order.owner !== user) return null;
  } catch { return null; }
  if (payment.channel?.key === PORTONE_CHANNEL_KEY) return "CARD";
  if (payment.channel?.key === PORTONE_KAKAOPAY_CHANNEL_KEY) return "KAKAOPAY";
  return null;
}

export const PORTONE_STORE_ID = "store-252438e8-5d98-47ec-b2a6-e040643cf1a6";
export const PORTONE_CHANNEL_KEY = "channel-key-fd3937f3-b47f-4de6-9a08-16c085c44f46";
export const PORTONE_KAKAOPAY_CHANNEL_KEY = "channel-key-a59eea76-cd6f-4448-8969-b43abee9e7ae";
