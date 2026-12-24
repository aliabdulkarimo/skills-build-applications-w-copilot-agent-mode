import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type LeaderboardEntry = {
  teamName: string;
  totalPoints: number;
  rank: number;
};

export default function Leaderboard() {
  const [entries, setEntries] = useState<LeaderboardEntry[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getJson<{ leaderboard: LeaderboardEntry[] }>('/api/leaderboard')
      .then((data) => {
        if (active) setEntries(data.leaderboard);
      })
      .catch((requestError: unknown) => {
        if (active) setError(requestError instanceof Error ? requestError.message : 'Unable to load data');
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">Leaderboard</h2>
        <p>Compare team point totals.</p>
        {entries === null && !error && <p role="status">Loading leaderboard...</p>}
        {error && <p role="alert">Unable to load leaderboard: {error}</p>}
        {entries !== null && !error && entries.length === 0 && <p>No leaderboard scores available.</p>}
        {entries !== null && !error && entries.length > 0 && (
          <ol className="list-group list-group-numbered">
            {entries.map((entry) => (
              <li className="list-group-item" key={`${entry.teamName}-${entry.rank}`}>
                {entry.teamName}: {entry.totalPoints} points
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
