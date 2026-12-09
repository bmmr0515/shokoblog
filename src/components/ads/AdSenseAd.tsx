"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

export interface AdSenseAdProps {
  client?: string;
  slot?: string;
  format?: "auto" | "fluid" | "rectangle" | "horizontal" | "vertical";
  responsive?: boolean;
  className?: string;
  label?: string;
}

type AdDeliveryStatus = "pending" | "filled" | "unfilled";

/**
 * Google AdSense 手動広告表示用共通コンポーネント
 *
 * 方針:
 * - client / slot が未設定の場合は何も描画しない (return null)
 * - Next.js App Router のルート遷移時にクリーンな <ins> をマウントし初期化エラーを防止
 * - React Strict Mode や再レンダリングによる二重 push を DOM 属性で厳密防止
 * - 広告が配信された場合（data-ad-status="filled"）のみ控えめな「広告」ラベルと枠を表示
 * - 未配信（data-ad-status="unfilled"）や広告ブロッカー時は不自然な空白・枠を残さない
 * - 強制再読み込みや不正なリトライ処理は一切行わない
 */
export const AdSenseAd: React.FC<AdSenseAdProps> = ({
  client = process.env.NEXT_PUBLIC_GOOGLE_ADSENSE_CLIENT,
  slot,
  format = "auto",
  responsive = true,
  className = "",
  label = "広告",
}) => {
  const pathname = usePathname();
  const insRef = useRef<HTMLModElement | null>(null);
  const [adStatus, setAdStatus] = useState<AdDeliveryStatus>("pending");

  const normalizedClient = (client ?? "").trim();
  const normalizedSlot = (slot ?? "").trim();
  const isConfigured = normalizedClient.length > 0 && normalizedSlot.length > 0;
  const instanceKey = `${pathname || "/"}::${normalizedSlot}`;

  useEffect(() => {
    setAdStatus("pending");
  }, [instanceKey]);

  useEffect(() => {
    if (!isConfigured) return;
    const insEl = insRef.current;
    if (!insEl) return;

    const syncStatusFromDom = () => {
      const status = insEl.getAttribute("data-ad-status");
      if (status === "filled" || status === "unfill-optimized") {
        setAdStatus("filled");
      } else if (status === "unfilled") {
        setAdStatus("unfilled");
      }
    };

    syncStatusFromDom();

    // Google AdSense による data-ad-status 更新を監視
    const observer = new MutationObserver(() => {
      syncStatusFromDom();
    });
    observer.observe(insEl, {
      attributes: true,
      attributeFilter: ["data-ad-status", "data-adsbygoogle-status"],
    });

    // 初回のみ安全に adsbygoogle.push({}) を実行（強制再読み込み・リトライは行わない）
    const rafId = window.requestAnimationFrame(() => {
      const target = insRef.current;
      if (!target) return;

      // 既に初期化済みなら二重 push を防止
      if (
        target.dataset.adPushed === "true" ||
        target.getAttribute("data-adsbygoogle-status") !== null
      ) {
        return;
      }

      // 幅が未確定（0px）の状態での push による availableWidth=0 エラーを防止
      if (target.offsetWidth === 0) {
        return;
      }

      try {
        target.dataset.adPushed = "true";
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      } catch (e) {
        // 広告ブロッカーやスクリプト未読込時のエラーを安全に隔離
        console.warn("AdSense push initialization skipped or failed:", e);
      }
    });

    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [isConfigured, instanceKey]);

  // client または slot が未設定の場合は何も描画しない
  if (!isConfigured) {
    return null;
  }

  const wrapperClassName =
    adStatus === "unfilled"
      ? "hidden"
      : adStatus === "filled"
        ? `my-6 sm:my-8 py-3 sm:py-4 px-0 sm:px-2 w-full min-w-0 text-center bg-[#FCFAF6] border-y border-zinc-200/70 rounded-md ${className}`
        : `w-full min-w-0 text-center ${className}`;

  return (
    <div
      hidden={adStatus === "unfilled"}
      className={wrapperClassName}
      data-ad-wrapper="manual"
      data-ad-slot-id={normalizedSlot}
      data-ad-delivery-status={adStatus}
    >
      {adStatus === "filled" && (
        <div className="flex items-center justify-center gap-2 mb-2 select-none">
          <span className="text-[10px] text-zinc-400 font-mono tracking-widest uppercase">
            {label || "広告"}
          </span>
          <span className="text-[9px] text-zinc-300 font-mono tracking-wider uppercase">
            / ADVERTISEMENT
          </span>
        </div>
      )}
      <ins
        key={instanceKey}
        ref={insRef}
        className="adsbygoogle block w-full"
        style={{ display: "block" }}
        data-ad-client={normalizedClient}
        data-ad-slot={normalizedSlot}
        data-ad-format={format}
        data-full-width-responsive={responsive ? "true" : "false"}
      />
    </div>
  );
};
