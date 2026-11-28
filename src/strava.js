// Turns a Strava activity into the rows the graphic needs, and decides which
// activities get a graphic automatically.
//
// It expects a "detailed activity" from Strava's API, which includes
// `splits_standard`: one entry per mile with distance (meters), moving time
// (seconds), average speed (meters per second), elevation change (meters)
// and average heart rate.

const METERS_PER_MILE = 1609.344;
const FEET_PER_METER = 3.28084;

// Strava's names for every kind of run, indoors or out.
const RUN_TYPES = new Set(["Run", "TrailRun", "VirtualRun"]);

// Anything shorter than this was an accidental start.
export const MIN_AUTO_SECONDS = 5 * 60;

// A final "split" shorter than this is GPS noise, not a real partial mile.
const MIN_SPLIT_METERS = 0.05 * METERS_PER_MILE;

export function isRun(activity) {
  return RUN_TYPES.has(activity.sport_type) || RUN_TYPES.has(activity.type);
}

// The time Strava shows as a run's main time. For runs that's moving time,
// except races, where Strava shows the full clock time.
export function displayedSeconds(activity) {
  const isRace = activity.workout_type === 1;
  return isRace ? activity.elapsed_time : activity.moving_time;
}

// Should a graphic be made automatically when this activity arrives?
export function shouldAutoGenerate(activity) {
  return isRun(activity) && displayedSeconds(activity) >= MIN_AUTO_SECONDS;
}

// 900 -> "15:00", 3735 -> "1:02:15"
export function formatDuration(totalSeconds) {
  const s = Math.round(totalSeconds);
  const hours = Math.floor(s / 3600);
  const minutes = Math.floor((s % 3600) / 60);
  const seconds = String(s % 60).padStart(2, "0");
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, "0")}:${seconds}` : `${minutes}:${seconds}`;
}

// Full miles show as "1", "2"... A short last mile shows its length rounded
// down to a tenth, the way Strava labels it (0.42 mi shows as "0.4").
function mileLabel(split, distanceMiles) {
  if (distanceMiles >= 0.95) return String(split.split);
  return (Math.floor(distanceMiles * 10) / 10).toFixed(1);
}

function paceFor(split) {
  if (!split.average_speed || split.average_speed <= 0) return "-";
  return formatDuration(METERS_PER_MILE / split.average_speed);
}

function elevationFor(activity, split) {
  // Treadmill runs have no real elevation, so they always get a dash.
  if (activity.trainer) return "-";
  if (split.elevation_difference === null || split.elevation_difference === undefined) return "-";
  return String(Math.round(split.elevation_difference * FEET_PER_METER));
}

function heartRateFor(split) {
  if (!split.average_heartrate) return "-";
  return String(Math.round(split.average_heartrate));
}

// Strava activity -> [{ mi, pace, elev, hr }, ...]
export function splitsToRows(activity) {
  const splits = activity.splits_standard || [];
  return splits
    .filter((split) => split.distance >= MIN_SPLIT_METERS)
    .map((split) => {
      const miles = split.distance / METERS_PER_MILE;
      return {
        mi: mileLabel(split, miles),
        pace: paceFor(split),
        elev: elevationFor(activity, split),
        hr: heartRateFor(split),
      };
    });
}

// One line for the "Redo splits" list, e.g.
// "Sat, Nov 28 · 4.12 mi · 48:37 · Morning Run"
export function runLabel(activity) {
  const date = new Date(activity.start_date_local.replace(/Z$/, ""));
  const day = date.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
  const miles = (activity.distance / METERS_PER_MILE).toFixed(2);
  return `${day} · ${miles} mi · ${formatDuration(displayedSeconds(activity))} · ${activity.name}`;
}
