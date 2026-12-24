import { CapabilityCard } from './CapabilityCard.js';

type WorkoutSuggestion = {
  title: string;
  reason: string;
};

export default function Workouts() {
  return (
    <CapabilityCard
      title="Workout suggestions"
      description="Recommend workouts from activity patterns."
      apiPath="/api/workouts/suggestions/mona%40example.com"
      emptyText="No workout suggestions available."
      renderItems={(items) => (
        <ul className="list-group">
          {(items as WorkoutSuggestion[]).map((suggestion, index) => (
            <li className="list-group-item" key={`${suggestion.title}-${index}`}>
              {suggestion.title} - {suggestion.reason}
            </li>
          ))}
        </ul>
      )}
    />
  );
}
