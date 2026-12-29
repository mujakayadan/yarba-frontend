import { useEffect, useRef, useState } from 'react';
import { bird } from './art';
import { Sound } from './audio';
import { Dojo } from './dojo';
import { play } from './play';
import { difficulty, duration, type Kind, points, Round } from './round';

type Mode = 'board' | 'menu' | 'playing' | 'paused' | 'guide' | 'finished';

const icons = {
  trophy: (
    <>
      <path
        fill="#ffd22a"
        stroke="#fe9c13"
        d="M6 4H2q0 8 7 8m9-8h4q0 8-7 8M5 2h14q0 12-6 13v3h4v3H7v-3h4v-3Q5 14 5 2Z"
      />
      <path fill="#fff6ae" d="m12 4 1 2 2 .5-1.5 1.6.5 2.4-2-1.2-2 1.2.5-2.4L9 6.5l2-.5Z" />
    </>
  ),
  sound: (
    <>
      <path d="M2 9H6L12 4V20L6 15H2Z" />
      <path
        d="M16 8Q20 12 16 16M19 5Q26 12 19 19"
        stroke="currentColor"
        strokeWidth="2.2"
        fill="none"
      />
    </>
  ),
  mute: (
    <>
      <path d="M2 9H6L12 4V20L6 15H2Z" />
      <path d="m16 9 6 6m0-6-6 6" stroke="currentColor" strokeWidth="2.5" />
    </>
  ),
  play: <path d="M5 3Q5 0 8 2L22 11Q24 12 22 14L8 22Q5 24 5 21Z" />,
  pause: <path d="M5 3H10V21H5ZM14 3H19V21H14Z" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="9" stroke="currentColor" fill="none" strokeWidth="2.5" />
      <path d="M12 6V12L16 14" stroke="currentColor" fill="none" strokeWidth="2.5" />
    </>
  ),
};
function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {icons[name]}
    </svg>
  );
}

function Guide() {
  return (
    <>
      <h2>How to play</h2>
      <p>
        60 seconds. Drag through birds to roast them. Keep your finger down between strikes. Dodge
        the bats!
      </p>
      <div className="list">
        {Object.entries(points).map(([kind, value]) => (
          <div key={kind}>
            <canvas
              width="160"
              height="120"
              ref={(el) => {
                const c = el?.getContext('2d');
                if (c) {
                  c.resetTransform();
                  c.clearRect(0, 0, 160, 120);
                  c.translate(80, 65);
                  bird(c, kind as Kind, 0);
                }
              }}
            />
            {kind}
            <span className={value < 0 ? 'bad' : ''}>
              {value > 0 ? '+' : ''}
              {value}
            </span>
          </div>
        ))}
      </div>
      <p>
        Slice a flock in one quick stroke for a combo. The pace picks up until the final 10-second
        rush!
      </p>
    </>
  );
}

type Entry = { id: number; score: number; combo: number; birds: number };
export function Game() {
  const [mode, setMode] = useState<Mode>('menu');
  const [local, setLocal] = useState<Entry[]>([]);
  const best = local[0]?.score ?? 0;
  const [sound] = useState(() => new Sound());
  const [muted, mute] = useState(sound.muted);
  const [round, setRound] = useState(() => new Round());
  const [hud, setHud] = useState({ score: 0, time: duration });
  const surface = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    function pause(event: MessageEvent) {
      if (event.source === window.parent && event.data === 'pause') {
        setMode((current) => (current === 'playing' ? 'paused' : current));
      }
    }
    window.addEventListener('message', pause);
    return () => {
      window.removeEventListener('message', pause);
      void sound.context?.close();
    };
  }, [sound]);
  useEffect(() => {
    if (mode !== 'playing' || !surface.current) return;
    return play(
      surface.current,
      round,
      sound,
      () => {
        setHud({ time: Math.ceil(round.time), score: round.score });
        if (round.time === 0) {
          if (round.score > 0) {
            const entry = {
              id: Date.now(),
              score: round.score,
              combo: round.longest,
              birds: round.sliced,
            };
            setLocal((scores) => [...scores, entry].sort((a, b) => b.score - a.score).slice(0, 10));
          }
          sound.tone(520, 1040, 0.5);
          setMode('finished');
        }
      },
      () => setMode('paused')
    );
  }, [mode, round, sound]);
  function begin() {
    sound.unlock();
    sound.tone(410, 820, 0.25);
    if (mode !== 'paused') {
      setRound(new Round());

      setHud({ score: 0, time: duration });
    }
    setMode('playing');
  }
  const playing = mode === 'playing';
  const pace = difficulty(hud.time);
  const home = mode === 'menu';
  return (
    <main>
      <Dojo />
      <div className="petals" aria-hidden="true">
        {Array.from({ length: 18 }, (_, i) => (
          <i
            key={String(i * 37)}
            style={{
              left: `${(i * 37) % 97}%`,
              animationDelay: `${-i * 3.7}s`,
              animationDuration: `${8 + (i % 7)}s`,
            }}
          />
        ))}
      </div>
      {playing && (
        <canvas className="field" ref={surface} aria-label="Swipe through birds and avoid bats" />
      )}
      {(home || playing) && (
        <header>
          <div className="badge">
            {!playing && <Icon name="trophy" />}
            <div>
              <small>{playing ? 'SCORE' : 'BEST'}</small>
              {playing ? hud.score : best}
            </div>
          </div>
          {playing && (
            <div className={pace.stage === 3 ? 'timer urgent' : 'timer'}>
              <Icon name="clock" />
              {hud.time}
              <span key={pace.label} className="pace" data-stage={pace.stage} aria-live="polite">
                {pace.label}
              </span>
            </div>
          )}
          <nav>
            <button
              type="button"
              className="circle"
              aria-label={muted ? 'Enable sound' : 'Mute sound'}
              onClick={() => {
                sound.muted = !muted;
                mute(!muted);
                sound.unlock();
                sound.tone(600, 850, 0.15);
              }}
            >
              <Icon name={muted ? 'mute' : 'sound'} />
            </button>
            {playing && (
              <button
                type="button"
                className="circle"
                aria-label="Pause"
                onPointerDown={(e) => {
                  if (e.pointerType === 'touch') {
                    e.preventDefault();
                    setMode('paused');
                  }
                }}
                onClick={() => setMode('paused')}
              >
                <Icon name="pause" />
              </button>
            )}
          </nav>
        </header>
      )}
      {home && (
        <section className="menu">
          <h1>Chicken Ninja</h1>
          <button type="button" className="action" onClick={begin}>
            <Icon name="play" />
            Play
          </button>
          <div className="links">
            <button type="button" className="help" onClick={() => setMode('board')}>
              <Icon name="trophy" />
              Leaderboard
            </button>
            <button type="button" className="help" onClick={() => setMode('guide')}>
              <span>?</span>How to play
            </button>
          </div>
        </section>
      )}
      {!home && !playing && (
        <section className="shade">
          <div className="card">
            {mode === 'board' ? (
              <>
                <h2>Session scores</h2>
                {local.length === 0 ? (
                  <p>Finish a round to record a score here.</p>
                ) : (
                  <table>
                    <thead>
                      <tr>
                        <th>Birds</th>
                        <th>Combo</th>
                        <th>Score</th>
                      </tr>
                    </thead>
                    <tbody>
                      {local.map((entry) => (
                        <tr key={entry.id}>
                          <td>{entry.birds}</td>
                          <td>{entry.combo}×</td>
                          <td>{entry.score}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </>
            ) : mode === 'guide' ? (
              <Guide />
            ) : (
              <>
                <h2>{mode === 'paused' ? 'Paused' : 'Time’s up!'}</h2>
                <div className="total">{hud.score}</div>
                <p>
                  {round.sliced} roasted · {round.longest}× best combo
                </p>
                {mode === 'finished' && (
                  <>
                    <p>Best score &nbsp; {best}</p>
                    <button className="back" type="button" onClick={() => setMode('board')}>
                      <Icon name="trophy" /> Leaderboard
                    </button>
                  </>
                )}
              </>
            )}
            <button type="button" className="action" onClick={begin}>
              <Icon name="play" />
              {mode === 'paused' ? 'Resume' : mode === 'finished' ? 'Play again' : 'Play'}
            </button>
            <button
              type="button"
              className="back"
              onClick={() => {
                setMode('menu');
              }}
            >
              Main menu
            </button>
          </div>
        </section>
      )}
    </main>
  );
}
