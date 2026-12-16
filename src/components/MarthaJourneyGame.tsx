import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  X,
  Volume2,
  VolumeX,
  Play,
  RotateCcw,
  Trophy,
  Sparkles,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Award,
  Heart,
  Gamepad2,
} from 'lucide-react';

export const MARTHA_NOTIFICATION_ID = 'martha-special-journey-2026';
export const MARTHA_GAME_LINK = 'martha-journey-game';

export function isMarthaUser(
  userProfile?: { name?: string; username?: string } | null,
  authUser?: { displayName?: string | null; email?: string | null } | null
): boolean {
  const normalize = (val?: string | null) =>
    (val || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();

  const nameCandidates = [normalize(userProfile?.name), normalize(authUser?.displayName)];
  const handleCandidates = [normalize(userProfile?.username), normalize(authUser?.email)];

  const nameMatches = nameCandidates.some(
    (text) => Boolean(text) && /\bmartha\b/.test(text)
  );
  const handleMatches = handleCandidates.some(
    (text) => Boolean(text) && text.includes('martha')
  );

  return nameMatches || handleMatches;
}

// ─────────────────────────────────────────────────────────────────────────────
// Retro 8-bit Web Audio API Sound Effects
// ─────────────────────────────────────────────────────────────────────────────
class RetroAudio {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureCtx(): AudioContext | null {
    if (this.muted) return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'square',
    gainPeak = 0.07,
    delay = 0
  ) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  jump() {
    this.playTone(230, 560, 0.14, 'square', 0.06);
  }

  coin() {
    this.playTone(987.77, 987.77, 0.08, 'square', 0.06, 0);
    this.playTone(1318.51, 1318.51, 0.22, 'square', 0.06, 0.075);
  }

  blockHit() {
    this.playTone(523.25, 783.99, 0.12, 'triangle', 0.09, 0);
    this.playTone(1046.5, 1046.5, 0.18, 'square', 0.06, 0.09);
  }

  stomp() {
    this.playTone(340, 110, 0.12, 'square', 0.08, 0);
    this.playTone(580, 740, 0.09, 'triangle', 0.06, 0.08);
  }

  bump() {
    this.playTone(180, 95, 0.16, 'sawtooth', 0.06, 0);
  }

  stageClear() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, n, 0.15, 'square', 0.065, idx * 0.11);
    });
  }

  victoryFanfare() {
    const melody = [
      { f: 392.0, d: 0.11, t: 0.0 },
      { f: 523.25, d: 0.11, t: 0.11 },
      { f: 659.25, d: 0.11, t: 0.22 },
      { f: 783.99, d: 0.16, t: 0.33 },
      { f: 659.25, d: 0.12, t: 0.51 },
      { f: 783.99, d: 0.18, t: 0.64 },
      { f: 1046.5, d: 0.42, t: 0.84 },
    ];
    melody.forEach((m) => this.playTone(m.f, m.f, m.d, 'square', 0.07, m.t));
  }

  loveChime() {
    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51];
    notes.forEach((n, idx) => {
      this.playTone(n, n, 0.35, 'triangle', 0.075, idx * 0.1);
    });
  }

  firework() {
    this.playTone(620 + Math.random() * 480, 140, 0.14, 'triangle', 0.035, 0);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Fullscreen Sunflower & Heart Rain Finale ("Eu te adoro, Girassol!")
// ─────────────────────────────────────────────────────────────────────────────
interface RainDrop {
  id: number;
  kind: 'sunflower' | 'heart' | 'message';
  emoji?: string;
  left: number;
  delay: number;
  duration: number;
  size: number;
  sway: number;
  rotation: number;
}

function generateRainDrops(): RainDrop[] {
  const heartEmojis = ['❤️', '💖', '💛', '🧡', '💕'];
  const drops: RainDrop[] = [];
  let id = 0;

  // 28 sunflowers
  for (let i = 0; i < 28; i++) {
    drops.push({
      id: id++,
      kind: 'sunflower',
      emoji: '🌻',
      left: Math.random() * 96 + 2,
      delay: Math.random() * 4.5,
      duration: 4.2 + Math.random() * 3.2,
      size: 26 + Math.random() * 20,
      sway: (Math.random() - 0.5) * 60,
      rotation: (Math.random() - 0.5) * 45,
    });
  }

  // 28 hearts
  for (let i = 0; i < 28; i++) {
    drops.push({
      id: id++,
      kind: 'heart',
      emoji: heartEmojis[i % heartEmojis.length],
      left: Math.random() * 96 + 2,
      delay: Math.random() * 4.5,
      duration: 3.8 + Math.random() * 3.0,
      size: 22 + Math.random() * 18,
      sway: (Math.random() - 0.5) * 55,
      rotation: (Math.random() - 0.5) * 35,
    });
  }

  // 14 floating "Eu te adoro, Girassol!" ribbons
  for (let i = 0; i < 14; i++) {
    drops.push({
      id: id++,
      kind: 'message',
      left: 6 + ((i * 19 + Math.random() * 12) % 82),
      delay: i * 0.45 + Math.random() * 0.6,
      duration: 5.5 + Math.random() * 2.5,
      size: 13 + (i % 3),
      sway: (Math.random() - 0.5) * 40,
      rotation: (Math.random() - 0.5) * 10,
    });
  }

  return drops;
}

function SunflowerLoveRainOverlay({ onFinish }: { onFinish: () => void }) {
  const [drops] = useState<RainDrop[]>(() => generateRainDrops());

  return (
    <div className="fixed inset-0 z-[120] bg-zinc-950/88 backdrop-blur-md flex items-center justify-center p-4 overflow-hidden select-none">
      <style>{`
        @keyframes marthaRainFall {
          0% {
            transform: translate3d(0, -14vh, 0) rotate(0deg);
            opacity: 0;
          }
          10% {
            opacity: 1;
          }
          88% {
            opacity: 1;
          }
          100% {
            transform: translate3d(var(--sway-x, 24px), 112vh, 0) rotate(var(--spin-deg, 25deg));
            opacity: 0;
          }
        }
        @keyframes marthaHeartBeat {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.07); }
        }
      `}</style>

      {/* Falling Rain Layer */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {drops.map((d) => (
          <div
            key={d.id}
            style={{
              position: 'absolute',
              top: 0,
              left: `${d.left}%`,
              animation: `marthaRainFall ${d.duration.toFixed(2)}s linear ${d.delay.toFixed(2)}s infinite`,
              ['--sway-x' as string]: `${d.sway.toFixed(0)}px`,
              ['--spin-deg' as string]: `${d.rotation.toFixed(0)}deg`,
            }}
          >
            {d.kind === 'message' ? (
              <div className="px-3.5 py-1.5 rounded-full bg-gradient-to-r from-amber-400/95 via-yellow-300/95 to-rose-400/95 text-zinc-950 font-extrabold text-xs sm:text-sm shadow-lg shadow-amber-500/30 whitespace-nowrap border border-white/40">
                🌻 Eu te adoro, Girassol! ❤️
              </div>
            ) : (
              <span style={{ fontSize: `${d.size}px`, filter: 'drop-shadow(0 4px 10px rgba(250, 204, 21, 0.35))' }}>
                {d.emoji}
              </span>
            )}
          </div>
        ))}
      </div>

      {/* Centerpiece Warm Message Card */}
      <div className="relative z-10 max-w-md w-full bg-zinc-900/90 backdrop-blur-xl border border-amber-400/40 rounded-3xl p-7 sm:p-8 text-center shadow-2xl shadow-amber-500/20 animate-in zoom-in-95 fade-in duration-300">
        <div
          className="text-4xl sm:text-5xl mb-3 inline-flex items-center gap-2"
          style={{ animation: 'marthaHeartBeat 1.8s ease-in-out infinite' }}
        >
          <span>🌻</span>
          <span>❤️</span>
          <span>🌻</span>
        </div>

        <h2 className="text-2xl sm:text-3xl font-extrabold bg-gradient-to-r from-amber-300 via-yellow-200 to-rose-300 bg-clip-text text-transparent">
          Eu te adoro, Girassol!
        </h2>

        <p className="text-zinc-200 text-sm sm:text-base mt-3 leading-relaxed">
          Respire fundo, descanse e curta o momento, <strong className="text-amber-300">Martha</strong>.
          Você brilha muito e <strong className="text-emerald-300">vai dar tudo certo</strong>! 💛✨
        </p>

        <button
          onClick={onFinish}
          className="mt-6 px-7 py-3 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-rose-400 hover:from-amber-300 hover:to-rose-300 text-zinc-950 font-extrabold text-sm shadow-xl shadow-amber-500/25 transition-all active:scale-95 cursor-pointer"
        >
          🌻 Voltar para o Ciclo a Aprovação ❤️
        </button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Level Types & Data
// ─────────────────────────────────────────────────────────────────────────────
const CANVAS_W = 800;
const CANVAS_H = 420;
const GROUND_Y = 356;

interface Platform {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'brick' | 'question' | 'stone' | 'pipe';
  label?: string;
  hit?: boolean;
  bumpOffset?: number;
}

interface Collectible {
  x: number;
  y: number;
  collected: boolean;
  kind: 'star' | 'book';
}

interface Enemy {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  minX: number;
  maxX: number;
  vx: number;
  emoji: string;
  label: string;
  defeated: boolean;
  defeatTimer: number;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

interface FireworkRocket {
  x: number;
  y: number;
  vy: number;
  targetY: number;
  color: string;
}

interface LevelDefinition {
  index: number;
  title: string;
  subtitle: string;
  clearTitle: string;
  clearMessage: string;
  width: number;
  skyTop: string;
  skyBottom: string;
  hillColor: string;
  hillDark: string;
  gaps: { start: number; end: number }[];
  platforms: Platform[];
  collectibles: Collectible[];
  enemies: Enemy[];
  goalX: number;
  goalType: 'pipe' | 'flagpole';
  goalLabel: string;
}

function createLevels(): LevelDefinition[] {
  return [
    // FASE 1: Base Forte — Edital & Teoria
    {
      index: 0,
      title: 'FASE 1 • EDITAL & TEORIA',
      subtitle: 'Começando o ciclo de estudos',
      clearTitle: 'FASE 1 CONCLUÍDA! 📚',
      clearMessage: 'Base teórica dominada! Próxima parada: Simulados e Questões!',
      width: 1740,
      skyTop: '#0284c7',
      skyBottom: '#7dd3fc',
      hillColor: '#22c55e',
      hillDark: '#16a34a',
      gaps: [{ start: 930, end: 1015 }],
      platforms: [
        { x: 240, y: 274, w: 40, h: 36, kind: 'brick' },
        { x: 280, y: 274, w: 40, h: 36, kind: 'question', label: '📚 Teoria!' },
        { x: 320, y: 274, w: 40, h: 36, kind: 'brick' },

        { x: 520, y: 258, w: 120, h: 28, kind: 'brick' },
        { x: 560, y: 186, w: 40, h: 36, kind: 'question', label: '⚖️ Lei Seca!' },

        { x: 850, y: 280, w: 72, h: 26, kind: 'brick' },
        { x: 950, y: 248, w: 44, h: 36, kind: 'question', label: '📝 Resumo!' },

        { x: 1130, y: 274, w: 120, h: 28, kind: 'brick' },
        { x: 1290, y: 222, w: 40, h: 36, kind: 'question', label: '☕ Foco Total!' },
        { x: 1330, y: 222, w: 80, h: 28, kind: 'brick' },
      ],
      collectibles: [
        { x: 220, y: 318, collected: false, kind: 'star' },
        { x: 300, y: 230, collected: false, kind: 'star' },
        { x: 550, y: 220, collected: false, kind: 'star' },
        { x: 605, y: 220, collected: false, kind: 'star' },
        { x: 970, y: 205, collected: false, kind: 'book' },
        { x: 1170, y: 232, collected: false, kind: 'star' },
        { x: 1215, y: 232, collected: false, kind: 'star' },
        { x: 1370, y: 182, collected: false, kind: 'star' },
      ],
      enemies: [
        {
          id: 1,
          x: 620,
          y: GROUND_Y - 34,
          w: 34,
          h: 34,
          minX: 460,
          maxX: 780,
          vx: -62,
          emoji: '😴',
          label: 'Preguiça',
          defeated: false,
          defeatTimer: 0,
        },
        {
          id: 2,
          x: 1240,
          y: GROUND_Y - 34,
          w: 34,
          h: 34,
          minX: 1080,
          maxX: 1450,
          vx: -72,
          emoji: '📱',
          label: 'Distração',
          defeated: false,
          defeatTimer: 0,
        },
      ],
      goalX: 1580,
      goalType: 'pipe',
      goalLabel: 'SIMULADOS ➔',
    },

    // FASE 2: Maratona de Questões & Simulados
    {
      index: 1,
      title: 'FASE 2 • QUESTÕES & SIMULADOS',
      subtitle: 'Revisão espaçada e constância',
      clearTitle: 'FASE 2 CONCLUÍDA! 🧠',
      clearMessage: 'Simulados vencidos e flashcards em dia! Chegou o grande dia da prova!',
      width: 1880,
      skyTop: '#1d4ed8',
      skyBottom: '#60a5fa',
      hillColor: '#10b981',
      hillDark: '#059669',
      gaps: [
        { start: 680, end: 765 },
        { start: 1280, end: 1365 },
      ],
      platforms: [
        { x: 220, y: 278, w: 96, h: 28, kind: 'brick' },
        { x: 350, y: 230, w: 40, h: 36, kind: 'question', label: '⚡ Flashcards!' },
        { x: 470, y: 274, w: 110, h: 28, kind: 'brick' },

        { x: 698, y: 266, w: 48, h: 36, kind: 'question', label: '🎯 90% Acertos!' },

        { x: 860, y: 276, w: 120, h: 28, kind: 'brick' },
        { x: 1020, y: 222, w: 40, h: 36, kind: 'question', label: '🔁 Revisão!' },
        { x: 1060, y: 222, w: 90, h: 28, kind: 'brick' },

        { x: 1300, y: 260, w: 46, h: 36, kind: 'question', label: '🔥 Constância!' },

        { x: 1470, y: 274, w: 100, h: 28, kind: 'brick' },
        { x: 1510, y: 196, w: 40, h: 36, kind: 'question', label: '🏆 Simulado Top!' },
      ],
      collectibles: [
        { x: 265, y: 238, collected: false, kind: 'star' },
        { x: 520, y: 234, collected: false, kind: 'star' },
        { x: 722, y: 220, collected: false, kind: 'book' },
        { x: 915, y: 236, collected: false, kind: 'star' },
        { x: 1100, y: 182, collected: false, kind: 'star' },
        { x: 1322, y: 215, collected: false, kind: 'book' },
        { x: 1520, y: 234, collected: false, kind: 'star' },
      ],
      enemies: [
        {
          id: 3,
          x: 490,
          y: GROUND_Y - 34,
          w: 34,
          h: 34,
          minX: 350,
          maxX: 620,
          vx: -74,
          emoji: '❓',
          label: 'Pegadinha',
          defeated: false,
          defeatTimer: 0,
        },
        {
          id: 4,
          x: 980,
          y: GROUND_Y - 34,
          w: 34,
          h: 34,
          minX: 830,
          maxX: 1200,
          vx: 80,
          emoji: '😴',
          label: 'Cansaço',
          defeated: false,
          defeatTimer: 0,
        },
        {
          id: 5,
          x: 1520,
          y: GROUND_Y - 34,
          w: 34,
          h: 34,
          minX: 1410,
          maxX: 1640,
          vx: -68,
          emoji: '📱',
          label: 'Ruído',
          defeated: false,
          defeatTimer: 0,
        },
      ],
      goalX: 1720,
      goalType: 'pipe',
      goalLabel: 'DIA DA PROVA ➔',
    },

    // FASE 3: Dia da Prova & Bandeira da Nomeação!
    {
      index: 2,
      title: 'FASE 3 • O DIA DA PROVA',
      subtitle: 'Rumo à aprovação e nomeação!',
      clearTitle: 'PROVA FEITA! NOMEADA! 🏆',
      clearMessage: 'Seu nome saiu no Diário Oficial como Nova Concursada!',
      width: 1960,
      skyTop: '#1e1b4b',
      skyBottom: '#f97316',
      hillColor: '#0f766e',
      hillDark: '#115e59',
      gaps: [{ start: 820, end: 900 }],
      platforms: [
        { x: 230, y: 276, w: 100, h: 28, kind: 'brick' },
        { x: 370, y: 232, w: 42, h: 36, kind: 'question', label: '🧘 Calma!' },
        { x: 540, y: 274, w: 120, h: 28, kind: 'brick' },
        { x: 600, y: 196, w: 42, h: 36, kind: 'question', label: '✍️ Gabarito!' },

        { x: 840, y: 262, w: 44, h: 36, kind: 'question', label: '🌻 Confiança!' },

        { x: 1020, y: 278, w: 110, h: 28, kind: 'brick' },

        // Escadinha clássica estilo Mario antes da bandeira
        { x: 1250, y: 320, w: 36, h: 36, kind: 'stone' },
        { x: 1286, y: 284, w: 36, h: 72, kind: 'stone' },
        { x: 1322, y: 248, w: 36, h: 108, kind: 'stone' },
        { x: 1358, y: 212, w: 44, h: 144, kind: 'stone' },
      ],
      collectibles: [
        { x: 275, y: 236, collected: false, kind: 'star' },
        { x: 580, y: 234, collected: false, kind: 'star' },
        { x: 862, y: 218, collected: false, kind: 'book' },
        { x: 1070, y: 238, collected: false, kind: 'star' },
        { x: 1304, y: 242, collected: false, kind: 'star' },
        { x: 1340, y: 206, collected: false, kind: 'star' },
        { x: 1380, y: 170, collected: false, kind: 'star' },
      ],
      enemies: [
        {
          id: 6,
          x: 560,
          y: GROUND_Y - 34,
          w: 34,
          h: 34,
          minX: 380,
          maxX: 740,
          vx: -74,
          emoji: '😰',
          label: 'Ansiedade',
          defeated: false,
          defeatTimer: 0,
        },
        {
          id: 7,
          x: 1060,
          y: GROUND_Y - 34,
          w: 34,
          h: 34,
          minX: 940,
          maxX: 1200,
          vx: -78,
          emoji: '⏰',
          label: 'Pressão',
          defeated: false,
          defeatTimer: 0,
        },
      ],
      goalX: 1535,
      goalType: 'flagpole',
      goalLabel: 'NOMEAÇÃO',
    },
  ];
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Component
// ─────────────────────────────────────────────────────────────────────────────
interface MarthaJourneyGameProps {
  isOpen: boolean;
  onClose: () => void;
  onAccept?: () => void;
}

type GameScreen = 'intro' | 'playing' | 'stage_clear' | 'flag_sequence' | 'victory';

export function MarthaJourneyGame({ isOpen, onClose, onAccept }: MarthaJourneyGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<RetroAudio>(new RetroAudio());

  const [screen, setScreen] = useState<GameScreen>('intro');
  const [showLoveRain, setShowLoveRain] = useState(false);
  const [muted, setMuted] = useState(false);
  const [hud, setHud] = useState({
    levelIndex: 0,
    levelTitle: 'FASE 1 • EDITAL & TEORIA',
    score: 0,
    studyBlocks: 0,
    stars: 0,
    clearTitle: '',
    clearMessage: '',
  });

  const engineRef = useRef<{
    screen: GameScreen;
    levels: LevelDefinition[];
    levelIndex: number;
    player: {
      x: number;
      y: number;
      w: number;
      h: number;
      vx: number;
      vy: number;
      onGround: boolean;
      facing: 1 | -1;
      walkFrame: number;
      invulnTimer: number;
      safeX: number;
      safeY: number;
    };
    cameraX: number;
    keys: { left: boolean; right: boolean; jump: boolean; jumpPressed: boolean };
    score: number;
    studyBlocks: number;
    stars: number;
    floatingTexts: FloatingText[];
    sparks: SparkParticle[];
    fireworks: FireworkRocket[];
    fireworkTimer: number;
    stageTimer: number;
    flagY: number;
    elapsed: number;
  }>({
    screen: 'intro',
    levels: createLevels(),
    levelIndex: 0,
    player: {
      x: 70,
      y: GROUND_Y - 42,
      w: 30,
      h: 42,
      vx: 0,
      vy: 0,
      onGround: true,
      facing: 1,
      walkFrame: 0,
      invulnTimer: 0,
      safeX: 70,
      safeY: GROUND_Y - 42,
    },
    cameraX: 0,
    keys: { left: false, right: false, jump: false, jumpPressed: false },
    score: 0,
    studyBlocks: 0,
    stars: 0,
    floatingTexts: [],
    sparks: [],
    fireworks: [],
    fireworkTimer: 0,
    stageTimer: 0,
    flagY: 112,
    elapsed: 0,
  });

  const syncHud = useCallback(() => {
    const eng = engineRef.current;
    const lvl = eng.levels[eng.levelIndex];
    setHud({
      levelIndex: eng.levelIndex,
      levelTitle: lvl?.title || '',
      score: eng.score,
      studyBlocks: eng.studyBlocks,
      stars: eng.stars,
      clearTitle: lvl?.clearTitle || '',
      clearMessage: lvl?.clearMessage || '',
    });
  }, []);

  const resetPlayerForLevel = useCallback((levelIdx: number) => {
    const eng = engineRef.current;
    eng.levelIndex = levelIdx;
    eng.player = {
      x: 70,
      y: GROUND_Y - 42,
      w: 30,
      h: 42,
      vx: 0,
      vy: 0,
      onGround: true,
      facing: 1,
      walkFrame: 0,
      invulnTimer: 0,
      safeX: 70,
      safeY: GROUND_Y - 42,
    };
    eng.cameraX = 0;
    eng.floatingTexts = [];
    eng.sparks = [];
    eng.flagY = 112;
  }, []);

  const startNewGame = useCallback(() => {
    onAccept?.();
    const eng = engineRef.current;
    eng.levels = createLevels();
    eng.score = 0;
    eng.studyBlocks = 0;
    eng.stars = 0;
    eng.fireworks = [];
    eng.keys = { left: false, right: false, jump: false, jumpPressed: false };
    resetPlayerForLevel(0);
    eng.screen = 'playing';
    setShowLoveRain(false);
    setScreen('playing');
    syncHud();
    audioRef.current.stageClear();
  }, [onAccept, resetPlayerForLevel, syncHud]);

  const handleVaiDarTudoCerto = () => {
    audioRef.current.loveChime();
    setShowLoveRain(true);
  };

  const handleFinishLoveRain = () => {
    setShowLoveRain(false);
    onClose();
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    audioRef.current.muted = next;
  };

  // Reset to intro whenever modal opens fresh
  useEffect(() => {
    if (isOpen) {
      engineRef.current.screen = 'intro';
      setScreen('intro');
      setShowLoveRain(false);
    }
  }, [isOpen]);

  // Keyboard Listeners
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(code)) {
        e.preventDefault();
      }
      const keys = engineRef.current.keys;
      if (code === 'ArrowLeft' || code === 'KeyA') keys.left = true;
      if (code === 'ArrowRight' || code === 'KeyD') keys.right = true;
      if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
        if (!keys.jump) keys.jumpPressed = true;
        keys.jump = true;
      }
      if (code === 'Enter' && engineRef.current.screen === 'intro') {
        startNewGame();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      const keys = engineRef.current.keys;
      if (code === 'ArrowLeft' || code === 'KeyA') keys.left = false;
      if (code === 'ArrowRight' || code === 'KeyD') keys.right = false;
      if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
        keys.jump = false;
      }
    };

    window.addEventListener('keydown', handleKeyDown, { passive: false });
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [isOpen, startNewGame]);

  // Main Game Loop (Canvas 2D)
  useEffect(() => {
    if (!isOpen) return;

    let animId = 0;
    let lastTime = performance.now();

    const spawnSparks = (x: number, y: number, color: string, count = 12, speed = 180) => {
      const eng = engineRef.current;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const mag = speed * (0.4 + Math.random() * 0.8);
        eng.sparks.push({
          x,
          y,
          vx: Math.cos(angle) * mag,
          vy: Math.sin(angle) * mag - 40,
          color,
          size: 2.5 + Math.random() * 3,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.45,
        });
      }
    };

    const addFloatText = (x: number, y: number, text: string, color = '#fde047') => {
      engineRef.current.floatingTexts.push({
        x,
        y,
        text,
        color,
        life: 0,
        maxLife: 1.05,
      });
    };

    const isOverGap = (lvl: LevelDefinition, x: number, w: number) => {
      const center = x + w * 0.5;
      return lvl.gaps.some((g) => center > g.start + 6 && center < g.end - 6);
    };

    const update = (dt: number) => {
      const eng = engineRef.current;
      eng.elapsed += dt;

      eng.floatingTexts = eng.floatingTexts.filter((ft) => {
        ft.life += dt;
        ft.y -= 42 * dt;
        return ft.life < ft.maxLife;
      });

      eng.sparks = eng.sparks.filter((sp) => {
        sp.life += dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vy += 320 * dt;
        return sp.life < sp.maxLife;
      });

      if (eng.screen === 'victory') {
        eng.fireworkTimer -= dt;
        if (eng.fireworkTimer <= 0) {
          eng.fireworkTimer = 0.38 + Math.random() * 0.35;
          const colors = ['#34d399', '#fbbf24', '#38bdf8', '#f472b6', '#a78bfa', '#fb7185', '#fef08a'];
          eng.fireworks.push({
            x: 90 + Math.random() * (CANVAS_W - 180),
            y: CANVAS_H - 30,
            vy: -(390 + Math.random() * 140),
            targetY: 55 + Math.random() * 140,
            color: colors[Math.floor(Math.random() * colors.length)],
          });
        }

        eng.fireworks = eng.fireworks.filter((fw) => {
          fw.y += fw.vy * dt;
          if (fw.y <= fw.targetY) {
            spawnSparks(fw.x, fw.y, fw.color, 28, 220);
            spawnSparks(fw.x, fw.y, '#ffffff', 10, 120);
            audioRef.current.firework();
            return false;
          }
          return true;
        });
        return;
      }

      if (eng.screen === 'intro') return;

      const lvl = eng.levels[eng.levelIndex];
      const p = eng.player;

      if (eng.screen === 'stage_clear') {
        eng.stageTimer -= dt;
        if (eng.stageTimer <= 0) {
          resetPlayerForLevel(eng.levelIndex + 1);
          eng.screen = 'playing';
          setScreen('playing');
          syncHud();
        }
        return;
      }

      if (eng.screen === 'flag_sequence') {
        eng.stageTimer += dt;
        if (eng.flagY < GROUND_Y - 56) {
          eng.flagY = Math.min(GROUND_Y - 56, eng.flagY + 210 * dt);
        }
        if (p.y < GROUND_Y - p.h) {
          p.y = Math.min(GROUND_Y - p.h, p.y + 210 * dt);
        } else if (p.x < lvl.goalX + 200) {
          p.facing = 1;
          p.x += 135 * dt;
          p.walkFrame += dt * 10;
        }
        eng.cameraX = Math.max(0, Math.min(lvl.width - CANVAS_W, p.x - 280));

        if (Math.random() < dt * 4) {
          spawnSparks(
            lvl.goalX + 80 + Math.random() * 180,
            90 + Math.random() * 120,
            ['#34d399', '#fbbf24', '#f472b6'][Math.floor(Math.random() * 3)],
            14,
            160
          );
        }

        if (eng.stageTimer >= 2.4) {
          eng.screen = 'victory';
          eng.fireworkTimer = 0.05;
          setScreen('victory');
          syncHud();
        }
        return;
      }

      // ── PLAYING PHYSICS ────────────────────────────────────────────────────
      const MOVE_SPEED = 275;
      const GRAVITY = 1650;
      const JUMP_VEL = -625;

      if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);

      if (eng.keys.left && !eng.keys.right) {
        p.vx = -MOVE_SPEED;
        p.facing = -1;
        p.walkFrame += dt * 12;
      } else if (eng.keys.right && !eng.keys.left) {
        p.vx = MOVE_SPEED;
        p.facing = 1;
        p.walkFrame += dt * 12;
      } else {
        p.vx *= 0.72;
        if (Math.abs(p.vx) < 8) p.vx = 0;
      }

      if (eng.keys.jumpPressed && p.onGround) {
        p.vy = JUMP_VEL;
        p.onGround = false;
        audioRef.current.jump();
      }
      eng.keys.jumpPressed = false;

      p.vy = Math.min(920, p.vy + GRAVITY * dt);

      p.x += p.vx * dt;
      if (p.x < 12) p.x = 12;
      if (p.x > lvl.width - p.w - 12) p.x = lvl.width - p.w - 12;

      for (const plat of lvl.platforms) {
        if (
          p.x + p.w > plat.x &&
          p.x < plat.x + plat.w &&
          p.y + p.h > plat.y + 4 &&
          p.y < plat.y + plat.h - 4
        ) {
          if (p.vx > 0) p.x = plat.x - p.w;
          else if (p.vx < 0) p.x = plat.x + plat.w;
        }
      }

      const prevY = p.y;
      p.y += p.vy * dt;
      p.onGround = false;

      for (const plat of lvl.platforms) {
        if (plat.bumpOffset && plat.bumpOffset > 0) {
          plat.bumpOffset = Math.max(0, plat.bumpOffset - 70 * dt);
        }

        if (p.x + p.w > plat.x + 3 && p.x < plat.x + plat.w - 3) {
          if (p.vy >= 0 && prevY + p.h <= plat.y + 10 && p.y + p.h >= plat.y) {
            p.y = plat.y - p.h;
            p.vy = 0;
            p.onGround = true;
          } else if (p.vy < 0 && prevY >= plat.y + plat.h - 10 && p.y <= plat.y + plat.h) {
            p.y = plat.y + plat.h;
            p.vy = 45;
            if (plat.kind === 'question' && !plat.hit) {
              plat.hit = true;
              plat.bumpOffset = 10;
              eng.score += 150;
              eng.studyBlocks += 1;
              audioRef.current.blockHit();
              addFloatText(plat.x + plat.w / 2, plat.y - 12, plat.label || '📚 +150', '#fde047');
              spawnSparks(plat.x + plat.w / 2, plat.y, '#fbbf24', 12, 150);
              syncHud();
            } else {
              plat.bumpOffset = 5;
            }
          }
        }
      }

      if (!isOverGap(lvl, p.x, p.w)) {
        if (p.y + p.h >= GROUND_Y) {
          p.y = GROUND_Y - p.h;
          p.vy = 0;
          p.onGround = true;
          if (!lvl.gaps.some((g) => Math.abs(p.x - g.start) < 60)) {
            p.safeX = p.x;
            p.safeY = GROUND_Y - p.h;
          }
        }
      } else if (p.y > CANVAS_H + 50) {
        p.x = Math.max(40, p.safeX - 24);
        p.y = p.safeY - 24;
        p.vx = 0;
        p.vy = -220;
        p.invulnTimer = 1.0;
        audioRef.current.bump();
        addFloatText(p.x + 15, p.y - 10, 'Ops! Tenta de novo 💪', '#93c5fd');
      }

      for (const item of lvl.collectibles) {
        if (item.collected) continue;
        const dx = p.x + p.w / 2 - item.x;
        const dy = p.y + p.h / 2 - item.y;
        if (dx * dx + dy * dy < 30 * 30) {
          item.collected = true;
          eng.score += item.kind === 'book' ? 100 : 50;
          eng.stars += 1;
          audioRef.current.coin();
          addFloatText(
            item.x,
            item.y - 12,
            item.kind === 'book' ? '📖 +100' : '⭐ +50',
            item.kind === 'book' ? '#34d399' : '#fde047'
          );
          spawnSparks(item.x, item.y, '#fde047', 8, 120);
          syncHud();
        }
      }

      for (const en of lvl.enemies) {
        if (en.defeated) {
          en.defeatTimer += dt;
          continue;
        }
        en.x += en.vx * dt;
        if (en.x < en.minX) {
          en.x = en.minX;
          en.vx = Math.abs(en.vx);
        } else if (en.x > en.maxX) {
          en.x = en.maxX;
          en.vx = -Math.abs(en.vx);
        }

        if (
          p.x + p.w - 4 > en.x &&
          p.x + 4 < en.x + en.w &&
          p.y + p.h > en.y &&
          p.y < en.y + en.h
        ) {
          const isStomping = p.vy > 0 && prevY + p.h <= en.y + 16;
          if (isStomping) {
            en.defeated = true;
            p.vy = -410;
            eng.score += 100;
            audioRef.current.stomp();
            addFloatText(en.x + en.w / 2, en.y - 12, `Venceu ${en.label}! +100`, '#34d399');
            spawnSparks(en.x + en.w / 2, en.y + en.h / 2, '#34d399', 14, 160);
            syncHud();
          } else if (p.invulnTimer <= 0) {
            p.invulnTimer = 1.2;
            p.vy = -320;
            p.vx = p.x < en.x ? -220 : 220;
            audioRef.current.bump();
            addFloatText(p.x + p.w / 2, p.y - 14, `Pule ${en.label}! ⬆️`, '#fca5a5');
          }
        }
      }

      if (lvl.goalType === 'pipe') {
        if (p.x + p.w >= lvl.goalX && p.y + p.h >= GROUND_Y - 72) {
          eng.score += 300;
          audioRef.current.stageClear();
          spawnSparks(lvl.goalX + 30, GROUND_Y - 56, '#34d399', 20, 190);
          eng.screen = 'stage_clear';
          eng.stageTimer = 2.0;
          setScreen('stage_clear');
          syncHud();
        }
      } else if (lvl.goalType === 'flagpole') {
        if (p.x + p.w >= lvl.goalX) {
          p.x = lvl.goalX - p.w + 10;
          p.vx = 0;
          p.vy = 0;
          eng.score += 1000;
          audioRef.current.victoryFanfare();
          addFloatText(lvl.goalX, p.y - 20, '🏆 APROVADA E NOMEADA!', '#fde047');
          spawnSparks(lvl.goalX, p.y, '#fbbf24', 28, 220);
          eng.screen = 'flag_sequence';
          eng.stageTimer = 0;
          setScreen('flag_sequence');
          syncHud();
        }
      }

      const targetCam = Math.max(0, Math.min(lvl.width - CANVAS_W, p.x - 280));
      eng.cameraX += (targetCam - eng.cameraX) * Math.min(1, dt * 8);
    };

    // ── RENDERERS ────────────────────────────────────────────────────────────
    const drawCharacter = (
      ctx: CanvasRenderingContext2D,
      x: number,
      y: number,
      facing: 1 | -1,
      walkFrame: number,
      onGround: boolean,
      celebrating = false
    ) => {
      ctx.save();
      ctx.translate(x + 15, y);
      ctx.scale(facing, 1);

      const legSwing = onGround ? Math.sin(walkFrame) * 4 : 5;

      // Flowing ponytail behind head
      ctx.fillStyle = '#451a03';
      ctx.fillRect(-13, 5, 6, 12);
      ctx.fillRect(-15, 11, 4, 8);

      // Backpack (warm sunflower gold)
      ctx.fillStyle = '#d97706';
      ctx.fillRect(-16, 16, 7, 14);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(-15, 18, 4, 5);

      // Legs / shoes
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-7 - legSwing * 0.5, 31, 6, 8);
      ctx.fillRect(1 + legSwing * 0.5, 31, 6, 8);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-8 - legSwing * 0.5, 37, 8, 5);
      ctx.fillRect(1 + legSwing * 0.5, 37, 8, 5);

      // Overalls / Jacket (emerald)
      ctx.fillStyle = '#10b981';
      ctx.fillRect(-9, 15, 18, 17);
      ctx.fillStyle = '#ecfdf5';
      ctx.fillRect(-3, 15, 6, 6);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(-5, 22, 3, 3);
      ctx.fillRect(2, 22, 3, 3);

      // Arms
      ctx.fillStyle = '#059669';
      if (celebrating) {
        ctx.fillRect(-13, 6, 5, 12);
        ctx.fillRect(8, 6, 5, 12);
      } else {
        ctx.fillRect(7, 17, 5, 10);
      }

      // Head
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(-8, 3, 16, 13);

      // Eye + Smile
      ctx.fillStyle = '#09090b';
      ctx.fillRect(2, 7, 3, 3);
      ctx.fillStyle = '#be185d';
      ctx.fillRect(1, 12, 5, 2);

      // Cap (with golden sunflower emblem!) or Graduation Cap
      if (celebrating) {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-12, 0, 24, 4);
        ctx.fillRect(-8, -3, 16, 4);
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(9, 1, 3, 9);
      } else {
        ctx.fillStyle = '#10b981';
        ctx.fillRect(-10, -1, 20, 6);
        ctx.fillRect(-5, -4, 13, 4);
        ctx.fillStyle = '#047857';
        ctx.fillRect(5, 2, 8, 3);
        // Little sunflower badge on cap 🌻
        ctx.fillStyle = '#facc15';
        ctx.fillRect(-2, -3, 5, 5);
        ctx.fillStyle = '#78350f';
        ctx.fillRect(0, -1, 2, 2);
      }

      ctx.restore();
    };

    const renderVictoryCanvas = (ctx: CanvasRenderingContext2D) => {
      const eng = engineRef.current;

      const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
      grad.addColorStop(0, '#020617');
      grad.addColorStop(0.55, '#0f172a');
      grad.addColorStop(1, '#1e1b4b');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      for (let i = 0; i < 45; i++) {
        const sx = (i * 97) % CANVAS_W;
        const sy = (i * 43) % 240;
        const alpha = 0.35 + 0.65 * Math.abs(Math.sin(eng.elapsed * 2.2 + i));
        ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
        ctx.fillRect(sx, sy, 2, 2);
      }

      for (const fw of eng.fireworks) {
        ctx.fillStyle = fw.color;
        ctx.fillRect(fw.x - 2, fw.y - 6, 4, 12);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(fw.x - 1, fw.y - 8, 2, 4);
      }

      for (const sp of eng.sparks) {
        const alpha = Math.max(0, 1 - sp.life / sp.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.fillStyle = '#065f46';
      ctx.fillRect(0, GROUND_Y, CANVAS_W, CANVAS_H - GROUND_Y);
      ctx.fillStyle = '#10b981';
      ctx.fillRect(0, GROUND_Y, CANVAS_W, 8);

      // Grand Palace Silhouette behind Martha
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(270, 225, 260, 131);
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.moveTo(255, 225);
      ctx.lineTo(400, 175);
      ctx.lineTo(545, 225);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#475569';
      for (let i = 0; i < 5; i++) {
        ctx.fillRect(290 + i * 51, 232, 16, 124);
      }
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(305, 206, 190, 20);
      ctx.fillStyle = '#09090b';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('DIÁRIO OFICIAL • NOMEADA!', 400, 220);

      // Podium
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(350, GROUND_Y - 26, 100, 26);
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(350, GROUND_Y - 26, 100, 5);
      ctx.fillStyle = '#78350f';
      ctx.font = 'bold 13px monospace';
      ctx.fillText('1º LUGAR', 400, GROUND_Y - 9);

      // Little decorative sunflowers next to the podium
      ctx.font = '24px system-ui, sans-serif';
      ctx.fillText('🌻', 322, GROUND_Y - 4);
      ctx.fillText('🌻', 478, GROUND_Y - 4);

      // Jumping happy Martha on podium!
      const bounce = Math.abs(Math.sin(eng.elapsed * 5.2)) * 22;
      drawCharacter(ctx, 385, GROUND_Y - 68 - bounce, 1, 0, false, true);

      // Top celebratory banner
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 26px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.shadowColor = 'rgba(250, 204, 21, 0.55)';
      ctx.shadowBlur = 16;
      ctx.fillText('🎆 MARTHA — NOVA CONCURSADA! 🎆', CANVAS_W / 2, 54);
      ctx.shadowBlur = 0;
    };

    const renderGameplayCanvas = (ctx: CanvasRenderingContext2D) => {
      const eng = engineRef.current;
      const lvl = eng.levels[eng.levelIndex];
      const camX = eng.cameraX;

      const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
      sky.addColorStop(0, lvl.skyTop);
      sky.addColorStop(1, lvl.skyBottom);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      if (lvl.index === 2) {
        for (let i = 0; i < 24; i++) {
          const sx = ((i * 113 - camX * 0.1) % CANVAS_W + CANVAS_W) % CANVAS_W;
          const sy = 18 + (i * 29) % 130;
          ctx.fillStyle = `rgba(255,255,255,${0.3 + 0.5 * Math.abs(Math.sin(eng.elapsed * 2 + i))})`;
          ctx.fillRect(sx, sy, 2, 2);
        }
      }

      ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
      for (let i = 0; i < 9; i++) {
        const cx = ((i * 240 - camX * 0.25) % (CANVAS_W + 240) + (CANVAS_W + 240)) % (CANVAS_W + 240) - 100;
        const cy = 48 + (i % 3) * 34;
        ctx.beginPath();
        ctx.arc(cx, cy, 20, 0, Math.PI * 2);
        ctx.arc(cx + 18, cy - 8, 24, 0, Math.PI * 2);
        ctx.arc(cx + 40, cy, 18, 0, Math.PI * 2);
        ctx.fill();
      }

      for (let i = 0; i < 8; i++) {
        const hx = ((i * 280 - camX * 0.45) % (CANVAS_W + 320) + (CANVAS_W + 320)) % (CANVAS_W + 320) - 160;
        const radius = i % 2 === 0 ? 105 : 72;
        ctx.fillStyle = i % 2 === 0 ? lvl.hillColor : lvl.hillDark;
        ctx.beginPath();
        ctx.arc(hx, GROUND_Y + 15, radius, Math.PI, 0);
        ctx.fill();
      }

      ctx.save();
      ctx.translate(-camX, 0);

      let cursor = 0;
      const drawGroundSegment = (xStart: number, xEnd: number) => {
        if (xEnd <= xStart) return;
        const segW = xEnd - xStart;
        ctx.fillStyle = '#92400e';
        ctx.fillRect(xStart, GROUND_Y, segW, CANVAS_H - GROUND_Y);
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 2;
        for (let bx = Math.floor(xStart / 32) * 32; bx < xEnd; bx += 32) {
          ctx.strokeRect(bx, GROUND_Y + 14, 32, 24);
          ctx.strokeRect(bx + 16, GROUND_Y + 38, 32, 24);
        }
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(xStart, GROUND_Y, segW, 14);
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(xStart, GROUND_Y, segW, 4);
      };

      for (const gap of lvl.gaps) {
        drawGroundSegment(cursor, gap.start);
        cursor = gap.end;
      }
      drawGroundSegment(cursor, lvl.width);

      for (const plat of lvl.platforms) {
        const py = plat.y - (plat.bumpOffset || 0);
        if (plat.kind === 'question') {
          ctx.fillStyle = plat.hit ? '#78716c' : '#f59e0b';
          ctx.fillRect(plat.x, py, plat.w, plat.h);
          ctx.strokeStyle = plat.hit ? '#44403c' : '#fef08a';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(plat.x + 1.5, py + 1.5, plat.w - 3, plat.h - 3);
          ctx.fillStyle = plat.hit ? '#d6d3d1' : '#ffffff';
          ctx.font = 'bold 20px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(plat.hit ? '✓' : '?', plat.x + plat.w / 2, py + 25);
        } else if (plat.kind === 'stone') {
          ctx.fillStyle = '#64748b';
          ctx.fillRect(plat.x, py, plat.w, plat.h);
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 2;
          ctx.strokeRect(plat.x + 1, py + 1, plat.w - 2, plat.h - 2);
          ctx.fillStyle = '#94a3b8';
          ctx.fillRect(plat.x + 3, py + 3, plat.w - 6, 4);
        } else {
          ctx.fillStyle = '#b45309';
          ctx.fillRect(plat.x, py, plat.w, plat.h);
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 2;
          ctx.strokeRect(plat.x + 1, py + 1, plat.w - 2, plat.h - 2);
          ctx.fillStyle = '#d97706';
          ctx.fillRect(plat.x + 3, py + 3, plat.w - 6, 4);
        }
      }

      for (const item of lvl.collectibles) {
        if (item.collected) continue;
        const bob = Math.sin(eng.elapsed * 5 + item.x * 0.05) * 4;
        ctx.font = '22px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(item.kind === 'book' ? '📘' : '⭐', item.x, item.y + bob + 8);
      }

      for (const en of lvl.enemies) {
        if (en.defeated) {
          if (en.defeatTimer < 0.45) {
            ctx.save();
            ctx.globalAlpha = 1 - en.defeatTimer / 0.45;
            ctx.font = '24px system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('💨', en.x + en.w / 2, en.y + en.h - 6);
            ctx.restore();
          }
          continue;
        }
        ctx.fillStyle = 'rgba(9, 9, 11, 0.72)';
        ctx.beginPath();
        ctx.roundRect(en.x - 10, en.y - 20, en.w + 20, 16, 6);
        ctx.fill();
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 10px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(en.label, en.x + en.w / 2, en.y - 9);

        const bounce = Math.abs(Math.sin(eng.elapsed * 8 + en.id)) * 3;
        ctx.font = '28px system-ui, sans-serif';
        ctx.fillText(en.emoji, en.x + en.w / 2, en.y + en.h - 4 - bounce);
      }

      if (lvl.goalType === 'pipe') {
        const px = lvl.goalX;
        ctx.fillStyle = 'rgba(9, 9, 11, 0.85)';
        ctx.beginPath();
        ctx.roundRect(px - 24, GROUND_Y - 112, 116, 26, 8);
        ctx.fill();
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#34d399';
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(lvl.goalLabel, px + 34, GROUND_Y - 95);

        ctx.fillStyle = '#16a34a';
        ctx.fillRect(px + 6, GROUND_Y - 56, 56, 56);
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(px + 14, GROUND_Y - 56, 10, 56);
        ctx.fillStyle = '#15803d';
        ctx.fillRect(px, GROUND_Y - 74, 68, 20);
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(px + 8, GROUND_Y - 72, 12, 16);
        ctx.strokeStyle = '#052e16';
        ctx.lineWidth = 2;
        ctx.strokeRect(px, GROUND_Y - 74, 68, 20);
        ctx.strokeRect(px + 6, GROUND_Y - 54, 56, 54);
      } else {
        const fx = lvl.goalX;
        ctx.fillStyle = '#64748b';
        ctx.fillRect(fx - 12, GROUND_Y - 20, 28, 20);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(fx, 104, 6, GROUND_Y - 124);
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(fx + 3, 100, 9, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#10b981';
        ctx.beginPath();
        ctx.moveTo(fx + 6, eng.flagY);
        ctx.lineTo(fx + 74, eng.flagY + 18);
        ctx.lineTo(fx + 6, eng.flagY + 36);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'left';
        ctx.fillText('POSSE', fx + 12, eng.flagY + 22);

        const bx = fx + 125;
        ctx.fillStyle = '#334155';
        ctx.fillRect(bx, GROUND_Y - 135, 195, 135);
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.moveTo(bx - 12, GROUND_Y - 135);
        ctx.lineTo(bx + 97, GROUND_Y - 185);
        ctx.lineTo(bx + 207, GROUND_Y - 135);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#09090b';
        ctx.beginPath();
        ctx.roundRect(bx + 72, GROUND_Y - 62, 50, 62, [25, 25, 0, 0]);
        ctx.fill();
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(bx + 15, GROUND_Y - 120, 165, 24);
        ctx.fillStyle = '#09090b';
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('LOCAL DA PROVA / POSSE', bx + 97, GROUND_Y - 104);
      }

      for (const sp of eng.sparks) {
        const alpha = Math.max(0, 1 - sp.life / sp.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = sp.color;
        ctx.fillRect(sp.x - sp.size / 2, sp.y - sp.size / 2, sp.size, sp.size);
        ctx.restore();
      }

      const p = eng.player;
      const blinkHide = p.invulnTimer > 0 && Math.floor(p.invulnTimer * 14) % 2 === 0;
      if (!blinkHide) {
        drawCharacter(ctx, p.x, p.y, p.facing, p.walkFrame, p.onGround, false);
        ctx.fillStyle = 'rgba(9, 9, 11, 0.72)';
        ctx.beginPath();
        ctx.roundRect(p.x - 13, p.y - 24, 56, 15, 6);
        ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('MARTHA', p.x + 15, p.y - 13);
      }

      for (const ft of eng.floatingTexts) {
        const alpha = Math.max(0, 1 - ft.life / ft.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = 'bold 14px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#09090b';
        ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      }

      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      update(dt);

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          if (engineRef.current.screen === 'victory') {
            renderVictoryCanvas(ctx);
          } else {
            renderGameplayCanvas(ctx);
          }
        }
      }

      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, [isOpen, resetPlayerForLevel, syncHud]);

  if (!isOpen) return null;

  const setVirtualKey = (key: 'left' | 'right' | 'jump', pressed: boolean) => {
    const keys = engineRef.current.keys;
    if (key === 'jump') {
      if (pressed && !keys.jump) keys.jumpPressed = true;
      keys.jump = pressed;
    } else {
      keys[key] = pressed;
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
        <div className="relative w-full max-w-4xl bg-zinc-950 border border-zinc-800 rounded-3xl shadow-2xl overflow-hidden my-auto">
          {/* Top Accent Bar */}
          <div className="h-1.5 w-full bg-gradient-to-r from-emerald-400 via-amber-400 to-rose-400" />

          {/* Header / HUD */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-3 bg-zinc-900/90 border-b border-zinc-800">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0">
                <Gamepad2 className="w-5 h-5 text-amber-400" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-bold text-zinc-100 truncate">
                  {screen === 'victory'
                    ? '🏆 Nomeação Conquistada!'
                    : screen === 'intro'
                    ? 'Surpresa Especial para Martha 🌻'
                    : hud.levelTitle}
                </h2>
                <p className="text-[11px] text-zinc-400 truncate">
                  {screen === 'intro'
                    ? 'Aceite o convite para jogar uma pequena aventura sobre a sua jornada'
                    : `⭐ ${hud.stars} • 📚 ${hud.studyBlocks} blocos • 🎯 ${hud.score} pts`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {screen !== 'intro' && (
                <button
                  onClick={startNewGame}
                  title="Reiniciar jornada"
                  className="p-2 rounded-xl bg-zinc-800/80 hover:bg-zinc-700 text-zinc-300 transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}
              <button
                onClick={toggleMute}
                title={muted ? 'Ativar som' : 'Silenciar som'}
                className="p-2 rounded-xl bg-zinc-800/80 hover:bg-zinc-700 text-zinc-300 transition-colors"
              >
                {muted ? <VolumeX className="w-4 h-4 text-zinc-500" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
              </button>
              <button
                onClick={onClose}
                title="Fechar"
                className="p-2 rounded-xl bg-zinc-800/80 hover:bg-red-500/20 hover:text-red-400 text-zinc-400 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Canvas Stage */}
          <div className="relative bg-zinc-950 select-none">
            <canvas
              ref={canvasRef}
              width={CANVAS_W}
              height={CANVAS_H}
              className="w-full h-auto block max-h-[60vh] object-contain mx-auto"
            />

            {/* INTRO / INVITATION OVERLAY (appears when Martha logs in!) */}
            {screen === 'intro' && (
              <div className="absolute inset-0 bg-zinc-950/90 backdrop-blur-sm flex flex-col items-center justify-center p-5 sm:p-8 text-center">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-bold uppercase tracking-widest mb-4 animate-pulse">
                  <Sparkles className="w-3.5 h-3.5" />
                  Convite Especial para Martha 🌻
                </div>
                <h3 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white">
                  Super Jornada da{' '}
                  <span className="bg-gradient-to-r from-emerald-400 via-amber-300 to-rose-400 bg-clip-text text-transparent">
                    Aprovação
                  </span>
                </h3>
                <p className="text-zinc-300 text-xs sm:text-sm max-w-lg mt-3 leading-relaxed">
                  Oi, <strong className="text-amber-300">Martha</strong>! Preparamos um joguinho especial sobre a sua
                  preparação — dos estudos e simulados até o grande dia da prova e a sua{' '}
                  <strong className="text-emerald-400">Nomeação</strong>. Você aceita jogar?
                </p>

                <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-[11px] text-zinc-400">
                  <span className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 font-mono">
                    ← → ou A / D: Andar
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 font-mono">
                    Espaço / ↑ / W: Pular
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 font-mono">
                    📱 Botões na tela no celular
                  </span>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    onClick={startNewGame}
                    className="px-7 py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-blue-600 hover:from-emerald-400 hover:to-blue-500 text-white font-extrabold text-sm sm:text-base shadow-xl shadow-emerald-500/25 flex items-center gap-2.5 transition-all active:scale-95 cursor-pointer"
                  >
                    <Play className="w-5 h-5 fill-current" />
                    ACEITAR E JOGAR
                  </button>
                  <button
                    onClick={onClose}
                    className="px-5 py-3.5 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-zinc-200 font-semibold text-xs sm:text-sm transition-colors cursor-pointer"
                  >
                    Agora não
                  </button>
                </div>
              </div>
            )}

            {/* STAGE CLEAR OVERLAY */}
            {screen === 'stage_clear' && (
              <div className="absolute inset-0 bg-zinc-950/65 backdrop-blur-[2px] flex items-center justify-center p-4">
                <div className="bg-zinc-900/95 border border-emerald-500/40 rounded-2xl px-6 py-5 text-center shadow-2xl max-w-md animate-in zoom-in-95 duration-200">
                  <div className="text-emerald-400 font-extrabold text-lg sm:text-2xl">{hud.clearTitle}</div>
                  <p className="text-zinc-200 text-xs sm:text-sm mt-2">{hud.clearMessage}</p>
                  <p className="text-zinc-500 text-[11px] mt-3 uppercase tracking-widest font-bold animate-pulse">
                    Carregando próxima fase...
                  </p>
                </div>
              </div>
            )}

            {/* FLAGPOLE SEQUENCE BANNER */}
            {screen === 'flag_sequence' && (
              <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-amber-500/95 text-zinc-950 font-extrabold px-5 py-2 rounded-full text-xs sm:text-sm shadow-xl animate-bounce whitespace-nowrap">
                🏆 PROVA CONCLUÍDA! INDO PARA A NOMEAÇÃO...
              </div>
            )}
          </div>

          {/* VICTORY MESSAGE CARD */}
          {screen === 'victory' ? (
            <div className="p-5 sm:p-7 bg-gradient-to-b from-zinc-900 to-zinc-950 border-t border-amber-500/30 text-center">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold uppercase tracking-widest mb-3">
                <Award className="w-4 h-4 text-amber-400" />
                Nova Concursada • Nomeada!
              </div>

              <h3 className="text-xl sm:text-2xl font-extrabold text-white">
                Parabéns, <span className="text-amber-300">Martha</span>! 🎉🌻
              </h3>

              <p className="text-zinc-200 text-sm sm:text-base max-w-2xl mx-auto mt-3 leading-relaxed">
                Você estudou, passou por todas as fases e chegou até a prova.{' '}
                <strong className="text-amber-300">Você fez tudo o que podia!</strong> Todo o esforço já está guardado com você.
                Agora é só <strong className="text-emerald-300">descansar</strong>,{' '}
                <strong className="text-blue-300">se divertir</strong> e{' '}
                <strong className="text-emerald-300">se preparar com tranquilidade para a prova</strong> — porque{' '}
                <strong className="text-white underline decoration-emerald-400 underline-offset-4">vai dar tudo certo</strong>!
              </p>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-xs">
                <span className="px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-amber-300 font-bold flex items-center gap-1.5">
                  <Trophy className="w-3.5 h-3.5" /> {hud.score} pontos
                </span>
                <span className="px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-emerald-300 font-bold">
                  📚 {hud.studyBlocks} blocos de estudo
                </span>
                <span className="px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-blue-300 font-bold">
                  ✅ 3/3 fases vencidas
                </span>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  onClick={startNewGame}
                  className="px-5 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  Jogar Novamente
                </button>
                <button
                  onClick={handleVaiDarTudoCerto}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 via-amber-500 to-rose-500 hover:from-emerald-400 hover:to-rose-400 text-white text-sm font-extrabold flex items-center gap-2 shadow-lg shadow-amber-500/25 transition-all active:scale-95 cursor-pointer"
                >
                  <Heart className="w-4 h-4 fill-current" />
                  Vai dar tudo certo!
                </button>
              </div>
            </div>
          ) : (
            /* CONTROLS FOOTER (Touch-friendly + Keyboard Hint) */
            <div className="px-4 py-3 bg-zinc-900/90 border-t border-zinc-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onPointerDown={(e) => { e.preventDefault(); setVirtualKey('left', true); }}
                  onPointerUp={() => setVirtualKey('left', false)}
                  onPointerLeave={() => setVirtualKey('left', false)}
                  onPointerCancel={() => setVirtualKey('left', false)}
                  className="w-12 h-11 rounded-xl bg-zinc-800 hover:bg-zinc-700 active:bg-emerald-500/30 border border-zinc-700 text-zinc-100 flex items-center justify-center touch-none select-none"
                  aria-label="Andar para esquerda"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onPointerDown={(e) => { e.preventDefault(); setVirtualKey('right', true); }}
                  onPointerUp={() => setVirtualKey('right', false)}
                  onPointerLeave={() => setVirtualKey('right', false)}
                  onPointerCancel={() => setVirtualKey('right', false)}
                  className="w-12 h-11 rounded-xl bg-zinc-800 hover:bg-zinc-700 active:bg-emerald-500/30 border border-zinc-700 text-zinc-100 flex items-center justify-center touch-none select-none"
                  aria-label="Andar para direita"
                >
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>

              <p className="hidden sm:block text-xs text-zinc-400 text-center">
                Bata nos blocos <strong className="text-amber-400">?</strong>, pule sobre as distrações e siga até a <strong className="text-emerald-400">Nomeação</strong>!
              </p>

              <button
                type="button"
                onPointerDown={(e) => { e.preventDefault(); setVirtualKey('jump', true); }}
                onPointerUp={() => setVirtualKey('jump', false)}
                onPointerLeave={() => setVirtualKey('jump', false)}
                onPointerCancel={() => setVirtualKey('jump', false)}
                className="px-5 h-11 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-400 text-white font-bold text-xs sm:text-sm flex items-center gap-1.5 shadow-lg shadow-emerald-500/20 touch-none select-none"
                aria-label="Pular"
              >
                <ArrowUp className="w-4 h-4" />
                PULAR
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Chuva de "Eu te adoro, Girassol!", corações e girassóis ao clicar em "Vai dar tudo certo!" */}
      {showLoveRain && <SunflowerLoveRainOverlay onFinish={handleFinishLoveRain} />}
    </>
  );
}
