"use client";
import { useMemo, useState } from "react";

type V = { id: number; name: string; taluka: string; has_zones: number };
type Z = { id: number; village_id: number; name: string; area: string };
type R = { id: string; village_id: number; zone_id: number | null; name: string; role: string; phone: string; whatsapp: string };

/** Pick a village (type to filter), then a zone where the village has zones, to see its representatives. */
export function VillagePicker(props: {
  villages: V[]; zones: Z[]; reps: R[]; initial?: number;
  labels: { search: string; pick: string; zone: string; allZones: string; none: string; call: string; whatsapp: string; reps: string };
}) {
  const [q, setQ] = useState("");
  const [vid, setVid] = useState<number | undefined>(props.initial);
  const [zid, setZid] = useState<number | undefined>();
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? props.villages.filter((v) => v.name.toLowerCase().includes(s) || String(v.id) === s) : props.villages;
  }, [q, props.villages]);
  const zones = props.zones.filter((z) => z.village_id === vid);
  const reps = props.reps.filter((r) => r.village_id === vid && (!zid || r.zone_id === zid || r.zone_id === null));
  return (
    <div className="card">
      <label htmlFor="vp-q">{props.labels.search}</label>
      <input id="vp-q" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />
      <label htmlFor="vp-v">{props.labels.pick}</label>
      <select id="vp-v" value={vid ?? ""} onChange={(e) => { setVid(e.target.value ? Number(e.target.value) : undefined); setZid(undefined); }}>
        <option value="">—</option>
        {list.map((v) => <option key={v.id} value={v.id}>{v.name} ({v.taluka})</option>)}
      </select>
      {zones.length > 0 && (
        <>
          <label htmlFor="vp-z">{props.labels.zone}</label>
          <select id="vp-z" value={zid ?? ""} onChange={(e) => setZid(e.target.value ? Number(e.target.value) : undefined)}>
            <option value="">{props.labels.allZones}</option>
            {zones.map((z) => <option key={z.id} value={z.id}>{z.name}{z.area ? ` · ${z.area}` : ""}</option>)}
          </select>
        </>
      )}
      {vid && (
        <div aria-live="polite">
          <h3>{props.labels.reps}</h3>
          {reps.length === 0 && <p className="muted">{props.labels.none}</p>}
          {reps.map((r) => (
            <div key={r.id} className="family">
              <div className="head">{r.name}</div>
              <div className="muted small">{r.role}</div>
              <div className="row" style={{ marginTop: 6 }}>
                {r.phone && <a className="btn small" href={`tel:${r.phone}`}>📞 {props.labels.call}</a>}
                {r.whatsapp && <a className="btn small secondary" href={`https://wa.me/${r.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer">{props.labels.whatsapp}</a>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
