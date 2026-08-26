"use client";

import { useState, useEffect, useRef } from "react";
import { syncMatch } from "@/lib/sync-match";

const STORAGE_KEY = "sam-loc-game";
const MIN_PLAYERS = 2;
const MAX_PLAYERS = 5;
const DEFAULT_NAMES = ["Cường", "Phúc", "Sơn", "Chiến", "Hùng"];
const NAME_POOL = ["Cường", "Phúc", "Sơn", "Chiến", "Hùng"];

// Tailwind requires static strings — all values must appear literally in source.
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

// All Tailwind color strings must be static literals in source.
const PRESET_CONFIG: Record<PresetType, {
  label: string;
  icon: string;
  twoPlayers: boolean;
  p1Label: string;
  p2Label?: string;
  btnClass: string;
  sel1Class: string;
  sel2Class?: string;
}> = {
  sam: {
    label: "Sâm thắng",
    icon: "♠",
    twoPlayers: false,
    p1Label: "Ai sâm (thắng)?",
    btnClass: "border border-emerald-800/60 text-emerald-400 hover:bg-emerald-950 active:bg-emerald-900",
    sel1Class: "bg-emerald-600 text-white",
  },
"bat-sam": {
    label: "Bắt sâm",
    icon: "⚡",
    twoPlayers: true,
    p1Label: "Ai bắt được?",
    p2Label: "Ai bị bắt?",
    btnClass: "border border-blue-800/60 text-blue-400 hover:bg-blue-950 active:bg-blue-900",
    sel1Class: "bg-emerald-600 text-white",
    sel2Class: "bg-rose-600 text-white",
  },
  "tu-quy": {
    label: "Tứ quý chặt 2",
    icon: "♦",
    twoPlayers: true,
    p1Label: "Ai chặt (Tứ quý)?",
    p2Label: "Ai bị chặt?",
    btnClass: "border border-amber-800/60 text-amber-400 hover:bg-amber-950 active:bg-amber-900",
    sel1Class: "bg-emerald-600 text-white",
    sel2Class: "bg-rose-600 text-white",
  },
};

function computePreset(type: PresetType, p1: number, p2: number | null, count: number): number[] {
  const scores = Array<number>(count).fill(0);
  switch (type) {
    case "sam": {
      for (let i = 0; i < count; i++) {
        scores[i] = i === p1 ? 20 * (count - 1) : -20;
      }
      break;
    }
case "bat-sam": {
      if (p2 !== null) {
        scores[p1] = 20 * (count - 1);
        scores[p2] = -(20 * (count - 1));
      }
      break;
    }
    case "tu-quy": {
      if (p2 !== null) {
        scores[p1] = 20;
        scores[p2] = -20;
      }
      break;
    }
  }
  return scores;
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
  if (n > 0) return "text-emerald-400";
  if (n < 0) return "text-rose-400";
  return "text-zinc-500";
}

function fmt(n: number) {
  return n > 0 ? `+${n}` : String(n);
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
  const nameInputRef = useRef<HTMLInputElement>(null);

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

  const count = state.names.length;
  const gameStarted = state.history.length > 0;
  const canAdd = count < MAX_PLAYERS && !gameStarted;
  const canRemove = count > MIN_PLAYERS && !gameStarted;

  // ── Player management ──────────────────────────────────────────────────────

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

  // ── Name editing ───────────────────────────────────────────────────────────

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

  // ── Score input ────────────────────────────────────────────────────────────

  function handleInput(idx: number, val: string) {
    setInputs((prev) => {
      const next = [...prev];
      next[idx] = val;
      return next;
    });
    setError("");
  }

  function toggleSign(idx: number) {
    setInputs((prev) => {
      const next = [...prev];
      const val = next[idx];
      if (val === "" || val === "0") return next;
      next[idx] = val.startsWith("-") ? val.slice(1) : "-" + val;
      return next;
    });
    setError("");
  }

  function handleFocus(e: React.FocusEvent<HTMLInputElement>) {
    e.target.select();
  }

  function handleCommit() {
    const parsed = inputs.map((v) => {
      const n = parseFloat(v);
      return isNaN(n) ? 0 : n;
    });
    const sum = parsed.reduce((a, b) => a + b, 0);
    if (sum !== 0) {
      setError(`Tổng điểm hiện tại = ${sum}. Tổng phải bằng 0 để chốt ván.`);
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

  // ── Preset ─────────────────────────────────────────────────────────────────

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
      } else {
        if (prev.player1 === idx) return prev;
        return { ...prev, player2: idx };
      }
    });
  }

  function applyPreset() {
    if (!presetReady || !preset || preset.player1 === null) return;
    const scores = computePreset(preset.type, preset.player1, preset.player2, count);
    setInputs(scores.map(String));
    setPreset(null);
    setError("");
  }

  // ── Share ──────────────────────────────────────────────────────────────────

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
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ text });
        return;
      } catch {}
    }
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // fallback: select a textarea
    }
    setShowCopied(true);
    setTimeout(() => setShowCopied(false), 2000);
  }

  // ── Derived ────────────────────────────────────────────────────────────────

  const inputSum = inputs.reduce((a, v) => {
    const n = parseFloat(v);
    return a + (isNaN(n) ? 0 : n);
  }, 0);
  const hasAnyInput = inputs.some((v) => v !== "");
  const sumOk = inputSum === 0 && hasAnyInput;

  const historyGrid = { gridTemplateColumns: `2.75rem repeat(${count}, 1fr)` };

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col items-center px-4 pt-8 pb-12">

      {/* ── Header ── */}
      <header className="w-full max-w-sm mb-6 text-center">
        <h1 className="text-2xl font-extrabold tracking-tight text-zinc-100">
          ♣ Bảng Điểm Sâm Lốc ♦
        </h1>
        <p className="text-sm text-zinc-500 mt-1 font-medium">
          {gameStarted
            ? `Ván thứ ${state.history.length} đã hoàn thành · ${count} người`
            : `${count} người chơi · Chưa bắt đầu`}
        </p>
      </header>

      {/* ── Score Board ── */}
      <section className="w-full max-w-sm bg-zinc-900 rounded-3xl shadow-lg shadow-black/40 px-5 pt-4 pb-5 mb-5">

        <div className="flex items-center justify-between mb-3">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-zinc-500">
            Tổng điểm hiện tại
          </p>
          {!gameStarted && (
            <span className="text-[11px] text-zinc-600">
              Nhấn tên để đổi
            </span>
          )}
        </div>

        <div className={`grid ${GRID_COLS[count]} gap-2`}>
          {state.names.map((name, i) => (
            <div key={i} className="flex flex-col items-center gap-1 relative">

              {canRemove && (
                <button
                  className="absolute -top-1 -right-1 z-10 w-5 h-5 flex items-center justify-center rounded-full bg-rose-950 text-rose-400 text-[13px] font-bold leading-none hover:bg-rose-900 active:scale-90 transition-all duration-100"
                  onClick={() => removePlayer(i)}
                  aria-label={`Xóa ${name}`}
                >
                  ×
                </button>
              )}

              {editingIndex === i ? (
                <input
                  ref={nameInputRef}
                  className="w-full text-center text-sm font-bold border-b-2 border-blue-500 outline-none bg-transparent text-zinc-200"
                  value={editingName}
                  onChange={(e) => setEditingName(e.target.value)}
                  onBlur={commitName}
                  onKeyDown={(e) => e.key === "Enter" && commitName()}
                  maxLength={10}
                />
              ) : (
                <button
                  className="text-sm font-bold text-zinc-300 border-b-2 border-transparent active:border-blue-500 truncate w-full text-center transition-colors duration-150 py-2 min-h-[44px] flex items-center justify-center"
                  onClick={() => startEditName(i)}
                  title="Nhấn để đổi tên"
                >
                  {name}
                </button>
              )}

              <span className={`text-2xl font-extrabold tabular-nums ${scoreClass(state.totals[i])}`}>
                {fmt(state.totals[i])}
              </span>
            </div>
          ))}
        </div>

        {!gameStarted && (
          <button
            className={`mt-5 w-full rounded-2xl py-3 text-sm font-semibold border-2 border-dashed transition-all duration-150 ${
              canAdd
                ? "border-blue-700 text-blue-400 hover:bg-blue-950 active:bg-blue-900 active:scale-[0.98]"
                : "border-zinc-700 text-zinc-600 cursor-not-allowed"
            }`}
            onClick={addPlayer}
            disabled={!canAdd}
          >
            {canAdd
              ? `+ Thêm người chơi (${count}/${MAX_PLAYERS})`
              : `Đã đạt tối đa ${MAX_PLAYERS} người chơi`}
          </button>
        )}

        {gameStarted && (
          <p className="mt-4 text-center text-[11px] text-zinc-600 leading-relaxed">
            Đặt lại trận để chỉnh sửa danh sách người chơi
          </p>
        )}
      </section>

      {/* ── Input Round ── */}
      <section className="w-full max-w-sm bg-zinc-900 rounded-3xl shadow-lg shadow-black/40 px-5 py-4 mb-4">
        <p className="text-[11px] font-semibold uppercase tracking-widest text-zinc-500 mb-3">
          Nhập điểm ván mới
        </p>

        {/* Quick Presets */}
        <div className="mb-4">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-zinc-600 mb-2">
            Chọn nhanh
          </p>
          <div className="grid grid-cols-2 gap-2">
            {(Object.entries(PRESET_CONFIG) as [PresetType, typeof PRESET_CONFIG[PresetType]][]).map(
              ([type, cfg]) => (
                <button
                  key={type}
                  className={`bg-zinc-800 active:scale-[0.97] font-semibold rounded-2xl py-2.5 text-sm transition-all duration-150 ${cfg.btnClass}`}
                  onClick={() => setPreset({ type, player1: null, player2: null })}
                >
                  <span className="mr-1.5">{cfg.icon}</span>
                  {cfg.label}
                </button>
              )
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 mb-4">
          <div className="flex-1 h-px bg-zinc-800" />
          <span className="text-[10px] font-semibold uppercase tracking-widest text-zinc-600">
            hoặc nhập tay
          </span>
          <div className="flex-1 h-px bg-zinc-800" />
        </div>

        <div className="flex flex-col gap-3 mb-4">
          {state.names.map((name, i) => (
            <div key={i} className="flex items-center gap-3">
              <span className="flex-1 text-base font-semibold text-zinc-200 truncate">
                {name}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  className="w-10 h-10 rounded-xl bg-zinc-700 hover:bg-zinc-600 active:bg-zinc-500 active:scale-95 text-zinc-300 font-bold text-lg flex items-center justify-center transition-all duration-100 select-none"
                  onClick={() => toggleSign(i)}
                  aria-label="Đổi dấu"
                >
                  ±
                </button>
                <input
                  className="w-28 text-right border border-zinc-700 bg-zinc-800 rounded-2xl px-4 py-3 text-base font-bold text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-blue-500 focus:bg-zinc-700 transition-colors duration-150"
                  type="text"
                  inputMode="numeric"
                  placeholder="0"
                  value={inputs[i] ?? ""}
                  onChange={(e) => handleInput(i, e.target.value)}
                  onFocus={handleFocus}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Status Banner */}
        <div
          className={`rounded-2xl px-4 py-3 mb-4 flex items-center gap-2 border transition-all duration-300 ${
            !hasAnyInput
              ? "opacity-0 pointer-events-none h-0 py-0 mb-0 overflow-hidden border-transparent"
              : sumOk
              ? "bg-emerald-950 border-emerald-800"
              : "bg-rose-950 border-rose-800"
          }`}
        >
          <span
            className={`text-sm font-semibold leading-snug ${
              sumOk ? "text-emerald-400" : "text-rose-400"
            }`}
          >
            {sumOk
              ? "✓ Tổng ván này hợp lệ (= 0)"
              : `⚠ Tổng điểm đang lệch: ${inputSum > 0 ? "+" : ""}${inputSum} (Phải bằng 0)`}
          </span>
        </div>

        <button
          className="w-full bg-blue-600 hover:bg-blue-500 active:bg-blue-700 active:scale-[0.98] text-white font-bold rounded-2xl py-4 text-base shadow-md shadow-blue-900 transition-all duration-150"
          onClick={handleCommit}
        >
          Chốt điểm
        </button>
      </section>

      {/* ── Action Buttons ── */}
      <section className="w-full max-w-sm flex flex-col gap-3 mb-6">
        <div className="flex gap-3">
          <button
            className="flex-1 bg-zinc-900 border border-amber-800/60 hover:bg-amber-950 active:bg-amber-900 active:scale-[0.97] text-amber-400 font-semibold rounded-2xl py-4 text-base transition-all duration-150 disabled:opacity-30 disabled:cursor-not-allowed"
            onClick={handleUndo}
            disabled={state.history.length === 0}
          >
            ↩ Hoàn tác
          </button>
          <button
            className="flex-1 bg-zinc-900 border border-rose-800/60 hover:bg-rose-950 active:bg-rose-900 active:scale-[0.97] text-rose-400 font-semibold rounded-2xl py-4 text-base transition-all duration-150"
            onClick={() => setShowResetConfirm(true)}
          >
            ✦ Trận mới
          </button>
        </div>
        <button
          className="w-full bg-zinc-900 border border-indigo-800/60 hover:bg-indigo-950 active:bg-indigo-900 active:scale-[0.98] text-indigo-400 font-semibold rounded-2xl py-4 text-base transition-all duration-150 disabled:opacity-30 disabled:cursor-not-allowed"
          onClick={handleShare}
          disabled={state.history.length === 0}
        >
          ↑ Chia sẻ kết quả
        </button>
      </section>

      {/* ── History Table ── */}
      {state.history.length > 0 && (
        <section className="w-full max-w-sm bg-zinc-900 rounded-3xl shadow-lg shadow-black/40 overflow-hidden">

          <div className="flex items-center justify-between px-5 py-3 border-b border-zinc-800">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-zinc-500">
              Lịch sử
            </p>
            <p className="text-xs font-semibold text-zinc-500">
              {state.history.length} ván
            </p>
          </div>

          <div
            className="px-4 py-2.5 bg-zinc-800 border-b border-zinc-700 grid"
            style={historyGrid}
          >
            <span />
            {state.names.map((name, i) => (
              <span
                key={i}
                className="text-[11px] font-bold text-zinc-400 text-center truncate uppercase tracking-wide"
              >
                {name}
              </span>
            ))}
          </div>

          <div className="divide-y divide-zinc-800">
            {[...state.history].reverse().map((round, ri) => {
              const vanNum = state.history.length - ri;
              return (
                <div
                  key={ri}
                  className="grid px-4 py-3 items-center"
                  style={historyGrid}
                >
                  <span className="text-xs font-bold text-zinc-500">
                    V{vanNum}
                  </span>
                  {round.map((score, i) => (
                    <span
                      key={i}
                      className={`text-sm font-bold text-center tabular-nums ${scoreClass(score)}`}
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

      {/* ── Reset Confirmation Modal ── */}
      {showResetConfirm && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center px-6 z-50">
          <div className="bg-zinc-900 border border-zinc-700 rounded-3xl p-6 w-full max-w-xs shadow-2xl">
            <div className="text-3xl text-center mb-3">🎴</div>
            <h3 className="text-lg font-extrabold text-zinc-100 text-center mb-2">
              Bắt đầu trận mới?
            </h3>
            <p className="text-sm text-zinc-400 text-center mb-6 leading-relaxed">
              Toàn bộ điểm số và lịch sử ván đấu sẽ bị xóa sạch. Danh sách người chơi được giữ nguyên.
            </p>
            <div className="flex gap-3">
              <button
                className="flex-1 bg-zinc-800 hover:bg-zinc-700 active:bg-zinc-600 text-zinc-300 font-semibold rounded-2xl py-3 transition-colors duration-150"
                onClick={() => setShowResetConfirm(false)}
              >
                Hủy
              </button>
              <button
                className="flex-1 bg-rose-600 hover:bg-rose-500 active:bg-rose-700 text-white font-bold rounded-2xl py-3 shadow-md shadow-rose-900 transition-colors duration-150"
                onClick={handleReset}
              >
                Xác nhận
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Copied Toast ── */}
      <div
        className={`fixed bottom-8 left-1/2 -translate-x-1/2 bg-zinc-800 border border-zinc-600 text-zinc-100 text-sm font-semibold px-5 py-3 rounded-2xl shadow-xl transition-all duration-300 pointer-events-none z-50 ${
          showCopied ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
        }`}
      >
        ✓ Đã sao chép vào clipboard
      </div>

      {/* ── Preset Bottom Sheet ── */}
      {preset && presetCfg && (
        <div
          className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-end justify-center z-50 px-4 pb-6"
          onClick={(e) => e.target === e.currentTarget && setPreset(null)}
        >
          <div className="bg-zinc-900 border border-zinc-700 rounded-3xl p-5 w-full max-w-sm shadow-2xl">

            {/* Sheet header */}
            <div className="text-center mb-5">
              <span className="text-xl text-zinc-300">{presetCfg.icon}</span>
              <h3 className="text-base font-extrabold text-zinc-100 mt-0.5">
                {presetCfg.label}
              </h3>
            </div>

            {/* Player 1 */}
            <p className="text-[11px] font-semibold uppercase tracking-widest text-zinc-500 mb-2">
              {presetCfg.p1Label}
            </p>
            <div className={`grid ${GRID_COLS[count]} gap-2 mb-4`}>
              {state.names.map((name, i) => {
                const isSelected = preset.player1 === i;
                const isDisabled = preset.player2 === i;
                return (
                  <button
                    key={i}
                    className={`py-2.5 rounded-2xl text-sm font-bold transition-all duration-150 ${
                      isSelected
                        ? presetCfg.sel1Class
                        : isDisabled
                        ? "bg-zinc-800 text-zinc-600 cursor-not-allowed"
                        : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700 active:scale-[0.97]"
                    }`}
                    onClick={() => !isDisabled && selectPresetPlayer(1, i)}
                  >
                    {name}
                  </button>
                );
              })}
            </div>

            {/* Player 2 (two-player presets only) */}
            {presetCfg.twoPlayers && (
              <>
                <p className="text-[11px] font-semibold uppercase tracking-widest text-zinc-500 mb-2">
                  {presetCfg.p2Label}
                </p>
                <div className={`grid ${GRID_COLS[count]} gap-2 mb-4`}>
                  {state.names.map((name, i) => {
                    const isSelected = preset.player2 === i;
                    const isDisabled = preset.player1 === i;
                    return (
                      <button
                        key={i}
                        className={`py-2.5 rounded-2xl text-sm font-bold transition-all duration-150 ${
                          isSelected
                            ? (presetCfg.sel2Class ?? "bg-rose-600 text-white")
                            : isDisabled
                            ? "bg-zinc-800 text-zinc-600 cursor-not-allowed"
                            : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700 active:scale-[0.97]"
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

            {/* Score preview */}
            {previewScores && (
              <div className="bg-zinc-800 rounded-2xl px-4 py-3 mb-4">
                <p className="text-[10px] font-semibold uppercase tracking-widest text-zinc-600 mb-2">
                  Kết quả ván này
                </p>
                <div className={`grid ${GRID_COLS[count]} gap-1`}>
                  {state.names.map((name, i) => (
                    <div key={i} className="flex flex-col items-center">
                      <span className="text-[10px] text-zinc-500 truncate w-full text-center mb-0.5">
                        {name}
                      </span>
                      <span className={`text-lg font-extrabold tabular-nums ${scoreClass(previewScores[i])}`}>
                        {previewScores[i] === 0 ? "0" : fmt(previewScores[i])}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-3">
              <button
                className="flex-1 bg-zinc-800 hover:bg-zinc-700 active:bg-zinc-600 text-zinc-300 font-semibold rounded-2xl py-3 transition-colors duration-150"
                onClick={() => setPreset(null)}
              >
                Hủy
              </button>
              <button
                className={`flex-1 font-bold rounded-2xl py-3 shadow-md transition-all duration-150 ${
                  presetReady
                    ? "bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white shadow-blue-900"
                    : "bg-zinc-700 text-zinc-500 cursor-not-allowed"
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
