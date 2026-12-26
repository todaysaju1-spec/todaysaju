"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { safeSessionGetJSON, safeSessionRemoveItem } from "@/lib/safe-storage";
import { trackEvent } from "@/lib/analytics";
import { paymentHelp } from "@/lib/payment-order";

type PendingPackage = {
  id: string;
  category: "standard" | "premium";
  price: number;
  tickets: number;
  label: string;
};

function resolvePendingPackageId() {
  const pkg = safeSessionGetJSON<PendingPackage | null>("pending_payment_package", null);
  return pkg?.id;
}

function PaymentRedirectContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const handleRedirect = async () => {
      const paymentId = searchParams.get("paymentId");
      const code = searchParams.get("code");
      const message = searchParams.get("message") || "";

      if (code) {
        const isCancelled =
          code === "FAILURE_TYPE_USER_CANCEL" ||
          message.includes("취소") ||
          message.toLowerCase().includes("cancel");

        if (isCancelled) {
          alert("결제가 취소되었습니다.");
          trackEvent("payment_cancelled", { via: "redirect" });
        } else {
          alert(`결제 실패: ${message || code}`);
          trackEvent("payment_failed", { via: "redirect" });
        }
        router.replace("/");
        return;
      }

      if (paymentId) {
        const packageId = resolvePendingPackageId();

        const { data: sessionData } = await supabase.auth.getSession();
        const accessToken = sessionData.session?.access_token;

        if (!accessToken) {
          alert(paymentHelp(paymentId));
          router.replace("/");
          return;
        }

        const confirmRes = await fetch("/api/payment/confirm", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({ paymentId, packageId }),
        });

        const confirmJson = await confirmRes.json();
        safeSessionRemoveItem("pending_payment_package");

        if (!confirmRes.ok) {
          console.error("결제 검증 실패:", confirmJson.error);
          alert(paymentHelp(paymentId));
          trackEvent("payment_failed", { via: "redirect", stage: "confirm" });
          router.replace("/");
          return;
        }

        alert("결제가 완료되어 복채가 충전되었습니다.");
        trackEvent("payment_succeeded", { via: "redirect" });
        router.replace("/");
        return;
      }

      router.replace("/");
    };

    handleRedirect().catch(() => {
      alert(paymentHelp(searchParams.get("paymentId") ?? "확인 불가"));
      router.replace("/");
    });
  }, [searchParams, router]);

  return (
    <div className="hk-return min-h-screen bg-[var(--bg-base)] flex items-center justify-center text-[var(--text-muted)]">
      결제 결과를 확인하는 중...
    </div>
  );
}

export default function PaymentRedirectPage() {
  return (
    <Suspense
      fallback={
        <div className="hk-return min-h-screen bg-[var(--bg-base)] flex items-center justify-center text-[var(--text-muted)]">
          결제 결과를 확인하는 중...
        </div>
      }
    >
      <PaymentRedirectContent />
    </Suspense>
  );
}
