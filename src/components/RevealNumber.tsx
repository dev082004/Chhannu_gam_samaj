"use client";
import { useCallback, useState } from "react";
import { Turnstile } from "./Turnstile";

/**
 * Phone numbers are never in the page. A tap asks the server for one number at a time;
 * the server checks the bot check and a per-visitor limit, and logs the reveal.
 */
export function RevealNumber(props: {
  memberId: string; kind: "blood" | "matrimony"; siteKey: string; lang: string;
  labels: { show: string; call: string; whatsapp: string; limit: string; error: string; none: string };
}) {
  const [state, setState] = useState<"idle" | "busy" | "shown" | "limit" | "error" | "none">("idle");
  const [phone, setPhone] = useState("");
  const [token, setToken] = useState("");
  const onToken = useCallback((t: string) => setToken(t), []);

  async function reveal() {
    setState("busy");
    try {
      const res = await fetch("/api/reveal", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ member: props.memberId, kind: props.kind, token }),
      });
      if (res.status === 429) return setState("limit");
      const data = (await res.json()) as { phone?: string };
      if (!res.ok) return setState("error");
      if (!data.phone) return setState("none");
      setPhone(data.phone);
      setState("shown");
    } catch {
      setState("error");
    }
  }

  if (state === "shown") {
    const digits = phone.replace(/\D/g, "");
    return (
      <span className="row">
        <a className="btn small" href={`tel:${phone}`}>📞 {props.labels.call} {phone.replace(/^\+91/, "")}</a>
        <a className="btn small secondary" href={`https://wa.me/${digits}`} rel="noopener noreferrer" target="_blank">{props.labels.whatsapp}</a>
      </span>
    );
  }
  return (
    <span>
      <Turnstile siteKey={props.siteKey} lang={props.lang} onToken={onToken} />
      <button className="btn small secondary" onClick={reveal} disabled={state === "busy" || (!!props.siteKey && !token)}>
        {props.labels.show}
      </button>
      {state === "limit" && <span className="small muted"> {props.labels.limit}</span>}
      {state === "error" && <span className="small muted"> {props.labels.error}</span>}
      {state === "none" && <span className="small muted"> {props.labels.none}</span>}
    </span>
  );
}
