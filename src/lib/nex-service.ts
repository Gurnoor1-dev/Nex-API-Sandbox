import "server-only";

const API_BASE=(process.env.NEX_API_BASE||"https://nex.veyro-group.com").replace(/\/$/,"");
let cachedToken:string|undefined;
let tokenExpiresAt=0;
let tokenRequest:Promise<string>|undefined;

export async function getNexServiceToken():Promise<string>{
  if(cachedToken&&tokenExpiresAt>Date.now()+90_000)return cachedToken;
  if(tokenRequest)return tokenRequest;
  tokenRequest=(async()=>{
    const clientId=process.env.NEX_CLIENT_ID;
    const clientSecret=process.env.NEX_CLIENT_SECRET;
    if(!clientId||!clientSecret)throw new Error("NEX confidential client credentials are not configured on the server.");
    const response=await fetch(API_BASE+"/oauth/token",{
      method:"POST",
      headers:{"Content-Type":"application/json","Accept":"application/json"},
      body:JSON.stringify({grant_type:"client_credentials",client_id:clientId,client_secret:clientSecret,scope:"events atc-schedule"}),
      cache:"no-store"
    });
    const data=await response.json().catch(()=>null);
    if(!response.ok||!data?.access_token)throw new Error(data?.error||"NEX could not issue the Sandbox service token.");
    cachedToken=data.access_token as string;
    tokenExpiresAt=Date.now()+Math.max(60,Number(data.expires_in)||43200)*1000;
    return cachedToken;
  })();
  try{return await tokenRequest;}finally{tokenRequest=undefined;}
}

export function nexApiBase(){return API_BASE;}
