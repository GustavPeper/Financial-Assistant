"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return <main><h1>Översikten är inte tillgänglig</h1><p>Kontrollera att databasen är igång och uppdaterad.</p><button onClick={reset}>Försök igen</button></main>
}
