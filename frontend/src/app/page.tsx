"use client";

import { useEffect, useState } from "react";
import ProjectileMotionVisualizer from "../../components/projectile-motion/ProjectileMotionVisualizer";

const API = process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000";

type Lesson = {
  lesson_id: string;
  title: string;
  topic: string;
  student_level: string;
  concept: string;
  explanation: { heading: string; body: string }[];
  formulas: { name: string; expression: string }[];
  visualizer: {
    type: string;
    initial_velocity: number;
    angle_degrees: number;
    gravity: number;
  };
  prediction: {
    question: string;
    options: string[];
    correct_answer: number;
    explanation: string;
  };
  quiz: {
    question: string;
    options: string[];
    correct_answer: number;
    explanation: string;
  }[];
  generation_mode: string;
  ai_used: boolean;
  ai_note?: string;
};

type PhysicsResult = {
  flight_time: number;
  time_to_apex: number;
  maximum_height: number;
  horizontal_range: number;
  horizontal_velocity: number;
  initial_vertical_velocity: number;
};

const journey = [
  { number: "01", title: "ASK", description: "Get curious", icon: "?" },
  { number: "02", title: "LEARN", description: "Understand concepts", icon: "?" },
  { number: "03", title: "EXPERIMENT", description: "Explore the science", icon: "?" },
  { number: "04", title: "PREDICT", description: "Think ahead", icon: "?" },
  { number: "05", title: "CHALLENGE", description: "Test your knowledge", icon: "?" },
  { number: "06", title: "MASTER", description: "Own the concept", icon: "?" },
];

function CardIcon({ children }: { children: React.ReactNode }) {
  return <span className="card-icon">{children}</span>;
}

export default function Home() {
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState("");
  const [xp, setXp] = useState(0);
  const [completed, setCompleted] = useState<string[]>([]);
  const [predictionChoice, setPredictionChoice] = useState<number | null>(null);
  const [predictionRevealed, setPredictionRevealed] = useState(false);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [revealedAnswers, setRevealedAnswers] = useState<number[]>([]);
  const [velocity, setVelocity] = useState(20);
  const [angle, setAngle] = useState(45);
  const [gravity, setGravity] = useState(9.81);
  const [physics, setPhysics] = useState<PhysicsResult | null>(null);
  const [physicsLoading, setPhysicsLoading] = useState(false);
  const [physicsError, setPhysicsError] = useState("");

  useEffect(() => {
    const storageTimer = window.setTimeout(() => {
      try {
        setXp(Number(localStorage.getItem("cc2-xp") || 0));
        setCompleted(JSON.parse(localStorage.getItem("cc2-completed") || "[]"));
      } catch {
        setXp(0);
        setCompleted([]);
      }
    }, 0);

    void loadLesson();

    return () => window.clearTimeout(storageTimer);
  }, []);

  async function loadLesson() {
    setLoading(true);
    setApiError("");

    try {
      const response = await fetch(`${API}/api/lesson`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: "Projectile Motion",
          student_level: "beginner",
          use_ai: true,
        }),
      });

      if (!response.ok) {
        const detail = await response.text();
        throw new Error(detail || `Server returned ${response.status}`);
      }

      const data: Lesson = await response.json();
      setLesson(data);
    } catch (error) {
      setApiError(
        error instanceof Error
          ? error.message
          : "Unable to connect to the learning API."
      );
    } finally {
      setLoading(false);
    }
  }

  function awardXP(key: string, amount: number) {
    if (completed.includes(key)) return;

    const updated = [...completed, key];
    const nextXP = xp + amount;

    setCompleted(updated);
    setXp(nextXP);

    localStorage.setItem("cc2-completed", JSON.stringify(updated));
    localStorage.setItem("cc2-xp", String(nextXP));
  }

  async function runExperiment() {
    setPhysicsLoading(true);
    setPhysicsError("");
    setPhysics(null);

    try {
      const response = await fetch(`${API}/api/physics/projectile`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          initial_velocity: velocity,
          angle_degrees: angle,
          gravity,
        }),
      });

      if (!response.ok) throw new Error("Physics calculation failed.");

      const data = await response.json();
      setPhysics(data.results);
    } catch (error) {
      setPhysicsError(
        error instanceof Error ? error.message : "Unable to run experiment."
      );
    } finally {
      setPhysicsLoading(false);
    }
  }

  const level = Math.floor(xp / 100) + 1;
  const levelProgress = xp % 100;
  const completedCount = completed.length;

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">C<span>.</span></div>
          <div>
            <div className="brand-name">CAUSAL COMICS</div>
            <div className="brand-sub">LEARNING UNIVERSE</div>
          </div>
        </div>

        <div className="sidebar-label">WORKSPACE</div>
        <nav className="side-nav">
          <a className="nav-item active" href="#dashboard"><span>?</span> Dashboard</a>
          <a className="nav-item" href="#lesson"><span>?</span> My lessons</a>
          <a className="nav-item" href="#experiment"><span>?</span> Experiments</a>
          <a className="nav-item" href="#challenge"><span>?</span> Challenges</a>
        </nav>

        <div className="sidebar-label second-label">YOUR PROGRESS</div>
        <div className="level-card">
          <div className="level-top">
            <span className="level-symbol">?</span>
            <span>LEVEL {level}</span>
          </div>
          <div className="level-title">Curious Explorer</div>
          <div className="level-xp">{xp} / {level * 100} XP</div>
          <div className="progress-track"><div style={{ width: `${levelProgress}%` }} /></div>
          <div className="level-foot">{100 - levelProgress} XP to next level</div>
        </div>

        <div className="sidebar-bottom">
          <div className="online-dot" />
          <span>Learning mode active</span>
        </div>
      </aside>

      <section className="main-area" id="dashboard">
        <header className="topbar">
          <div className="breadcrumb">Workspace <span>/</span> Dashboard</div>
          <div className="topbar-right">
            <div className="streak-pill">? Keep exploring</div>
            <div className="avatar">A</div>
          </div>
        </header>

        <div className="page-content">
          <section className="welcome-row">
            <div>
              <div className="eyebrow"><span /> YOUR LEARNING SPACE</div>
              <h1>Make curiosity <span>count.</span></h1>
              <p className="welcome-copy">
                Learn the science. Experiment with ideas. Discover what you can do.
              </p>
            </div>
            <div className="date-chip">? &nbsp; YOUR JOURNEY STARTS HERE</div>
          </section>

          <section className="stats-grid">
            <div className="stat-card">
              <div className="stat-heading"><CardIcon>?</CardIcon><span>TOTAL EXPERIENCE</span></div>
              <div className="stat-value">{xp}<small> XP</small></div>
              <div className="stat-caption">Earn XP as you learn and explore</div>
            </div>
            <div className="stat-card">
              <div className="stat-heading"><CardIcon>?</CardIcon><span>CURRENT LEVEL</span></div>
              <div className="stat-value">{level}<small> / 10</small></div>
              <div className="stat-caption">Curious Explorer</div>
            </div>
            <div className="stat-card">
              <div className="stat-heading"><CardIcon>?</CardIcon><span>COMPLETED TASKS</span></div>
              <div className="stat-value">{completedCount}<small> tasks</small></div>
              <div className="stat-caption">Your completed learning activities</div>
            </div>
          </section>

          <section className="journey-section">
            <div className="section-heading">
              <div>
                <div className="eyebrow">THE LEARNING LOOP</div>
                <h2>Your journey</h2>
              </div>
              <span className="section-note">SIX STEPS TO MASTERY</span>
            </div>
            <div className="journey-grid">
              {journey.map((step, index) => (
                <a
                  href={index === 2 ? "#experiment" : index === 4 ? "#challenge" : "#lesson"}
                  className={`journey-step ${index === 0 ? "journey-current" : ""}`}
                  key={step.number}
                >
                  <div className="journey-number">{step.number}</div>
                  <div className="journey-icon">{step.icon}</div>
                  <div className="journey-title">{step.title}</div>
                  <div className="journey-description">{step.description}</div>
                  {index < journey.length - 1 && <div className="journey-connector" />}
                </a>
              ))}
            </div>
          </section>

          <section className="lesson-section" id="lesson">
            <div className="section-heading">
              <div>
                <div className="eyebrow">PICK UP SOMETHING NEW</div>
                <h2>Continue learning</h2>
              </div>
              <span className="live-badge"><span /> LIVE LESSON API</span>
            </div>

            {loading && (
              <div className="message-card">
                <div className="loader" />
                <div><strong>Preparing your lesson</strong><p>Connecting to the learning engine...</p></div>
              </div>
            )}

            {apiError && !loading && (
              <div className="error-card">
                <div className="error-symbol">!</div>
                <div className="error-content">
                  <strong>Learning engine unavailable</strong>
                  <p>{apiError}</p>
                  <p className="hint">Start the FastAPI backend and try again.</p>
                  <button className="retry-button" onClick={() => void loadLesson()}>? &nbsp; Retry connection</button>
                </div>
              </div>
            )}

            {lesson && !loading && (
              <div className="lesson-card">
                <div className="lesson-main">
                  <div className="lesson-tags"><span>PHYSICS</span><span>BEGINNER</span><span>~10 MIN</span></div>
                  <h3>{lesson.title}</h3>
                  <p>{lesson.concept}</p>
                  <div className="lesson-meta">
                    <span>? {lesson.explanation.length} learning sections</span>
                    <span>? {lesson.formulas.length} key formulas</span>
                  </div>
                  <a href="#lesson-content" className="primary-button">Explore lesson <span>?</span></a>
                </div>
                <div className="lesson-art">
                  <div className="orbit orbit-one" />
                  <div className="orbit orbit-two" />
                  <div className="planet">?</div>
                  <div className="art-caption">PHYSICS / 001</div>
                </div>
                <div className="lesson-source">
                  <span className="source-dot" />
                  {lesson.ai_used ? `AI GENERATED · ${lesson.generation_mode}` : "BUILT-IN LESSON · FALLBACK MODE"}
                </div>
              </div>
            )}
          </section>

          {lesson && !loading && (
            <>
              <section className="content-section" id="lesson-content">
                <div className="section-heading">
                  <div><div className="eyebrow">UNDERSTAND THE CONCEPT</div><h2>Inside the lesson</h2></div>
                </div>
                <div className="explanation-grid">
                  {lesson.explanation.map((item, index) => (
                    <article className="explanation-card" key={index}>
                      <div className="explanation-index">0{index + 1}</div>
                      <h3>{item.heading}</h3>
                      <p>{item.body}</p>
                    </article>
                  ))}
                </div>
                <div className="formula-panel">
                  <div className="formula-heading"><span>?</span><div><strong>Formula collection</strong><p>The mathematics behind the motion</p></div></div>
                  <div className="formula-grid">
                    {lesson.formulas.map((formula, index) => (
                      <div className="formula-item" key={index}>
                        <span>{formula.name}</span><strong>{formula.expression}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              <section className="experiment-section" id="experiment">
                <div className="section-heading">
                  <div><div className="eyebrow">LEARNING BY DOING</div><h2>Experiment with motion</h2></div>
                  <span className="live-badge"><span /> REAL PHYSICS API</span>
                </div>
                <div className="experiment-card">
                  <div className="experiment-controls">
                    <div className="experiment-intro">
                      <div className="experiment-icon">?</div>
                      <h3>Projectile motion lab</h3>
                      <p>Change the launch conditions and calculate how the projectile moves.</p>
                    </div>
                    <label className="slider-label">
                      <span>Initial velocity <strong>{velocity} m/s</strong></span>
                      <input type="range" min="0" max="200" value={velocity} onChange={e => setVelocity(Number(e.target.value))} />
                      <span className="range-ends"><small>0 m/s</small><small>200 m/s</small></span>
                    </label>
                    <label className="slider-label">
                      <span>Launch angle <strong>{angle}°</strong></span>
                      <input type="range" min="0" max="90" value={angle} onChange={e => setAngle(Number(e.target.value))} />
                      <span className="range-ends"><small>0°</small><small>90°</small></span>
                    </label>
                    <button className="primary-button experiment-button" onClick={() => void runExperiment()} disabled={physicsLoading}>
                      {physicsLoading ? "Calculating..." : "Run experiment  ?"}
                    </button>
                    {physicsError && <p className="physics-error">{physicsError}</p>}
                  </div>
                  <div className="experiment-results">
                    <div className="results-label">CALCULATION RESULTS</div>
                    {physics ? (
                      <div className="result-grid">
                        <div><span>Flight time</span><strong>{physics.flight_time} s</strong></div>
                        <div><span>Maximum height</span><strong>{physics.maximum_height} m</strong></div>
                        <div><span>Horizontal range</span><strong>{physics.horizontal_range} m</strong></div>
                        <div><span>Time to apex</span><strong>{physics.time_to_apex} s</strong></div>
                        <div><span>Horizontal velocity</span><strong>{physics.horizontal_velocity} m/s</strong></div>
                        <div><span>Initial vertical velocity</span><strong>{physics.initial_vertical_velocity} m/s</strong></div>
                      </div>
                    ) : (
                      <div className="empty-results">
                        <div className="empty-orbit">?</div>
                        <strong>Your experiment awaits</strong>
                        <p>Adjust the values and run the calculation to see real results from the physics engine.</p>
                      </div>
                    )}
                    <div className="assumption-note">MODEL: IDEAL PROJECTILE · AIR RESISTANCE IGNORED · g = {gravity} m/s²</div>
                  </div>
                </div>
                <ProjectileMotionVisualizer
                  config={{
                    initial_velocity: velocity,
                    angle_degrees: angle,
                    gravity,
                  }}
                  onConfigChange={(nextConfig: {
                    initial_velocity: number;
                    angle_degrees: number;
                    gravity: number;
                  }) => {
                    setVelocity(nextConfig.initial_velocity);
                    setAngle(nextConfig.angle_degrees);
                    setGravity(nextConfig.gravity);
                  }}
                />
              </section>

              <section className="challenge-section" id="challenge">
                <div className="section-heading">
                  <div><div className="eyebrow">THINK BEFORE YOU REVEAL</div><h2>Prediction challenge</h2></div>
                  <span className="reward-label">? +30 XP</span>
                </div>
                <div className="question-card">
                  <div className="question-top"><span>01 / PREDICT</span><span>TEST YOUR INTUITION</span></div>
                  <h3>{lesson.prediction.question}</h3>
                  <div className="option-list">
                    {lesson.prediction.options.map((option, index) => (
                      <button
                        key={index}
                        disabled={predictionRevealed}
                        className={`answer-option ${predictionChoice === index ? "selected" : ""} ${predictionRevealed && index === lesson.prediction.correct_answer ? "correct" : ""} ${predictionRevealed && predictionChoice === index && index !== lesson.prediction.correct_answer ? "incorrect" : ""}`}
                        onClick={() => setPredictionChoice(index)}
                      >
                        <span className="option-letter">{String.fromCharCode(65 + index)}</span>
                        {option}
                        {predictionRevealed && index === lesson.prediction.correct_answer && <span className="answer-check">?</span>}
                      </button>
                    ))}
                  </div>
                  {!predictionRevealed ? (
                    <button className="primary-button" disabled={predictionChoice === null} onClick={() => {
                      setPredictionRevealed(true);
                      if (predictionChoice === lesson.prediction.correct_answer) awardXP("prediction-" + lesson.lesson_id, 30);
                    }}>Reveal answer <span>?</span></button>
                  ) : (
                    <div className="answer-explanation">
                      <strong>{predictionChoice === lesson.prediction.correct_answer ? "Correct! +30 XP" : "Not quite. Keep learning!"}</strong>
                      <p>{lesson.prediction.explanation}</p>
                    </div>
                  )}
                </div>
              </section>

              <section className="quiz-section">
                <div className="section-heading">
                  <div><div className="eyebrow">CHECK YOUR UNDERSTANDING</div><h2>Knowledge check</h2></div>
                  <span className="reward-label">? +20 XP EACH</span>
                </div>
                <div className="quiz-grid">
                  {lesson.quiz.map((question, index) => {
                    const isRevealed = revealedAnswers.includes(index);
                    const choice = answers[index];
                    const isCorrect = choice === question.correct_answer;
                    return (
                      <article className="quiz-card" key={index}>
                        <div className="quiz-number">QUESTION 0{index + 1}</div>
                        <h3>{question.question}</h3>
                        <div className="quiz-options">
                          {question.options.map((option, optionIndex) => (
                            <button
                              key={optionIndex}
                              disabled={isRevealed}
                              className={`quiz-option ${choice === optionIndex ? "selected" : ""} ${isRevealed && optionIndex === question.correct_answer ? "correct" : ""} ${isRevealed && choice === optionIndex && !isCorrect ? "incorrect" : ""}`}
                              onClick={() => setAnswers(previous => ({ ...previous, [index]: optionIndex }))}
                            >
                              <span>{String.fromCharCode(65 + optionIndex)}</span>{option}
                            </button>
                          ))}
                        </div>
                        {!isRevealed ? (
                          <button className="quiz-submit" disabled={choice === undefined} onClick={() => {
                            setRevealedAnswers(previous => [...previous, index]);
                            if (isCorrect) awardXP("quiz-" + lesson.lesson_id + "-" + index, 20);
                          }}>Check answer ?</button>
                        ) : (
                          <div className="quiz-feedback">
                            <strong>{isCorrect ? "Correct! +20 XP" : "Answer revealed"}</strong>
                            <p>{question.explanation}</p>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              </section>
            </>
          )}

          <footer className="footer">
            <div className="brand-name">CAUSAL COMICS<span> 2</span></div>
            <span>LEARN IT. EXPERIMENT WITH IT. MASTER IT.</span>
          </footer>
        </div>
      </section>
    </main>
  );
}
