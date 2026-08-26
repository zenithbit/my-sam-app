"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import {
  Spade,
  Heart,
  Diamond,
  Club,
  Zap,
  Settings,
  UserPlus,
  Share2,
  RotateCcw,
  Undo2,
  X,
  Crown,
  TrendingDown,
  Check,
  CheckCircle2,
  AlertCircle,
  History,
  Layers,
  type LucideIcon,
} from "lucide-react";
import { syncMatch } from "@/lib/sync-match";

const STORAGE_KEY = "sam-loc-game";
const MIN_PLAYERS = 2;
const MAX_PLAYERS = 5;
const DEFAULT_NAMES = ["Cường", "Phúc", "Sơn", "Chiến", "Hùng"];
const NAME_POOL = ["Cường", "Phúc", "Sơn", "Chiến", "Hùng"];
const PLAYER_SUITS: LucideIcon[] = [Spade, Heart, Diamond, Club];
const HEADER_SUITS = [Club, Diamond, Spade, Heart] as const;
const QUICK_VALUES = [1, 2, 5, 10] as const;

const GRID_COLS: Record<number, string> = {
  2: "grid-cols-2",
  3: "grid-cols-3",
  4: "grid-cols-4",
  5: "grid-cols-5",
};

interface GameState {
  names: string[];
  totals: number[];
  history: number[][];
  matchId?: string;
}

type PresetType = "sam" | "bat-sam" | "tu-quy";

interface PresetModal {
  type: PresetType;
  player1: number | null;
  player2: number | null;
}

const PRESET_CONFIG: Record<
  PresetType,
  {
    label: string;
    Icon: LucideIcon;
    twoPlayers: boolean;
    p1Label: string;
    p2Label?: string;
    accent: string;
    accentBg: string;
    accentBorder: string;
    iconColor: string;
    sel1Class: string;
    sel2Class?: string;
  }
> = {
  sam: {
    label: "Sâm thắng",
    Icon: Spade,
    twoPlayers: false,
    p1Label: "Ai sâm (thắng)?",
    accent: "text-emerald",
    accentBg: "bg-emerald/10",
    accentBorder: "border-emerald/20",
    iconColor: "text-emerald",
    sel1Class: "bg-emerald text-white ring-2 ring-emerald/40",
  },
  "bat-sam": {
    label: "Bắt sâm",
    Icon: Zap,
    twoPlayers: true,
    p1Label: "Ai bắt được?",
    p2Label: "Ai bị bắt?",
    accent: "text-blue",
    accentBg: "bg-blue/10",
    accentBorder: "border-blue/20",
    iconColor: "text-blue",
    sel1Class: "bg-emerald text-white ring-2 ring-emerald/40",
    sel2Class: "bg-rose text-white ring-2 ring-rose/40",
  },
  "tu-quy": {
    label: "Tứ quý chặt 2",
    Icon: Diamond,
    twoPlayers: true,
    p1Label: "Ai chặt (Tứ quý)?",
    p2Label: "Ai bị chặt?",
    accent: "text-amber",
    accentBg: "bg-amber/10",
    accentBorder: "border-amber/20",
    iconColor: "text-amber",
    sel1Class: "bg-emerald text-white ring-2 ring-emerald/40",
    sel2Class: "bg-rose text-white ring-2 ring-rose/40",
  },
};

function computePreset(
  type: PresetType,
  p1: number,
  p2: number | null,
  count: number
): number[] {
  const scores = Array<number>(count).fill(0);
  switch (type) {
    case "sam":
      for (let i = 0; i < count; i++) {
        scores[i] = i === p1 ? 20 * (count - 1) : -20;
      }
      break;
    case "bat-sam":
      if (p2 !== null) {
        scores[p1] = 20 * (count - 1);
        scores[p2] = -(20 * (count - 1));
      }
      break;
    case "tu-quy":
      if (p2 !== null) {
        scores[p1] = 20;
        scores[p2] = -20;
      }
      break;
  }
  return scores;
}

function presetHint(type: PresetType, count: number): string {
  switch (type) {
    case "sam":
      return `+${20 * (count - 1)} / −20`;
    case "bat-sam":
      return `+${20 * (count - 1)} / −${20 * (count - 1)}`;
    case "tu-quy":
      return "+20 / −20";
  }
}

function defaultState(): GameState {
  return {
    names: [...DEFAULT_NAMES],
    totals: Array(DEFAULT_NAMES.length).fill(0),
    history: [],
  };
}

function loadState(): GameState {
  if (typeof window === "undefined") return defaultState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return defaultState();
}

function scoreClass(n: number) {
  if (n > 0) return "text-emerald";
  if (n < 0) return "text-rose/90";
  return "text-muted";
}

function fmt(n: number) {
  return n > 0 ? `+${n}` : String(n);
}

function suitIconColor(i: number) {
  const idx = i % PLAYER_SUITS.length;
  return idx === 1 || idx === 2 ? "text-rose/60" : "text-muted";
}

function AnimatedScore({ value, className = "" }: { value: number; className?: string }) {
  const [pop, setPop] = useState(false);
  const prev = useRef(value);

  useEffect(() => {
    if (prev.current !== value) {
      setPop(true);
      const t = setTimeout(() => setPop(false), 200);
      prev.current = value;
      return () => clearTimeout(t);
    }
  }, [value]);

  return (
    <span
      className={`tabular-nums transition-colors duration-200 ${pop ? "animate-score-pop" : ""} ${scoreClass(value)} ${className}`}
    >
      {fmt(value)}
    </span>
  );
}

export default function Home() {
  const [state, setState] = useState<GameState>(defaultState);
  const [inputs, setInputs] = useState<string[]>(Array(DEFAULT_NAMES.length).fill(""));
  const [error, setError] = useState("");
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editingName, setEditingName] = useState("");
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [preset, setPreset] = useState<PresetModal | null>(null);
  const [showCopied, setShowCopied] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [activeInputIdx, setActiveInputIdx] = useState<number | null>(null);
  const [pressedAction, setPressedAction] = useState<PresetType | null>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const settingsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const loaded = loadState();
    setState(loaded);
    setInputs(Array(loaded.names.length).fill(""));
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  useEffect(() => {
    if (editingIndex !== null) nameInputRef.current?.focus();
  }, [editingIndex]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (settingsRef.current && !settingsRef.current.contains(e.target as Node)) {
        setShowSettings(false);
      }
    }
    if (showSettings) document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showSettings]);

  const count = state.names.length;
  const gameStarted = state.history.length > 0;
  const canAdd = count < MAX_PLAYERS && !gameStarted;
  const canRemove = count > MIN_PLAYERS && !gameStarted;

  const rankings = state.names
    .map((name, i) => ({ i, name, total: state.totals[i] }))
    .sort((a, b) => b.total - a.total);
  const rankMap = new Map(rankings.map((p, rank) => [p.i, rank + 1]));
  const leaderIdx = gameStarted ? rankings[0].i : null;
  const lastIdx = gameStarted && count > 1 ? rankings[rankings.length - 1].i : null;

  function addPlayer() {
    if (!canAdd) return;
    const taken = new Set(state.names);
    const name = NAME_POOL.find((n) => !taken.has(n)) ?? `Người ${count + 1}`;
    setState((prev) => ({
      ...prev,
      names: [...prev.names, name],
      totals: [...prev.totals, 0],
    }));
    setInputs((prev) => [...prev, ""]);
  }

  function removePlayer(idx: number) {
    if (!canRemove) return;
    setState((prev) => ({
      ...prev,
      names: prev.names.filter((_, i) => i !== idx),
      totals: prev.totals.filter((_, i) => i !== idx),
      history: prev.history.map((round) => round.filter((_, i) => i !== idx)),
    }));
    setInputs((prev) => prev.filter((_, i) => i !== idx));
  }

  function startEditName(idx: number) {
    setEditingIndex(idx);
    setEditingName(state.names[idx]);
  }

  function commitName() {
    if (editingIndex === null) return;
    const name =
      editingName.trim() ||
      (NAME_POOL[editingIndex] ?? `Người ${editingIndex + 1}`);
    setState((prev) => {
      const names = [...prev.names];
      names[editingIndex] = name;
      return { ...prev, names };
    });
    setEditingIndex(null);
  }

  function handleInput(idx: number, val: string) {
    setActiveInputIdx(idx);
    setInputs((prev) => {
      const next = [...prev];
      next[idx] = val;
      return next;
    });
    setError("");
  }

  function adjustInput(idx: number, delta: number) {
    setActiveInputIdx(idx);
    setInputs((prev) => {
      const next = [...prev];
      const current = parseFloat(next[idx]) || 0;
      next[idx] = String(current + delta);
      return next;
    });
    setError("");
  }

  function applyQuickValue(val: number) {
    const idx = activeInputIdx ?? 0;
    adjustInput(idx, val);
  }

  function toggleSign(idx: number) {
    setActiveInputIdx(idx);
    setInputs((prev) => {
      const next = [...prev];
      const raw = next[idx].trim();
      if (raw === "" || raw === "-") {
        next[idx] = raw === "-" ? "" : "-";
        return next;
      }
      const n = parseFloat(raw);
      if (!isNaN(n)) {
        next[idx] = n === 0 ? "" : String(-n);
      } else {
        next[idx] = raw.startsWith("-") ? raw.slice(1) : `-${raw}`;
      }
      return next;
    });
    setError("");
  }

  function balancePlayer(idx: number) {
    setActiveInputIdx(idx);
    const othersSum = inputs.reduce((sum, v, i) => {
      if (i === idx) return sum;
      const n = parseFloat(v);
      return sum + (isNaN(n) ? 0 : n);
    }, 0);
    const balanced = -othersSum;
    setInputs((prev) => {
      const next = [...prev];
      next[idx] = balanced === 0 ? "" : String(balanced);
      return next;
    });
    setError("");
  }

  function handleFocus(e: React.FocusEvent<HTMLInputElement>, idx: number) {
    setActiveInputIdx(idx);
    e.target.select();
  }

  function handleCommit() {
    const parsed = inputs.map((v) => {
      const n = parseFloat(v);
      return isNaN(n) ? 0 : n;
    });
    const sum = parsed.reduce((a, b) => a + b, 0);
    if (sum !== 0) {
      setError(`Tổng điểm = ${sum}. Phải bằng 0 để xác nhận ván.`);
      return;
    }
    setState((prev) => {
      const matchId = prev.matchId ?? crypto.randomUUID();
      const next: GameState = {
        ...prev,
        matchId,
        totals: prev.totals.map((t, i) => t + parsed[i]),
        history: [...prev.history, parsed],
      };
      void syncMatch({
        id: matchId,
        names: next.names,
        totals: next.totals,
        history: next.history,
        status: "in_progress",
      });
      return next;
    });
    setInputs(Array(count).fill(""));
    setError("");
  }

  function handleUndo() {
    setState((prev) => {
      if (prev.history.length === 0) return prev;
      const last = prev.history[prev.history.length - 1];
      const next: GameState = {
        ...prev,
        totals: prev.totals.map((t, i) => t - last[i]),
        history: prev.history.slice(0, -1),
      };
      if (next.matchId && next.history.length > 0) {
        void syncMatch({
          id: next.matchId,
          names: next.names,
          totals: next.totals,
          history: next.history,
          status: "in_progress",
        });
      }
      return next;
    });
  }

  function handleReset() {
    setState((prev) => {
      if (prev.matchId && prev.history.length > 0) {
        void syncMatch({
          id: prev.matchId,
          names: prev.names,
          totals: prev.totals,
          history: prev.history,
          status: "completed",
        });
      }
      return {
        names: [...prev.names],
        totals: Array(prev.names.length).fill(0),
        history: [],
      };
    });
    setInputs(Array(count).fill(""));
    setError("");
    setShowResetConfirm(false);
  }

  const presetCfg = preset ? PRESET_CONFIG[preset.type] : null;
  const presetReady =
    preset !== null &&
    preset.player1 !== null &&
    (!presetCfg?.twoPlayers || preset.player2 !== null);
  const previewScores =
    presetReady && preset && preset.player1 !== null
      ? computePreset(preset.type, preset.player1, preset.player2, count)
      : null;

  function selectPresetPlayer(slot: 1 | 2, idx: number) {
    setPreset((prev) => {
      if (!prev) return prev;
      if (slot === 1) {
        if (prev.player2 === idx) return prev;
        return { ...prev, player1: idx };
      }
      if (prev.player1 === idx) return prev;
      return { ...prev, player2: idx };
    });
  }

  function applyPreset() {
    if (!presetReady || !preset || preset.player1 === null) return;
    const scores = computePreset(preset.type, preset.player1, preset.player2, count);
    setInputs(scores.map(String));
    setPreset(null);
    setError("");
  }

  const openPreset = useCallback((type: PresetType) => {
    setPressedAction(type);
    setTimeout(() => setPressedAction(null), 150);
    setPreset({ type, player1: null, player2: null });
  }, []);

  function buildShareText(): string {
    const sorted = state.names
      .map((name, i) => ({ name, total: state.totals[i] }))
      .sort((a, b) => b.total - a.total);
    const medals = ["🥇", "🥈", "🥉"];
    const maxNameLen = Math.max(...sorted.map((p) => p.name.length));
    const lines = sorted.map((p, i) => {
      const rank = i < 3 ? medals[i] : `${i + 1}. `;
      const score = p.total > 0 ? `+${p.total}` : String(p.total);
      return `${rank} ${p.name.padEnd(maxNameLen)}  ${score}`;
    });
    const header = `♣ Sâm Lốc · ${state.history.length} ván ♦`;
    const divider = "─".repeat(26);
    return [header, divider, ...lines, divider].join("\n");
  }

  async function handleShare() {
    const text = buildShareText();
    setShowSettings(false);
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ text });
        return;
      } catch {}
    }
    try {
      await navigator.clipboard.writeText(text);
    } catch {}
    setShowCopied(true);
    setTimeout(() => setShowCopied(false), 2000);
  }

  const inputSum = inputs.reduce((a, v) => {
    const n = parseFloat(v);
    return a + (isNaN(n) ? 0 : n);
  }, 0);
  const hasAnyInput = inputs.some((v) => v !== "");
  const sumOk = inputSum === 0 && hasAnyInput;

  const balanceValue =
    activeInputIdx !== null
      ? -inputs.reduce((sum, v, i) => {
          if (i === activeInputIdx) return sum;
          const n = parseFloat(v);
          return sum + (isNaN(n) ? 0 : n);
        }, 0)
      : 0;

  const historyGrid = { gridTemplateColumns: `2.5rem repeat(${count}, 1fr)` };

  const subtitle = gameStarted
    ? `${state.history.length} ván · ${count} người chơi`
    : `${count} người chơi · Chưa bắt đầu`;

  return (
    <div className="min-h-screen bg-game flex flex-col">
      <div className="flex-1 w-full max-w-lg mx-auto px-4 pt-4 pb-36 lg:pb-8">

        {/* Header */}
        <header className="flex items-start justify-between gap-3 mb-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1.5">
              {HEADER_SUITS.map((SuitIcon, i) => (
                <SuitIcon
                  key={i}
                  className={`w-3 h-3 ${i === 1 || i === 3 ? "text-rose/40" : "text-muted"}`}
                  strokeWidth={2}
                />
              ))}
            </div>
            <h1 className="heading-display text-foreground">
              Bảng Điểm Sâm Lốc
            </h1>
            <p className="text-xs text-muted mt-1 font-medium">{subtitle}</p>
          </div>

          <div className="relative shrink-0" ref={settingsRef}>
            <button
              type="button"
              className="w-11 h-11 flex items-center justify-center rounded-2xl game-card-elevated text-muted hover:text-foreground hover:border-white/10 active:scale-95 transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/20"
              onClick={() => setShowSettings((v) => !v)}
              aria-label="Cài đặt"
            >
              <Settings className="w-[18px] h-[18px]" strokeWidth={2} />
            </button>

            {showSettings && (
              <div className="absolute right-0 top-full mt-2 w-52 game-card-elevated shadow-2xl shadow-black/60 overflow-hidden z-40 animate-card-enter">
                <button
                  type="button"
                  className="w-full px-4 py-3.5 flex items-center gap-2.5 text-sm font-medium text-foreground/80 hover:bg-white/[0.04] transition-colors duration-200 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  onClick={handleShare}
                  disabled={state.history.length === 0}
                >
                  <Share2 className="w-4 h-4 text-muted" strokeWidth={2} />
                  Chia sẻ kết quả
                </button>
                <button
                  type="button"
                  className="w-full px-4 py-3.5 flex items-center gap-2.5 text-sm font-medium text-rose/90 hover:bg-rose-500/[0.06] transition-colors duration-200 border-t border-white/[0.06] cursor-pointer"
                  onClick={() => {
                    setShowSettings(false);
                    setShowResetConfirm(true);
                  }}
                >
                  <RotateCcw className="w-4 h-4" strokeWidth={2} />
                  Trận mới
                </button>
              </div>
            )}
          </div>
        </header>

        {/* Scoreboard */}
        <section className="mb-3">
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide snap-x snap-mandatory lg:grid lg:grid-cols-5 lg:overflow-visible lg:gap-2">
            {state.names.map((name, i) => {
              const rank = rankMap.get(i) ?? i + 1;
              const isLeader = leaderIdx === i;
              const isLast = lastIdx === i && !isLeader;
              const isTopRank = rank === 1 && gameStarted;
              const SuitIcon = PLAYER_SUITS[i % PLAYER_SUITS.length];

              return (
                <div
                  key={`${name}-${i}`}
                  className={`relative shrink-0 w-[6.75rem] snap-start lg:w-auto animate-card-enter rounded-2xl border p-3 transition-all duration-300 cursor-default ${
                    isLeader
                      ? "border-emerald/25 bg-emerald/5 animate-leader-glow"
                      : isLast
                      ? "border-rose/12 bg-rose/[0.02]"
                      : "border-white/[0.06] bg-card"
                  }`}
                >
                  {canRemove && (
                    <button
                      type="button"
                      className="absolute top-1.5 right-1.5 w-6 h-6 flex items-center justify-center rounded-full text-muted hover:text-rose hover:bg-rose-500/10 active:scale-90 transition-all duration-200 cursor-pointer"
                      onClick={() => removePlayer(i)}
                      aria-label={`Xóa ${name}`}
                    >
                      <X className="w-3 h-3" strokeWidth={2.5} />
                    </button>
                  )}

                  <div className="flex items-center gap-1.5 mb-1.5">
                    <SuitIcon className={`w-3.5 h-3.5 ${suitIconColor(i)}`} strokeWidth={2} />
                    <span
                      className={`text-[10px] font-bold tabular-nums ${
                        isTopRank ? "text-gold" : "text-muted"
                      }`}
                    >
                      #{rank}
                    </span>
                    {isTopRank && (
                      <Crown className="w-3 h-3 text-gold/70" strokeWidth={2} />
                    )}
                  </div>

                  {editingIndex === i ? (
                    <input
                      ref={nameInputRef}
                      className="w-full text-sm font-bold border-b border-blue/50 outline-none bg-transparent text-foreground mb-1.5 focus-visible:ring-2 focus-visible:ring-blue/30 rounded-sm"
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      onBlur={commitName}
                      onKeyDown={(e) => e.key === "Enter" && commitName()}
                      maxLength={10}
                    />
                  ) : (
                    <button
                      type="button"
                      className="text-sm font-bold text-foreground/80 truncate w-full text-left mb-1.5 hover:text-foreground transition-colors duration-200 cursor-pointer"
                      onClick={() => startEditName(i)}
                      title="Nhấn để đổi tên"
                    >
                      {name}
                    </button>
                  )}

                  <div className="score-display">
                    <AnimatedScore value={state.totals[i]} />
                  </div>

                  {isLeader && gameStarted && (
                    <p className="flex items-center gap-0.5 mt-1.5 text-[10px] font-semibold text-emerald/80">
                      <Crown className="w-2.5 h-2.5" strokeWidth={2.5} />
                      Dẫn đầu
                    </p>
                  )}
                  {isLast && gameStarted && (
                    <p className="flex items-center gap-0.5 mt-1.5 text-[10px] font-semibold text-rose/50">
                      <TrendingDown className="w-2.5 h-2.5" strokeWidth={2.5} />
                      Cuối bảng
                    </p>
                  )}
                </div>
              );
            })}

            {canAdd && (
              <button
                type="button"
                className="shrink-0 w-[6.75rem] snap-start lg:w-auto animate-card-enter rounded-2xl border border-dashed border-white/[0.1] p-3 flex flex-col items-center justify-center gap-1.5 min-h-[6.5rem] text-muted hover:text-blue hover:border-blue/30 hover:bg-blue/5 active:scale-[0.98] transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue/25"
                onClick={addPlayer}
                aria-label={`Thêm người chơi (${count}/${MAX_PLAYERS})`}
              >
                <UserPlus className="w-5 h-5" strokeWidth={2} />
                <span className="text-xs font-bold">Thêm</span>
                <span className="text-[10px] font-medium tabular-nums opacity-60">
                  {count}/{MAX_PLAYERS}
                </span>
              </button>
            )}
          </div>
        </section>

        {/* Input section */}
        <section className="game-card p-4 mb-3">
          <p className="label-caps mb-3">
            Nhập kết quả ván
          </p>

          {/* Preset actions */}
          <div className="grid grid-cols-3 gap-2 mb-3">
            {(Object.entries(PRESET_CONFIG) as [PresetType, (typeof PRESET_CONFIG)[PresetType]][]).map(
              ([type, cfg]) => {
                const { Icon } = cfg;
                return (
                  <button
                    key={type}
                    type="button"
                    className={`flex flex-col items-center gap-1 rounded-xl border px-1.5 py-2.5 transition-all duration-200 active:scale-[0.96] cursor-pointer ${cfg.accentBg} ${cfg.accentBorder} hover:border-opacity-40 ${
                      pressedAction === type ? "animate-action-press" : ""
                    }`}
                    onClick={() => openPreset(type)}
                  >
                    <Icon className={`w-5 h-5 ${cfg.iconColor}`} strokeWidth={2} />
                    <span className="text-[10px] font-bold text-foreground leading-tight text-center">
                      {cfg.label}
                    </span>
                    <span className={`text-[9px] font-medium tabular-nums ${cfg.accent} opacity-50`}>
                      {presetHint(type, count)}
                    </span>
                  </button>
                );
              }
            )}
          </div>

          {/* Player input rows */}
          <div className="space-y-1.5 lg:grid lg:grid-cols-2 lg:gap-1.5 lg:space-y-0">
            {state.names.map((name, i) => {
              const inputVal = inputs[i] ?? "";
              const parsed = parseFloat(inputVal);
              const displayScore = isNaN(parsed) ? 0 : parsed;
              const isActive = activeInputIdx === i;

              return (
                <div
                  key={i}
                  className={`flex items-center gap-2 rounded-xl px-3 py-2 transition-all duration-150 cursor-pointer ${
                    isActive
                      ? "bg-white/[0.05] ring-1 ring-blue/25"
                      : "bg-white/[0.02]"
                  }`}
                  onClick={() => setActiveInputIdx(i)}
                >
                  <span className="flex-1 min-w-0 text-sm font-semibold text-foreground/80 leading-snug">
                    {name}
                  </span>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      className={`min-w-10 min-h-10 rounded-xl game-card-elevated flex items-center justify-center active:scale-95 transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/20 ${
                        displayScore < 0
                          ? "text-rose bg-rose/10 hover:bg-rose/15"
                          : "text-muted hover:bg-white/[0.06] hover:text-foreground"
                      }`}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleSign(i);
                      }}
                      aria-label={`Đảo dấu điểm ${name}`}
                      title="Đảo dấu (+/−)"
                    >
                      <span className="text-sm font-black leading-none">±</span>
                    </button>

                    <input
                      className={`input-field w-[5rem] h-10 px-2 text-center text-base font-black placeholder:text-muted/50 tabular-nums ${scoreClass(displayScore)}`}
                      type="text"
                      inputMode="numeric"
                      placeholder="0"
                      value={inputVal}
                      onChange={(e) => handleInput(i, e.target.value)}
                      onFocus={(e) => handleFocus(e, i)}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Quick values */}
          <div className="mt-2.5 space-y-1.5">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] text-muted font-medium shrink-0 w-8">+</span>
              {QUICK_VALUES.map((v) => (
                <button
                  key={`plus-${v}`}
                  type="button"
                  className="flex-1 min-h-9 rounded-lg bg-white/[0.03] border border-white/[0.06] text-xs font-bold text-muted hover:bg-blue/10 hover:text-blue hover:border-blue/15 active:scale-95 transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue/25"
                  onClick={() => applyQuickValue(v)}
                >
                  +{v}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] text-rose/70 font-bold shrink-0 w-8">−</span>
              {QUICK_VALUES.map((v) => (
                <button
                  key={`minus-${v}`}
                  type="button"
                  className="flex-1 min-h-9 rounded-lg bg-rose/[0.04] border border-rose/10 text-xs font-bold text-rose/80 hover:bg-rose/10 hover:border-rose/20 active:scale-95 transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose/25"
                  onClick={() => applyQuickValue(-v)}
                >
                  −{v}
                </button>
              ))}
            </div>
            {activeInputIdx !== null && inputSum !== 0 && (
              <button
                type="button"
                className="w-full min-h-9 rounded-lg border border-gold/20 bg-gold/5 text-xs font-bold text-gold hover:bg-gold/10 active:scale-[0.99] transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/30"
                onClick={() => balancePlayer(activeInputIdx)}
              >
                Cân = 0 cho {state.names[activeInputIdx]} → {fmt(balanceValue)}
              </button>
            )}
          </div>

          {/* Validation */}
          {hasAnyInput && (
            <div
              className={`mt-2.5 rounded-xl px-3 py-2 border text-xs font-semibold flex items-center gap-2 transition-all duration-200 ${
                sumOk
                  ? "bg-emerald/5 border-emerald/15 text-emerald"
                  : "bg-rose/5 border-rose/15 text-rose"
              }`}
            >
              {sumOk ? (
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
              ) : (
                <AlertCircle className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
              )}
              {sumOk
                ? "Tổng ván hợp lệ (= 0)"
                : `Tổng lệch ${inputSum > 0 ? "+" : ""}${inputSum} · cần = 0`}
            </div>
          )}

          {error && (
            <p className="mt-2 text-xs font-medium text-rose flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
              {error}
            </p>
          )}

          {/* Desktop CTA */}
          <div className="hidden lg:flex items-center gap-2 mt-3">
            <button
              type="button"
              className="btn-commit flex-1 min-h-12 rounded-2xl text-sm tracking-wide active:scale-[0.98]"
              onClick={handleCommit}
              disabled={!sumOk}
            >
              XÁC NHẬN VÁN
            </button>
            <button
              type="button"
              className="btn-secondary min-h-12 px-4 text-sm active:scale-[0.98]"
              onClick={handleUndo}
              disabled={state.history.length === 0}
            >
              <span className="inline-flex items-center gap-1.5">
                <Undo2 className="w-4 h-4" strokeWidth={2} />
                Hoàn tác
              </span>
            </button>
            <button
              type="button"
              className="min-h-12 px-4 rounded-2xl border border-rose/15 text-rose/80 font-semibold text-sm hover:bg-rose/5 active:scale-[0.98] transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose/30"
              onClick={() => setShowResetConfirm(true)}
            >
              <span className="inline-flex items-center gap-1.5">
                <RotateCcw className="w-4 h-4" strokeWidth={2} />
                Đặt lại
              </span>
            </button>
          </div>
        </section>

        {/* History */}
        {state.history.length > 0 && (
          <section className="game-card overflow-hidden mb-3">
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/[0.06]">
              <p className="label-caps flex items-center gap-1.5">
                <History className="w-3.5 h-3.5" strokeWidth={2} />
                Lịch sử
              </p>
              <span className="text-xs font-semibold text-muted tabular-nums">
                {state.history.length} ván
              </span>
            </div>

            <div
              className="px-3 py-2 bg-white/[0.02] border-b border-white/[0.06] grid"
              style={historyGrid}
            >
              <span />
              {state.names.map((name, i) => (
                <span
                  key={i}
                  className="text-[10px] font-bold text-muted text-center truncate"
                >
                  {name}
                </span>
              ))}
            </div>

            <div className="divide-y divide-white/[0.04] max-h-40 overflow-y-auto">
              {[...state.history].reverse().map((round, ri) => {
                const vanNum = state.history.length - ri;
                return (
                  <div
                    key={ri}
                    className="grid px-3 py-2 items-center hover:bg-white/[0.02] transition-colors"
                    style={historyGrid}
                  >
                    <span className="text-[11px] font-bold text-muted tabular-nums">
                      V{vanNum}
                    </span>
                    {round.map((score, j) => (
                      <span
                        key={j}
                        className={`text-xs font-bold text-center tabular-nums ${scoreClass(score)}`}
                      >
                        {fmt(score)}
                      </span>
                    ))}
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>

      {/* Sticky mobile CTA */}
      <div className="fixed bottom-0 inset-x-0 z-30 lg:hidden">
        <div className="bg-gradient-to-t from-background via-background/95 to-transparent pt-3 px-4 pb-5">
          <button
            type="button"
            className="btn-commit w-full min-h-14 rounded-2xl text-sm tracking-widest active:scale-[0.98]"
            onClick={handleCommit}
            disabled={!sumOk}
          >
            XÁC NHẬN VÁN
          </button>
          <div className="flex gap-2 mt-2">
            <button
              type="button"
              className="btn-secondary flex-1 min-h-11 text-sm backdrop-blur-sm bg-card/95 active:scale-[0.98]"
              onClick={handleUndo}
              disabled={state.history.length === 0}
            >
              <span className="inline-flex items-center justify-center gap-1.5">
                <Undo2 className="w-3.5 h-3.5" strokeWidth={2} />
                Hoàn tác
              </span>
            </button>
            <button
              type="button"
              className="flex-1 min-h-11 rounded-xl border border-rose/15 bg-card/95 text-rose/80 font-semibold text-sm backdrop-blur-sm active:scale-[0.98] transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose/30"
              onClick={() => setShowResetConfirm(true)}
            >
              <span className="inline-flex items-center justify-center gap-1.5">
                <RotateCcw className="w-3.5 h-3.5" strokeWidth={2} />
                Đặt lại
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Reset modal */}
      {showResetConfirm && (
        <div className="modal-overlay fixed inset-0 flex items-center justify-center px-6 z-50">
          <div className="modal-panel animate-card-enter">
            <div className="flex justify-center gap-2 mb-4">
              {HEADER_SUITS.map((SuitIcon, i) => (
                <SuitIcon
                  key={i}
                  className={`w-5 h-5 ${i === 1 || i === 3 ? "text-rose/50" : "text-muted"}`}
                  strokeWidth={1.5}
                />
              ))}
            </div>
            <h3 className="heading-display text-foreground text-center mb-2">
              Bắt đầu trận mới?
            </h3>
            <p className="text-sm text-muted text-center mb-6 leading-relaxed">
              Toàn bộ điểm và lịch sử ván sẽ bị xóa. Danh sách người chơi được giữ nguyên.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                className="btn-ghost flex-1 min-h-12 active:scale-[0.98]"
                onClick={() => setShowResetConfirm(false)}
              >
                Hủy
              </button>
              <button
                type="button"
                className="btn-danger flex-1 min-h-12 active:scale-[0.98]"
                onClick={handleReset}
              >
                Xác nhận
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      <div
        className={`fixed bottom-28 lg:bottom-8 left-1/2 -translate-x-1/2 game-card-elevated text-foreground text-sm font-semibold px-5 py-3 shadow-xl transition-all duration-300 pointer-events-none z-50 flex items-center gap-2 ${
          showCopied ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
        }`}
      >
        <Check className="w-4 h-4 text-emerald" strokeWidth={2.5} />
        Đã sao chép
      </div>

      {/* Preset bottom sheet */}
      {preset && presetCfg && (
        <div
          className="modal-overlay fixed inset-0 flex items-end justify-center z-50 px-4 pb-6"
          onClick={(e) => e.target === e.currentTarget && setPreset(null)}
        >
          <div className="modal-panel w-full max-w-sm animate-card-enter !p-5">
            <div className="text-center mb-5">
              <presetCfg.Icon className={`w-7 h-7 mx-auto ${presetCfg.iconColor}`} strokeWidth={2} />
              <h3 className="text-base font-black text-foreground mt-2 tracking-tight">
                {presetCfg.label}
              </h3>
              <p className={`text-xs mt-0.5 tabular-nums ${presetCfg.accent} opacity-50`}>
                {presetHint(preset.type, count)}
              </p>
            </div>

            <p className="label-caps mb-2 !tracking-[0.12em]">
              {presetCfg.p1Label}
            </p>
            <div className={`grid ${GRID_COLS[count]} gap-2 mb-4`}>
              {state.names.map((name, i) => {
                const isSelected = preset.player1 === i;
                const isDisabled = preset.player2 === i;
                return (
                  <button
                    key={i}
                    type="button"
                    className={`py-3 rounded-xl text-sm font-bold transition-all duration-150 active:scale-[0.97] cursor-pointer ${
                      isSelected
                        ? presetCfg.sel1Class
                        : isDisabled
                        ? "bg-white/[0.03] text-muted cursor-not-allowed"
                        : "bg-white/[0.04] text-foreground/80 hover:bg-white/[0.07]"
                    }`}
                    onClick={() => !isDisabled && selectPresetPlayer(1, i)}
                  >
                    {name}
                  </button>
                );
              })}
            </div>

            {presetCfg.twoPlayers && (
              <>
                <p className="label-caps mb-2 !tracking-[0.12em]">
                  {presetCfg.p2Label}
                </p>
                <div className={`grid ${GRID_COLS[count]} gap-2 mb-4`}>
                  {state.names.map((name, i) => {
                    const isSelected = preset.player2 === i;
                    const isDisabled = preset.player1 === i;
                    return (
                      <button
                        key={i}
                        type="button"
                        className={`py-3 rounded-xl text-sm font-bold transition-all duration-150 active:scale-[0.97] cursor-pointer ${
                          isSelected
                            ? (presetCfg.sel2Class ?? "bg-rose-600 text-white")
                            : isDisabled
                            ? "bg-white/[0.03] text-muted cursor-not-allowed"
                            : "bg-white/[0.04] text-foreground/80 hover:bg-white/[0.07]"
                        }`}
                        onClick={() => !isDisabled && selectPresetPlayer(2, i)}
                      >
                        {name}
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {previewScores && (
              <div className="bg-white/[0.03] rounded-xl px-4 py-3 mb-4 border border-white/[0.06]">
                <p className="label-caps mb-2 !tracking-[0.12em] flex items-center gap-1.5">
                  <Layers className="w-3 h-3" strokeWidth={2} />
                  Kết quả ván này
                </p>
                <div className={`grid ${GRID_COLS[count]} gap-1`}>
                  {state.names.map((name, i) => (
                    <div key={i} className="flex flex-col items-center">
                      <span className="text-[10px] text-muted truncate w-full text-center">
                        {name}
                      </span>
                      <span
                        className={`text-base font-extrabold tabular-nums ${scoreClass(previewScores[i])}`}
                      >
                        {previewScores[i] === 0 ? "0" : fmt(previewScores[i])}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex gap-3">
              <button
                type="button"
                className="btn-ghost flex-1 min-h-12 active:scale-[0.98]"
                onClick={() => setPreset(null)}
              >
                Hủy
              </button>
              <button
                type="button"
                className={`flex-1 min-h-12 rounded-2xl font-bold active:scale-[0.98] transition-all duration-200 cursor-pointer focus-visible:outline-none ${
                  presetReady
                    ? "btn-commit"
                    : "btn-ghost text-muted cursor-not-allowed"
                }`}
                onClick={applyPreset}
                disabled={!presetReady}
              >
                Áp dụng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
