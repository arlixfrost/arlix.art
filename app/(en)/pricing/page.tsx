import { SHOW_PRICING } from "@/lib/visibility";
import type { Metadata } from "next";
import { localeMeta } from "@/lib/meta";
import PricingCalc from "@/components/pricing/PricingCalc";
export const metadata: Metadata = { ...localeMeta("en", "/pricing/", "meta.pricingTitle", "meta.pricingDescription"), ...(SHOW_PRICING ? {} : { robots: { index: false, follow: false } }) };
export default function Pricing() { return <PricingCalc />; }
