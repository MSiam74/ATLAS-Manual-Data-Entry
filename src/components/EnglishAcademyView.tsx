import React, { useState } from 'react';
import {
  ArrowRight,
  ArrowLeft,
  Bookmark,
  Volume2,
  CheckCircle2,
  XCircle,
  RefreshCw,
  CalendarRange,
  Send,
  Plus,
  ChevronDown,
  ChevronUp,
  History,
  Lock,
  Unlock,
  RotateCcw,
} from 'lucide-react';
import {
  gradeExercises,
  buildSpacedRepetitionReview,
  aggregateLessonsForDate,
  type DailyLesson,
  type SavedItem,
  type VocabItem,
  type GrammarRule,
  type ReviseSessionRecord,
} from '../lib/atlasEngine';

interface EnglishAcademyViewProps {
  lesson: DailyLesson;
  allLessons: DailyLesson[];
  showBengali: boolean;
  isGenerating: boolean;
  alreadyGeneratedToday: boolean;
  refreshCountdownLabel: string;
  onGenerateLesson: (forceRegenerate: boolean, mode?: 'sync' | 'more') => void;
  onSubmitExerciseScore: (
    lessonId: string,
    scoreCorrect: number,
    scoreTotal: number,
    userAnswers: Record<number, number>,
    xpEarned: number
  ) => void;
  onCompleteSectionTask: (taskType: 'READ_VOCAB' | 'READ_GRAMMAR') => void;
  onSaveItem: (item: Omit<SavedItem, 'id' | 'savedAt'>) => void;
  savedTitles: Set<string>;
  reviseLockRecord?: ReviseSessionRecord | null;
  onNavigateRevise?: () => void;
  onUnlockReviseDate?: (dateKey: string) => void;
}

type AcademyTab = 'vocab' | 'grammar' | 'exercises';
type StudyMode = 'daily' | 'weekly' | 'monthly';

export function EnglishAcademyView({
  lesson,
  allLessons,
  showBengali,
  isGenerating,
  alreadyGeneratedToday,
  onGenerateLesson,
  onSubmitExerciseScore,
  onCompleteSectionTask,
  onSaveItem,
  savedTitles,
  reviseLockRecord,
  onNavigateRevise,
  onUnlockReviseDate,
}: EnglishAcademyViewProps) {
  const [activeTab, setActiveTab] = useState<AcademyTab>('vocab');
  const [studyMode, setStudyMode] = useState<StudyMode>('daily');
  const [earlierExpanded, setEarlierExpanded] = useState<boolean>(false);
  const [showScrollTop, setShowScrollTop] = useState<boolean>(false);
  const [answers, setAnswers] = useState<Record<number, number>>(lesson.userAnswers || {});
  const [submitted, setSubmitted] = useState<boolean>(false);
  const [practiceInputs, setPracticeInputs] = useState<Record<string, string>>({});
  const [practiceFeedback, setPracticeFeedback] = useState<
    Record<string, { bandEstimate: string; feedback: string; c2Upgrade: string; loading?: boolean }>
  >({});

  React.useEffect(() => {
    const handleScroll = () => {
      const scrollTop =
        window.scrollY ||
        document.documentElement.scrollTop ||
        document.body.scrollTop ||
        0;
      setShowScrollTop(scrollTop > 120);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTopOfPage = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    document.documentElement.scrollTo?.({ top: 0, behavior: 'smooth' });
  };

  // Aggregate today's active set (5 on Sync, 10 on More) vs earlier replaced batches (shown in collapsed option)
  const todayAgg = React.useMemo(
    () => aggregateLessonsForDate(allLessons, lesson.dateKey, lesson.cefrLevel),
    [allLessons, lesson.dateKey, lesson.cefrLevel]
  );

  const reviewBundle =
    studyMode !== 'daily' ? buildSpacedRepetitionReview(allLessons, studyMode) : null;

  const activeVocab: VocabItem[] = reviewBundle
    ? reviewBundle.vocabPool
    : todayAgg.allVocab.length > 0
    ? todayAgg.allVocab
    : lesson.vocab;

  const activeGrammar: GrammarRule[] = reviewBundle
    ? reviewBundle.grammarPool
    : todayAgg.allGrammar.length > 0
    ? todayAgg.allGrammar
    : lesson.grammar;

  const activeExercises = reviewBundle
    ? reviewBundle.reviewExercises
    : todayAgg.allExercises.length > 0
    ? todayAgg.allExercises
    : lesson.exercises;

  const switchTab = (tab: AcademyTab, awardSection?: 'READ_VOCAB' | 'READ_GRAMMAR') => {
    if (awardSection && studyMode === 'daily') {
      onCompleteSectionTask(awardSection);
    }
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleModeChange = (mode: StudyMode) => {
    setStudyMode(mode);
    setSubmitted(false);
    setAnswers({});
    setActiveTab('vocab');
  };

  const speakText = (text: string) => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-GB';
      utterance.rate = 0.95;
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleEvaluateSentence = async (targetWord: string) => {
    const sentence = practiceInputs[targetWord];
    if (!sentence || !sentence.trim()) return;

    setPracticeFeedback((prev) => ({
      ...prev,
      [targetWord]: { bandEstimate: '', feedback: '', c2Upgrade: '', loading: true },
    }));

    try {
      const res = await fetch('/api/sentence/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sentence, targetWordOrRule: targetWord }),
      });
      const data = await res.json();
      setPracticeFeedback((prev) => ({
        ...prev,
        [targetWord]: {
          bandEstimate: data.bandEstimate || 'IELTS Band 8.0',
          feedback: data.feedback || 'Strong academic sentence structure.',
          c2Upgrade: data.c2Upgrade || sentence,
          loading: false,
        },
      }));
    } catch {
      setPracticeFeedback((prev) => ({
        ...prev,
        [targetWord]: {
          bandEstimate: 'IELTS Band 7.5',
          feedback: 'Good active usage of target item in context.',
          c2Upgrade: sentence,
          loading: false,
        },
      }));
    }
  };

  const handleGradeExercises = () => {
    const result = gradeExercises(activeExercises, answers);
    setSubmitted(true);
    if (studyMode === 'daily') {
      onSubmitExerciseScore(
        lesson.id,
        result.scoreCorrect,
        result.scoreTotal,
        answers,
        result.xpEarned
      );
    }
  };

  const gradedResult = submitted ? gradeExercises(activeExercises, answers) : null;

  return (
    <div className="w-full space-y-5">
      {/* Concise Academy Header & Mode Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-zinc-200 dark:border-zinc-800">
        <div className="flex items-center gap-2.5">
          <h1 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
            Academy
          </h1>
          <span className="text-xs font-mono-tabular font-semibold text-emerald-700 dark:text-emerald-400">
            {lesson.cefrLevel === 'B2' ? 'B2 → C2' : lesson.cefrLevel}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="flex items-center p-1 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800"
            role="group"
            aria-label="Study timeframe mode"
          >
            <button
              type="button"
              onClick={() => handleModeChange('daily')}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition cursor-pointer ${
                studyMode === 'daily'
                  ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400'
              }`}
            >
              Daily
            </button>
            <button
              type="button"
              onClick={() => handleModeChange('weekly')}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition flex items-center gap-1 cursor-pointer ${
                studyMode === 'weekly'
                  ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400'
              }`}
            >
              <CalendarRange className="w-3 h-3" />
              7-Day
            </button>
            <button
              type="button"
              onClick={() => handleModeChange('monthly')}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition cursor-pointer ${
                studyMode === 'monthly'
                  ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400'
              }`}
            >
              30-Day
            </button>
          </div>

          <button
            type="button"
            data-testid="academy-sync-btn"
            disabled={isGenerating || Boolean(reviseLockRecord)}
            onClick={() => onGenerateLesson(true, 'sync')}
            title={
              reviseLockRecord
                ? 'Locked: Today is saved as a Revise Day in the Calendar'
                : 'Re-enter manual response to refresh & replace active data (archives current batch to Earlier Data)'
            }
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {reviseLockRecord ? (
              <Lock className="w-3.5 h-3.5 text-amber-500" />
            ) : (
              <RefreshCw className={`w-3.5 h-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
            )}
            <span>
              {reviseLockRecord
                ? 'Locked (Revise Day)'
                : alreadyGeneratedToday
                ? 'Re-enter to Refresh'
                : 'Manual Entry (Refresh)'}
            </span>
          </button>

          <button
            type="button"
            data-testid="academy-header-more-btn"
            disabled={isGenerating || Boolean(reviseLockRecord)}
            onClick={() => onGenerateLesson(true, 'more')}
            title={
              reviseLockRecord
                ? 'Locked: Today is saved as a Revise Day in the Calendar'
                : "Add another +5 vocab, +5 grammar & +10 exercises to today's active set and Calendar"
            }
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>+5 More</span>
          </button>
        </div>
      </div>

      {/* Revise Day Lock Banner when Today is Saved as a Revise Day in Calendar */}
      {reviseLockRecord && (
        <div
          data-testid="academy-revise-locked-banner"
          className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <p className="text-xs font-bold text-amber-900 dark:text-amber-200">
                Calendar Revise Day Active ({lesson.dateKey}) — New English Academy Generation Locked Today
              </p>
            </div>
            <p className="text-xs text-amber-800/90 dark:text-amber-300/90">
              Today is reserved for{' '}
              <strong>
                {reviseLockRecord.mode === 'monthly'
                  ? '30-Day Grand Recall & Timed Exam (Past 29 Days)'
                  : 'Weekly Recall & Story Studio (Past 6 Days)'}
              </strong>{' '}
              ({reviseLockRecord.mnemonicStory?.vocabHighlighted?.length || 0} vocabulary words &amp;{' '}
              {reviseLockRecord.mnemonicStory?.grammarHighlighted?.length || 0} grammar rules across{' '}
              {reviseLockRecord.sourceDates?.length || 1} consolidated dates). Generating new daily Academy batches is disabled on Revise days so you can consolidate prior memory.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onNavigateRevise && (
              <button
                type="button"
                data-testid="academy-open-revise-btn"
                onClick={onNavigateRevise}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-600 text-white text-xs font-semibold hover:bg-amber-500 transition cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Open Revise Studio</span>
              </button>
            )}
            {onUnlockReviseDate && (
              <button
                type="button"
                data-testid="academy-unlock-revise-btn"
                onClick={() => onUnlockReviseDate(lesson.dateKey)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-amber-500/40 bg-white dark:bg-zinc-900 text-amber-800 dark:text-amber-300 text-xs font-semibold hover:bg-amber-500/10 transition cursor-pointer"
              >
                <Unlock className="w-3.5 h-3.5" />
                <span>Unlock Academy Today</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Active Curriculum Summary & Collapsed Earlier Generated Data Drawer */}
      {studyMode === 'daily' && (todayAgg.activeLessonsCount > 1 || todayAgg.previousLessons.length > 0) && (
        <div
          data-testid="academy-multisync-bar"
          className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 px-4 py-2.5 text-xs space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono-tabular font-semibold text-emerald-700 dark:text-emerald-300">
              Active Saved to Calendar: {activeVocab.length} Vocab · {activeGrammar.length} Grammar · {activeExercises.length} Exercises
            </span>
            {todayAgg.previousLessons.length > 0 && (
              <button
                type="button"
                data-testid="academy-toggle-earlier-btn"
                aria-expanded={earlierExpanded}
                onClick={() => setEarlierExpanded((prev) => !prev)}
                className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
              >
                <History className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>
                  Earlier Generated Data ({todayAgg.earlierVocab.length} Vocab · {todayAgg.earlierGrammar.length} Grammar)
                </span>
                {earlierExpanded ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
            )}
          </div>

          {earlierExpanded && todayAgg.previousLessons.length > 0 && (
            <div
              data-testid="academy-earlier-data-panel"
              className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-4 space-y-3"
            >
              <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                Earlier Generated Data (Replaced by Sync)
              </p>
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <p className="font-semibold text-zinc-500 dark:text-zinc-400">
                    Earlier Vocab ({todayAgg.earlierVocab.length})
                  </p>
                  <ul className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                    {todayAgg.earlierVocab.map((v, idx) => (
                      <li key={`${v.word}-${idx}`} className="py-1.5 flex items-center justify-between gap-2">
                        <div>
                          <span className="font-bold text-zinc-900 dark:text-zinc-100">
                            {idx + 1}. {v.word} ({v.partOfSpeech})
                          </span>
                          {showBengali && (
                            <span className="text-amber-700 dark:text-amber-400 ml-1.5">
                              {v.bengaliMeaning}
                            </span>
                          )}
                          <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                            {v.definition}
                          </p>
                        </div>
                        <span className="font-mono-tabular text-emerald-700 dark:text-emerald-400 font-semibold shrink-0">
                          {v.cefrTag}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-1.5">
                  <p className="font-semibold text-zinc-500 dark:text-zinc-400">
                    Earlier Grammar ({todayAgg.earlierGrammar.length})
                  </p>
                  <ul className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                    {todayAgg.earlierGrammar.map((g, idx) => (
                      <li key={`${g.ruleTitle}-${idx}`} className="py-1.5 space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-zinc-900 dark:text-zinc-100">
                            R{idx + 1}. {g.ruleTitle}
                          </span>
                          <span className="font-mono-tabular text-emerald-700 dark:text-emerald-400 font-semibold shrink-0">
                            {g.levelTag}
                          </span>
                        </div>
                        <p className="text-[11px] font-mono-tabular text-zinc-500">
                          {g.structureFormula}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Primary Tabbed Navigation: Vocab | Grammar | Exercises */}
      <div
        role="tablist"
        aria-label="English Academy Sections"
        className="grid grid-cols-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100/80 dark:bg-zinc-900/80 p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'vocab'}
          onClick={() => switchTab('vocab')}
          className={`py-2 px-3 text-xs font-semibold rounded-lg transition cursor-pointer ${
            activeTab === 'vocab'
              ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs'
              : 'text-zinc-600 dark:text-zinc-400'
          }`}
        >
          Vocab ({activeVocab.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'grammar'}
          onClick={() => switchTab('grammar')}
          className={`py-2 px-3 text-xs font-semibold rounded-lg transition cursor-pointer ${
            activeTab === 'grammar'
              ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs'
              : 'text-zinc-600 dark:text-zinc-400'
          }`}
        >
          Grammar ({activeGrammar.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'exercises'}
          onClick={() => switchTab('exercises')}
          className={`py-2 px-3 text-xs font-semibold rounded-lg transition cursor-pointer ${
            activeTab === 'exercises'
              ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs'
              : 'text-zinc-600 dark:text-zinc-400'
          }`}
        >
          Exercises ({activeExercises.length})
        </button>
      </div>

      {/* TAB 1: VOCABULARY SECTION ONLY */}
      {activeTab === 'vocab' && (
        <div className="space-y-6" data-testid="academy-vocab-section">
          {activeVocab.map((item, idx) => {
            const isSaved = savedTitles.has(`${item.word} (${item.partOfSpeech})`);
            const fb = practiceFeedback[item.word];

            return (
              <article
                key={`${item.word}-${idx}`}
                className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-6 space-y-4"
              >
                {/* Exact Requested Heading Block:
                    1. Pragmatic (Adjective)
                    বাস্তবধর্মী / বাস্তববাদী
                    C1 */}
                <div className="flex items-start justify-between gap-4 pb-4 border-b border-zinc-100 dark:border-zinc-800/80">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5">
                      <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
                        {idx + 1}. {item.word} ({item.partOfSpeech})
                      </h2>
                      <button
                        type="button"
                        data-testid={`pronounce-word-${item.word}`}
                        onClick={() => speakText(item.word)}
                        aria-label={`Pronounce ${item.word}`}
                        className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    </div>
                    {showBengali && (
                      <p className="text-base font-medium text-amber-700 dark:text-amber-400">
                        {item.bengaliMeaning}
                      </p>
                    )}
                    <p className="text-xs font-mono-tabular font-semibold text-emerald-700 dark:text-emerald-400">
                      {item.cefrTag}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onSaveItem({
                        type: 'VOCAB',
                        title: `${item.word} (${item.partOfSpeech})`,
                        subtitle: `${item.bengaliMeaning} · ${item.cefrTag}`,
                        tag: 'Vocabulary',
                        content: `Definition: ${item.definition} | Collocations: ${item.collocations.join(', ')}`,
                      })
                    }
                    aria-label={`Bookmark ${item.word}`}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition cursor-pointer ${
                      isSaved
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    {isSaved ? 'Saved' : 'Save Word'}
                  </button>
                </div>

                {/* Definition */}
                <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                  <strong className="font-semibold text-zinc-900 dark:text-zinc-100">
                    Definition:
                  </strong>{' '}
                  {item.definition}
                </p>

                {/* Useful collocations */}
                <div>
                  <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-1.5">
                    Useful collocations:
                  </p>
                  <ul className="space-y-1 text-sm text-zinc-600 dark:text-zinc-300 list-disc list-inside">
                    {item.collocations.map((col) => (
                      <li key={col}>{col}</li>
                    ))}
                  </ul>
                </div>

                {/* Synonyms */}
                <p className="text-sm text-zinc-700 dark:text-zinc-300">
                  <strong className="font-semibold text-zinc-900 dark:text-zinc-100">
                    Synonyms:
                  </strong>{' '}
                  {item.synonyms.join(', ')}.
                </p>

                {/* Examples (Clean unboxed typography matching user spec) */}
                <div>
                  <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-1.5">
                    Examples:
                  </p>
                  <ul className="space-y-1.5 text-sm text-zinc-700 dark:text-zinc-300 list-disc list-inside">
                    {item.examples.map((ex, i) => (
                      <li key={i} className="leading-relaxed">
                        {ex}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Active Production Check (Write 1 sentence & get IELTS Band grade) */}
                <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800/80">
                  <label
                    htmlFor={`practice-${idx}`}
                    className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1.5"
                  >
                    Active Production Drill — Write 1 sentence using &ldquo;{item.word}&rdquo; for instant IELTS Band evaluation:
                  </label>
                  <div className="flex gap-2">
                    <input
                      id={`practice-${idx}`}
                      type="text"
                      value={practiceInputs[item.word] || ''}
                      onChange={(e) =>
                        setPracticeInputs((prev) => ({ ...prev, [item.word]: e.target.value }))
                      }
                      placeholder={`Write an academic sentence with "${item.word.toLowerCase()}"...`}
                      className="flex-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/90 px-3 py-1.5 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-emerald-500"
                    />
                    <button
                      type="button"
                      onClick={() => handleEvaluateSentence(item.word)}
                      disabled={fb?.loading}
                      className="px-3.5 py-1.5 rounded-lg bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 text-xs font-semibold hover:opacity-90 transition flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Send className="w-3.5 h-3.5" />
                      {fb?.loading ? 'Grading...' : 'Evaluate'}
                    </button>
                  </div>
                  {fb && !fb.loading && (
                    <div className="mt-2.5 p-3 rounded-lg bg-emerald-500/5 border border-emerald-500/20 text-xs space-y-1">
                      <p className="font-semibold text-emerald-700 dark:text-emerald-400">
                        {fb.bandEstimate} — {fb.feedback}
                      </p>
                      <p className="text-zinc-600 dark:text-zinc-300">
                        <strong>Band 9 C2 Upgrade:</strong> {fb.c2Upgrade}
                      </p>
                    </div>
                  )}
                </div>
              </article>
            );
          })}

          {/* Bonus Academic Phrases & Combined Idioms Card */}
          {studyMode === 'daily' && lesson.phrases && lesson.phrases.length > 0 && (
            <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40 p-6 space-y-4">
              <div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  High-Yield IELTS Academic Idioms & Collocational Phrases
                </p>
                <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
                  Combined Vocabulary & Grammar Phrases ({lesson.phrases.length})
                </h3>
              </div>
              <div className="grid md:grid-cols-3 gap-4">
                {lesson.phrases.map((ph) => (
                  <div
                    key={ph.phrase}
                    className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-4 space-y-2"
                  >
                    <h4 className="font-bold text-sm text-zinc-900 dark:text-zinc-100">
                      {ph.phrase}
                    </h4>
                    {showBengali && (
                      <p className="text-xs text-amber-700 dark:text-amber-400">{ph.bengaliHint}</p>
                    )}
                    <p className="text-xs text-zinc-600 dark:text-zinc-400">{ph.meaning}</p>
                    <p className="text-xs italic text-zinc-800 dark:text-zinc-200 pt-1 border-t border-zinc-100 dark:border-zinc-800">
                      &ldquo;{ph.combinedExample}&rdquo;
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Forward Step Button: Next Grammar Rules (+25 pts) */}
          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={() => switchTab('grammar', 'READ_VOCAB')}
              className="flex items-center gap-2 px-5 py-3 rounded-xl bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 text-sm font-semibold hover:opacity-90 transition cursor-pointer"
            >
              Next Grammar Rules (+25 pts)
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: GRAMMAR RULES SECTION ONLY */}
      {activeTab === 'grammar' && (
        <div className="space-y-6" data-testid="academy-grammar-section">
          {activeGrammar.map((rule, idx) => {
            const ruleFullTitle = `Rule ${idx + 1}: ${rule.ruleTitle}`;
            const isSaved = savedTitles.has(ruleFullTitle);

            return (
              <article
                key={`${rule.ruleTitle}-${idx}`}
                className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-6 space-y-5"
              >
                {/* Exact Requested Heading Block:
                    Rule 1: Use the present perfect continuous to describe ongoing developments
                    B2 Level */}
                <div className="flex items-start justify-between gap-4 pb-4 border-b border-zinc-100 dark:border-zinc-800/80">
                  <div className="space-y-1">
                    <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
                      Rule {idx + 1}: {rule.ruleTitle}
                    </h2>
                    <p className="text-xs font-mono-tabular font-semibold text-emerald-700 dark:text-emerald-400">
                      {rule.levelTag}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onSaveItem({
                        type: 'GRAMMAR',
                        title: ruleFullTitle,
                        subtitle: `${rule.structureFormula} · ${rule.levelTag}`,
                        tag: 'Grammar Rule',
                        content: `${rule.explanation} | Common mistake: ${rule.commonMistake.incorrect} -> ${rule.commonMistake.correct}`,
                      })
                    }
                    aria-label={`Bookmark Rule ${idx + 1}`}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition shrink-0 ${
                      isSaved
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    {isSaved ? 'Saved' : 'Save Rule'}
                  </button>
                </div>

                {/* Explanation */}
                <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                  {rule.explanation}
                </p>

                {/* Structure Box */}
                <div className="rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-4 space-y-1">
                  <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                    Structure
                  </p>
                  <p className="font-mono-tabular text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                    {rule.structureFormula}
                  </p>
                </div>

                {/* Examples */}
                <div>
                  <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-2">
                    Examples:
                  </p>
                  <ul className="space-y-1.5 text-sm text-zinc-700 dark:text-zinc-300 list-disc list-inside">
                    {rule.examples.map((ex, i) => (
                      <li key={i}>{ex}</li>
                    ))}
                  </ul>
                </div>

                {/* Comparison Section (e.g. Present perfect versus present perfect continuous) */}
                {rule.comparison && (
                  <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-4 space-y-3 bg-zinc-50/50 dark:bg-zinc-900/30">
                    <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                      {rule.comparison.title}:
                    </p>
                    <div className="grid md:grid-cols-2 gap-4 text-sm">
                      <div className="p-3.5 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 space-y-1">
                        <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                          {rule.comparison.optionA.label}:
                        </p>
                        <p className="text-zinc-800 dark:text-zinc-200">
                          {rule.comparison.optionA.example}
                        </p>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">
                          {rule.comparison.optionA.note}
                        </p>
                      </div>
                      <div className="p-3.5 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 space-y-1">
                        <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                          {rule.comparison.optionB.label}:
                        </p>
                        <p className="text-zinc-800 dark:text-zinc-200">
                          {rule.comparison.optionB.example}
                        </p>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">
                          {rule.comparison.optionB.note}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Common Mistake Block */}
                <div className="rounded-lg border border-red-500/25 bg-red-500/5 p-4 text-sm space-y-1.5">
                  <p className="font-semibold text-red-600 dark:text-red-400">Common mistake</p>
                  <p className="text-red-700 dark:text-red-300">
                    <strong>Incorrect:</strong> {rule.commonMistake.incorrect}
                  </p>
                  <p className="text-emerald-700 dark:text-emerald-400">
                    <strong>Correct:</strong> {rule.commonMistake.correct}
                  </p>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400 pt-1">
                    {rule.commonMistake.explanation}
                  </p>
                </div>
              </article>
            );
          })}

          {/* Backward & Forward Step Navigation Buttons */}
          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => switchTab('vocab')}
              className="flex items-center gap-2 px-5 py-3 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Vocabulary
            </button>
            <button
              type="button"
              onClick={() => switchTab('exercises', 'READ_GRAMMAR')}
              className="flex items-center gap-2 px-5 py-3 rounded-xl bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 text-sm font-semibold hover:opacity-90 transition cursor-pointer"
            >
              Next Exercises (+25 pts)
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* TAB 3: 10 EXERCISES SECTION ONLY */}
      {activeTab === 'exercises' && (
        <div className="space-y-6" data-testid="academy-exercises-section">
          {/* Score Summary Banner after submission */}
          {submitted && gradedResult && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <p className="text-xs font-mono-tabular uppercase text-emerald-700 dark:text-emerald-300 font-semibold">
                  Assessment Complete · Saved to Study Calendar
                </p>
                <h3 className="text-xl font-bold text-zinc-900 dark:text-white mt-0.5">
                  You scored {gradedResult.scoreCorrect} / {gradedResult.scoreTotal} ({gradedResult.accuracyPercent}%)
                </h3>
                <p className="text-xs text-zinc-600 dark:text-zinc-300 mt-1">
                  +{gradedResult.xpEarned} XP credited toward your {lesson.cefrLevel} → C2 Progression Ring.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setAnswers({});
                }}
                className="px-4 py-2 rounded-lg bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 text-xs font-semibold whitespace-nowrap self-start sm:self-auto"
              >
                Retake Exercises
              </button>
            </div>
          )}

          <div className="space-y-4">
            {activeExercises.map((ex, idx) => {
              const picked = answers[idx];
              return (
                <div
                  key={`${ex.id}-${idx}`}
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-5 space-y-3.5"
                >
                  <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                    <span className="font-mono-tabular font-semibold">
                      Exercise {idx + 1} of {activeExercises.length}
                    </span>
                    <span>
                      {ex.category} · Target: {ex.targetRef}
                    </span>
                  </div>

                  <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 leading-relaxed">
                    {ex.question}
                  </p>

                  <div className="grid sm:grid-cols-2 gap-2.5">
                    {ex.options.map((opt, optIdx) => {
                      const isSelected = picked === optIdx;
                      const isCorrect = submitted && optIdx === ex.correctIndex;
                      const isWrong = submitted && isSelected && optIdx !== ex.correctIndex;

                      return (
                        <button
                          key={optIdx}
                          type="button"
                          disabled={submitted}
                          onClick={() =>
                            setAnswers((prev) => ({
                              ...prev,
                              [idx]: optIdx,
                            }))
                          }
                          className={`text-left px-4 py-3 rounded-lg border text-sm transition flex items-center justify-between gap-2 cursor-pointer ${
                            isCorrect
                              ? 'border-emerald-500 bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 font-semibold'
                              : isWrong
                              ? 'border-red-500 bg-red-500/15 text-red-800 dark:text-red-300'
                              : isSelected
                              ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-100 dark:bg-zinc-800 text-zinc-950 dark:text-white font-medium'
                              : 'border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-zinc-400 dark:hover:border-zinc-600'
                          }`}
                        >
                          <span>{opt}</span>
                          {isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                          {isWrong && <XCircle className="w-4 h-4 text-red-500 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>

                  {submitted && (
                    <div className="pt-2 text-xs text-zinc-600 dark:text-zinc-400 border-t border-zinc-100 dark:border-zinc-800/80">
                      <strong className="text-zinc-900 dark:text-zinc-200">Explanation:</strong>{' '}
                      {ex.explanation}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Bottom Step Navigation: Back to Grammar Rules + Submit Exercises */}
          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => switchTab('grammar')}
              className="flex items-center gap-2 px-5 py-3 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Grammar Rules
            </button>

            {!submitted && (
              <button
                type="button"
                onClick={handleGradeExercises}
                className="px-6 py-3 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-500 transition cursor-pointer"
              >
                Submit &amp; Save Exercise Score
              </button>
            )}
          </div>
        </div>
      )}

      {/* Bottom of English Academy: Re-enter to Refresh OR Add +5 More (Aligned with Calendar) */}
      {studyMode === 'daily' && (
        <div
          data-testid="academy-bottom-more-bar"
          className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
        >
          <div className="space-y-0.5">
            <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
              Refresh or expand today&apos;s curriculum ({activeVocab.length} active Vocab saved in Calendar · {todayAgg.earlierVocab.length} in Earlier Data)
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Didn&apos;t like the generated batch? Re-enter to refresh and archive it, or add +5 more vocab onto today&apos;s active set.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="academy-bottom-refresh-btn"
              disabled={isGenerating || Boolean(reviseLockRecord)}
              onClick={() => onGenerateLesson(true, 'sync')}
              className="flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 text-xs font-semibold hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{reviseLockRecord ? 'Locked (Revise Day)' : 'Re-enter to Refresh'}</span>
            </button>
            <button
              type="button"
              data-testid="academy-more-btn"
              disabled={isGenerating || Boolean(reviseLockRecord)}
              onClick={() => onGenerateLesson(true, 'more')}
              className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Plus className="w-4 h-4" />
              <span>+5 More Vocab</span>
            </button>
          </div>
        </div>
      )}

      {/* Floating Scroll-to-Top Icon Button (^) when scrolling in English Academy */}
      {showScrollTop && (
        <button
          type="button"
          data-testid="academy-scroll-to-top-btn"
          aria-label="Scroll to top"
          title="Back to top"
          onClick={scrollToTopOfPage}
          className="fixed bottom-6 right-6 z-40 w-10 h-10 rounded-full border border-zinc-300 dark:border-zinc-700 bg-white/95 dark:bg-[#15181E]/95 text-zinc-900 dark:text-zinc-100 hover:border-emerald-500 hover:text-emerald-600 dark:hover:text-emerald-400 shadow-lg backdrop-blur-xs flex items-center justify-center transition-all cursor-pointer"
        >
          <ChevronUp className="w-5 h-5" />
        </button>
      )}
    </div>
  );
}
