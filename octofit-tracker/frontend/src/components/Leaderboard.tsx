import { CapabilityCard } from './CapabilityCard.js';

type LeaderboardEntry = {
  teamName: string;
  totalPoints: number;
  rank: number;
};

export default function Leaderboard() {
  return (
    <CapabilityCard
      title="Leaderboard"
      description="Compare team point totals."
      apiPath="/api/leaderboard"
      emptyText="No leaderboard scores available."
      renderItems={(items) => (
        <ol className="list-group list-group-numbered">
          {(items as LeaderboardEntry[]).map((entry) => (
            <li className="list-group-item" key={`${entry.teamName}-${entry.rank}`}>
              {entry.teamName}: {entry.totalPoints} points
            </li>
          ))}
        </ol>
      )}
    />
  );
}
