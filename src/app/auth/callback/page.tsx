import {Suspense} from "react";
import AuthCallbackClient from "./callback-client";
export default function AuthCallbackPage(){return <Suspense fallback={<main className="callback"><div className="callback-card"><p>Completing secure authorization…</p></div></main>}><AuthCallbackClient/></Suspense>}