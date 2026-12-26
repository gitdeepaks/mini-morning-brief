"use client";

export default function PageError({ retry }: { retry: () => void }) {
  return (
    <div role="alert" className="notice">
      <h1>This page can’t be shown</h1>
      <p>Something went wrong. Please try again.</p>
      <button type="button" onClick={retry}>Try again</button>
    </div>
  );
}
