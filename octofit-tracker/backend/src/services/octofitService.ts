import { Activity, Team, User, Workout } from '../models/index.js';
import mongoose from 'mongoose';

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!input || typeof input !== 'object') {
    throw Object.assign(new Error('Invalid activity input'), { status: 400 });
  }

  const { userId, teamId, type, minutes } = input as Record<string, unknown>;
  if (
    typeof userId !== 'string'
    || typeof teamId !== 'string'
    || !mongoose.isObjectIdOrHexString(userId)
    || !mongoose.isObjectIdOrHexString(teamId)
    || typeof type !== 'string'
    || type.trim().length === 0
    || typeof minutes !== 'number'
    || !Number.isFinite(minutes)
    || minutes <= 0
  ) {
    throw Object.assign(new Error('Invalid activity input'), { status: 400 });
  }

  const [user, team] = await Promise.all([
    User.findById(userId),
    Team.findById(teamId),
  ]);
  if (!user || !team) {
    throw Object.assign(new Error('Activity references missing users or teams'), { status: 404 });
  }

  return Activity.create({
    user: user._id,
    team: team._id,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!input || typeof input !== 'object') {
    throw Object.assign(new Error('Invalid team input'), { status: 400 });
  }

  const { name, mascot, members = [] } = input as Record<string, unknown>;
  if (
    typeof name !== 'string'
    || name.trim().length === 0
    || typeof mascot !== 'string'
    || mascot.trim().length === 0
    || !Array.isArray(members)
    || !members.every((memberId) => typeof memberId === 'string' && mongoose.isObjectIdOrHexString(memberId))
  ) {
    throw Object.assign(new Error('Invalid team input'), { status: 400 });
  }

  const memberIds = [...new Set((members as string[]).map((memberId) => memberId.toLowerCase()))];
  const memberObjectIds = memberIds.map((memberId) => new mongoose.Types.ObjectId(memberId));
  const foundMembers = memberIds.length > 0
    ? await User.find({ _id: { $in: memberObjectIds } }).select('_id team').lean()
    : [];
  if (foundMembers.length !== memberIds.length) {
    throw Object.assign(new Error('Team references missing users'), { status: 404 });
  }

  const previousTeams = memberIds.length > 0
    ? await Team.find({ members: { $in: memberObjectIds } }).select('_id members').lean()
    : [];
  const previousMemberships = previousTeams.map((previousTeam) => ({
    teamId: previousTeam._id,
    memberIds: previousTeam.members.filter((memberId) =>
      memberIds.includes(memberId.toString().toLowerCase()),
    ),
  }));

  const team = await Team.create({
    name: name.trim(),
    mascot: mascot.trim(),
    members: memberObjectIds,
  });

  try {
    if (memberIds.length > 0) {
      const userUpdate = await User.updateMany(
        { _id: { $in: memberObjectIds } },
        { $set: { team: team._id } },
      );
      if (userUpdate.matchedCount !== memberIds.length) {
        throw new Error('Team members changed while creating the team');
      }
      if (previousTeams.length > 0) {
        await Team.updateMany(
          { _id: { $in: previousTeams.map((previousTeam) => previousTeam._id) } },
          { $pull: { members: { $in: memberObjectIds } } },
        );
      }
    }
  } catch (error) {
    const rollbackOperations: Promise<unknown>[] = [
      ...foundMembers.map((member) => User.updateOne(
        { _id: member._id },
        member.team === undefined ? { $unset: { team: 1 } } : { $set: { team: member.team } },
      )),
      ...previousMemberships
        .filter((previousMembership) => previousMembership.memberIds.length > 0)
        .map((previousMembership) => Team.updateOne(
          { _id: previousMembership.teamId },
          { $addToSet: { members: { $each: previousMembership.memberIds } } },
        )),
      Team.deleteOne({ _id: team._id }),
    ];
    const rollbackResults = await Promise.allSettled(rollbackOperations);
    const rollbackErrors = rollbackResults
      .filter((result): result is PromiseRejectedResult => result.status === 'rejected')
      .map((result) => result.reason);
    if (rollbackErrors.length > 0) {
      throw new AggregateError(
        [error, ...rollbackErrors],
        'Team creation failed and membership rollback was incomplete',
      );
    }
    throw error;
  }

  return team;
}

export async function getLeaderboard() {
  const totals = await Activity.aggregate([
    { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
  ]);

  if (totals.length === 0) {
    return [];
  }

  const teams = await Team.find({
    _id: { $in: totals.map((entry) => entry._id) },
  }).lean();
  const teamsById = new Map(teams.map((team) => [team._id.toString(), team]));

  return totals
    .map((entry) => {
      const team = teamsById.get(entry._id.toString());
      return team ? { teamName: team.name, totalPoints: entry.totalPoints } : null;
    })
    .filter((entry): entry is { teamName: string; totalPoints: number } => entry !== null)
    .sort((left, right) => right.totalPoints - left.totalPoints)
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  if (typeof userEmail !== 'string' || userEmail.trim().length === 0) {
    throw Object.assign(new Error('Invalid user email'), { status: 400 });
  }

  const user = await User.findOne({ email: userEmail.trim().toLowerCase() }).lean();
  if (!user) {
    throw Object.assign(new Error('User not found'), { status: 404 });
  }

  const latestActivity = await Activity.findOne({ user: user._id })
    .sort({ occurredAt: -1 })
    .lean();

  const activityFocus = latestActivity?.type === 'strength'
    ? 'strength'
    : latestActivity?.type === 'run' || latestActivity?.type === 'cycle'
      ? 'endurance'
      : undefined;
  const matchedActivity = activityFocus !== undefined;
  const focus = activityFocus ?? (typeof user.fitnessGoal === 'string' ? user.fitnessGoal : undefined);

  if (!focus) {
    return [];
  }

  const workouts = await Workout.find({ focus }).lean();
  return workouts.map((workout) => ({
    ...workout,
    reason: matchedActivity && latestActivity
      ? `Matches your recent ${latestActivity.type} activity`
      : `Matches your ${focus} fitness goal`,
  }));
}

export { User };
