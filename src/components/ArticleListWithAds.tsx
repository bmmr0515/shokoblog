import React from "react";
import { LinkItem } from "@/types/blog";
import { ArticleCard } from "./ArticleCard";
import { AdBanner } from "./AdBanner";

interface ArticleListWithAdsProps {
  items: LinkItem[];
  adInterval?: number;
  maxAds?: number;
}

export const ArticleListWithAds: React.FC<ArticleListWithAdsProps> = ({
  items,
  adInterval = 6,
  maxAds = 2,
}) => {
  let renderedAds = 0;

  return (
    <div className="space-y-6">
      {items.map((item, index) => {
        const shouldShowAd =
          index > 0 && index % adInterval === 0 && renderedAds < maxAds;
        if (shouldShowAd) {
          renderedAds += 1;
        }

        return (
          <React.Fragment key={item.id}>
            {shouldShowAd && <AdBanner type="listMiddleAd" />}
            <ArticleCard item={item} />
          </React.Fragment>
        );
      })}
    </div>
  );
};
