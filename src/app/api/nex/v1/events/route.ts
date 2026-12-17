import {NextRequest} from "next/server";
import {getNexServiceToken,nexApiBase} from "@/lib/nex-service";

export const dynamic="force-dynamic";
export async function GET(req:NextRequest){
  const allowed=new Set(["Date","eventID","Timeline"]);
  for(const key of req.nextUrl.searchParams.keys())if(!allowed.has(key))return Response.json({error:"Unsupported query parameter."},{status:400});
  try{
    const token=await getNexServiceToken();
    const upstream=await fetch(nexApiBase()+"/v1/events"+req.nextUrl.search,{headers:{Authorization:"Bearer "+token,Accept:"application/json"},cache:"no-store"});
    const body=await upstream.text();
    const headers=new Headers({"Content-Type":upstream.headers.get("content-type")||"application/json","Cache-Control":"no-store"});
    for(const key of ["X-RateLimit-Limit","X-RateLimit-Remaining","X-NEX-Plan","Retry-After"]) {const value=upstream.headers.get(key);if(value)headers.set(key,value);}
    return new Response(body,{status:upstream.status,headers});
  }catch(error){
    return Response.json({error:error instanceof Error?error.message:"NEX service request failed."},{status:503,headers:{"Cache-Control":"no-store"}});
  }
}
