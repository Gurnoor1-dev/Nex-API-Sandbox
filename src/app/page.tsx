"use client";
import {useCallback,useEffect,useMemo,useState} from "react";
import {Activity,ArrowLeft,ArrowRight,CalendarDays,Check,Clock3,ExternalLink,KeyRound,LoaderCircle,LogOut,MapPin,Radio,RefreshCw,ShieldCheck,Wifi} from "lucide-react";

const API=(process.env.NEXT_PUBLIC_NEX_API_BASE||"https://nex.veyro-group.com").replace(/\/$/,"");
const CLIENT_ID=process.env.NEXT_PUBLIC_NEX_CLIENT_ID||"";
type EventRow={EventID?:string;EventName:string;EventDescription?:string;EventIfcLink?:string|null;EventImageLink?:string|null;EventStartTime:string;EventEndTime:string};
type AtcRow={Departure?:string|null;Arrival?:string|null;FeaturedAirports?:string|null;Notes?:string|null};
type EventResponse={Events?:EventRow[];NumberOfEvents?:number};
type AtcResponse={AtcSchedule?:Record<string,AtcRow>};
type Mode="events"|"atc";
const monthNames=["January","February","March","April","May","June","July","August","September","October","November","December"];
const pad=(n:number)=>String(n).padStart(2,"0");
const dateKey=(d:Date)=>d.getUTCFullYear()+"-"+pad(d.getUTCMonth()+1)+"-"+pad(d.getUTCDate());
const monthStart=(d:Date)=>new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),1));
const monthEnd=(d:Date)=>new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0));
const prettyTime=(value:string)=>new Date(value).toLocaleTimeString([],{timeZone:"UTC",hour:"2-digit",minute:"2-digit"})+" UTC";
const dayStart=(value:string)=>new Date(value+"T00:00:00.000Z");
const endDate=(value:string)=>new Date(value+"T23:59:59.999Z");
function base64url(bytes:Uint8Array){let binary="";bytes.forEach(b=>binary+=String.fromCharCode(b));return btoa(binary).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");}
function monthGrid(month:Date){const first=monthStart(month),offset=(first.getUTCDay()+6)%7,total=Math.ceil((offset+monthEnd(month).getUTCDate())/7)*7;return Array.from({length:total},(_,i)=>new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth(),i-offset+1)));}

export default function Sandbox(){
 const [mode,setMode]=useState<Mode>("events"),[token,setToken]=useState(""),[connected,setConnected]=useState(false),[month,setMonth]=useState(()=>new Date()),[selected,setSelected]=useState(()=>dateKey(new Date()));
 const [events,setEvents]=useState<EventRow[]>([]),[schedule,setSchedule]=useState<Record<string,AtcRow>>({}),[selectedEvents,setSelectedEvents]=useState<EventRow[]>([]),[selectedAtc,setSelectedAtc]=useState<AtcRow|null>(null);
 const [refreshCounter,setRefreshCounter]=useState(0);
 const [loading,setLoading]=useState(false),[detailLoading,setDetailLoading]=useState(false),[error,setError]=useState(""),[lastUpdated,setLastUpdated]=useState(""),[remaining,setRemaining]=useState<string|null>(null),[dark,setDark]=useState(false);
 const grid=useMemo(()=>monthGrid(month),[month]),selectedDate=useMemo(()=>dayStart(selected),[selected]);
 const connect=useCallback(async()=>{
  if(!CLIENT_ID){setError("Sandbox client is not configured yet. Add NEXT_PUBLIC_NEX_CLIENT_ID after registering the public NEX Sandbox client.");return;}
  try{
   const verifier=base64url(crypto.getRandomValues(new Uint8Array(48)));
   const state=base64url(crypto.getRandomValues(new Uint8Array(24)));
   const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(verifier));
   sessionStorage.setItem("nex_oauth_verifier",verifier);sessionStorage.setItem("nex_oauth_state",state);
   const redirectUri=window.location.origin+"/auth/callback",url=new URL(API+"/oauth/authorize");
   url.searchParams.set("client_id",CLIENT_ID);url.searchParams.set("redirect_uri",redirectUri);url.searchParams.set("response_type","code");
   url.searchParams.set("scope","events atc-schedule");url.searchParams.set("state",state);
   url.searchParams.set("code_challenge",base64url(new Uint8Array(digest)));url.searchParams.set("code_challenge_method","S256");
   window.location.assign(url.toString());
  }catch{setError("Your browser could not start the secure PKCE authorization flow.");}
 },[]);
 const disconnect=useCallback(()=>{sessionStorage.removeItem("nex_sandbox_token");sessionStorage.removeItem("nex_sandbox_expires");setToken("");setConnected(false);setEvents([]);setSchedule({});setSelectedEvents([]);setSelectedAtc(null);setRemaining(null);setError("");},[]);
 const request=useCallback(async <T,>(path:string):Promise<T>=>{
  const response=await fetch(API+path,{headers:{Authorization:"Bearer "+token,Accept:"application/json"},cache:"no-store"});
  const limit=response.headers.get("X-RateLimit-Remaining");if(limit!==null)setRemaining(limit);
  const data=await response.json();
  if(!response.ok){if(response.status===401){disconnect();throw new Error("Your NEX access token expired. Connect again to continue.");}throw new Error(data.error||"NEX request failed ("+response.status+").");}
  setLastUpdated(new Date().toLocaleTimeString());return data as T;
 },[token,disconnect]);
 useEffect(()=>{const root=document.documentElement;setDark(root.dataset.theme==="dark"||root.classList.contains("dark"));const saved=sessionStorage.getItem("nex_sandbox_token"),expires=Number(sessionStorage.getItem("nex_sandbox_expires")||0);if(saved&&expires>Date.now()){setToken(saved);setConnected(true)}else if(saved)disconnect();},[]);
 useEffect(()=>{if(!token)return;let live=true;const first=dateKey(monthStart(month)),last=dateKey(monthEnd(month));setLoading(true);setError("");
  const path=mode==="events"?"/v1/events?Timeline="+first+"/"+last:"/v1/atc-schedule?Timeline="+first+"/"+last;
  request<EventResponse&AtcResponse>(path).then(data=>{if(!live)return;if(mode==="events")setEvents(data.Events||[]);else setSchedule(data.AtcSchedule||{});}).catch(e=>{if(live)setError(e instanceof Error?e.message:"Unable to load calendar data.");}).finally(()=>{if(live)setLoading(false)});
  return()=>{live=false};
 },[token,mode,month,request]);
 useEffect(()=>{if(!token)return;let live=true;setDetailLoading(true);setSelectedEvents([]);setSelectedAtc(null);setError("");
  const path=mode==="events"?"/v1/events?Date="+selected:"/v1/atc-schedule?Timeline="+selected+"/"+selected;
  request<EventResponse&AtcResponse>(path).then(data=>{if(!live)return;if(mode==="events")setSelectedEvents(data.Events||[]);else setSelectedAtc(data.AtcSchedule?.[selected]||null);}).catch(e=>{if(live)setError(e instanceof Error?e.message:"Unable to load selected date.");}).finally(()=>{if(live)setDetailLoading(false)});
  return()=>{live=false};
 },[token,mode,selected,request,refreshCounter]);
 function chooseMode(next:Mode){setMode(next);setError("");}
 function changeMonth(amount:number){const next=new Date(month.getFullYear(),month.getMonth()+amount,1);setMonth(next);setSelected(dateKey(next));}
 function hasEvent(day:Date){const key=dateKey(day),start=dayStart(key),end=endDate(key);return events.some(e=>new Date(e.EventStartTime)<=end&&new Date(e.EventEndTime)>=start);}
 function hasAtc(day:Date){return !!schedule[dateKey(day)];}
 function toggleTheme(){const next=!dark;setDark(next);document.documentElement.classList.toggle("dark",next);document.documentElement.dataset.theme=next?"dark":"light";localStorage.setItem("veyro-theme",next?"dark":"light");}
 const currentEvents=selectedEvents;
 return <main className="app-shell">
  <header className="topbar"><a className="brand" href="https://nex.veyro-group.com"><span className="brand-mark">N</span><span>NEX <small>API SANDBOX</small></span></a><div className="top-actions"><span className="live-label"><i/> LIVE API</span><button className="icon-button" onClick={toggleTheme} aria-label="Toggle theme">{dark?"☼":"◐"}</button>{connected?<button className="connect-button secondary" onClick={disconnect}><LogOut size={15}/> Disconnect</button>:<button className="connect-button" onClick={connect}><KeyRound size={15}/> Connect NEX</button>}</div></header>
  <section className="intro"><div><div className="eyebrow"><span/> DEVELOPER WORKSPACE / LIVE DATA</div><h1>Explore the<br/><em>Infinite Flight network.</em></h1><p>Real requests. Live community records. Select a date to inspect events and ATC coverage returned by the NEX API.</p></div><div className="intro-side"><div className="orbit"><div className="orbit-core"><Radio size={27}/></div><span className="orbit-dot one"/><span className="orbit-dot two"/><span className="orbit-dot three"/></div><div className="intro-side-label">CONNECTED TO<br/><strong>nex.veyro-group.com/v1</strong></div></div></section>
  <section className="workspace">
   <div className="workspace-head"><div><div className="eyebrow">LIVE EXPLORER</div><h2>Community calendar</h2></div><div className="connection-meta">{connected?<><span className="status-dot"/><span>Authenticated</span></>:<><span className="status-dot idle"/><span>Not connected</span></>}</div></div>
   {!connected?<div className="connect-panel"><div className="connect-icon"><ShieldCheck size={24}/></div><div><h3>Connect your NEX account</h3><p>Authorize this separate public PKCE client with your Infinite Flight-linked NEX account. Your access token stays in this browser session.</p></div><button className="connect-button" onClick={connect}>Authorize sandbox <ArrowRight size={16}/></button></div>:<>
    <div className="explorer-toolbar"><div className="tabs"><button className={mode==="events"?"active":""} onClick={()=>chooseMode("events")}><CalendarDays size={16}/> Events</button><button className={mode==="atc"?"active":""} onClick={()=>chooseMode("atc")}><Radio size={16}/> ATC schedule</button></div><div className="api-state"><span className="status-dot"/><span>Live connection</span>{remaining!==null&&<span className="quota">{remaining} requests left</span>}</div></div>
    <div className="calendar-layout"><section className="calendar-card"><div className="calendar-top"><div><div className="eyebrow">{mode==="events"?"COMMUNITY EVENTS":"IFATC DAILY COVERAGE"}</div><h3>{monthNames[month.getUTCMonth()]} <span>{month.getFullYear()}</span></h3></div><div className="month-actions"><button className="icon-button" onClick={()=>changeMonth(-1)} aria-label="Previous month"><ArrowLeft size={17}/></button><button className="icon-button" onClick={()=>changeMonth(1)} aria-label="Next month"><ArrowRight size={17}/></button></div></div>
     <div className="weekdays">{["MON","TUE","WED","THU","FRI","SAT","SUN"].map(d=><span key={d}>{d}</span>)}</div>
     <div className="calendar-grid">{grid.map(day=>{const key=dateKey(day),outside=day.getUTCMonth()!==month.getUTCMonth(),active=key===selected,marked=mode==="events"?hasEvent(day):hasAtc(day);return <button key={key} className={"day-cell"+(outside?" outside":"")+(active?" selected":"")+(marked?" has-data":"")} onClick={()=>{setSelected(key);if(outside)setMonth(new Date(Date.UTC(day.getUTCFullYear(),day.getUTCMonth(),1)));}} aria-label={key+(marked?", has "+(mode==="events"?"events":"ATC schedule"):"")}><span>{day.getDate()}</span>{marked&&<i/>}</button>})}</div>
     <div className="calendar-legend"><span><i className="legend-mark"/> {mode==="events"?"Event scheduled":"ATC coverage"}</span><span><i className="legend-selected"/> Selected day</span><span className="sync-label">{loading?<LoaderCircle className="spin" size={13}/>:<Wifi size={13}/>} {loading?"Refreshing":"Synced from API"}</span></div>
    </section>
    <aside className="detail-card"><div className="detail-head"><div><div className="eyebrow">SELECTED DATE</div><h3>{selectedDate.toLocaleDateString([],{timeZone:"UTC",weekday:"long",month:"long",day:"numeric"})}</h3></div><span className="date-chip">{selected}</span></div>
     {detailLoading?<div className="detail-loading"><LoaderCircle className="spin" size={19}/> Requesting live data…</div>:mode==="events"?<div className="detail-content">{currentEvents.length?currentEvents.map((event,i)=><article className="event-item" key={event.EventID||i}><div className="event-time"><Clock3 size={14}/>{prettyTime(event.EventStartTime)} – {prettyTime(event.EventEndTime)}</div><h4>{event.EventName}</h4>{event.EventDescription&&<p>{event.EventDescription}</p>}{event.EventIfcLink&&<a href={event.EventIfcLink} target="_blank" rel="noreferrer">Open community post <ExternalLink size={13}/></a>}</article>):<div className="empty-state"><CalendarDays size={22}/><strong>No events on this date</strong><span>The live API returned an empty event list.</span></div>}</div>:<div className="detail-content">{selectedAtc?<><div className="airport-pair"><div><span>DEPARTURE</span><strong>{selectedAtc.Departure||"—"}</strong></div><ArrowRight size={17}/><div><span>ARRIVAL</span><strong>{selectedAtc.Arrival||"—"}</strong></div></div><div className="atc-info"><span>FEATURED AIRPORTS</span><strong>{selectedAtc.FeaturedAirports||"No featured airports listed"}</strong></div>{selectedAtc.Notes&&<div className="atc-notes">{selectedAtc.Notes}</div>}<div className="schedule-badge"><Check size={14}/> Schedule published</div></>:<div className="empty-state"><MapPin size={22}/><strong>No ATC schedule listed</strong><span>The live API returned no record for this date.</span></div>}</div>}
     <div className="detail-foot"><span>{lastUpdated?"Updated "+lastUpdated:"Awaiting request"}</span><button onClick={()=>setRefreshCounter(value=>value+1)}><RefreshCw size={13}/> Refresh date</button></div>
    </aside></div>
   </>}
   {error&&<div className="error-banner" role="alert">{error}</div>}
   <div className="workspace-foot"><span><Activity size={14}/> Every calendar update makes a request to the production NEX API.</span><span>UTC dates · JSON responses · OAuth 2.0 PKCE</span></div>
  </section>
  <footer className="footer"><span>© VEYRO · NEX API SANDBOX</span><span><a href="https://nex.veyro-group.com/docs">API documentation <ExternalLink size={12}/></a><a href="https://veyro-group.com">VEYRO <ExternalLink size={12}/></a></span></footer>
 </main>;
}