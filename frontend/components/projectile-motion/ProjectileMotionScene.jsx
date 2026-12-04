"use client";

import { useId } from "react";
import { sampleProjectileMotion } from "./projectileMotion.mjs";
import styles from "./ProjectileMotionScene.module.css";

const WIDTH = 900;
const HEIGHT = 330;
const LAUNCH_X = 158;
const BASELINE = 265;
const PLOT_WIDTH = 710;
const PLOT_HEIGHT = 196;

function format(value) {
  return Number.isFinite(value) ? value.toFixed(1) : "0.0";
}

function makeTrajectory(results, scale) {
  if (!results || results.flight_time <= 0) return "";
  return Array.from({ length: 57 }, (_, index) => {
    const point = sampleProjectileMotion(results, results.flight_time * index / 56);
    const x = LAUNCH_X + point.x * scale;
    const y = BASELINE - point.y * scale;
    return `${index === 0 ? "M" : "L"} ${x.toFixed(2)} ${y.toFixed(2)}`;
  }).join(" ");
}

/**
 * A reusable comic-style projectile stage. All moving coordinates come from
 * the same deterministic projectile result and time sample as the chart.
 */
export default function ProjectileMotionScene({ config, results, sample }) {
  const uid = useId().replace(/:/g, "");
  const scale = results
    ? Math.min(
        PLOT_WIDTH / Math.max(results.horizontal_range, 1),
        PLOT_HEIGHT / Math.max(results.maximum_height, results.horizontal_range * 0.12, 1),
      )
    : 1;
  const path = makeTrajectory(results, scale);
  const ballX = LAUNCH_X + sample.x * scale;
  const ballY = BASELINE - sample.y * scale;
  const apexX = LAUNCH_X + (results?.horizontal_range ?? 0) * scale / 2;
  const apexY = BASELINE - (results?.maximum_height ?? 0) * scale;
  const angle = ((config?.angle_degrees ?? 0) * Math.PI) / 180;
  const aimX = 101 + 48 * Math.cos(angle);
  const aimY = BASELINE - 64 - 48 * Math.sin(angle);

  return (
    <section className={styles.root} aria-label="Animated projectile scene">
      <div className={styles.heading}>
        <div>
          <p className={styles.kicker}>MOTION SCENE</p>
          <h3>Watch the cause and effect</h3>
        </div>
        <span className={styles.time}>t = {format(sample.time)} s</span>
      </div>
      <svg
        className={styles.stage}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-labelledby={`scene-title-${uid} scene-desc-${uid}`}
      >
        <title id={`scene-title-${uid}`}>Animated projectile motion scene</title>
        <desc id={`scene-desc-${uid}`}>
          The launcher points at {config?.angle_degrees ?? 0} degrees. The ball follows the calculated path under gravity.
        </desc>
        <defs>
          <linearGradient id={`sky-${uid}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#1c2a35" />
            <stop offset="1" stopColor="#25352f" />
          </linearGradient>
          <filter id={`glow-${uid}`} x="-100%" y="-100%" width="300%" height="300%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>

        <rect x="0" y="0" width={WIDTH} height={HEIGHT} rx="18" fill={`url(#sky-${uid})`} />
        <circle cx="790" cy="58" r="22" fill="#c7f36b" opacity=".82" />
        <path className={styles.cloud} d="M540 82c4-14 27-17 35-4 9-13 29-7 30 8h-65z" />
        <path className={styles.cloud} d="M700 130c3-10 19-12 25-3 7-9 21-5 22 6h-47z" />

        {Array.from({ length: 8 }, (_, index) => {
          const x = LAUNCH_X + index * (PLOT_WIDTH / 7);
          return <line key={index} className={styles.grid} x1={x} y1="38" x2={x} y2={BASELINE} />;
        })}
        <line className={styles.ground} x1="28" y1={BASELINE} x2="872" y2={BASELINE} />
        <path className={styles.hill} d={`M28 ${BASELINE} Q80 ${BASELINE - 28} 128 ${BASELINE}Z`} />

        {/* A simple observer points along the configured launch direction. */}
        <circle className={styles.characterHead} cx="72" cy={BASELINE - 91} r="14" />
        <path className={styles.characterBody} d={`M72 ${BASELINE - 76} L74 ${BASELINE - 33}`} />
        <path className={styles.characterLimb} d={`M73 ${BASELINE - 61} L101 ${BASELINE - 64} L${aimX.toFixed(1)} ${aimY.toFixed(1)}`} />
        <path className={styles.characterLimb} d={`M73 ${BASELINE - 60} L55 ${BASELINE - 41}`} />
        <path className={styles.characterLimb} d={`M74 ${BASELINE - 33} L60 ${BASELINE - 4} M74 ${BASELINE - 33} L91 ${BASELINE - 4}`} />
        <circle className={styles.characterEye} cx="77" cy={BASELINE - 94} r="1.6" />
        <text className={styles.characterLabel} x="72" y={BASELINE - 117} textAnchor="middle">YOU</text>

        <line className={styles.aimLine} x1={LAUNCH_X} y1={BASELINE} x2={LAUNCH_X + 60 * Math.cos(angle)} y2={BASELINE - 60 * Math.sin(angle)} />
        {path && <path className={styles.trail} d={path} />}

        {results && results.maximum_height > 0 && (
          <g>
            <line className={styles.apexGuide} x1={LAUNCH_X} y1={apexY} x2={apexX} y2={apexY} />
            <circle className={styles.apex} cx={apexX} cy={apexY} r="5" />
            <text className={styles.apexLabel} x={apexX + 11} y={apexY - 9}>APEX</text>
          </g>
        )}
        {results && (
          <g filter={`url(#glow-${uid})`}>
            <circle className={styles.ballHalo} cx={ballX} cy={ballY} r="12" />
            <circle className={styles.ball} cx={ballX} cy={ballY} r="7" />
          </g>
        )}
        <text className={styles.axisLabel} x="480" y="311" textAnchor="middle">Horizontal distance · {format(results?.horizontal_range ?? 0)} m</text>
        <text className={styles.angleLabel} x="24" y="27">LAUNCH ANGLE · {format(config?.angle_degrees ?? 0)}°</text>
      </svg>
      <p className={styles.caption}>
        Speed and gravity set the path; the moving ball follows the calculated position at each moment.
      </p>
    </section>
  );
}
