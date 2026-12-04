# Projectile motion visualiser and scene

This folder contains a reusable React/SVG projectile experiment. The trajectory, comic-style scene, and numerical results share the same local deterministic physics calculation. Parameter changes update the simulation immediately.

## Component interface

Import `ProjectileMotionVisualizer` from `ProjectileMotionVisualizer.jsx`. Its `config` object follows the backend request fields:

```jsx
const [config, setConfig] = useState({
  initial_velocity: 20,
  angle_degrees: 45,
  gravity: 9.81,
});

<ProjectileMotionVisualizer
  config={config}
  onConfigChange={setConfig}
/>
```

Pass `config` and `onConfigChange` together when the parent controls values. The callback receives the next config object. Pass `config` alone to seed the component while it owns later edits. With neither prop, it starts at 20 m/s, 45 degrees, and 9.81 m/s².

The backend `POST /api/physics/projectile` request uses the same three fields. Its response is wrapped as `model`, `assumptions`, and `results`. The visualiser recalculates locally and does not make an API request. The endpoint does not require a `type` field; a lesson-level discriminator can stay in the caller while the physics fields are passed here.

## Included pieces

- `ProjectileMotionVisualizer.jsx`: SVG chart, apex marker, velocity vectors, play/scrub controls, parameter inputs, numerical outputs, and orchestration.
- `ProjectileMotionScene.jsx`: reusable animated scene. It accepts the validated `config`, calculated `results`, and current `sample`; it does not invent or advance physics state itself.
- `projectileMotion.mjs`: deterministic calculations, validation, position sampling, and tick generation.
- CSS Modules: responsive styles scoped to the chart, scene, and controls.
- `projectileMotion.test.mjs`: Node built-in tests for the reference case and edge conditions.

The learning dashboard controls the visualiser from the same velocity, angle, and gravity values used by its API experiment action. The separate API result panel remains available for backend comparison.

From the repository root, run:

    node --test frontend/components/projectile-motion/projectileMotion.test.mjs

The component assumes constant gravity, no air resistance, and equal launch and landing heights.
