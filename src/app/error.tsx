'use client';
export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <div className="page empty-state">
      <h1>Something went off track.</h1>
      <p>Try loading this page again. Your saved bag stays in this browser.</p>
      <button className="button" onClick={retry}>
        Try again
      </button>
      <a className="text-link" href="/">
        Return home
      </a>
    </div>
  );
}
