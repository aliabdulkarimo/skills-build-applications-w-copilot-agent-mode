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

  const memberIds = members as string[];
  if (memberIds.length > 0) {
    const foundMembers = await User.find({
      _id: { $in: memberIds.map((memberId) => new mongoose.Types.ObjectId(memberId)) },
    }).select('_id').lean();
    if (foundMembers.length !== memberIds.length) {
      throw Object.assign(new Error('Team references missing users'), { status: 404 });
    }
  }

  const team = await Team.create({
    name: name.trim(),
    mascot: mascot.trim(),
    members: memberIds.map((memberId) => new mongoose.Types.ObjectId(memberId)),
  });

  if (memberIds.length > 0) {
    await User.updateMany(
      { _id: { $in: team.members } },
      { $set: { team: team._id } },
    );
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
  const focus = activityFocus ?? (typeof user.fitnessGoal === 'string' ? user.fitnessGoal : undefined);

  if (!focus) {
    return [];
  }

  const workouts = await Workout.find({ focus }).lean();
  return workouts.map((workout) => ({
    ...workout,
    reason: latestActivity
      ? `Matches your recent ${latestActivity.type} activity`
      : `Matches your ${focus} fitness goal`,
  }));
}

export { User };
