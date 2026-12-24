import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Team = {
  name: string;
  members: string[];
};

export default function Teams() {
  const [teams, setTeams] = useState<Team[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getJson<{ teams: Team[] }>('/api/teams')
      .then((data) => {
        if (active) setTeams(data.teams);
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
        <h2 className="h4">Teams</h2>
        <p>Manage teams and members.</p>
        {teams === null && !error && <p role="status">Loading teams...</p>}
        {error && <p role="alert">Unable to load teams: {error}</p>}
        {teams !== null && !error && teams.length === 0 && <p>No teams available.</p>}
        {teams !== null && !error && teams.length > 0 && (
          <ul className="list-group">
            {teams.map((team, index) => (
              <li className="list-group-item" key={`${team.name}-${index}`}>
                {team.name} - {team.members?.length ?? 0} members
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
