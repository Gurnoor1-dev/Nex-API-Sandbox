import type {Metadata} from "next";
import "./globals.css";
export const metadata:Metadata={
 metadataBase:new URL("https://nex-sandbox.veyro-group.com"),
 title:"NEX Sandbox — Live API Explorer",
 description:"Explore real Infinite Flight community events and IFATC schedules through the live NEX API.",
 robots:{index:false,follow:false}
};
const themeBoot=`(()=>{try{const saved=localStorage.getItem("veyro-theme");const dark=saved==="dark"||(saved!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",dark);document.documentElement.dataset.theme=dark?"dark":"light"}catch{document.documentElement.dataset.theme="light"}})();`;
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{__html:themeBoot}}/></head><body>{children}</body></html>}