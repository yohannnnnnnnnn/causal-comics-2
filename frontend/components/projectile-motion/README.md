# Projectile motion visualiser

This folder contains an isolated React/SVG experiment. Calculations run locally from the ideal projectile equations so parameter changes update the path and results immediately.

## Component interface

Import ProjectileMotionVisualizer from ProjectileMotionVisualizer.jsx. Its config object follows the backend request fields:

    {
      initial_velocity: 20,
      angle_degrees: 45,
      gravity: 9.81
    }

Pass config and onConfigChange together when the parent controls values. The callback receives the next config object. Pass config alone to use it as the initial value while the visualiser owns later edits. With neither prop, the component starts at 20 m/s, 45 degrees, and 9.81 m/s².

The backend POST /api/physics/projectile request uses the same three fields. Its response is wrapped as model, assumptions, and results. This component recalculates locally and does not make an API request. The current endpoint does not require a type field; a lesson-level discriminator can stay in the caller while the physics fields are passed here.

## Included pieces

- ProjectileMotionVisualizer.jsx: SVG chart, apex marker, velocity vectors, play/scrub controls, parameter inputs, and numerical outputs.
- projectileMotion.mjs: deterministic calculations, validation, position sampling, and tick generation.
- ProjectileMotionVisualizer.module.css: responsive styles scoped to this component.
- projectileMotion.test.mjs: Node built-in tests for the reference case and edge conditions.

From the repository root, run:

    node --test frontend/components/projectile-motion/projectileMotion.test.mjs

The component assumes constant gravity, no air resistance, and equal launch and landing heights.
