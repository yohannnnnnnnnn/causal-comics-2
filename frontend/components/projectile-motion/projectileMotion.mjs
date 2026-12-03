export const DEFAULT_PROJECTILE_CONFIG = Object.freeze({
  initial_velocity: 20,
  angle_degrees: 45,
  gravity: 9.81,
});

export function validateProjectileConfig(config) {
  if (!config || typeof config !== "object") return "Provide projectile settings to begin the experiment.";
  const { initial_velocity, angle_degrees, gravity } = config;
  if (!Number.isFinite(initial_velocity) || initial_velocity < 0 || initial_velocity > 200) {
    return "Initial velocity must be a number from 0 to 200 m/s.";
  }
  if (!Number.isFinite(angle_degrees) || angle_degrees < 0 || angle_degrees > 90) {
    return "Launch angle must be a number from 0 to 90 degrees.";
  }
  if (!Number.isFinite(gravity) || gravity <= 0 || gravity > 30) {
    return "Gravity must be greater than 0 and no more than 30 m/s².";
  }
  return null;
}

function cleanZero(value) {
  return Math.abs(value) < 1e-10 ? 0 : value;
}

export function calculateProjectileMotion(config) {
  const error = validateProjectileConfig(config);
  if (error) return { valid: false, error, results: null };

  const angle = (config.angle_degrees * Math.PI) / 180;
  const horizontalVelocity = cleanZero(config.initial_velocity * Math.cos(angle));
  const initialVerticalVelocity = cleanZero(config.initial_velocity * Math.sin(angle));
  const flightTime = cleanZero((2 * initialVerticalVelocity) / config.gravity);
  const maximumHeight = cleanZero((initialVerticalVelocity ** 2) / (2 * config.gravity));
  const horizontalRange = cleanZero(horizontalVelocity * flightTime);

  return {
    valid: true,
    error: null,
    results: {
      initial_velocity: config.initial_velocity,
      angle_degrees: config.angle_degrees,
      gravity: config.gravity,
      horizontal_velocity: horizontalVelocity,
      initial_vertical_velocity: initialVerticalVelocity,
      flight_time: flightTime,
      time_to_apex: flightTime / 2,
      maximum_height: maximumHeight,
      horizontal_range: horizontalRange,
      vertical_velocity_at_apex: 0,
    },
  };
}

export function sampleProjectileMotion(results, time = 0) {
  if (!results) return { time: 0, x: 0, y: 0, vx: 0, vy: 0 };
  const flightTime = Number.isFinite(results.flight_time) ? results.flight_time : 0;
  const requestedTime = Number.isFinite(time) ? time : 0;
  const elapsed = flightTime > 0 ? Math.min(Math.max(requestedTime, 0), flightTime) : 0;
  const x = results.horizontal_velocity * elapsed;
  const rawY = results.initial_vertical_velocity * elapsed - 0.5 * results.gravity * elapsed ** 2;
  return {
    time: elapsed,
    x: cleanZero(x),
    y: cleanZero(Math.max(0, rawY)),
    vx: cleanZero(results.horizontal_velocity),
    vy: cleanZero(results.initial_vertical_velocity - results.gravity * elapsed),
  };
}

export function getNiceTicks(maxValue, targetCount = 4) {
  if (!Number.isFinite(maxValue) || maxValue <= 0) return [0];
  const rawStep = maxValue / Math.max(1, targetCount);
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const normalized = rawStep / magnitude;
  const multiplier = normalized <= 1 ? 1 : normalized <= 2.5 ? 2 : normalized <= 5 ? 5 : 10;
  const step = multiplier * magnitude;
  const count = Math.floor(maxValue / step + 1e-10);
  return Array.from({ length: count + 1 }, (_, index) => {
    const tick = index * step;
    return cleanZero(Number(tick.toPrecision(12)));
  });
}
