import { permanentRedirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default function InterviewRedirect() {
  permanentRedirect("/category/%E3%82%A4%E3%83%B3%E3%82%BF%E3%83%93%E3%83%A5%E3%83%BC");
}
