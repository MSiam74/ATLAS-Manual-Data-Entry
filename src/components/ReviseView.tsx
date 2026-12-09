import React, { useState, useEffect, useMemo } from 'react';
import {
  RotateCcw,
  BookOpen,
  Clock,
  CheckCircle2,
  XCircle,
  Sparkles,
  Copy,
  Check,
  Lock,
  Unlock,
  PenTool,
  Play,
  Pause,
  Table2,
} from 'lucide-react';
import {
  collectPastDaysPoolForRevise,
  evaluateReviseMilestoneStatus,
  buildReviseLlmPrompt,
  buildDemoReviseSession,
  parseReviseLlmResponse,
  evaluateUserRecallStory,
  gradeExercises,
  isDateLockedForAcademyByRevise,
  type DailyLesson,
  type UserProfile,
  type ReviseMode,
  type ReviseSessionRecord,
  type SavedItem,
} from '../lib/atlasEngine';

interface ReviseViewProps {
  profile: UserProfile;
  lessons: DailyLesson[];
  todayDateKey: string;
  onSaveReviseSession: (record: ReviseSessionRecord) => void;
  onUnlockReviseDate: (dateKey: string) => void;
  onAwardStoryPoints: (dateKey: string, matchedCount: number, storyText: string) => void;
  onSaveItem: (item: Omit<SavedItem, 'id' | 'savedAt'>) => void;
  savedTitles: Set<string>;
  onNavigate: (section: string) => void;
}

type ReviseSubTab = 'table' | 'story' | 'exam' | 'prompt';

export function ReviseView({
  profile,
  lessons,
  todayDateKey,
  onSaveReviseSession,
  onUnlockReviseDate,
  onAwardStoryPoints,
}: ReviseViewProps) {
  const milestone = useMemo(
    () => evaluateReviseMilestoneStatus(lessons, todayDateKey, profile.reviseDays),
    [lessons, todayDateKey, profile.reviseDays]
  );

  const existingTodayRevise = profile.reviseDays?.[todayDateKey] || null;

  const [reviseMode, setReviseMode] = useState<ReviseMode>(
    existingTodayRevise?.mode || milestone.mandatoryMode || 'weekly'
  );
  const [activeTab, setActiveTab] = useState<ReviseSubTab>('table');

  // Automatically collect the saved 6 days (weekly) or 29 days (monthly) vocab & grammar pool
  const pastPool = useMemo(
    () => collectPastDaysPoolForRevise(lessons, todayDateKey, reviseMode),
    [lessons, todayDateKey, reviseMode]
  );

  // Automatic Prompt generated directly from the saved 6-day or 29-day pool (no date picker needed)
  const revisePrompt = useMemo(
    () =>
      buildReviseLlmPrompt({
        mode: reviseMode,
        targetDateKey: todayDateKey,
        cefrLevel: profile.cefrLevel,
        sourceDates: pastPool.sourceDates,
        vocabPool: pastPool.vocabPool,
        grammarPool: pastPool.grammarPool,
        domainInterests: profile.domainInterests,
      }),
    [reviseMode, todayDateKey, profile.cefrLevel, pastPool, profile.domainInterests]
  );

  const activeSession: ReviseSessionRecord = useMemo(() => {
    const saved = profile.reviseDays?.[todayDateKey];
    if (saved && saved.mode === reviseMode) {
      return saved;
    }
    return buildDemoReviseSession({
      mode: reviseMode,
      dateKey: todayDateKey,
      cefrLevel: profile.cefrLevel,
      sourceDates: pastPool.sourceDates,
      vocabPool: pastPool.vocabPool,
      grammarPool: pastPool.grammarPool,
    });
  }, [profile.reviseDays, todayDateKey, reviseMode, profile.cefrLevel, pastPool]);

  const dateLockStatus = useMemo(
    () =>
      isDateLockedForAcademyByRevise(
        todayDateKey,
        profile.reviseDays,
        lessons,
        profile.cefrLevel
      ),
    [todayDateKey, profile.reviseDays, lessons, profile.cefrLevel]
  );

  // Prompt & Response paste state
  const [copiedPrompt, setCopiedPrompt] = useState<boolean>(false);
  const [rawLlmInput, setRawLlmInput] = useState<string>('');
  const [parseError, setParseError] = useState<string | null>(null);

  // User's own recall story state
  const [userStoryText, setUserStoryText] = useState<string>(
    activeSession.userRecallStory || ''
  );
  const [storySavedNotice, setStorySavedNotice] = useState<string | null>(null);

  // Timed Exam state
  const [examAnswers, setExamAnswers] = useState<Record<number, number>>(
    activeSession.userAnswers || {}
  );
  const [examSubmitted, setExamSubmitted] = useState<boolean>(
    activeSession.scoreCorrect !== null
  );
  const [timerRunning, setTimerRunning] = useState<boolean>(false);
  const [secondsRemaining, setSecondsRemaining] = useState<number>(
    activeSession.examTimeLimitSeconds || (reviseMode === 'monthly' ? 1500 : 900)
  );

  useEffect(() => {
    setUserStoryText(activeSession.userRecallStory || '');
    setExamAnswers(activeSession.userAnswers || {});
    setExamSubmitted(activeSession.scoreCorrect !== null);
    setTimerRunning(false);
    setSecondsRemaining(
      activeSession.examTimeLimitSeconds || (reviseMode === 'monthly' ? 1500 : 900)
    );
  }, [activeSession.id, reviseMode, activeSession.examTimeLimitSeconds]);

  useEffect(() => {
    if (!timerRunning || examSubmitted) return;
    const interval = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [timerRunning, examSubmitted]);

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const storyEvaluation = useMemo(
    () => evaluateUserRecallStory(userStoryText, pastPool.vocabPool),
    [userStoryText, pastPool.vocabPool]
  );

  const handleCopyRevisePrompt = async () => {
    try {
      await navigator.clipboard.writeText(revisePrompt);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2000);
    } catch {
      setCopiedPrompt(false);
    }
  };

  const handleLoadDemoResponse = () => {
    const demo = buildDemoReviseSession({
      mode: reviseMode,
      dateKey: todayDateKey,
      cefrLevel: profile.cefrLevel,
      sourceDates: pastPool.sourceDates,
      vocabPool: pastPool.vocabPool,
      grammarPool: pastPool.grammarPool,
    });
    setRawLlmInput(
      JSON.stringify(
        {
          title: demo.title,
          mode: demo.mode,
          examTimeLimitSeconds: demo.examTimeLimitSeconds,
          mnemonicStory: demo.mnemonicStory,
          recallExercises: demo.recallExercises,
        },
        null,
        2
      )
    );
    setParseError(null);
  };

  const handleSpreadReviseResponse = () => {
    const parsed = parseReviseLlmResponse(rawLlmInput, {
      mode: reviseMode,
      dateKey: todayDateKey,
      cefrLevel: profile.cefrLevel,
      sourceDates: pastPool.sourceDates,
      vocabPool: pastPool.vocabPool,
      grammarPool: pastPool.grammarPool,
    });
    if (!parsed.ok) {
      setParseError('error' in parsed ? parsed.error : 'Invalid JSON');
      return;
    }
    setParseError(null);
    onSaveReviseSession(parsed.data);
    setRawLlmInput('');
    setActiveTab('story');
  };

  const handleSaveUserStory = () => {
    const updatedRecord: ReviseSessionRecord = {
      ...activeSession,
      userRecallStory: userStoryText,
      userStoryVocabUsed: storyEvaluation.matchedWords,
    };
    onSaveReviseSession(updatedRecord);
    if (storyEvaluation.matchedWords.length > 0) {
      onAwardStoryPoints(
        todayDateKey,
        storyEvaluation.matchedWords.length,
        userStoryText
      );
    }
    setStorySavedNotice(`Saved (${storyEvaluation.matchedWords.length} words)`);
    setTimeout(() => setStorySavedNotice(null), 3000);
  };

  const handleSubmitExam = () => {
    const graded = gradeExercises(activeSession.recallExercises, examAnswers);
    setExamSubmitted(true);
    setTimerRunning(false);
    const totalLimit =
      activeSession.examTimeLimitSeconds || (reviseMode === 'monthly' ? 1500 : 900);
    const updatedRecord: ReviseSessionRecord = {
      ...activeSession,
      scoreCorrect: graded.scoreCorrect,
      scoreTotal: graded.scoreTotal,
      userAnswers: examAnswers,
      examElapsedSeconds: Math.max(0, totalLimit - secondsRemaining),
      completedAt: new Date().toISOString(),
    };
    onSaveReviseSession(updatedRecord);
  };

  const examGradeResult = examSubmitted
    ? gradeExercises(activeSession.recallExercises, examAnswers)
    : null;

  const isCurrentModePromptReady =
    reviseMode === 'weekly'
      ? milestone.isWeeklyPromptReady
      : milestone.isMonthlyPromptReady;

  const learntCountForMode =
    reviseMode === 'weekly'
      ? Math.min(6, milestone.totalLearntDaysCount)
      : Math.min(29, milestone.totalLearntDaysCount);
  const targetDaysForMode = reviseMode === 'weekly' ? 6 : 29;

  const renderHighlightedNarrative = (text: string) => {
    const paragraphs = text.split(/\n\n+/);
    return paragraphs.map((para, pIdx) => {
      const parts = para.split(/(\*\*[^*]+\*\*)/g);
      return (
        <p
          key={pIdx}
          className="text-sm leading-relaxed text-zinc-800 dark:text-zinc-200 font-serif-editorial"
        >
          {parts.map((part, idx) => {
            if (part.startsWith('**') && part.endsWith('**')) {
              const clean = part.slice(2, -2);
              return (
                <mark
                  key={idx}
                  className="px-1.5 py-0.5 mx-0.5 rounded bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 font-sans font-bold border border-emerald-500/30"
                >
                  {clean}
                </mark>
              );
            }
            return <span key={idx}>{part}</span>;
          })}
        </p>
      );
    });
  };

  return (
    <div className="w-full space-y-4" data-testid="revise-view">
      {/* Compact Header with Short Mode Buttons & Auto-Readiness Status */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-zinc-200 dark:border-zinc-800">
        <div className="flex items-center gap-2.5">
          <RotateCcw className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          <h1 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
            Revise
          </h1>
          <span
            data-testid="revise-milestone-badge"
            className={`px-2 py-0.5 rounded text-xs font-mono-tabular font-semibold ${
              isCurrentModePromptReady
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-800'
            }`}
          >
            {learntCountForMode}/{targetDaysForMode}d Learnt ·{' '}
            {isCurrentModePromptReady ? '✓ Prompt Ready' : 'Auto-Syncing'}
          </span>
        </div>

        {/* Short Mode Buttons */}
        <div
          className="flex items-center p-1 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800"
          role="group"
          aria-label="Revise mode"
        >
          <button
            type="button"
            data-testid="revise-mode-weekly-btn"
            onClick={() => setReviseMode('weekly')}
            className={`px-2.5 py-1 text-xs font-semibold rounded-md transition cursor-pointer ${
              reviseMode === 'weekly'
                ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            6D Revise
          </button>
          <button
            type="button"
            data-testid="revise-mode-monthly-btn"
            onClick={() => setReviseMode('monthly')}
            className={`px-2.5 py-1 text-xs font-semibold rounded-md transition cursor-pointer ${
              reviseMode === 'monthly'
                ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            30D Exam
          </button>
        </div>
      </div>

      {/* Compact 7th-Day / 30th-Day Revise Day Status Bar (No Manual Target Date Picker) */}
      {dateLockStatus.isLocked && (
        <div
          data-testid="revise-calendar-lock-banner"
          className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 flex items-center justify-between gap-3 text-xs"
        >
          <div className="flex items-center gap-2">
            <Lock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
            <span
              data-testid="revise-locked-status-pill"
              className="font-semibold text-amber-900 dark:text-amber-200"
            >
              {todayDateKey} ·{' '}
              {dateLockStatus.reviseRecord?.mode === 'monthly'
                ? '30th Day Exam Active (29 Learnt Days)'
                : '7th Day Revise Active (6 Learnt Days)'}{' '}
              — Academy Locked Today
            </span>
          </div>
          <button
            type="button"
            data-testid="revise-unlock-date-btn"
            onClick={() => onUnlockReviseDate(todayDateKey)}
            title="Unlock Academy today"
            className="px-2.5 py-1 rounded-lg border border-amber-500/40 bg-white dark:bg-zinc-900 text-amber-800 dark:text-amber-300 font-semibold hover:bg-amber-500/10 transition flex items-center gap-1 cursor-pointer"
          >
            <Unlock className="w-3 h-3" />
            <span>Unlock</span>
          </button>
        </div>
      )}

      {/* Short Sub-Navigation Tabs with Icons */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-zinc-200 dark:border-zinc-800 pb-2.5">
        <button
          type="button"
          data-testid="revise-tab-matrix"
          onClick={() => setActiveTab('table')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'table'
              ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-950'
              : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
          }`}
        >
          <Table2 className="w-3.5 h-3.5" />
          <span>
            Table ({pastPool.vocabPool.length}V · {pastPool.grammarPool.length}G)
          </span>
        </button>

        <button
          type="button"
          data-testid="revise-tab-story"
          onClick={() => setActiveTab('story')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'story'
              ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-950'
              : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>Story</span>
        </button>

        <button
          type="button"
          data-testid="revise-tab-exam"
          onClick={() => setActiveTab('exam')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'exam'
              ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-950'
              : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>Exam ({activeSession.recallExercises.length}Q)</span>
        </button>

        <button
          type="button"
          data-testid="revise-tab-prompt"
          onClick={() => setActiveTab('prompt')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'prompt'
              ? 'bg-emerald-600 text-white'
              : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/20'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Prompt</span>
        </button>
      </div>

      {/* TAB 1: CLEAN 3-COLUMN VOCAB & GRAMMAR TABLES (Vocab/Grammar | Definition | Example) */}
      {activeTab === 'table' && (
        <div className="space-y-4">
          {/* Vocabulary 3-Column Table */}
          <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] overflow-hidden">
            <div className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
                Vocab ({pastPool.vocabPool.length})
              </h2>
              <span className="text-[11px] font-mono-tabular text-zinc-500">
                {pastPool.sourceDates.length}d saved
              </span>
            </div>
            <div className="overflow-x-auto">
              <table
                data-testid="revise-vocab-table"
                className="w-full text-left border-collapse text-xs"
              >
                <thead>
                  <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 text-zinc-500 dark:text-zinc-400">
                    <th className="py-2.5 px-4 font-semibold w-1/4">Vocab</th>
                    <th className="py-2.5 px-4 font-semibold w-3/8">Definition</th>
                    <th className="py-2.5 px-4 font-semibold w-3/8">Example</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                  {pastPool.vocabPool.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="py-6 px-4 text-center text-zinc-500">
                        0 saved vocab yet.
                      </td>
                    </tr>
                  ) : (
                    pastPool.vocabPool.map((v, idx) => (
                      <tr
                        key={`${v.word}-${idx}`}
                        className="hover:bg-zinc-50/80 dark:hover:bg-zinc-900/40"
                      >
                        <td className="py-2.5 px-4 font-bold text-zinc-900 dark:text-zinc-100 align-top">
                          {v.word}
                        </td>
                        <td className="py-2.5 px-4 text-zinc-700 dark:text-zinc-300 align-top">
                          {v.definition}
                        </td>
                        <td className="py-2.5 px-4 text-zinc-500 dark:text-zinc-400 italic align-top">
                          {v.examples?.[0] || '—'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Grammar 3-Column Table */}
          <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] overflow-hidden">
            <div className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
                Grammar ({pastPool.grammarPool.length})
              </h2>
              <span className="text-[11px] font-mono-tabular text-zinc-500">
                {pastPool.sourceDates.length}d saved
              </span>
            </div>
            <div className="overflow-x-auto">
              <table
                data-testid="revise-grammar-table"
                className="w-full text-left border-collapse text-xs"
              >
                <thead>
                  <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 text-zinc-500 dark:text-zinc-400">
                    <th className="py-2.5 px-4 font-semibold w-1/4">Grammar</th>
                    <th className="py-2.5 px-4 font-semibold w-3/8">Definition</th>
                    <th className="py-2.5 px-4 font-semibold w-3/8">Example</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                  {pastPool.grammarPool.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="py-6 px-4 text-center text-zinc-500">
                        0 saved grammar rules yet.
                      </td>
                    </tr>
                  ) : (
                    pastPool.grammarPool.map((g, idx) => (
                      <tr
                        key={`${g.ruleTitle}-${idx}`}
                        className="hover:bg-zinc-50/80 dark:hover:bg-zinc-900/40"
                      >
                        <td className="py-2.5 px-4 font-bold text-zinc-900 dark:text-zinc-100 align-top">
                          {g.ruleTitle}
                        </td>
                        <td className="py-2.5 px-4 text-zinc-700 dark:text-zinc-300 align-top">
                          {g.explanation}
                        </td>
                        <td className="py-2.5 px-4 text-zinc-500 dark:text-zinc-400 italic align-top">
                          {g.examples?.[0] || g.commonMistake?.correct || '—'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: MNEMONIC STORY & WRITE YOUR OWN STORY */}
      {activeTab === 'story' && (
        <div className="grid lg:grid-cols-12 gap-4">
          <section className="lg:col-span-7 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2
                data-testid="revise-story-title"
                className="text-sm font-bold text-zinc-900 dark:text-zinc-100"
              >
                {activeSession.mnemonicStory.title}
              </h2>
              <span className="text-xs font-mono-tabular text-emerald-600 dark:text-emerald-400 font-semibold">
                {activeSession.mnemonicStory.vocabHighlighted.length}V
              </span>
            </div>

            <div
              data-testid="revise-story-narrative"
              className="space-y-2.5 p-3.5 rounded-lg bg-zinc-50/80 dark:bg-zinc-900/50 border border-zinc-200/80 dark:border-zinc-800"
            >
              {renderHighlightedNarrative(activeSession.mnemonicStory.narrative)}
            </div>
          </section>

          <section className="lg:col-span-5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-4 space-y-3 flex flex-col justify-between">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5">
                  <PenTool className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Write Story</span>
                </h2>
                <span
                  data-testid="revise-user-story-coverage"
                  className="text-xs font-mono-tabular font-bold text-emerald-700 dark:text-emerald-400"
                >
                  {storyEvaluation.matchedWords.length}/{pastPool.vocabPool.length} Words
                </span>
              </div>

              <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto p-2 rounded-lg bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800">
                {pastPool.vocabPool.slice(0, 24).map((v) => {
                  const isUsed = storyEvaluation.matchedWords.includes(v.word);
                  return (
                    <button
                      key={v.word}
                      type="button"
                      onClick={() =>
                        setUserStoryText((prev) =>
                          prev ? `${prev.trim()} ${v.word}` : v.word
                        )
                      }
                      className={`px-1.5 py-0.5 rounded text-[11px] font-semibold transition cursor-pointer ${
                        isUsed
                          ? 'bg-emerald-600 text-white'
                          : 'bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700'
                      }`}
                    >
                      {isUsed ? '✓ ' : '+ '}
                      {v.word}
                    </button>
                  );
                })}
              </div>

              <textarea
                data-testid="revise-user-story-textarea"
                rows={5}
                value={userStoryText}
                onChange={(e) => setUserStoryText(e.target.value)}
                placeholder="Write a short recall story using words above..."
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 p-2.5 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-[11px] font-mono-tabular text-zinc-500">
                {storySavedNotice || `${storyEvaluation.wordCount}w`}
              </span>
              <button
                type="button"
                data-testid="revise-save-user-story-btn"
                onClick={handleSaveUserStory}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500 transition flex items-center gap-1 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Save</span>
              </button>
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: TIMED RECALL EXAM */}
      {activeTab === 'exam' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-bold text-zinc-900 dark:text-zinc-100">
              <span>{reviseMode === 'monthly' ? '30D Timed Exam' : '6D Recall Quiz'}</span>
              <span className="text-zinc-400">·</span>
              <span className="font-mono-tabular text-zinc-500">
                {Object.keys(examAnswers).length}/{activeSession.recallExercises.length}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <div
                data-testid="revise-exam-timer-display"
                className={`px-3 py-1 rounded-lg border font-mono-tabular text-xs font-bold flex items-center gap-1.5 ${
                  timerRunning
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>{formatTimer(secondsRemaining)}</span>
              </div>

              <button
                type="button"
                data-testid="revise-exam-timer-toggle-btn"
                onClick={() => setTimerRunning((prev) => !prev)}
                className="px-2.5 py-1 rounded-lg bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 text-xs font-semibold flex items-center gap-1 cursor-pointer"
              >
                {timerRunning ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                <span>{timerRunning ? 'Pause' : 'Start'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setTimerRunning(false);
                  setSecondsRemaining(
                    activeSession.examTimeLimitSeconds ||
                      (reviseMode === 'monthly' ? 1500 : 900)
                  );
                }}
                className="px-2 py-1 rounded-lg border border-zinc-300 dark:border-zinc-700 text-xs font-semibold text-zinc-700 dark:text-zinc-300 cursor-pointer"
              >
                Reset
              </button>
            </div>
          </div>

          {examSubmitted && examGradeResult && (
            <div
              data-testid="revise-exam-score-banner"
              className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 flex items-center justify-between text-xs font-bold text-emerald-900 dark:text-emerald-200"
            >
              <span>
                Score: {examGradeResult.scoreCorrect}/{examGradeResult.scoreTotal} (
                {examGradeResult.accuracyPercent}%)
              </span>
              <button
                type="button"
                onClick={() => {
                  setExamSubmitted(false);
                  setExamAnswers({});
                }}
                className="px-2.5 py-1 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          <div className="space-y-2.5">
            {activeSession.recallExercises.map((ex, idx) => {
              const selectedOpt = examAnswers[idx];
              const isCorrect = selectedOpt === ex.correctIndex;
              return (
                <div
                  key={ex.id || idx}
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono-tabular font-bold text-zinc-500">
                      Q{idx + 1} · {ex.targetRef}
                    </span>
                    {examSubmitted && (
                      <span
                        className={`font-bold flex items-center gap-1 ${
                          isCorrect ? 'text-emerald-600' : 'text-red-500'
                        }`}
                      >
                        {isCorrect ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5" />
                        )}
                      </span>
                    )}
                  </div>

                  <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                    {ex.question}
                  </p>

                  <div className="grid sm:grid-cols-2 gap-1.5">
                    {ex.options.map((opt, oIdx) => {
                      const isChosen = selectedOpt === oIdx;
                      const isRightOption = ex.correctIndex === oIdx;
                      let btnStyle =
                        'border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 text-zinc-800 dark:text-zinc-200';
                      if (examSubmitted) {
                        if (isRightOption) {
                          btnStyle =
                            'border-emerald-500 bg-emerald-500/15 text-emerald-900 dark:text-emerald-200 font-semibold';
                        } else if (isChosen) {
                          btnStyle =
                            'border-red-500 bg-red-500/15 text-red-900 dark:text-red-200';
                        }
                      } else if (isChosen) {
                        btnStyle =
                          'border-zinc-900 dark:border-white bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 font-semibold';
                      }

                      return (
                        <button
                          key={oIdx}
                          type="button"
                          disabled={examSubmitted}
                          onClick={() =>
                            setExamAnswers((prev) => ({ ...prev, [idx]: oIdx }))
                          }
                          className={`p-2 rounded-lg border text-left text-xs transition flex items-center gap-2 cursor-pointer ${btnStyle}`}
                        >
                          <span className="font-mono-tabular font-bold opacity-70">
                            {['A', 'B', 'C', 'D'][oIdx]}.
                          </span>
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {!examSubmitted && (
            <div className="flex justify-end">
              <button
                type="button"
                data-testid="revise-submit-exam-btn"
                onClick={handleSubmitExam}
                className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500 transition flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Submit</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: AUTOMATIC LLM PROMPT & PASTE RESPONSE (No Date Picker Button) */}
      {activeTab === 'prompt' && (
        <div className="grid lg:grid-cols-2 gap-4">
          <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
                  {reviseMode === 'monthly' ? '30D Exam Prompt' : '6D Revise Prompt'}
                </h2>
                <span className="text-[11px] font-mono-tabular text-emerald-600 dark:text-emerald-400 font-semibold">
                  ({learntCountForMode}/{targetDaysForMode}d · {pastPool.vocabPool.length}V ·{' '}
                  {pastPool.grammarPool.length}G)
                </span>
              </div>
              <button
                type="button"
                data-testid="revise-copy-prompt-btn"
                onClick={handleCopyRevisePrompt}
                className="px-2.5 py-1 rounded-lg bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 text-xs font-semibold flex items-center gap-1 cursor-pointer"
              >
                {copiedPrompt ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>

            <textarea
              data-testid="revise-llm-prompt-textarea"
              readOnly
              rows={12}
              value={revisePrompt}
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/70 p-2.5 text-[11px] font-mono-tabular text-zinc-700 dark:text-zinc-300 leading-relaxed focus:outline-none"
            />
          </section>

          <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-4 space-y-2.5 flex flex-col justify-between">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
                  Paste Response
                </h2>
                <button
                  type="button"
                  data-testid="revise-load-demo-btn"
                  onClick={handleLoadDemoResponse}
                  className="px-2.5 py-1 rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 text-xs font-semibold hover:bg-emerald-500/20 transition cursor-pointer"
                >
                  Demo
                </button>
              </div>

              <textarea
                data-testid="revise-llm-response-textarea"
                rows={10}
                value={rawLlmInput}
                onChange={(e) => {
                  setRawLlmInput(e.target.value);
                  if (parseError) setParseError(null);
                }}
                placeholder="Paste LLM JSON response here..."
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 p-2.5 text-[11px] font-mono-tabular text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-emerald-500"
              />

              {parseError && (
                <p className="text-xs text-red-600 dark:text-red-400 font-medium">
                  {parseError}
                </p>
              )}
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                data-testid="revise-spread-and-save-btn"
                onClick={handleSpreadReviseResponse}
                className="px-3.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500 transition flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Apply</span>
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
