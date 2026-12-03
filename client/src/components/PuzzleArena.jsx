import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Heart, Timer, Zap } from 'lucide-react';
import {
  EVENT_TYPES,
  GAME_MODES,
  REACTION_STATES,
  getComboMultiplier,
  getReactionState
} from '@shiva-banana/shared';
import { api } from '../services/api.js';
import { eventBus } from '../events/CustomEventBus.js';
import MatchIntro from './MatchIntro.jsx';
import Numpad from './Numpad.jsx';
import ShivaReactionAvatar from './ShivaReactionAvatar.jsx';
import FloatingPoints from './FloatingPoints.jsx';
import GameOverModal from './GameOverModal.jsx';

export default function PuzzleArena({ mode = 'SPEED_RUSH', user, onExit, onNeedAuth }) {
  const modeConfig = GAME_MODES[mode] || GAME_MODES.SPEED_RUSH;

  const [phase, setPhase] = useState('countdown'); // countdown | playing | gameover
  const [puzzle, setPuzzle] = useState(null);
  const [loadingPuzzle, setLoadingPuzzle] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [activeDigit, setActiveDigit] = useState(null);

  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [solvedCount, setSolvedCount] = useState(0);
  const [attemptedCount, setAttemptedCount] = useState(0);
  const [lives, setLives] = useState(modeConfig.maxLives ?? null);
  const [secondsLeft, setSecondsLeft] = useState(modeConfig.durationSeconds ?? null);
  const [reaction, setReaction] = useState(REACTION_STATES.CALM);
  const [floatingPopups, setFloatingPopups] = useState([]);
  const [feedbackBanner, setFeedbackBanner] = useState(null);
  const [gameOverSummary, setGameOverSummary] = useState(null);

  const puzzleStartRef = useRef(performance.now());
  const matchStartRef = useRef(performance.now());
  const scoreRef = useRef(0);
  const streakRef = useRef(0);
  const bestStreakRef = useRef(0);
  const solvedRef = useRef(0);
  const attemptedRef = useRef(0);

  const finishGame = useCallback(
    (reason) => {
      setPhase((current) => {
        if (current === 'gameover') return current;
        const durationMs = Math.round(performance.now() - matchStartRef.current);
        const summary = {
          mode,
          score: scoreRef.current,
          solvedCount: solvedRef.current,
          attemptedCount: attemptedRef.current,
          bestStreak: bestStreakRef.current,
          durationMs,
          reason
        };
        setGameOverSummary(summary);
        eventBus.emit(EVENT_TYPES.GAME_ENDED, summary);
        return 'gameover';
      });
    },
    [mode]
  );

  const loadNextPuzzle = useCallback(async () => {
    setLoadingPuzzle(true);
    try {
      const next = await api.getNextPuzzle(mode);
      setPuzzle(next);
      puzzleStartRef.current = performance.now();
      eventBus.emit(EVENT_TYPES.PUZZLE_LOADED, {
        puzzleId: next.puzzleId,
        source: next.source,
        mode
      });
    } catch (err) {
      setFeedbackBanner({ ok: false, text: `Puzzle stream error: ${err.message}` });
    } finally {
      setLoadingPuzzle(false);
    }
  }, [mode]);

  const startSession = useCallback(() => {
    scoreRef.current = 0;
    streakRef.current = 0;
    bestStreakRef.current = 0;
    solvedRef.current = 0;
    attemptedRef.current = 0;
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setSolvedCount(0);
    setAttemptedCount(0);
    setLives(modeConfig.maxLives ?? null);
    setSecondsLeft(modeConfig.durationSeconds ?? null);
    setReaction(REACTION_STATES.CALM);
    setFeedbackBanner(null);
    setGameOverSummary(null);
    matchStartRef.current = performance.now();
    setPhase('playing');
    eventBus.emit(EVENT_TYPES.GAME_STARTED, { mode });
    loadNextPuzzle();
  }, [loadNextPuzzle, mode, modeConfig.durationSeconds, modeConfig.maxLives]);

  // Countdown clock for timed modes
  useEffect(() => {
    if (phase !== 'playing' || secondsLeft === null) return undefined;
    if (secondsLeft <= 0) {
      finishGame('Time is up!');
      return undefined;
    }
    const timer = setTimeout(() => {
      setSecondsLeft((prev) => (prev !== null ? Math.max(0, prev - 1) : null));
    }, 1000);
    return () => clearTimeout(timer);
  }, [phase, secondsLeft, finishGame]);

  const spawnPopup = (text, correct) => {
    const id = `${Date.now()}-${Math.random()}`;
    setFloatingPopups((prev) => [...prev.slice(-3), { id, text, correct }]);
    setTimeout(() => {
      setFloatingPopups((prev) => prev.filter((item) => item.id !== id));
    }, 900);
  };

  const handleDigitSelect = useCallback(
    async (digit) => {
      if (phase !== 'playing' || !puzzle || verifying || loadingPuzzle) return;

      setVerifying(true);
      setActiveDigit(digit);
      const responseTimeMs = Math.round(performance.now() - puzzleStartRef.current);

      try {
        const result = await api.verifyPuzzle({
          puzzleToken: puzzle.puzzleToken,
          answer: digit,
          responseTimeMs,
          currentStreak: streakRef.current
        });

        attemptedRef.current += 1;
        setAttemptedCount(attemptedRef.current);

        if (result.correct) {
          scoreRef.current += result.pointsAwarded;
          streakRef.current = result.newStreak;
          bestStreakRef.current = Math.max(bestStreakRef.current, result.newStreak);
          solvedRef.current += 1;

          setScore(scoreRef.current);
          setStreak(streakRef.current);
          setBestStreak(bestStreakRef.current);
          setSolvedCount(solvedRef.current);
          setReaction(result.reaction || getReactionState(result.newStreak, 'correct'));

          if (mode === 'TIME_ATTACK' && modeConfig.bonusSecondsOnSolve) {
            setSecondsLeft((prev) => (prev !== null ? prev + modeConfig.bonusSecondsOnSolve : null));
          }

          const multText = result.multiplier > 1 ? ` ${result.multiplier}x COMBO` : '';
          spawnPopup(`+${result.pointsAwarded} PTS!${multText}`, true);
          setFeedbackBanner({
            ok: true,
            text: `Correct (${result.solution}) in ${(responseTimeMs / 1000).toFixed(2)}s!`
          });

          eventBus.emit(EVENT_TYPES.PUZZLE_SOLVED, {
            mode,
            points: result.pointsAwarded,
            streak: result.newStreak,
            responseTimeMs
          });

          if (mode === 'PERFECT_10' && attemptedRef.current >= modeConfig.targetPuzzles) {
            finishGame('Completed all 10 Dashavatar puzzles!');
            return;
          }
        } else {
          streakRef.current = 0;
          setStreak(0);
          setReaction(REACTION_STATES.DISAPPOINTED);
          spawnPopup(`Answer was ${result.solution}`, false);
          setFeedbackBanner({
            ok: false,
            text: `Missed! Cosmic Banana was ${result.solution}.`
          });

          eventBus.emit(EVENT_TYPES.PUZZLE_FAILED, {
            mode,
            expected: result.solution,
            guess: digit
          });

          if (mode === 'TIME_ATTACK' && modeConfig.penaltySecondsOnMiss) {
            setSecondsLeft((prev) => {
              if (prev === null) return null;
              const next = Math.max(0, prev - modeConfig.penaltySecondsOnMiss);
              if (next <= 0) finishGame('Hourglass ran dry!');
              return next;
            });
          }

          if (mode === 'SURVIVAL') {
            const nextLives = (lives ?? 1) - 1;
            setLives(nextLives);
            if (nextLives <= 0) {
              finishGame('All 3 sacred flames extinguished!');
              return;
            }
          }

          if (mode === 'PERFECT_10' && attemptedRef.current >= modeConfig.targetPuzzles) {
            finishGame('Completed all 10 Dashavatar puzzles!');
            return;
          }
        }

        await loadNextPuzzle();
      } catch (err) {
        setFeedbackBanner({ ok: false, text: err.message });
      } finally {
        setVerifying(false);
        setActiveDigit(null);
      }
    },
    [phase, puzzle, verifying, loadingPuzzle, mode, modeConfig, lives, finishGame, loadNextPuzzle]
  );

  if (phase === 'countdown') {
    return (
      <div style={{ maxWidth: 780, margin: '0 auto' }}>
        <MatchIntro modeName={modeConfig.name} onComplete={startSession} />
      </div>
    );
  }

  if (phase === 'gameover' && gameOverSummary) {
    return (
      <GameOverModal
        summary={gameOverSummary}
        user={user}
        onPlayAgain={() => setPhase('countdown')}
        onReturnDashboard={onExit}
        onNeedAuth={onNeedAuth}
      />
    );
  }

  const multiplier = getComboMultiplier(streak);

  return (
    <div style={{ maxWidth: 920, margin: '0 auto' }}>
      {/* Top HUD */}
      <div
        className="glass-panel"
        style={{
          padding: '14px 20px',
          marginBottom: 18,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 14
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button type="button" className="btn-secondary" onClick={onExit} style={{ padding: '8px 12px' }}>
            <ArrowLeft size={16} /> Exit
          </button>
          <div>
            <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>ACTIVE MODE</div>
            <div className="cartoon-font" style={{ fontSize: '1.1rem', color: '#fef08a', fontWeight: 700 }}>
              {modeConfig.badge} {modeConfig.name}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          {secondsLeft !== null && (
            <div className="shiva-pill" style={{ background: 'rgba(245,158,11,0.16)', color: '#fde047' }}>
              <Timer size={15} />
              <span className="mono-font" style={{ fontSize: '1rem' }}>
                {secondsLeft}s
              </span>
            </div>
          )}

          {lives !== null && (
            <div className="shiva-pill" style={{ background: 'rgba(239,68,68,0.15)', color: '#fca5a5' }}>
              {[...Array(modeConfig.maxLives)].map((_, idx) => (
                <Heart
                  key={idx}
                  size={16}
                  fill={idx < lives ? '#f87171' : 'transparent'}
                  color={idx < lives ? '#f87171' : '#64748b'}
                />
              ))}
            </div>
          )}

          {mode === 'PERFECT_10' && (
            <div className="shiva-pill">
              Puzzle {Math.min(attemptedCount + 1, 10)} / 10
            </div>
          )}

          <div className="shiva-pill" style={{ background: 'rgba(168,85,247,0.18)', color: '#e9d5ff' }}>
            <Zap size={14} /> {multiplier}x
          </div>

          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '0.74rem', color: '#94a3b8' }}>SCORE</div>
            <div className="mono-font" style={{ fontSize: '1.3rem', fontWeight: 700, color: '#fbbf24' }}>
              {score.toLocaleString()}
            </div>
          </div>

          {mode === 'PRACTICE' && (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => finishGame('Dhyana Practice session completed!')}
              style={{ padding: '8px 14px' }}
            >
              Finish Practice
            </button>
          )}
        </div>
      </div>

      {/* Main Arena Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: 18,
          alignItems: 'start'
        }}
      >
        {/* Puzzle Display Panel */}
        <div className="glass-panel" style={{ padding: 20, position: 'relative' }}>
          <FloatingPoints items={floatingPopups} />

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 12
            }}
          >
            <span className="shiva-pill">
              {puzzle?.source === 'shiva-svg-fallback' ? '🛡️ Shiva SVG Fallback' : '🌐 Live Banana API'}
            </span>
            <span className="mono-font" style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
              Solved: {solvedCount}
            </span>
          </div>

          <div
            style={{
              minHeight: 270,
              borderRadius: 16,
              background: '#0b071e',
              border: '1px solid rgba(129, 140, 248, 0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
              padding: 10
            }}
          >
            {loadingPuzzle || !puzzle ? (
              <div style={{ color: '#a5b4fc', fontWeight: 600 }}>Summoning cosmic puzzle...</div>
            ) : (
              <img
                src={puzzle.imageUrl}
                alt="Cosmic Math Puzzle"
                style={{
                  maxWidth: '100%',
                  maxHeight: 300,
                  borderRadius: 12,
                  objectFit: 'contain'
                }}
              />
            )}
          </div>

          {feedbackBanner && (
            <div
              style={{
                marginTop: 12,
                padding: '9px 14px',
                borderRadius: 12,
                fontSize: '0.88rem',
                fontWeight: 600,
                background: feedbackBanner.ok ? 'rgba(16, 185, 129, 0.16)' : 'rgba(239, 68, 68, 0.16)',
                border: `1px solid ${feedbackBanner.ok ? 'rgba(52, 211, 153, 0.5)' : 'rgba(248, 113, 113, 0.5)'}`,
                color: feedbackBanner.ok ? '#a7f3d0' : '#fecaca'
              }}
            >
              {feedbackBanner.text}
            </div>
          )}
        </div>

        {/* Controls & Reactive Shiva Panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <ShivaReactionAvatar state={reaction} streak={streak} />

          <div className="glass-panel" style={{ padding: 20 }}>
            <h3 className="cartoon-font" style={{ margin: '0 0 14px', fontSize: '1.15rem', color: '#fef08a' }}>
              Enter the Missing Digit (0–9)
            </h3>
            <Numpad
              onSelect={handleDigitSelect}
              disabled={verifying || loadingPuzzle}
              activeDigit={activeDigit}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
