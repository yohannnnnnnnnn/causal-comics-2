"use client";

import { useEffect, useId, useRef, useState } from "react";

import {
  calculateProjectileMotion,
  DEFAULT_PROJECTILE_CONFIG,
  getNiceTicks,
  sampleProjectileMotion,
} from "./projectileMotion.mjs";
import styles from "./ProjectileMotionVisualizer.module.css";

const WIDTH = 960;
const HEIGHT = 420;
const LEFT = 88;
const PLOT_WIDTH = 820;
const PLOT_HEIGHT = 278;
const BASELINE = 336;

const EXPERIMENT_PRESETS = [
  {
    id: "maximum-range",
    label: "Maximum range (45 deg)",
    config: { initial_velocity: 20, angle_degrees: 45, gravity: 9.81 },
  },
  {
    id: "low-arc",
    label: "Low arc (20 deg)",
    config: { initial_velocity: 20, angle_degrees: 20, gravity: 9.81 },
  },
  {
    id: "high-arc",
    label: "High arc (70 deg)",
    config: { initial_velocity: 20, angle_degrees: 70, gravity: 9.81 },
  },
  {
    id: "moon-gravity",
    label: "Moon gravity",
    config: { initial_velocity: 20, angle_degrees: 45, gravity: 1.62 },
  },
];


function format(value, places = 2) {
  return Number.isFinite(value) ? value.toFixed(places) : "—";
}

function tickLabel(value) {
  return Number(value.toPrecision(5)).toString();
}

function point(x, y) {
  return x.toFixed(2) + " " + y.toFixed(2);
}

function trajectoryPath(results, scale) {
  if (!results || results.flight_time <= 0) return "M " + point(LEFT, BASELINE);
  const samples = Array.from({ length: 65 }, (_, index) => {
    const time = (results.flight_time * index) / 64;
    const position = sampleProjectileMotion(results, time);
    return { x: LEFT + position.x * scale, y: BASELINE - position.y * scale };
  });
  return samples.map((position, index) => (
    (index === 0 ? "M " : "L ") + point(position.x, position.y)
  )).join(" ");
}

function Metric({ label, value, unit, accent }) {
  return (
    <div className={styles.metric} data-accent={accent}>
      <span className={styles.metricLabel}>{label}</span>
      <strong className={styles.metricValue}>
        {value}<span className={styles.metricUnit}>{unit}</span>
      </strong>
    </div>
  );
}

/**
 * @param {{
 *   config?: {initial_velocity: number, angle_degrees: number, gravity: number},
 *   onConfigChange?: (nextConfig: {initial_velocity: number, angle_degrees: number, gravity: number}) => void,
 *   className?: string
 * }} props
 *
 * Ideal projectile-motion experiment. Config follows the backend request fields:
 * initial_velocity, angle_degrees, and gravity. Supply config plus
 * onConfigChange for controlled use; otherwise config seeds local state.
 * Calculations run locally so SVG and metrics update without an API round trip.
 */
export default function ProjectileMotionVisualizer({
  config,
  onConfigChange,
  className = "",
}) {
  const controlled = config != null && typeof onConfigChange === "function";
  const incomingSettings = {
    ...DEFAULT_PROJECTILE_CONFIG,
    ...(config || {}),
  };
  const incomingSignature = [
    incomingSettings.initial_velocity,
    incomingSettings.angle_degrees,
    incomingSettings.gravity,
  ].map(String).join("|");
  const [localConfig, setLocalConfig] = useState(incomingSettings);
  const [comparisonEnabled, setComparisonEnabled] = useState(false);
  const [comparisonConfig, setComparisonConfig] = useState({
    initial_velocity: 20,
    angle_degrees: 70,
    gravity: 9.81,
  });
  const [lastIncoming, setLastIncoming] = useState(() => ({
    signature: incomingSignature,
    controlled,
  }));

  if (
    lastIncoming.signature !== incomingSignature ||
    lastIncoming.controlled !== controlled
  ) {
    setLastIncoming({ signature: incomingSignature, controlled });
    if (!controlled) setLocalConfig(incomingSettings);
  }

  const uid = useId().replace(/:/g, "");
  const titleId = "projectile-title-" + uid;
  const descriptionId = "projectile-description-" + uid;
  const totalArrowId = "projectile-total-arrow-" + uid;
  const horizontalArrowId = "projectile-horizontal-arrow-" + uid;
  const verticalArrowId = "projectile-vertical-arrow-" + uid;

  const settings = {
    ...DEFAULT_PROJECTILE_CONFIG,
    ...(controlled ? config : localConfig),
  };
  const settingsSignature = [
    settings.initial_velocity,
    settings.angle_degrees,
    settings.gravity,
  ].map(String).join("|");
  const motion = calculateProjectileMotion(settings);
  const results = motion.valid ? motion.results : null;
  const comparisonMotion = calculateProjectileMotion(comparisonConfig);
  const comparisonResults = comparisonMotion.valid
    ? comparisonMotion.results
    : null;
  const flightTime = results ? results.flight_time : 0;
  const [playbackState, setPlaybackState] = useState(() => ({
    signature: settingsSignature,
    time: 0,
    playing: false,
  }));
  const playbackMatches = playbackState.signature === settingsSignature;
  const currentTime = playbackMatches
    ? Math.min(playbackState.time, flightTime)
    : 0;
  const playing = playbackMatches && playbackState.playing && Boolean(results);
  const sample = results
    ? sampleProjectileMotion(results, currentTime)
    : { time: 0, x: 0, y: 0, vx: 0, vy: 0 };
  const timeRef = useRef(0);

  const setTime = (nextTime, signature = settingsSignature, shouldPlay = false) => {
    timeRef.current = nextTime;
    setPlaybackState({ signature, time: nextTime, playing: shouldPlay });
  };

  useEffect(() => {
    if (!playing || !motion.valid || flightTime <= 0) return undefined;

    let previousTimestamp = 0;
    let animationFrame = 0;
    const advance = (timestamp) => {
      if (previousTimestamp === 0) previousTimestamp = timestamp;
      const delta = (timestamp - previousTimestamp) / 1000;
      previousTimestamp = timestamp;
      const nextTime = Math.min(timeRef.current + delta, flightTime);
      timeRef.current = nextTime;
      const stillPlaying = nextTime < flightTime;
      setPlaybackState({
        signature: settingsSignature,
        time: nextTime,
        playing: stillPlaying,
      });

      if (!stillPlaying) return;
      animationFrame = window.requestAnimationFrame(advance);
    };

    animationFrame = window.requestAnimationFrame(advance);
    return () => window.cancelAnimationFrame(animationFrame);
  }, [playing, motion.valid, flightTime, settingsSignature]);

  const updateSetting = (field, rawValue) => {
    const nextConfig = {
      ...settings,
      [field]: rawValue === "" ? Number.NaN : Number(rawValue),
    };
    const nextSignature = [
      nextConfig.initial_velocity,
      nextConfig.angle_degrees,
      nextConfig.gravity,
    ].map(String).join("|");

    setTime(0, nextSignature, false);
    if (!controlled) setLocalConfig(nextConfig);
    if (typeof onConfigChange === "function") onConfigChange(nextConfig);
  };

  const applyPreset = (presetConfig) => {
    const nextConfig = { ...presetConfig };
    const nextSignature = [
      nextConfig.initial_velocity,
      nextConfig.angle_degrees,
      nextConfig.gravity,
    ].map(String).join("|");

    setTime(0, nextSignature, false);
    if (!controlled) setLocalConfig(nextConfig);
    if (typeof onConfigChange === "function") onConfigChange(nextConfig);
  };

  const updateComparisonSetting = (field, rawValue) => {
    setComparisonConfig((current) => ({
      ...current,
      [field]: rawValue === "" ? Number.NaN : Number(rawValue),
    }));
  };

  const updateTime = (value) => {
    setTime(Number(value));
  };

  const startOrReplay = () => {
    if (!results || flightTime <= 0) return;
    const startTime = currentTime >= flightTime ? 0 : currentTime;
    setTime(startTime, settingsSignature, true);
  };
  const visibleResults = [
    results,
    comparisonEnabled ? comparisonResults : null,
  ].filter(Boolean);

  const maxX = Math.max(
    1,
    ...visibleResults.map((item) =>
      Math.max(item.horizontal_range * 1.14, item.maximum_height * 0.32, 1)
    )
  );
  const maxY = Math.max(
    1,
    ...visibleResults.map((item) =>
      Math.max(item.maximum_height * 1.18, item.horizontal_range * 0.11, 1)
    )
  );
  const scale = Math.min(PLOT_WIDTH / maxX, PLOT_HEIGHT / maxY);
  const axisX = LEFT + maxX * scale;
  const axisY = BASELINE - maxY * scale;
  const xTicks = getNiceTicks(maxX);
  const yTicks = getNiceTicks(maxY);
  const path = trajectoryPath(results, scale);
  const comparisonPath =
    comparisonEnabled && comparisonResults
      ? trajectoryPath(comparisonResults, scale)
      : null;
  const ballX = LEFT + sample.x * scale;
  const ballY = BASELINE - sample.y * scale;
  const apexX = results ? LEFT + results.horizontal_range * scale / 2 : LEFT;
  const apexY = results ? BASELINE - results.maximum_height * scale : BASELINE;
  const vectorScale = settings.initial_velocity > 0
    ? 76 / Math.max(settings.initial_velocity, 1)
    : 0;
  const velocityEndX = ballX + sample.vx * vectorScale;
  const velocityEndY = ballY - sample.vy * vectorScale;
  const canPlay = Boolean(results && flightTime > 0);
  const timeStep = flightTime > 0 ? Math.max(flightTime / 200, 0.001) : 0.001;

  const comparisonRows = [
    {
      label: "Maximum height",
      primary: results?.maximum_height,
      comparison: comparisonResults?.maximum_height,
      unit: "m",
    },
    {
      label: "Flight time",
      primary: results?.flight_time,
      comparison: comparisonResults?.flight_time,
      unit: "s",
    },
    {
      label: "Horizontal range",
      primary: results?.horizontal_range,
      comparison: comparisonResults?.horizontal_range,
      unit: "m",
    },
  ];

  return (
    <section
      className={[styles.root, className].filter(Boolean).join(" ")}
      aria-label="Interactive projectile-motion visualiser"
    >
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>INTERACTIVE EXPERIMENT</p>
          <h2 className={styles.title}>Projectile motion</h2>
          <p className={styles.subtitle}>Adjust a launch setting and follow how the arc responds.</p>
        </div>
        <span className={styles.assumption}>Ideal motion · no air resistance</span>
      </header>

      <div className={styles.presets} aria-label="Projectile experiment presets">
        <span className={styles.presetsLabel}>QUICK EXPERIMENTS</span>
        {EXPERIMENT_PRESETS.map((preset) => (
          <button
            className={styles.presetButton}
            key={preset.id}
            type="button"
            onClick={() => applyPreset(preset.config)}
            title={"Run the " + preset.label + " experiment"}
          >
            {preset.label}
          </button>
        ))}
      </div>

      <div className={styles.chartPanel}>
        <div className={styles.chartTopline}>
          <span className={styles.chartCaption}>Trajectory and velocity</span>
          <span className={styles.liveReadout}>t = {format(sample.time)} s</span>
        </div>

        <svg
          className={styles.chart}
          viewBox={"0 0 " + WIDTH + " " + HEIGHT}
          role="img"
          aria-labelledby={titleId + " " + descriptionId}
        >
          <title id={titleId}>Projectile trajectory chart</title>
          <desc id={descriptionId}>
            A calculated parabolic path with horizontal and vertical axes. The highest point is marked as the apex. Arrows show the current velocity components.
          </desc>
          <defs>
            <marker id={totalArrowId} markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
              <path d="M0,0 L8,4 L0,8 z" fill="#ffd166" />
            </marker>
            <marker id={horizontalArrowId} markerWidth="7" markerHeight="7" refX="5" refY="3.5" orient="auto">
              <path d="M0,0 L7,3.5 L0,7 z" fill="#52d8cf" />
            </marker>
            <marker id={verticalArrowId} markerWidth="7" markerHeight="7" refX="5" refY="3.5" orient="auto">
              <path d="M0,0 L7,3.5 L0,7 z" fill="#ad9cff" />
            </marker>
          </defs>

          {yTicks.map((tick) => {
            const y = BASELINE - tick * scale;
            return (
              <g key={"y-" + tick}>
                <line className={styles.gridLine} x1={LEFT} y1={y} x2={axisX} y2={y} />
                <text className={styles.tickLabel} x={LEFT - 12} y={y + 4} textAnchor="end">{tickLabel(tick)}</text>
              </g>
            );
          })}
          {xTicks.map((tick) => {
            const x = LEFT + tick * scale;
            return (
              <g key={"x-" + tick}>
                <line className={styles.gridLine} x1={x} y1={axisY} x2={x} y2={BASELINE} />
                <text className={styles.tickLabel} x={x} y={BASELINE + 24} textAnchor="middle">{tickLabel(tick)}</text>
              </g>
            );
          })}

          <line className={styles.axis} x1={LEFT} y1={BASELINE} x2={axisX} y2={BASELINE} />
          <line className={styles.axis} x1={LEFT} y1={BASELINE} x2={LEFT} y2={axisY} />
          <text className={styles.axisLabel} x={(LEFT + axisX) / 2} y={HEIGHT - 15} textAnchor="middle">
            Horizontal distance (m)
          </text>
          <text
            className={styles.axisLabel}
            x="20"
            y={(BASELINE + axisY) / 2}
            textAnchor="middle"
            transform={"rotate(-90 20 " + ((BASELINE + axisY) / 2) + ")"}
          >
            Height (m)
          </text>

          {comparisonPath && (
            <path className={styles.comparisonTrajectory} d={comparisonPath} />
          )}
          <path className={styles.trajectoryGlow} d={path} />
          <path className={styles.trajectory} d={path} />

          {results && results.flight_time > 0 && results.maximum_height > 0 && (
            <g>
              <line className={styles.apexGuide} x1={LEFT} y1={apexY} x2={apexX} y2={apexY} />
              <path
                className={styles.apexDiamond}
                d={
                  "M " + apexX + " " + (apexY - 7) +
                  " L " + (apexX + 7) + " " + apexY +
                  " L " + apexX + " " + (apexY + 7) +
                  " L " + (apexX - 7) + " " + apexY + " Z"
                }
              />
              <text className={styles.apexLabel} x={apexX + 12} y={apexY - 11}>
                Apex · {format(results.maximum_height)} m
              </text>
            </g>
          )}

          {results && settings.initial_velocity > 0 && (
            <g>
              <line
                className={styles.velocityHorizontal}
                x1={ballX} y1={ballY} x2={velocityEndX} y2={ballY}
                markerEnd={"url(#" + horizontalArrowId + ")"}
              />
              <line
                className={styles.velocityVertical}
                x1={ballX} y1={ballY} x2={ballX} y2={velocityEndY}
                markerEnd={"url(#" + verticalArrowId + ")"}
              />
              <line
                className={styles.velocityTotal}
                x1={ballX} y1={ballY} x2={velocityEndX} y2={velocityEndY}
                markerEnd={"url(#" + totalArrowId + ")"}
              />
            </g>
          )}

          {results && (
            <g>
              <circle className={styles.ballHalo} cx={ballX} cy={ballY} r="11" />
              <circle className={styles.ball} cx={ballX} cy={ballY} r="6.5" />
            </g>
          )}
        </svg>

        {!motion.valid && <div className={styles.error} role="alert">{motion.error}</div>}

        <div className={styles.legend} aria-hidden="true">
          <span><i className={styles.legendPath} />Trajectory</span>
          <span><i className={styles.legendBall} />Projectile</span>
          <span><i className={styles.legendVector} />Velocity vectors (scaled)</span>
          {comparisonEnabled && (
            <span><i className={styles.legendComparison} />Comparison launch</span>
          )}
        </div>

        <div className={styles.playback}>
          <button
            className={styles.playButton}
            type="button"
            disabled={!canPlay}
            onClick={() => (playing ? setTime(currentTime) : startOrReplay())}
          >
            {playing ? "Pause" : currentTime >= flightTime && flightTime > 0 ? "Replay" : "Play"}
          </button>
          <label className={styles.scrubber}>
            <span className={styles.srOnly}>Simulation time</span>
            <input
              type="range"
              min="0"
              max={flightTime}
              step={timeStep}
              value={Math.min(currentTime, flightTime)}
              disabled={!canPlay}
              onChange={(event) => updateTime(event.target.value)}
            />
          </label>
          <span className={styles.timeValue}>{format(sample.time)} / {format(flightTime)} s</span>
        </div>
      </div>

      <div className={styles.lowerGrid}>
        <div className={styles.panel}>
          <div className={styles.panelHeading}>
            <h3>Launch settings</h3><span>Adjust to experiment</span>
          </div>
          <div className={styles.controlGrid}>
            <label className={styles.control} htmlFor={"velocity-" + uid}>
              <span>Initial velocity</span>
              <span className={styles.inputWrap}>
                <input
                  id={"velocity-" + uid}
                  type="number"
                  min="0"
                  max="200"
                  step="0.1"
                  value={Number.isFinite(settings.initial_velocity) ? settings.initial_velocity : ""}
                  onChange={(event) => updateSetting("initial_velocity", event.target.value)}
                />
                <span>m/s</span>
              </span>
            </label>
            <label className={styles.control} htmlFor={"angle-" + uid}>
              <span>Launch angle</span>
              <span className={styles.inputWrap}>
                <input
                  id={"angle-" + uid}
                  type="number"
                  min="0"
                  max="90"
                  step="1"
                  value={Number.isFinite(settings.angle_degrees) ? settings.angle_degrees : ""}
                  onChange={(event) => updateSetting("angle_degrees", event.target.value)}
                />
                <span>deg</span>
              </span>
            </label>
            <label className={styles.control} htmlFor={"gravity-" + uid}>
              <span>Gravity</span>
              <span className={styles.inputWrap}>
                <input
                  id={"gravity-" + uid}
                  type="number"
                  min="0"
                  max="30"
                  step="0.01"
                  value={Number.isFinite(settings.gravity) ? settings.gravity : ""}
                  onChange={(event) => updateSetting("gravity", event.target.value)}
                />
                <span>m/s²</span>
              </span>
            </label>
          </div>
        </div>

        <div className={styles.panel}>
          <div className={styles.panelHeading}>
            <h3>Predicted outcomes</h3><span>Ideal model</span>
          </div>
          <div className={styles.metricsGrid}>
            <Metric label="Maximum height" value={results ? format(results.maximum_height) : "—"} unit="m" accent="teal" />
            <Metric label="Flight time" value={results ? format(results.flight_time) : "—"} unit="s" accent="purple" />
            <Metric label="Horizontal range" value={results ? format(results.horizontal_range) : "—"} unit="m" accent="gold" />
          </div>
          <div className={styles.velocityReadout}>
            <span>Velocity at current time</span>
            <strong>
              vx {results ? format(sample.vx) : "—"} m/s
              <i>·</i>
              vy {results ? format(sample.vy) : "—"} m/s
            </strong>
          </div>
        </div>
      </div>

      <section
        className={styles.comparisonPanel}
        aria-labelledby={"comparison-heading-" + uid}
      >
        <div className={styles.comparisonHeader}>
          <div>
            <h3 id={"comparison-heading-" + uid}>Compare experiments</h3>
            <p>See how changing launch conditions changes the outcome.</p>
          </div>
          <label className={styles.comparisonToggle}>
            <input
              type="checkbox"
              checked={comparisonEnabled}
              onChange={(event) => setComparisonEnabled(event.target.checked)}
            />
            Show comparison
          </label>
        </div>

        {comparisonEnabled && (
          <>
            <div className={styles.comparisonControls}>
              <label className={styles.comparisonControl}>
                <span>Comparison speed</span>
                <span className={styles.inputWrap}>
                  <input
                    type="number"
                    min="0"
                    max="200"
                    step="0.1"
                    value={Number.isFinite(comparisonConfig.initial_velocity) ? comparisonConfig.initial_velocity : ""}
                    onChange={(event) => updateComparisonSetting("initial_velocity", event.target.value)}
                  />
                  <span>m/s</span>
                </span>
              </label>

              <label className={styles.comparisonControl}>
                <span>Comparison angle</span>
                <span className={styles.inputWrap}>
                  <input
                    type="number"
                    min="0"
                    max="90"
                    step="1"
                    value={Number.isFinite(comparisonConfig.angle_degrees) ? comparisonConfig.angle_degrees : ""}
                    onChange={(event) => updateComparisonSetting("angle_degrees", event.target.value)}
                  />
                  <span>deg</span>
                </span>
              </label>

              <label className={styles.comparisonControl}>
                <span>Comparison gravity</span>
                <span className={styles.inputWrap}>
                  <input
                    type="number"
                    min="0"
                    max="30"
                    step="0.01"
                    value={Number.isFinite(comparisonConfig.gravity) ? comparisonConfig.gravity : ""}
                    onChange={(event) => updateComparisonSetting("gravity", event.target.value)}
                  />
                  <span>m/s?</span>
                </span>
              </label>
            </div>

            {!comparisonMotion.valid && (
              <div className={styles.error} role="alert">
                {comparisonMotion.error}
              </div>
            )}

            <div className={styles.comparisonTableWrap}>
              <table className={styles.comparisonTable}>
                <thead>
                  <tr>
                    <th scope="col">Metric</th>
                    <th scope="col">Current launch</th>
                    <th scope="col">Comparison</th>
                    <th scope="col">Difference</th>
                  </tr>
                </thead>
                <tbody>
                  {comparisonRows.map((row) => {
                    const valid = Number.isFinite(row.primary)
                      && Number.isFinite(row.comparison);
                    const difference = valid
                      ? row.comparison - row.primary
                      : null;

                    return (
                      <tr key={row.label}>
                        <th scope="row">{row.label}</th>
                        <td>{valid ? format(row.primary) + " " + row.unit : "N/A"}</td>
                        <td>{valid ? format(row.comparison) + " " + row.unit : "N/A"}</td>
                        <td>
                          {valid
                            ? (difference > 0 ? "+" : "") + difference.toFixed(2) + " " + row.unit
                            : "N/A"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <p className={styles.comparisonNote}>
              Both launches use the same ideal projectile model.
              Difference = comparison launch minus current launch.
            </p>
          </>
        )}
      </section>

      <p className={styles.footnote}>
        Assumes constant gravity, no air resistance, and equal launch and landing heights.
      </p>
    </section>
  );
}
