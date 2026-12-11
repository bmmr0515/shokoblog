import { permanentRedirect } from "next/navigation";

export default function ArticleLegacyRedirect() {
  permanentRedirect("/articles");
}
