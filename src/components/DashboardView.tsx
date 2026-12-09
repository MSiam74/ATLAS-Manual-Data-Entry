import React, { useState, useMemo } from 'react';
import {
  ArrowRight,
  GraduationCap,
  Newspaper,
  BookOpen,
  FlaskConical,
  CheckCircle2,
  Compass,
  Award,
  Flame,
  Clock,
  Calendar as CalendarIcon,
  Lightbulb,
  RefreshCw,
  Plus,
  History,
  ChevronDown,
  ChevronUp,
  FileCode2,
} from 'lucide-react';
import {
  calculateLevelProgress,
  getNext4AmRefreshInfo,
  getStudyCycleDateKey,
  buildPastWeekCalendar,
  aggregateLessonsForDate,
  POINT_VALUES,
  type DailyLesson,
  type UserProfile,
  type PointEvent,
  type DailyFact,
} from '../lib/atlasEngine';

interface DashboardViewProps {
  profile: UserProfile;
  lessons: DailyLesson[];
  pointsLedger: PointEvent[];
  dailyFacts: DailyFact[];
  earlierFacts?: DailyFact[];
  onNavigate: (view: string) => void;
  onOpenPlacementTest: () => void;
  onTriggerTeachLesson: () => void;
  onOpenManualLlm?: () => void;
  onOpenMoreManualLlm?: () => void;
  hasManualEntryToday?: boolean;
  onSyncFacts?: () => void;
  onMoreFacts?: () => void;
}

export function DashboardView({
  profile,
  lessons,
  pointsLedger,
  dailyFacts,
  earlierFacts = [],
  onNavigate,
  onOpenPlacementTest,
  onTriggerTeachLesson,
  onOpenManualLlm,
  onOpenMoreManualLlm,
  hasManualEntryToday = false,
  onSyncFacts,
  onMoreFacts,
}: DashboardViewProps) {
  const [previouslyEarlierExpanded, setPreviouslyEarlierExpanded] = useState<boolean>(false);
  const [factsEarlierExpanded, setFactsEarlierExpanded] = useState<boolean>(false);
  const refreshHour = profile.dailyRefreshHour ?? 4;
  const todayKey = getStudyCycleDateKey(new Date(), refreshHour);
  const refreshInfo = getNext4AmRefreshInfo(new Date(), refreshHour);
  const journeyStartDate = profile.journeyStartDate || todayKey;

  // Only show lessons from journeyStartDate onwards
  const journeyLessons = useMemo(
    () =>
      [...lessons]
        .filter((l) => l.dateKey >= journeyStartDate)
        .sort((a, b) => b.dateKey.localeCompare(a.dateKey)),
    [lessons, journeyStartDate]
  );

  // 1-Week (Past 6 Days + Today = 7 Days) Calendar & Progress Strip
  const weekCalendarDays = useMemo(
    () => buildPastWeekCalendar(todayKey, journeyStartDate, journeyLessons),
    [todayKey, journeyStartDate, journeyLessons]
  );

  const [selectedDate, setSelectedDate] = useState<string>(todayKey);

  const progress = calculateLevelProgress(
    profile.cefrLevel,
    profile.xpPoints,
    journeyLessons.length
  );

  const activeDateForPreviously = useMemo(() => {
    const hasForSelected = journeyLessons.some((l) => l.dateKey === selectedDate);
    if (hasForSelected) return selectedDate;
    return journeyLessons[0]?.dateKey || selectedDate;
  }, [journeyLessons, selectedDate]);

  const dayAgg = useMemo(
    () => aggregateLessonsForDate(journeyLessons, activeDateForPreviously, profile.cefrLevel),
    [journeyLessons, activeDateForPreviously, profile.cefrLevel]
  );

  const selectedLesson = dayAgg.latestLesson;

  const hasScore = dayAgg.totalScoreCorrect !== null;
  const correctCount = dayAgg.totalScoreCorrect ?? 0;
  const totalCount = dayAgg.totalScoreQuestions || 10;
  const accuracyPercent = dayAgg.accuracyPercent;

  const todayPointEvents = pointsLedger.filter((e) => e.dateKey === todayKey);
  const todayPointsEarned = todayPointEvents.reduce((acc, e) => acc + e.points, 0);
  const dailyGoal = profile.dailyPointGoal || 100;
  const dailyGoalPercent = Math.min(100, Math.round((todayPointsEarned / dailyGoal) * 100));
  const todayTasks = new Set(todayPointEvents.map((e) => e.taskType));

  // SVG Circle Progress Math
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    circumference - (Math.min(100, Math.max(0, progress.percent)) / 100) * circumference;

  const quickActions = [
    {
      id: 'academy',
      title: 'Academy',
      sign: '5V · 5G · 10E',
      pts: `+${POINT_VALUES.READ_VOCAB + POINT_VALUES.READ_GRAMMAR + POINT_VALUES.COMPLETE_EXERCISES} pts`,
      icon: GraduationCap,
      done:
        todayTasks.has('READ_VOCAB') &&
        todayTasks.has('READ_GRAMMAR') &&
        todayTasks.has('COMPLETE_EXERCISES'),
    },
    {
      id: 'news',
      title: 'News',
      sign: 'Daily Digest',
      pts: `+${POINT_VALUES.READ_NEWS} pts`,
      icon: Newspaper,
      done: todayTasks.has('READ_NEWS'),
    },
    {
      id: 'books',
      title: 'Books',
      sign: 'Daily Quote',
      pts: `+${POINT_VALUES.READ_BOOK} pts`,
      icon: BookOpen,
      done: todayTasks.has('READ_BOOK'),
    },
    {
      id: 'research',
      title: 'Research',
      sign: '2 / Week',
      pts: `+${POINT_VALUES.READ_RESEARCH} pts`,
      icon: FlaskConical,
      done: todayTasks.has('READ_RESEARCH'),
    },
  ];

  return (
    <div className="w-full flex-1 flex flex-col justify-between gap-5" data-testid="dashboard-view">
      {/* First Row: Progress Circle + 1-Week (Past 6 Days + Today) Calendar & Daily Progress */}
      <div className="grid lg:grid-cols-12 gap-5 items-stretch">
        {/* Progress Ring Card (5 cols) */}
        <section
          aria-label="CEFR Level Progression"
          className="lg:col-span-5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-5 flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono-tabular font-semibold text-emerald-700 dark:text-emerald-400">
              {progress.currentLevel} → {progress.nextLevel}
            </span>
            <button
              type="button"
              onClick={onOpenPlacementTest}
              title="Check CEFR Level"
              className="text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-white flex items-center gap-1 cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Level Test</span>
            </button>
          </div>

          <div className="my-4 flex items-center gap-5">
            <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
              <svg className="w-28 h-28 -rotate-90" viewBox="0 0 124 124">
                <circle
                  cx="62"
                  cy="62"
                  r={radius}
                  className="stroke-zinc-200 dark:stroke-zinc-800"
                  strokeWidth="9"
                  fill="none"
                />
                <circle
                  cx="62"
                  cy="62"
                  r={radius}
                  className="stroke-emerald-500 transition-all duration-500"
                  strokeWidth="9"
                  fill="none"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute text-center">
                <span className="text-xl font-bold font-mono-tabular text-zinc-900 dark:text-white">
                  {progress.percent}%
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
                {progress.currentLevel} → {progress.nextLevel}
              </h2>
              <p
                className="text-xs font-mono-tabular text-zinc-500 dark:text-zinc-400"
                data-testid="dashboard-total-points"
              >
                {progress.xpCurrent} / {progress.xpTarget} pts
              </p>
              <div className="flex items-center gap-3 text-xs font-mono-tabular text-zinc-500 dark:text-zinc-400 pt-0.5">
                <span className="flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 text-amber-500" />
                  {profile.streakDays}d
                </span>
                <span>·</span>
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-zinc-400" />
                  {refreshInfo.hoursRemaining}h {refreshInfo.minutesRemaining}m
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              data-testid="dashboard-manual-llm-btn"
              onClick={onOpenManualLlm || onTriggerTeachLesson}
              className="w-full py-2.5 px-3 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500 transition flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
            >
              {hasManualEntryToday ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Re-enter to Refresh</span>
                </>
              ) : (
                <>
                  <FileCode2 className="w-3.5 h-3.5" />
                  <span>Manual LLM Entry</span>
                </>
              )}
            </button>
            {hasManualEntryToday && onOpenMoreManualLlm ? (
              <button
                type="button"
                data-testid="dashboard-more-llm-btn"
                onClick={onOpenMoreManualLlm}
                className="w-full py-2.5 px-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 text-xs font-semibold hover:bg-emerald-500/20 transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+5 More Entry</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('academy')}
                className="w-full py-2.5 px-3 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 text-xs font-semibold hover:bg-zinc-100 dark:hover:bg-zinc-800 transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Open Academy</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </section>

        {/* 1-Week (Past 6 Days + Today) Calendar & Daily Progress Card (7 cols) */}
        <section
          aria-label="One Week Calendar and Daily Progress"
          data-testid="dashboard-week-calendar"
          className="lg:col-span-7 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-5 flex flex-col justify-between space-y-4"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CalendarIcon className="w-4 h-4 text-emerald-500" />
              <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                7-Day Calendar
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('calendar')}
              className="text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white flex items-center gap-1 cursor-pointer"
            >
              <span>Month</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          {/* 7-Column (Past 6 Days + Today) Strip */}
          <div className="grid grid-cols-7 gap-2">
            {weekCalendarDays.map((day) => {
              const isSelected = day.dateKey === selectedDate;
              const isUnlocked = day.isAfterOrOnJourneyStart;

              return (
                <button
                  key={day.dateKey}
                  type="button"
                  disabled={!isUnlocked}
                  onClick={() => setSelectedDate(day.dateKey)}
                  aria-label={`Week calendar date ${day.dateKey}`}
                  className={`p-2.5 rounded-xl border text-center transition flex flex-col items-center justify-between gap-2 ${
                    !isUnlocked
                      ? 'border-dashed border-zinc-200/50 dark:border-zinc-800/50 opacity-35 cursor-not-allowed'
                      : isSelected
                      ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950 cursor-pointer'
                      : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 hover:border-zinc-400 cursor-pointer'
                  }`}
                >
                  <span className="text-[10px] font-medium opacity-75">
                    {day.weekdayShort}
                  </span>
                  <span className="text-sm font-bold font-mono-tabular">
                    {day.dayNumber}
                  </span>

                  {/* Mini Progress Bar for Each Day */}
                  <div className="w-full space-y-1">
                    <div className="w-full h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 transition-all"
                        style={{ width: `${isUnlocked ? day.progressPercent : 0}%` }}
                      />
                    </div>
                    <span className="block text-[9px] font-mono-tabular opacity-80">
                      {!isUnlocked
                        ? '—'
                        : day.scoreCorrect !== null
                        ? `${day.scoreCorrect}/${day.scoreTotal}`
                        : day.lesson
                        ? day.lesson.cefrLevel
                        : day.isToday
                        ? 'Today'
                        : '0%'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Daily Goal Progress Bar */}
          <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800/80 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-mono-tabular">
              <span className="text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5 text-emerald-500" />
                Goal
              </span>
              <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                {todayPointsEarned} / {dailyGoal} ({dailyGoalPercent}%)
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
              <div
                className="h-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${dailyGoalPercent}%` }}
              />
            </div>
          </div>
        </section>
      </div>

      {/* Second Row: 4 Visual Sign Launchers (Low Cognitive Load) */}
      <section
        aria-label="Quick Launch Sections"
        className="grid grid-cols-2 lg:grid-cols-4 gap-3.5"
      >
        {quickActions.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-4 text-left hover:border-zinc-400 dark:hover:border-zinc-600 transition flex flex-col justify-between cursor-pointer group"
            >
              <div className="flex items-center justify-between w-full">
                <div className="w-9 h-9 rounded-xl bg-zinc-100 dark:bg-zinc-900 flex items-center justify-center text-zinc-900 dark:text-zinc-100 group-hover:bg-emerald-500/15 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition">
                  <Icon className="w-4 h-4" />
                </div>
                {item.done ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                ) : (
                  <span className="text-xs font-mono-tabular font-semibold text-emerald-700 dark:text-emerald-400">
                    {item.pts}
                  </span>
                )}
              </div>

              <div className="mt-3">
                <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center justify-between">
                  <span>{item.title}</span>
                  <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition" />
                </h3>
                <p className="text-xs font-mono-tabular text-zinc-500 dark:text-zinc-400 mt-0.5">
                  {item.sign}
                </p>
              </div>
            </button>
          );
        })}
      </section>

      {/* Third Row: Concise "Previously:" Section */}
      <section
        aria-label="Previously Generated Dates"
        data-testid="dashboard-previously-section"
        className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-5 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
            Previously:
          </h2>
          <div className="flex items-center gap-2">
            {dayAgg.previousLessons.length > 0 && (
              <button
                type="button"
                data-testid="dashboard-previously-toggle-earlier-btn"
                onClick={() => setPreviouslyEarlierExpanded((prev) => !prev)}
                className="px-2.5 py-1 rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
              >
                <History className="w-3 h-3" />
                <span>
                  Earlier Generated Data ({dayAgg.earlierVocab.length} Vocab)
                </span>
                {previouslyEarlierExpanded ? (
                  <ChevronUp className="w-3 h-3" />
                ) : (
                  <ChevronDown className="w-3 h-3" />
                )}
              </button>
            )}
            {selectedLesson && (
              <span className="text-xs font-mono-tabular text-zinc-500">
                {selectedLesson.dateKey} · {selectedLesson.cefrLevel} ·{' '}
                {hasScore ? `${correctCount}/${totalCount}` : `0/${dayAgg.allExercises.length || 10}`}
              </span>
            )}
          </div>
        </div>

        {!selectedLesson ? (
          <div className="py-2 flex items-center justify-between gap-3">
            <p className="text-xs text-zinc-500 dark:text-zinc-400 font-mono-tabular">
              0 lessons
            </p>
            <button
              type="button"
              onClick={onTriggerTeachLesson}
              className="px-3 py-1.5 rounded-lg bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 text-xs font-semibold cursor-pointer"
            >
              Teach Me
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200/80 dark:border-zinc-800 space-y-1">
                <span className="font-mono-tabular text-[11px] text-zinc-500">
                  {dayAgg.allVocab.length} Active Vocab ({selectedLesson.dateKey})
                </span>
                <p className="font-medium text-zinc-900 dark:text-zinc-100">
                  {dayAgg.allVocab.map((v) => v.word).join(' · ')}
                </p>
              </div>

              <div className="p-3 rounded-lg bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200/80 dark:border-zinc-800 space-y-1">
                <span className="font-mono-tabular text-[11px] text-zinc-500">
                  {dayAgg.allGrammar.length} Active Grammar ({selectedLesson.cefrLevel} · {accuracyPercent}%)
                </span>
                <p className="font-medium text-zinc-900 dark:text-zinc-100 line-clamp-2">
                  {dayAgg.allGrammar.map((g, i) => `R${i + 1}: ${g.ruleTitle}`).join(' · ')}
                </p>
              </div>
            </div>

            {previouslyEarlierExpanded && dayAgg.previousLessons.length > 0 && (
              <div
                data-testid="dashboard-previously-earlier-panel"
                className="p-3 rounded-lg border border-amber-500/30 bg-amber-500/5 text-xs space-y-1.5"
              >
                <span className="font-mono-tabular text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                  Earlier Generated Data ({dayAgg.earlierVocab.length} Vocab · {dayAgg.earlierGrammar.length} Grammar)
                </span>
                <p className="text-zinc-800 dark:text-zinc-200">
                  <strong>Vocab:</strong> {dayAgg.earlierVocab.map((v) => v.word).join(' · ')}
                </p>
                <p className="text-zinc-700 dark:text-zinc-300">
                  <strong>Grammar:</strong> {dayAgg.earlierGrammar.map((g) => g.ruleTitle).join(' · ')}
                </p>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Bottom Row: Three Facts Each Day (plus Collapsed Earlier Synced Facts & More Button) */}
      <section
        aria-label="Three Daily Facts"
        data-testid="dashboard-daily-facts"
        className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Lightbulb className="w-4 h-4 text-amber-500" />
            <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
              3 Daily Facts
            </h2>
            <span className="text-xs font-mono-tabular text-emerald-700 dark:text-emerald-400 font-semibold">
              ({dailyFacts.length} Active)
            </span>
          </div>
          <div className="flex items-center gap-2">
            {earlierFacts.length > 0 && (
              <button
                type="button"
                data-testid="facts-toggle-earlier-btn"
                onClick={() => setFactsEarlierExpanded((prev) => !prev)}
                className="px-2.5 py-1 rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
              >
                <History className="w-3 h-3" />
                <span>Earlier Generated Data ({earlierFacts.length})</span>
                {factsEarlierExpanded ? (
                  <ChevronUp className="w-3 h-3" />
                ) : (
                  <ChevronDown className="w-3 h-3" />
                )}
              </button>
            )}
            {onSyncFacts && (
              <button
                type="button"
                data-testid="facts-sync-btn"
                onClick={onSyncFacts}
                className="px-2.5 py-1 rounded-lg border border-zinc-300 dark:border-zinc-700 text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Sync</span>
              </button>
            )}
          </div>
        </div>

        {factsEarlierExpanded && earlierFacts.length > 0 && (
          <div
            data-testid="facts-earlier-data-panel"
            className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3.5 space-y-2.5"
          >
            <span className="text-xs font-bold text-amber-900 dark:text-amber-300 block">
              Earlier Generated Facts (Replaced by Sync)
            </span>
            <div className="grid md:grid-cols-3 gap-3">
              {earlierFacts.map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-1 text-xs"
                >
                  <span className="text-[10px] font-mono-tabular text-amber-700 dark:text-amber-400">
                    {item.category}
                  </span>
                  <h4 className="font-bold text-zinc-900 dark:text-zinc-100">{item.title}</h4>
                  <p className="text-zinc-600 dark:text-zinc-300">{item.fact}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="grid md:grid-cols-3 gap-4">
          {dailyFacts.map((item, idx) => (
            <article
              key={item.id}
              className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/50 p-4 space-y-1.5"
            >
              <div className="flex items-center justify-between text-[11px] font-mono-tabular text-emerald-700 dark:text-emerald-400 font-semibold">
                <span>FACT #{idx + 1}</span>
                <span>{item.category}</span>
              </div>
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                {item.title}
              </h3>
              <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
                {item.fact}
              </p>
            </article>
          ))}
        </div>

        {onMoreFacts && (
          <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between gap-3">
            <span className="text-xs text-zinc-500 dark:text-zinc-400">
              Currently showing {dailyFacts.length} active facts. Add 3 more without replacing:
            </span>
            <button
              type="button"
              data-testid="facts-more-btn"
              onClick={onMoreFacts}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500 transition flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>More (+3 Facts)</span>
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
