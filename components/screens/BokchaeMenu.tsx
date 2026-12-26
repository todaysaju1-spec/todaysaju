import { Check, X } from "lucide-react";
import { STANDARD_PACKAGES, UNIT_PRICE, discountPercent, type TicketPackage } from "@/lib/ticket-packages";

type Props = {
  balance: number;
  shortage: number;
  title?: string;
  selected: TicketPackage | null;
  onSelect: (item: TicketPackage) => void;
  busy: boolean;
  close: () => void;
};

export default function BokchaeMenu({balance, shortage, title, selected, onSelect, busy, close}: Props) {
  return <section className="bokchae">
    <header><h3>복채 충전</h3><span>보유 {balance}냥</span>
      <button type="button" disabled={busy} onClick={close} aria-label="충전창 닫기"><X size={21}/></button>
    </header>
    <p>복채는 사주관 이용권이에요. 한 냥은 1,000원이에요.</p>
    <div className="bokchae-grid" role="group" aria-label="복채 상품 선택">
      {STANDARD_PACKAGES.map((pkg, i) => {
        const discount = discountPercent(pkg);
        const base = pkg.price / UNIT_PRICE;
        const bonus = pkg.tickets - base;
        const active = selected?.id === pkg.id;
        return <button type="button" key={pkg.id} onClick={()=>onSelect(pkg)} disabled={busy} aria-pressed={active}>
          {active && <i><Check size={14} strokeWidth={3}/></i>}
          {pkg.id === "bokchae-6" && <span className="bokchae-pick">사주관 추천</span>}
          <div className="bokchae-art" aria-hidden="true" style={{backgroundPosition:`${i%2*100}% ${i>1?100:0}%`}}/>
          <strong>{pkg.label}</strong>
          <div className="bokchae-count">{base}{bonus > 0 && <span> + {bonus}</span>}냥</div>
          <span>{bonus > 0 && `총 ${pkg.tickets}냥 · `}주제별 {pkg.tickets}회</span>
          <b>{pkg.price.toLocaleString("ko-KR")}원</b>
          {discount > 0 && <em>약 {discount}% 할인</em>}
        </button>;
      })}
    </div>
    <p>주제별 풀이·추가 질문·오늘의 사주 다시 풀기 1냥<br/>신년사주 3냥 · 인생 사주 5냥 · 오늘 첫 풀이 무료</p>
    <div className="bokchae-total" aria-live="polite">
      {shortage > 0 && <span>{title}에 {shortage}냥이 더 필요해요. </span>}
      {selected && <>충전 후 {balance+selected.tickets}냥
        {shortage > 0 && (selected.tickets >= shortage
          ? ` · 풀이 후 ${selected.tickets-shortage}냥 남아요.`
          : ` · ${shortage-selected.tickets}냥 부족해요.`)}
      </>}
    </div>
  </section>;
}
