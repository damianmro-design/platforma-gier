import SiteFooter from "@/components/site-footer";
import SiteHeader from "@/components/site-header";

export default function InspirationsLayout({ children }: { children: React.ReactNode }) {
  return <><SiteHeader active="inspiracje" />{children}<SiteFooter /></>;
}
