import SiteFooter from "@/components/site-footer";

export default function GamesLayout({ children }: { children: React.ReactNode }) {
  return <>{children}<div className="bg-[#050713]"><SiteFooter /></div></>;
}
