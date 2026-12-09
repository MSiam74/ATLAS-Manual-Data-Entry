import React, { useState } from 'react';
import {
  Trash2,
  Compass,
  Award,
  Database,
  Clock,
  CheckCircle2,
  Bell,
  RefreshCw,
  RotateCcw,
  Volume2,
  Download,
  Upload,
  Target,
  Lock,
  Unlock,
  Bookmark,
  BarChart3,
  Settings as SettingsIcon,
} from 'lucide-react';
import {
  calculateLevelProgress,
  getNext4AmRefreshInfo,
  formatHourLabel,
  type SavedItem,
  type DailyLesson,
  type UserProfile,
  type CefrLevel,
  type PointEvent,
  type SectionReminder,
} from '../lib/atlasEngine';

export interface StorageStatsInfo {
  sizeBytes?: number;
  sizeKb: number;
  permanentLessonsCount?: number;
  savedItemsCount?: number;
  currentWeekPapersCount: number;
  previousResearchCount?: number;
  ephemeralNewsCount: number;
  activeCycleDateKey?: string;
  activeWeekKey?: string;
}

// 1. SAVED ITEMS VIEW (Visual signs & 1-word labels, zero unnecessary descriptions)
export function SavedView({
  savedItems,
  onDeleteSaved,
}: {
  savedItems: SavedItem[];
  onDeleteSaved: (id: string) => void;
}) {
  const [filterType, setFilterType] = useState<string>('ALL');

  const filtered =
    filterType === 'ALL'
      ? savedItems
      : savedItems.filter((item) => item.type === filterType);

  return (
    <div className="w-full space-y-5" data-testid="saved-view">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-zinc-200 dark:border-zinc-800">
        <div className="flex items-center gap-2.5">
          <Bookmark className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          <h1 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
            Saved
          </h1>
          <span className="text-xs font-mono-tabular text-zinc-500">
            ({savedItems.length})
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {['ALL', 'VOCAB', 'GRAMMAR', 'ARTICLE', 'PAPER', 'BOOK'].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setFilterType(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                filterType === t
                  ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                  : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              {t === 'ALL' ? 'All' : t}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-8 text-center">
          <p className="text-xs font-mono-tabular text-zinc-500">0 saved</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-4 flex items-start justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                  <span className="font-mono-tabular font-semibold text-emerald-700 dark:text-emerald-400">
                    {item.type}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">{item.savedAt}</span>
                </div>
                <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  {item.title}
                </h2>
                <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
                  {item.content}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onDeleteSaved(item.id)}
                aria-label={`Remove ${item.title}`}
                className="p-2 rounded-lg text-zinc-400 hover:text-red-600 hover:bg-red-500/10 transition shrink-0 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// 2. ANALYTICS VIEW (Visual signs & 1-word labels)
export function AnalyticsView({
  profile,
  lessons,
  pointsLedger = [],
  storageStats,
}: {
  profile: UserProfile;
  lessons: DailyLesson[];
  pointsLedger?: PointEvent[];
  storageStats?: StorageStatsInfo | null;
}) {
  const refreshHour = profile.dailyRefreshHour ?? 4;
  const refreshInfo = getNext4AmRefreshInfo(new Date(), refreshHour);
  const sorted = [...lessons].sort((a, b) => a.dateKey.localeCompare(b.dateKey));
  const progress = calculateLevelProgress(profile.cefrLevel, profile.xpPoints, sorted.length);

  const totalVocabLearned = sorted.reduce((acc, l) => acc + l.vocab.length, 0);
  const totalGrammarLearned = sorted.reduce((acc, l) => acc + l.grammar.length, 0);
  const scoredLessons = sorted.filter(
    (l) => l.scoreCorrect !== null && l.scoreCorrect !== undefined
  );
  const totalExercisesDone = scoredLessons.reduce((acc, l) => acc + (l.scoreTotal || 10), 0);
  const totalCorrect = scoredLessons.reduce((acc, l) => acc + (l.scoreCorrect ?? 0), 0);
  const avgAccuracy =
    totalExercisesDone > 0 ? Math.round((totalCorrect / totalExercisesDone) * 100) : 0;

  const pointsByCategory: Record<string, { label: string; points: number; count: number }> = {
    READ_VOCAB: { label: 'Vocab', points: 0, count: 0 },
    READ_GRAMMAR: { label: 'Grammar', points: 0, count: 0 },
    COMPLETE_EXERCISES: { label: 'Exercises', points: 0, count: 0 },
    READ_NEWS: { label: 'News', points: 0, count: 0 },
    READ_RESEARCH: { label: 'Research', points: 0, count: 0 },
    READ_BOOK: { label: 'Books', points: 0, count: 0 },
    SENTENCE_DRILL: { label: 'Drills', points: 0, count: 0 },
  };

  for (const ev of pointsLedger) {
    if (!pointsByCategory[ev.taskType]) {
      pointsByCategory[ev.taskType] = { label: ev.taskType, points: 0, count: 0 };
    }
    pointsByCategory[ev.taskType].points += ev.points;
    pointsByCategory[ev.taskType].count += 1;
  }

  const totalLedgerPoints = pointsLedger.reduce((acc, e) => acc + e.points, 0);

  return (
    <div className="w-full space-y-5" data-testid="analytics-view">
      <div className="flex items-center justify-between gap-4 pb-3 border-b border-zinc-200 dark:border-zinc-800">
        <div className="flex items-center gap-2.5">
          <BarChart3 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          <h1 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
            Analytics
          </h1>
        </div>
        <div className="flex items-center gap-1.5 text-xs font-mono-tabular text-zinc-500">
          <Clock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
          <span>
            {refreshInfo.hoursRemaining}h {refreshInfo.minutesRemaining}m
          </span>
        </div>
      </div>

      {/* 5 Metric Summary Row */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-4 space-y-1">
          <p className="text-xs text-zinc-500">Points</p>
          <p className="text-xl font-bold font-mono-tabular text-zinc-900 dark:text-white">
            {profile.xpPoints}
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-4 space-y-1">
          <p className="text-xs text-zinc-500">Vocab</p>
          <p className="text-xl font-bold font-mono-tabular text-zinc-900 dark:text-white">
            {totalVocabLearned}
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-4 space-y-1">
          <p className="text-xs text-zinc-500">Grammar</p>
          <p className="text-xl font-bold font-mono-tabular text-zinc-900 dark:text-white">
            {totalGrammarLearned}
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-4 space-y-1">
          <p className="text-xs text-zinc-500">Accuracy</p>
          <p className="text-xl font-bold font-mono-tabular text-zinc-900 dark:text-white">
            {avgAccuracy}%
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-4 space-y-1">
          <p className="text-xs text-zinc-500">Level</p>
          <p className="text-xl font-bold font-mono-tabular text-zinc-900 dark:text-white">
            {progress.currentLevel} → {progress.nextLevel}
          </p>
        </div>
      </div>

      {/* Points Breakdown + History */}
      <div className="grid lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
              Points
            </h2>
            <Award className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>

          <div className="space-y-2.5">
            {Object.entries(pointsByCategory).map(([key, item]) => {
              const sharePct =
                totalLedgerPoints > 0
                  ? Math.round((item.points / totalLedgerPoints) * 100)
                  : 0;
              return (
                <div key={key} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-zinc-800 dark:text-zinc-200">
                      {item.label}
                    </span>
                    <span className="font-mono-tabular font-semibold text-emerald-700 dark:text-emerald-400">
                      +{item.points}
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-md bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                    <div
                      className="h-full bg-emerald-500"
                      style={{ width: `${sharePct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="lg:col-span-5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-5 space-y-3.5">
          <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
            History
          </h2>

          {pointsLedger.length === 0 ? (
            <p className="text-xs font-mono-tabular text-zinc-500 py-6 text-center">
              0 pts
            </p>
          ) : (
            <ul className="divide-y divide-zinc-100 dark:divide-zinc-800/80 text-xs max-h-60 overflow-y-auto">
              {pointsLedger.slice(0, 10).map((ev) => (
                <li key={ev.id} className="py-2 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span className="font-medium text-zinc-900 dark:text-zinc-100 truncate">
                      {ev.label}
                    </span>
                  </div>
                  <span className="font-mono-tabular font-bold text-emerald-700 dark:text-emerald-400 shrink-0">
                    +{ev.points}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Compact Storage Row */}
      <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
            Storage
          </h2>
          <Database className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded-lg bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200/80 dark:border-zinc-800">
            <p className="text-zinc-500">Size</p>
            <p className="text-base font-bold font-mono-tabular text-zinc-900 dark:text-white mt-0.5">
              {storageStats ? `${storageStats.sizeKb} KB` : '12.0 KB'}
            </p>
          </div>

          <div className="p-3 rounded-lg bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200/80 dark:border-zinc-800">
            <p className="text-zinc-500">Lessons</p>
            <p className="text-base font-bold font-mono-tabular text-zinc-900 dark:text-white mt-0.5">
              {sorted.length}
            </p>
          </div>

          <div className="p-3 rounded-lg bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200/80 dark:border-zinc-800">
            <p className="text-zinc-500">Research</p>
            <p className="text-base font-bold font-mono-tabular text-zinc-900 dark:text-white mt-0.5">
              {storageStats?.currentWeekPapersCount ?? 2}/2
            </p>
          </div>

          <div className="p-3 rounded-lg bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200/80 dark:border-zinc-800">
            <p className="text-zinc-500">Refresh</p>
            <p className="text-base font-bold font-mono-tabular text-zinc-900 dark:text-white mt-0.5">
              {formatHourLabel(refreshHour)}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

// 3. SETTINGS VIEW (Sign-First, 1-2 Word Labels, Zero Unnecessary Descriptions)
export function SettingsView({
  profile,
  onUpdateProfile,
  onOpenPlacementTest,
  onApplyLevelAndSync,
  onTriggerManualRefresh,
  onTestReminderNotification,
  onResetAllProgress,
  onExportBackup,
  onImportBackup,
  onOpenManualLlm,
}: {
  profile: UserProfile;
  onUpdateProfile: (updates: Partial<UserProfile>) => void;
  onOpenPlacementTest: () => void;
  onApplyLevelAndSync?: (level: CefrLevel) => void;
  onTriggerManualRefresh?: () => void;
  onTestReminderNotification?: (reminder: SectionReminder) => void;
  onResetAllProgress?: () => void;
  onExportBackup?: () => void;
  onImportBackup?: (jsonText: string) => void;
  onOpenManualLlm?: () => void;
}) {
  const [draftLevel, setDraftLevel] = useState<CefrLevel>(profile.cefrLevel);
  const [resetConfirmOpen, setResetConfirmOpen] = useState<boolean>(false);
  const reminders: SectionReminder[] = profile.reminders || [];
  const refreshHour = profile.dailyRefreshHour ?? 4;

  React.useEffect(() => {
    setDraftLevel(profile.cefrLevel);
  }, [profile.cefrLevel]);

  const SHORT_REMINDER_LABELS: Record<SectionReminder['id'], string> = {
    academy: 'Academy',
    news: 'News',
    books: 'Books',
    research: 'Research',
  };

  const handleUpdateReminder = (
    id: SectionReminder['id'],
    patch: Partial<SectionReminder>
  ) => {
    const next = reminders.map((r) => (r.id === id ? { ...r, ...patch } : r));
    onUpdateProfile({ reminders: next });
  };

  const handleRequestBrowserNotificationPermission = async () => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      try {
        await window.Notification.requestPermission();
      } catch {
        // Ignore in restricted iframe contexts
      }
    }
  };

  const handleTestVoice = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance('Pragmatic');
      u.lang = profile.ttsAccent || 'en-GB';
      u.rate = profile.ttsRate || 1.0;
      window.speechSynthesis.speak(u);
    }
  };

  return (
    <div className="w-full space-y-4" data-testid="settings-view">
      {/* 1-Word Header */}
      <div className="flex items-center gap-2.5 pb-3 border-b border-zinc-200 dark:border-zinc-800">
        <SettingsIcon className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
        <h1 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
          Settings
        </h1>
      </div>

      {/* Box 1: "Refresh" — 1 word title, lock/manual toggle button + Apply/Sync button + time selector right at top of box */}
      <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-emerald-500" />
          <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
            Refresh
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            role="switch"
            data-testid="settings-refresh-toggle-btn"
            aria-checked={Boolean(profile.allowManualRefresh)}
            onClick={() =>
              onUpdateProfile({ allowManualRefresh: !profile.allowManualRefresh })
            }
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
              profile.allowManualRefresh
                ? 'bg-emerald-600 text-white'
                : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300'
            }`}
          >
            {profile.allowManualRefresh ? (
              <>
                <Unlock className="w-3.5 h-3.5" />
                <span>Manual</span>
              </>
            ) : (
              <>
                <Lock className="w-3.5 h-3.5" />
                <span>Locked</span>
              </>
            )}
          </button>

          {onTriggerManualRefresh && (
            <button
              type="button"
              data-testid="settings-refresh-apply-btn"
              onClick={() => {
                if (!profile.allowManualRefresh) {
                  onUpdateProfile({ allowManualRefresh: true });
                }
                onTriggerManualRefresh();
              }}
              title="Apply & Sync New Data"
              className="px-2.5 py-1.5 rounded-lg bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 text-xs font-semibold flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Apply</span>
            </button>
          )}

          {onOpenManualLlm && (
            <button
              type="button"
              data-testid="settings-manual-llm-btn"
              onClick={onOpenManualLlm}
              className="px-2.5 py-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 text-xs font-semibold hover:bg-emerald-500/20 transition cursor-pointer"
            >
              Manual LLM
            </button>
          )}

          <select
            id="daily-refresh-hour"
            aria-label="Refresh Hour"
            value={refreshHour}
            onChange={(e) =>
              onUpdateProfile({ dailyRefreshHour: Number(e.target.value) })
            }
            className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-2.5 py-1.5 text-xs font-mono-tabular font-semibold"
          >
            <option value={0}>12:00 AM</option>
            <option value={3}>3:00 AM</option>
            <option value={4}>4:00 AM</option>
            <option value={5}>5:00 AM</option>
            <option value={6}>6:00 AM</option>
            <option value={7}>7:00 AM</option>
            <option value={8}>8:00 AM</option>
          </select>
        </div>
      </section>

      {/* Box 2: "Reminders" — 1 word title, compact 2-column grid of section time pickers */}
      <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-amber-500" />
            <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
              Reminders
            </h2>
          </div>

          <button
            type="button"
            onClick={handleRequestBrowserNotificationPermission}
            className="px-2.5 py-1 rounded-lg border border-zinc-300 dark:border-zinc-700 text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
          >
            Alerts
          </button>
        </div>

        <div className="grid sm:grid-cols-2 gap-2.5">
          {reminders.map((rem) => (
            <div
              key={rem.id}
              className="rounded-lg border border-zinc-200 dark:border-zinc-800 px-3 py-2.5 flex items-center justify-between gap-2"
            >
              <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                {SHORT_REMINDER_LABELS[rem.id] || rem.sectionLabel}
              </span>

              <div className="flex items-center gap-1.5">
                <input
                  type="time"
                  aria-label={`${rem.sectionLabel} time`}
                  value={rem.time}
                  onChange={(e) =>
                    handleUpdateReminder(rem.id, { time: e.target.value })
                  }
                  className="rounded-md border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-2 py-1 text-xs font-mono-tabular font-semibold"
                />

                <button
                  type="button"
                  onClick={() =>
                    handleUpdateReminder(rem.id, { enabled: !rem.enabled })
                  }
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition cursor-pointer ${
                    rem.enabled
                      ? 'bg-emerald-600 text-white'
                      : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400'
                  }`}
                >
                  {rem.enabled ? 'On' : 'Off'}
                </button>

                {onTestReminderNotification && (
                  <button
                    type="button"
                    title="Test"
                    onClick={() => onTestReminderNotification(rem)}
                    className="p-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                  >
                    <Bell className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 2-Column Grid for Goal, Voice, Level & Storage */}
      <div className="grid md:grid-cols-2 gap-4">
        {/* Box 3: "Goal" */}
        <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-emerald-500" />
            <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
              Goal
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {[50, 100, 150, 200].map((pts) => (
              <button
                key={pts}
                type="button"
                onClick={() => onUpdateProfile({ dailyPointGoal: pts })}
                className={`px-2.5 py-1 rounded-lg text-xs font-mono-tabular font-semibold transition cursor-pointer ${
                  (profile.dailyPointGoal || 100) === pts
                    ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-950'
                    : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400'
                }`}
              >
                {pts}
              </button>
            ))}

            <button
              type="button"
              onClick={() =>
                onUpdateProfile({
                  autoSaveMistakesToVault: !(profile.autoSaveMistakesToVault ?? true),
                })
              }
              title="Auto-Save Mistakes"
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 transition cursor-pointer ${
                profile.autoSaveMistakesToVault ?? true
                  ? 'bg-emerald-600 text-white'
                  : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400'
              }`}
            >
              <Bookmark className="w-3 h-3" />
              <span>Auto-Save</span>
            </button>
          </div>
        </section>

        {/* Box 4: "Voice" */}
        <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Volume2 className="w-4 h-4 text-emerald-500" />
            <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
              Voice
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(['en-GB', 'en-US'] as const).map((acc) => (
              <button
                key={acc}
                type="button"
                onClick={() => onUpdateProfile({ ttsAccent: acc })}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  (profile.ttsAccent || 'en-GB') === acc
                    ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-950'
                    : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400'
                }`}
              >
                {acc === 'en-GB' ? 'UK' : 'US'}
              </button>
            ))}

            {[0.85, 1.0, 1.15].map((rate) => (
              <button
                key={rate}
                type="button"
                onClick={() => onUpdateProfile({ ttsRate: rate })}
                className={`px-2 py-1 rounded-lg text-xs font-mono-tabular font-semibold transition cursor-pointer ${
                  (profile.ttsRate || 1.0) === rate
                    ? 'bg-emerald-600 text-white'
                    : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400'
                }`}
              >
                {rate}x
              </button>
            ))}

            <button
              type="button"
              onClick={handleTestVoice}
              title="Test Voice"
              className="p-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>

        {/* Box 5: "Level" */}
        <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Compass className="w-4 h-4 text-emerald-500" />
            <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
              Level
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(['B1', 'B2', 'C1', 'C2'] as CefrLevel[]).map((lvl) => (
              <button
                key={lvl}
                type="button"
                data-testid={`settings-cefr-${lvl}-btn`}
                onClick={() => setDraftLevel(lvl)}
                className={`px-2.5 py-1 rounded-lg text-xs font-mono-tabular font-semibold transition cursor-pointer ${
                  draftLevel === lvl
                    ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-950'
                    : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400'
                }`}
              >
                {lvl}
              </button>
            ))}

            <button
              type="button"
              data-testid="settings-apply-cefr-btn"
              onClick={() => {
                onUpdateProfile({ cefrLevel: draftLevel });
                if (onApplyLevelAndSync) {
                  onApplyLevelAndSync(draftLevel);
                }
              }}
              className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500 transition flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Apply</span>
            </button>

            <button
              type="button"
              onClick={() =>
                onUpdateProfile({ bengaliHints: !profile.bengaliHints })
              }
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                profile.bengaliHints
                  ? 'bg-emerald-600 text-white'
                  : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400'
              }`}
            >
              বাংলা
            </button>

            <button
              type="button"
              onClick={onOpenPlacementTest}
              className="px-2.5 py-1 rounded-lg border border-zinc-300 dark:border-zinc-700 text-xs font-semibold hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
            >
              Test
            </button>
          </div>
        </section>

        {/* Box 6: "Storage" */}
        <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-emerald-500" />
            <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
              Storage
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {onExportBackup && (
              <button
                type="button"
                onClick={onExportBackup}
                className="px-2.5 py-1 rounded-lg border border-zinc-300 dark:border-zinc-700 text-xs font-semibold flex items-center gap-1 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export</span>
              </button>
            )}

            {onImportBackup && (
              <label className="px-2.5 py-1 rounded-lg border border-zinc-300 dark:border-zinc-700 text-xs font-semibold flex items-center gap-1 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>Import</span>
                <input
                  type="file"
                  accept="application/json"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      if (typeof reader.result === 'string') {
                        onImportBackup(reader.result);
                      }
                    };
                    reader.readAsText(file);
                  }}
                />
              </label>
            )}

            {onResetAllProgress && (
              <button
                type="button"
                data-testid="settings-reset-btn"
                onClick={() => setResetConfirmOpen(true)}
                className="px-2.5 py-1 rounded-lg border border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300 text-xs font-semibold flex items-center gap-1 hover:bg-red-500/20 transition cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </section>
      </div>

      {/* Reset Confirmation Popup Window */}
      {resetConfirmOpen && onResetAllProgress && (
        <div
          role="dialog"
          aria-modal="true"
          data-testid="reset-confirmation-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-5 shadow-2xl space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-red-500/15 text-red-600 dark:text-red-400">
                <RotateCcw className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  Reset Progress?
                </h3>
                <p className="text-xs text-zinc-500">
                  Confirm before resetting your study state
                </p>
              </div>
            </div>

            <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
              Are you sure you want to reset your progress? This will reset your XP points,
              streak, saved bookmarks, and settings back to default, while keeping all your JSON
              files in <code className="font-mono-tabular text-emerald-600 dark:text-emerald-400">/previously_generated_data/</code> untouched.
            </p>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                data-testid="cancel-reset-btn"
                onClick={() => setResetConfirmOpen(false)}
                className="px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                data-testid="confirm-reset-btn"
                onClick={() => {
                  setResetConfirmOpen(false);
                  onResetAllProgress();
                }}
                className="px-3.5 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-500 transition flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Yes, Reset</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
