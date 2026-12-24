import { CapabilityCard } from './CapabilityCard.js';

type Activity = {
  type: string;
  minutes: number;
  points: number;
};

export default function Activities() {
  return (
    <CapabilityCard
      title="Activities"
      description="Track student activity minutes and points."
      apiPath="/api/activities"
      emptyText="No activities available."
      renderItems={(items) => (
        <ul className="list-group">
          {(items as Activity[]).map((activity, index) => (
            <li className="list-group-item" key={`${activity.type}-${index}`}>
              {activity.type}: {activity.minutes} minutes, {activity.points} points
            </li>
          ))}
        </ul>
      )}
    />
  );
}
