import React, {useState} from "react";
import {usd} from "./logic.mjs";
import {start, retry} from "./replay.mjs";

export default function Replay(){
 const [s, set] = useState(start);
 const total = s.records.reduce((sum,r)=>sum+r.cents,0);
 return <section className="replay" aria-label="Interactive order example">
  <div className="ribbon"><span>Order sync</span><span className="proto">Interactive demo</span></div>
  <div className="sampleLine"><img src="sporthome.webp" width="80" height="64" alt=""/><div><b>Motion 01</b><small>Order {s.records[0].id} · Size 8</small></div><b>{usd(s.records[0].cents)}</b></div>
  <div className="route" role="status" aria-live="polite" aria-atomic="true">
    <div className="node"><i>✓</i><div><b>Saved to CRM</b><small>{s.records.length} record · {usd(total)} recorded</small></div></div>
    <div className={s.confirmed?"node":"node pending"}><i>{s.confirmed?"✓":"!"}</i><div><b>{s.confirmed?"Duplicate blocked":"Confirmation lost"}</b><small>{s.confirmed?"Same order ID. Total unchanged.":"Retry to confirm one $98 order."}</small></div></div>
  </div>
  <div className="replayBottom"><button type="button" onClick={()=>set(retry)}>Retry delivery <span aria-hidden="true">↻</span></button><button type="button" className="resetSync" onClick={()=>set(start)}>Reset</button><span>Attempts · {s.attempts}</span></div>
 </section>
}
