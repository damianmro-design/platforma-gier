import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
const geist=Geist({variable:"--font-geist",subsets:["latin"]});
export const metadata:Metadata={title:"zaGRAj | podgląd programu poleceń",description:"Wyłącznie fikcyjne dane testowe",robots:{index:false,follow:false}};
export default function RootLayout({children}:Readonly<{children:React.ReactNode}>){
 return <html lang="pl"><body className={geist.variable}>{children}</body></html>;
}
