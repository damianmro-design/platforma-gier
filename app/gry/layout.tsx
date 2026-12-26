import SiteFooter from "@/components/site-footer";
import SiteHeader from "@/components/site-header";

export default function GamesLayout({ children }: { children: React.ReactNode }) {
  return <><SiteHeader />{children}<div className="bg-[#050713]"><SiteFooter /></div></>;
}
