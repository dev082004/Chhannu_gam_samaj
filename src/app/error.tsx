"use client";

/** Shows a plain message. Error details stay in the server log, never on the page. */
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const gu = typeof document !== "undefined" && document.documentElement.lang !== "en";
  return (
    <>
      <h1>{gu ? "કંઈક ખોટું થયું" : "Something went wrong"}</h1>
      <p>{gu ? "થોડી વાર પછી ફરી પ્રયાસ કરો." : "Please try again in a little while."}</p>
      <button className="btn" onClick={reset}>{gu ? "ફરી પ્રયાસ કરો" : "Try again"}</button>
    </>
  );
}
