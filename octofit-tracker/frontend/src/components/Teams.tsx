import { CapabilityCard } from './CapabilityCard.js';

type Team = {
  name: string;
  members: string[];
};

export default function Teams() {
  return (
    <CapabilityCard
      title="Teams"
      description="Manage teams and members."
      apiPath="/api/teams"
      emptyText="No teams available."
      renderItems={(items) => (
        <ul className="list-group">
          {(items as Team[]).map((team, index) => (
            <li className="list-group-item" key={`${team.name}-${index}`}>
              {team.name} - {team.members?.length ?? 0} members
            </li>
          ))}
        </ul>
      )}
    />
  );
}
