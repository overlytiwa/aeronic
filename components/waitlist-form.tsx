"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowUpRight, Check, CheckCircle2, Copy, LoaderCircle, Mail, ShieldCheck } from "lucide-react";
import { waitlistConfig } from "@/lib/waitlist-config";
type ApiResult = { ok?: boolean; message?: string; removalToken?: string };

async function submitWaitlist(payload: Record<string, unknown>): Promise<ApiResult> {
  if (!waitlistConfig.endpoint || !waitlistConfig.publishableKey) throw new Error("The waitlist is being connected. Please try again shortly.");
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(waitlistConfig.endpoint, { method: "POST", headers: { "Content-Type": "application/json", apikey: waitlistConfig.publishableKey }, body: JSON.stringify(payload), signal: controller.signal });
    const data = await response.json().catch(() => ({})) as ApiResult;
    if (!response.ok || data.ok !== true) throw new Error(data.message || "We couldn’t save that just now. Please try again.");
    return data;
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") throw new Error("That took too long. Please check your connection and try again.");
    if (error instanceof TypeError) throw new Error("We couldn’t connect. Please check your internet connection and try again.");
    throw error;
  } finally { clearTimeout(timeout); }
}

export function WaitlistForm() {
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [error, setError] = useState("");
  const [removalLink, setRemovalLink] = useState("");
  const [copied, setCopied] = useState(false);
  const [removalToken, setRemovalToken] = useState("");
  const [removeStatus, setRemoveStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [removeError, setRemoveError] = useState("");
  const startedAt = useRef(0);
  const successHeading = useRef<HTMLHeadingElement>(null);
  const errorMessage = useRef<HTMLParagraphElement>(null);
  const submitting = useRef(false);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    startedAt.current = Date.now();
    const token = new URL(window.location.href).searchParams.get("remove");
    if (token && /^[a-f0-9]{64}$/.test(token)) { setRemovalToken(token); document.getElementById("waitlist")?.scrollIntoView(); }
    return () => { if (copyTimer.current) clearTimeout(copyTimer.current); };
  }, []);
  useEffect(() => { if (status === "success") successHeading.current?.focus(); if (status === "error") errorMessage.current?.focus(); }, [status]);
  async function join(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const fields = new FormData(event.currentTarget);
    const email = String(fields.get("email") || "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) { setError("Please enter a valid email address."); setStatus("error"); return; }
    if (fields.get("consent") !== "yes") { setError("Please tick the box to agree to receive Aeronic updates."); setStatus("error"); return; }
    submitting.current = true; setStatus("loading"); setError("");
    try {
      const data = await submitWaitlist({ action: "join", email, consent: true, website: String(fields.get("website") || ""), elapsedMs: Date.now() - startedAt.current });
      if (data.removalToken) { const url = new URL(window.location.origin); url.searchParams.set("remove", data.removalToken); url.hash = "waitlist"; setRemovalLink(url.toString()); }
      setStatus("success");
    } catch (err) { setError(err instanceof Error ? err.message : "Something went wrong. Please try again."); setStatus("error"); }
    finally { submitting.current = false; }
  }
  async function copyLink() {
    try { await navigator.clipboard.writeText(removalLink); setCopied(true); if (copyTimer.current) clearTimeout(copyTimer.current); copyTimer.current = setTimeout(() => setCopied(false), 3000); } catch { setCopied(false); }
  }
  async function remove() {
    if (removeStatus === "loading") return;
    setRemoveStatus("loading"); setRemoveError("");
    try { await submitWaitlist({ action: "remove", token: removalToken }); setRemoveStatus("success"); const url = new URL(window.location.href); url.searchParams.delete("remove"); window.history.replaceState(null, "", url.toString()); }
    catch (err) { setRemoveError(err instanceof Error ? err.message : "We couldn’t remove your email. Please try again."); setRemoveStatus("error"); }
  }
  if (removalToken) return <div className="form-panel manage-panel"><span className="form-icon"><ShieldCheck size={26} strokeWidth={1.5} /></span><h3>{removeStatus === "success" ? "You’re off the list." : "Leave the waitlist?"}</h3><p role="status">{removeStatus === "success" ? "Any signup associated with this private link has been removed. You can join again whenever you like." : "Use your private link to permanently remove the associated email from Aeronic’s waitlist."}</p>{removeStatus !== "success" && <button className="button" onClick={remove} disabled={removeStatus === "loading"}>{removeStatus === "loading" ? <><LoaderCircle className="spin" size={18} /> Removing…</> : "Remove my email"}</button>}{removeError && <p className="form-error" role="alert">{removeError}</p>}<button className="text-link" onClick={() => { setRemovalToken(""); const url = new URL(window.location.href); url.searchParams.delete("remove"); window.history.replaceState(null, "", url.toString()); }}>{removeStatus === "success" ? "Back to the waitlist" : "Keep my spot"} <ArrowUpRight size={16} /></button></div>;
  if (status === "success") return <div className="form-panel success-panel"><span className="form-icon"><CheckCircle2 size={31} strokeWidth={1.5} /></span><h3 ref={successHeading} tabIndex={-1}>You’re on the list.</h3><p role="status">Thanks for growing with Aeronic. Your email is registered for development and launch updates.</p><p className="form-secondary">There’s no product to buy just yet. No confirmation email is sent at this stage.</p>{removalLink ? <div className="private-link-box"><label htmlFor="removal-link">Keep your private removal link</label><p>You can use it to remove your email later.</p><div className="copy-field"><input id="removal-link" readOnly value={removalLink} onFocus={e => e.currentTarget.select()} /><button type="button" onClick={copyLink} aria-label="Copy private removal link">{copied ? <Check size={18} /> : <Copy size={18} />}</button></div><span className="copy-feedback" role="status">{copied ? "Link copied." : "Save this link somewhere private."}</span></div> : <p className="form-secondary">If you joined earlier, your original private removal link still works.</p>}<button className="text-link" onClick={() => { setStatus("idle"); setRemovalLink(""); startedAt.current = Date.now(); }}>Register another email <ArrowUpRight size={16} /></button></div>;
  return <div className="form-panel"><div className="form-heading"><span className="form-icon"><Mail size={24} strokeWidth={1.5} /></span></div><h3>Let’s grow<br />something together.</h3><p>Get the next chapter in your inbox.</p><form onSubmit={join} aria-busy={status === "loading"}><label className="email-label" htmlFor="email">Your email address</label><input id="email" name="email" type="email" placeholder="you@example.com" autoComplete="email" inputMode="email" maxLength={254} required disabled={status === "loading"} aria-describedby={status === "error" ? "signup-error" : "email-privacy"} /><div className="honeypot" aria-hidden="true"><label htmlFor="website">Leave this field empty</label><input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" /></div><label className="consent-label"><input type="checkbox" name="consent" value="yes" required disabled={status === "loading"} /><span>I agree to receive Aeronic development and launch updates by email.</span></label>{status === "error" && <p id="signup-error" ref={errorMessage} tabIndex={-1} className="form-error" role="alert">{error}</p>}<button className="button form-submit" type="submit" disabled={status === "loading"}>{status === "loading" ? <>Joining the waitlist <LoaderCircle size={19} className="spin" /></> : <>Join the waitlist <ArrowUpRight size={19} /></>}</button><p className="email-privacy" id="email-privacy"><ShieldCheck size={14} /> Your email stays private. Leave whenever you like.</p></form></div>;
}
