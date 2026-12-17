"use client";
import {useEffect,useState} from "react";
import {useRouter,useSearchParams} from "next/navigation";
import {LoaderCircle,ShieldCheck} from "lucide-react";

const API=(process.env.NEXT_PUBLIC_NEX_API_BASE||"https://nex.veyro-group.com").replace(/\/$/,"");
function encode(value:ArrayBuffer){return btoa(String.fromCharCode(...new Uint8Array(value))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");}
export default function AuthCallback(){
 const router=useRouter(),search=useSearchParams();const [message,setMessage]=useState("Verifying your NEX authorization…");
 useEffect(()=>{
  let active=true;
  async function finish(){
   const code=search.get("code"),state=search.get("state"),savedState=sessionStorage.getItem("nex_oauth_state"),verifier=sessionStorage.getItem("nex_oauth_verifier"),clientId=process.env.NEXT_PUBLIC_NEX_CLIENT_ID;
   if(!code||!state||!savedState||state!==savedState||!verifier||!clientId){setMessage("This authorization response is incomplete. Return to the sandbox and connect again.");return;}
   try{
    const redirectUri=window.location.origin+"/auth/callback";
    const response=await fetch(API+"/oauth/token",{method:"POST",headers:{"Content-Type":"application/json","Accept":"application/json"},body:JSON.stringify({grant_type:"authorization_code",client_id:clientId,redirect_uri:redirectUri,code,code_verifier:verifier})});
    const data=await response.json();
    if(!response.ok||!data.access_token)throw new Error(data.error||"NEX could not issue an access token.");
    sessionStorage.setItem("nex_sandbox_token",data.access_token);
    sessionStorage.setItem("nex_sandbox_expires",String(Date.now()+Number(data.expires_in||43200)*1000));
    sessionStorage.removeItem("nex_oauth_state");sessionStorage.removeItem("nex_oauth_verifier");
    if(active){setMessage("Connection established. Opening the live sandbox…");router.replace("/");}
   }catch(error){if(active)setMessage(error instanceof Error?error.message:"Authorization failed.");}
  }
  void finish();return()=>{active=false};
 },[router,search]);
 return <main className="callback"><div className="callback-card"><div className="callback-icon"><ShieldCheck size={25}/></div><h1>NEX authorization</h1><p>{message}</p><LoaderCircle className="spin" size={19}/><a href="/" className="text-link">Return to sandbox</a></div></main>;
}