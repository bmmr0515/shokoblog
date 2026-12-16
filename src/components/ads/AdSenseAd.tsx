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
  /** ビューポート手前何pxで初回1回の広告読み込みを開始するか（デフォルト 350px） */
  rootMargin?: string;
}

type AdDeliveryStatus = "pending" | "filled" | "unfill-optimized" | "unfilled";
type AdLoadState = "deferred" | "requested";

/**
 * Google AdSense 手動広告表示用共通コンポーネント
 *
 * 方針:
 * - client / slot が未設定の場合は何も描画しない (return null)
 * - IntersectionObserver によりビューポート近接時（デフォルト手前350px）に初回1回のみ adsbygoogle.push({}) を実行
 * - 画面外での不要なリクエストを防止し Active View 視認可能率と初期表示速度を両立
 * - 1枠につき1回制限を Ref + DOM 属性で厳密保証（強制再読み込み・リトライは一切行わない）
 * - 通常広告配信（data-ad-status="filled"）時は控えめな「広告」ラベルと枠を表示
 * - 代替関連トピック表示（data-ad-status="unfill-optimized"）時は過剰な二重ラベルを避けて自然に収める
 * - 未配信（data-ad-status="unfilled"）や待機中は不自然な空白・枠を残さない
 */
export const AdSenseAd: React.FC<AdSenseAdProps> = ({
  client = process.env.NEXT_PUBLIC_GOOGLE_ADSENSE_CLIENT,
  slot,
  format = "auto",
  responsive = true,
  className = "",
  label = "広告",
  rootMargin = "350px 0px",
}) => {
  const pathname = usePathname();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const insRef = useRef<HTMLModElement | null>(null);
  const hasRequestedRef = useRef<boolean>(false);
  const [adStatus, setAdStatus] = useState<AdDeliveryStatus>("pending");
  const [loadState, setLoadState] = useState<AdLoadState>("deferred");

  const normalizedClient = (client ?? "").trim();
  const normalizedSlot = (slot ?? "").trim();
  const isConfigured = normalizedClient.length > 0 && normalizedSlot.length > 0;
  const instanceKey = `${pathname || "/"}::${normalizedSlot}`;

  useEffect(() => {
    hasRequestedRef.current = false;
    setAdStatus("pending");
    setLoadState("deferred");
  }, [instanceKey]);

  useEffect(() => {
    if (!isConfigured) return;
    const wrapperEl = wrapperRef.current;
    const insEl = insRef.current;
    if (!wrapperEl || !insEl) return;

    const syncStatusFromDom = () => {
      const status = insEl.getAttribute("data-ad-status");
      if (status === "filled") {
        setAdStatus("filled");
      } else if (status === "unfill-optimized") {
        setAdStatus("unfill-optimized");
      } else if (status === "unfilled") {
        setAdStatus("unfilled");
      }
    };

    syncStatusFromDom();

    // Google AdSense による data-ad-status 更新を監視
    const mutationObserver = new MutationObserver(() => {
      syncStatusFromDom();
    });
    mutationObserver.observe(insEl, {
      attributes: true,
      attributeFilter: ["data-ad-status", "data-adsbygoogle-status"],
    });

    // 1枠につき1回のみ安全に adsbygoogle.push({}) を実行するヘルパー
    let rafId: number | null = null;
    const requestAdOnce = () => {
      if (hasRequestedRef.current) return;

      rafId = window.requestAnimationFrame(() => {
        const target = insRef.current;
        if (!target || hasRequestedRef.current) return;

        // 既に初期化済みなら二重 push を厳密防止
        if (
          target.dataset.adPushed === "true" ||
          target.getAttribute("data-adsbygoogle-status") !== null
        ) {
          hasRequestedRef.current = true;
          setLoadState("requested");
          return;
        }

        // 幅が未確定（0px）の状態での push による availableWidth=0 エラーを防止
        if (target.offsetWidth === 0) {
          return;
        }

        try {
          hasRequestedRef.current = true;
          target.dataset.adPushed = "true";
          setLoadState("requested");
          (window.adsbygoogle = window.adsbygoogle || []).push({});
        } catch (e) {
          // 広告ブロッカーやスクリプト未読込時のエラーを安全に隔離
          console.warn("AdSense push initialization skipped or failed:", e);
        }
      });
    };

    // IntersectionObserver による近接遅延読み込み
    let intersectionObserver: IntersectionObserver | null = null;
    if (typeof window.IntersectionObserver === "function") {
      intersectionObserver = new IntersectionObserver(
        (entries) => {
          const isNearViewport = entries.some((entry) => entry.isIntersecting);
          if (isNearViewport) {
            intersectionObserver?.disconnect();
            requestAdOnce();
          }
        },
        {
          root: null,
          rootMargin,
          threshold: 0,
        }
      );
      intersectionObserver.observe(wrapperEl);
    } else {
      // 古い環境向けフォールバック（初回1回のみ）
      requestAdOnce();
    }

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      intersectionObserver?.disconnect();
      mutationObserver.disconnect();
    };
  }, [isConfigured, instanceKey, rootMargin]);

  // client または slot が未設定の場合は何も描画しない
  if (!isConfigured) {
    return null;
  }

  const wrapperClassName =
    adStatus === "unfilled"
      ? "hidden"
      : adStatus === "filled"
        ? `my-6 sm:my-8 py-3 sm:py-4 px-0 sm:px-2 w-full min-w-0 text-center bg-[#FCFAF6] border-y border-zinc-200/70 rounded-md ${className}`
        : adStatus === "unfill-optimized"
          ? `my-4 sm:my-6 w-full min-w-0 text-center ${className}`
          : `w-full min-w-0 min-h-[1px] text-center ${className}`;

  return (
    <div
      ref={wrapperRef}
      hidden={adStatus === "unfilled"}
      className={wrapperClassName}
      data-ad-wrapper="manual"
      data-ad-slot-id={normalizedSlot}
      data-ad-delivery-status={adStatus}
      data-ad-load-state={loadState}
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
