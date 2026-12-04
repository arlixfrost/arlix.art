import { SHOW_PRIVACY } from "@/lib/visibility";
import type { Metadata } from "next";
import PrivacyPage from "@/components/PrivacyPage";
import { localeMeta } from "@/lib/meta";

export const metadata: Metadata = { ...localeMeta("en", "/privacy/", "meta.privacyTitle", "meta.privacyDescription"), ...(SHOW_PRIVACY ? {} : { robots: { index: false, follow: false } }) };

export default function Privacy() {
  return <PrivacyPage />;
}
