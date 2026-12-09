export type CefrLevel = 'B1' | 'B2' | 'C1' | 'C2';

export interface VocabItem {
  word: string;
  partOfSpeech: string;
  bengaliMeaning: string;
  cefrTag: string;
  definition: string;
  collocations: string[];
  synonyms: string[];
  examples: string[];
}

export interface GrammarComparisonOption {
  label: string;
  example: string;
  note: string;
}

export interface GrammarRule {
  ruleTitle: string;
  levelTag: string;
  explanation: string;
  structureFormula: string;
  examples: string[];
  comparison: {
    title: string;
    optionA: GrammarComparisonOption;
    optionB: GrammarComparisonOption;
  };
  commonMistake: {
    incorrect: string;
    correct: string;
    explanation: string;
  };
}

export interface AcademicPhrase {
  phrase: string;
  meaning: string;
  bengaliHint: string;
  combinedExample: string;
}

export interface ExerciseItem {
  id: number;
  category: 'VOCAB' | 'GRAMMAR' | 'COMBINED';
  targetRef: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface DailyLesson {
  id: string;
  dateKey: string; // Daily refresh study cycle date key (YYYY-MM-DD)
  generatedDate?: string; // Original YYYY-MM-DD when this batch was generated
  generatedAt?: string; // ISO timestamp when originally generated
  isImported?: boolean; // True if imported from an external folder/JSON file
  importedAt?: string; // ISO timestamp when imported into the project
  cefrLevel: CefrLevel;
  title: string;
  vocab: VocabItem[];
  grammar: GrammarRule[];
  phrases: AcademicPhrase[];
  exercises: ExerciseItem[];
  scoreCorrect: number | null;
  scoreTotal: number;
  userAnswers?: Record<number, number>;
  vocabCompleted?: boolean;
  grammarCompleted?: boolean;
  completedAt: string | null;
  source: 'ai' | 'curated';
  batchMode?: 'sync' | 'more'; // 'sync' replaces old active set; 'more' adds +5 to active set & calendar
}

export type ImportConflictStrategy =
  | 'merge_dedup'
  | 'archive_existing'
  | 'skip_same_date'
  | 'overwrite';

export type ReviseMode = 'weekly' | 'monthly';

export interface ReviseSessionRecord {
  id: string;
  dateKey: string; // Calendar date saved as a Revise day (locks regular English Academy generation on this date)
  generatedDate: string; // YYYY-MM-DD when the revise session was generated
  generatedAt: string; // ISO timestamp when generated
  mode: ReviseMode; // 'weekly' (past 6 days) | 'monthly' (past 29 days + broader timed exam)
  windowDays: number; // 6 for weekly, 29 for monthly
  sourceDates: string[]; // The past 6 or 29 dateKeys included from /previously_generated_data/
  cefrLevel: CefrLevel;
  title: string;
  mnemonicStory: {
    title: string;
    narrative: string; // Cohesive story weaving together past vocabulary & grammar
    vocabHighlighted: string[];
    grammarHighlighted: string[];
    memoryAnchors: string[];
  };
  recallExercises: ExerciseItem[];
  examTimeLimitSeconds: number; // e.g., 900 (15m) for weekly, 1500 (25m) for 30-day broader exam
  examElapsedSeconds?: number;
  scoreCorrect: number | null;
  scoreTotal: number;
  userAnswers?: Record<number, number>;
  userRecallStory?: string;
  userStoryVocabUsed?: string[];
  completedAt: string | null;
}

export interface NewsArticle {
  id: string;
  dateKey?: string;
  cefrLevel?: CefrLevel;
  topic: string;
  title: string;
  source: string;
  publishedAt: string;
  readTime: string;
  content: string;
  isRead?: boolean;
  batchMode?: 'sync' | 'more';
  vocabUsed: {
    word: string;
    cefrTag: string;
    bengaliMeaning: string;
    contextNote: string;
  }[];
  grammarUsed: {
    ruleTitle: string;
    levelTag: string;
    sentenceUsed: string;
  }[];
}

export interface OneLineBrief {
  id: string;
  regionOrCategory: 'Bangladesh' | 'Global Tech' | 'Geopolitics' | 'Economics' | 'Science';
  headline: string;
  timestamp: string;
}

export interface ResearchPaperItem {
  id: string;
  weekKey: string;
  topic: string;
  title: string;
  authors: string;
  publishedDate: string;
  pdfUrl: string;
  abstractUrl: string;
  isWildcard: boolean;
  executiveSummary: string;
  keyFindings: string[];
  methodologyNote: string;
  academicVocab: {
    word: string;
    meaning: string;
    bengali: string;
  }[];
  isRead: boolean;
  batchMode?: 'sync' | 'more';
}

export interface BookWisdomItem {
  id: string;
  dateKey: string;
  bookTitle: string;
  bookAuthor: string;
  category: 'Wealth & High-Agency' | 'Cognitive Mastery' | 'Survival & Resilience' | 'Strategic Thinking';
  quote: string;
  quoteAuthor: string;
  coreThesis: string;
  mentalModels: {
    title: string;
    explanation: string;
  }[];
  survivalAndMoneyPrinciple: string;
  isRead?: boolean;
  batchMode?: 'sync' | 'more';
}

export interface DailyFact {
  id: string;
  category: 'Survival & Resilience' | 'Wealth & Leverage' | 'Science & Cognition';
  title: string;
  fact: string;
  batchMode?: 'sync' | 'more';
}

export interface SavedItem {
  id: string;
  type: 'VOCAB' | 'GRAMMAR' | 'ARTICLE' | 'PAPER' | 'BOOK';
  title: string;
  subtitle: string;
  tag: string;
  content: string;
  savedAt: string;
}

export interface DomainInterests {
  academy: string[];
  news: string[];
  research: string[];
  books: string[];
  customNote: string;
}

export type ReminderSectionId = 'academy' | 'news' | 'books' | 'research';

export interface SectionReminder {
  id: ReminderSectionId;
  sectionLabel: string;
  time: string; // HH:mm in 24h format, e.g. "06:00", "14:00"
  enabled: boolean;
  message: string;
  lastTriggeredDate?: string;
}

export type PointTaskType =
  | 'READ_VOCAB'
  | 'READ_GRAMMAR'
  | 'COMPLETE_EXERCISES'
  | 'READ_NEWS'
  | 'READ_RESEARCH'
  | 'READ_BOOK'
  | 'SENTENCE_DRILL'
  | 'COMPLETE_REVISE'
  | 'REVISE_STORY';

export interface PointEvent {
  id: string;
  taskKey: string; // unique per cycle/item so points aren't duplicated
  taskType: PointTaskType;
  label: string;
  points: number;
  dateKey: string;
  timestamp: string;
}

export interface UserProfile {
  cefrLevel: CefrLevel;
  targetLevel: CefrLevel;
  xpPoints: number;
  streakDays: number;
  bengaliHints: boolean;
  journeyStartDate: string; // YYYY-MM-DD when the user first started
  dailyRefreshHour: number; // 0-23, default 4 (4:00 AM)
  allowManualRefresh: boolean; // Whether manual refresh before next daily cycle is enabled
  dailyPointGoal?: number; // e.g., 100 pts/day
  ttsAccent?: 'en-GB' | 'en-US';
  ttsRate?: number; // e.g., 0.9, 1.0, 1.15
  autoSaveMistakesToVault?: boolean;
  strictIeltsTimer?: boolean;
  reminders: SectionReminder[];
  interests: string[]; // Legacy shortcut synced with domainInterests.news
  domainInterests: DomainInterests;
  researchDayOfWeek: number; // 0=Sun, 1=Mon, 2=Tue...
  researchHour: number; // 0-23
  unlockResearchEarly: boolean;
  generatedCycles: Record<string, string>; // key: `${dateKey}_${cefrLevel}`, value: ISO timestamp
  importedDates?: string[]; // DateKeys imported from external folder/JSON files
  hiddenImportedDates?: string[]; // Specific imported dateKeys hidden from the Calendar view
  hideAllImportedInCalendar?: boolean; // Global toggle to hide all imported data from Calendar view
  reviseDays?: Record<string, ReviseSessionRecord>; // Calendar dates saved as Revise days (blocks English Academy generation on that date)
  trashedHistoryFiles?: TrashedHistoryFileItem[]; // Deleted JSON files retained in Trash for 1 month (30 days)
}

export interface TrashedHistoryFileItem {
  dateKey: string;
  fileName: string;
  generatedDate: string;
  generatedAt: string;
  deletedAt: string; // ISO timestamp when deleted
  expiresAt: string; // ISO timestamp (deletedAt + 30 days)
  daysRemaining: number; // 1..30 days remaining in 1-month trash
  cefrLevel: CefrLevel;
  activeVocabCount: number;
  activeGrammarCount: number;
  rawArchiveJson?: Record<string, any>;
  lessonsSnapshot: DailyLesson[];
  reviseRecordSnapshot?: ReviseSessionRecord | null;
}

export interface ReviseMilestoneStatus {
  totalLearntDaysCount: number;
  pastLearntDates: string[];
  allLearntDates: string[];
  learntDaysSinceLastWeeklyRevise: number;
  learntDaysSinceLastMonthlyRevise: number;
  weeklyTargetDays: number; // 6
  monthlyTargetDays: number; // 29
  isWeeklyPromptReady: boolean; // true once >= 6 learnt days are saved
  isMonthlyPromptReady: boolean; // true once >= 29 learnt days are saved
  isTodayMandatoryReviseDay: boolean; // true on the 7th day (after 6 completed learnt days) or 30th day (after 29 completed learnt days) or if explicitly saved in reviseDays
  mandatoryMode: ReviseMode | null; // 'weekly' | 'monthly' | null
  weeklySourceDates: string[]; // the 6 saved learnt dates used for the weekly revise prompt
  monthlySourceDates: string[]; // the 29 saved learnt dates used for the monthly exam prompt
}

export interface PlacementQuestion {
  id: number;
  bandWeight: number; // 1 = B1, 2 = B2, 3 = C1, 4 = C2
  cefrTag: CefrLevel;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const POINT_VALUES: Record<PointTaskType, number> = {
  READ_VOCAB: 25,
  READ_GRAMMAR: 25,
  COMPLETE_EXERCISES: 50,
  READ_NEWS: 15,
  READ_RESEARCH: 40,
  READ_BOOK: 20,
  SENTENCE_DRILL: 15,
  COMPLETE_REVISE: 60,
  REVISE_STORY: 30,
};

export function formatHourLabel(hour: number): string {
  const h = ((hour % 24) + 24) % 24;
  if (h === 0) return '12:00 AM';
  if (h < 12) return `${h}:00 AM`;
  if (h === 12) return '12:00 PM';
  return `${h - 12}:00 PM`;
}

/**
 * Configurable Daily Refresh Boundary Calculation (default 4:00 AM):
 * A study day runs from `refreshHour`:00 to (`refreshHour` - 1):59:59 the next calendar day.
 */
export function getStudyCycleDateKey(now: Date = new Date(), refreshHour = 4): string {
  const safeHour = typeof refreshHour === 'number' && !Number.isNaN(refreshHour) ? refreshHour : 4;
  const shifted = new Date(now.getTime() - safeHour * 60 * 60 * 1000);
  const year = shifted.getFullYear();
  const month = String(shifted.getMonth() + 1).padStart(2, '0');
  const day = String(shifted.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getCurrentWeekKey(now: Date = new Date(), refreshHour = 4): string {
  const safeHour = typeof refreshHour === 'number' && !Number.isNaN(refreshHour) ? refreshHour : 4;
  const shifted = new Date(now.getTime() - safeHour * 60 * 60 * 1000);
  const startOfYear = new Date(shifted.getFullYear(), 0, 1);
  const days = Math.floor((shifted.getTime() - startOfYear.getTime()) / (24 * 60 * 60 * 1000));
  const weekNum = Math.ceil((days + startOfYear.getDay() + 1) / 7);
  return `${shifted.getFullYear()}-W${String(weekNum).padStart(2, '0')}`;
}

export function getNext4AmRefreshInfo(now: Date = new Date(), refreshHour = 4): {
  hoursRemaining: number;
  minutesRemaining: number;
  refreshHourLabel: string;
  label: string;
} {
  const safeHour = typeof refreshHour === 'number' && !Number.isNaN(refreshHour) ? refreshHour : 4;
  const nextRefresh = new Date(now);
  nextRefresh.setHours(safeHour, 0, 0, 0);
  if (now >= nextRefresh) {
    nextRefresh.setDate(nextRefresh.getDate() + 1);
  }
  const diffMs = Math.max(0, nextRefresh.getTime() - now.getTime());
  const totalMinutes = Math.floor(diffMs / 60000);
  const hoursRemaining = Math.floor(totalMinutes / 60);
  const minutesRemaining = totalMinutes % 60;
  const refreshHourLabel = formatHourLabel(safeHour);
  return {
    hoursRemaining,
    minutesRemaining,
    refreshHourLabel,
    label: `Refreshes at ${refreshHourLabel} (in ${hoursRemaining}h ${minutesRemaining}m)`,
  };
}

export interface CalendarDayCell {
  dateKey: string;
  dayOfMonth: number;
  inCurrentMonth: boolean;
  isAfterOrOnJourneyStart: boolean;
  isFuture: boolean;
  isToday: boolean;
  lessonsForDay: DailyLesson[];
  bestScoreCorrect: number | null;
  bestScoreTotal: number;
}

/**
 * Builds a single-month calendar grid containing ONLY the exact days of that month
 * (1..daysInMonth, e.g., 31 days for December) and marks whether each date is on/after `journeyStartDate`.
 */
export function buildMonthCalendarGrid(
  year: number,
  monthZeroIndexed: number,
  journeyStartDate: string,
  todayDateKey: string,
  lessons: DailyLesson[]
): CalendarDayCell[] {
  const daysInMonth = new Date(year, monthZeroIndexed + 1, 0).getDate();
  const cells: CalendarDayCell[] = [];

  for (let day = 1; day <= daysInMonth; day++) {
    const cellDate = new Date(year, monthZeroIndexed, day);
    const y = cellDate.getFullYear();
    const m = String(cellDate.getMonth() + 1).padStart(2, '0');
    const d = String(cellDate.getDate()).padStart(2, '0');
    const dateKey = `${y}-${m}-${d}`;

    const isAfterOrOnJourneyStart = dateKey >= journeyStartDate;
    const isFuture = dateKey > todayDateKey;
    const isToday = dateKey === todayDateKey;
    const lessonsForDay = lessons.filter((l) => l.dateKey === dateKey);

    let bestScoreCorrect: number | null = null;
    let bestScoreTotal = 10;
    lessonsForDay.forEach((l) => {
      if (l.scoreCorrect !== null && l.scoreCorrect !== undefined) {
        if (bestScoreCorrect === null || l.scoreCorrect > bestScoreCorrect) {
          bestScoreCorrect = l.scoreCorrect;
          bestScoreTotal = l.scoreTotal || 10;
        }
      }
    });

    cells.push({
      dateKey,
      dayOfMonth: day,
      inCurrentMonth: true,
      isAfterOrOnJourneyStart,
      isFuture,
      isToday,
      lessonsForDay,
      bestScoreCorrect,
      bestScoreTotal,
    });
  }

  return cells;
}

export interface AggregatedDayCurriculum {
  dateKey: string;
  syncCount: number;
  activeLessonsCount: number;
  latestLesson: DailyLesson | null;
  activeLessons: DailyLesson[];
  previousLessons: DailyLesson[];
  allVocab: VocabItem[]; // Active saved vocab for the day (5 after Sync, 10 after More)
  allGrammar: GrammarRule[]; // Active saved grammar for the day (5 after Sync, 10 after More)
  allPhrases: AcademicPhrase[];
  allExercises: ExerciseItem[]; // Active saved exercises for the day (10 after Sync, 20 after More)
  earlierVocab: VocabItem[]; // Earlier generated vocab replaced by Sync (shown in collapsed option)
  earlierGrammar: GrammarRule[]; // Earlier generated grammar replaced by Sync
  earlierExercises: ExerciseItem[]; // Earlier generated exercises replaced by Sync
  totalScoreCorrect: number | null;
  totalScoreQuestions: number;
  accuracyPercent: number;
}

/**
 * Separates a day's lessons into:
 * 1. `activeLessons`: The current active batch + any `+5 More` additive batches generated since the latest `Sync` refresh.
 *    - When the user presses **Sync**, a new batch with `batchMode: 'sync'` is prepended at index 0.
 *      `activeLessons` resets to just `[dayLessons[0]]` (5 vocab, 5 grammar, 10 exercises saved to Calendar),
 *      and all older batches for that day move to `previousLessons` (accessible via the collapsed "Earlier Generated Data" option).
 *    - When the user presses **More**, a new batch with `batchMode: 'more'` is prepended at index 0.
 *      `activeLessons` includes the new `'more'` batch PLUS the existing active batch(es) up to and including the most recent `'sync'` batch,
 *      so active & Calendar now save 10 total vocab, 10 grammar, and 20 exercises!
 * 2. `previousLessons`: Any earlier generated batches from before the most recent `Sync` replacement.
 */
export function aggregateLessonsForDate(
  lessons: DailyLesson[],
  dateKey: string,
  preferredLevel?: CefrLevel
): AggregatedDayCurriculum {
  const dayLessons = lessons.filter((l) => l.dateKey === dateKey);
  if (dayLessons.length === 0) {
    return {
      dateKey,
      syncCount: 0,
      activeLessonsCount: 0,
      latestLesson: null,
      activeLessons: [],
      previousLessons: [],
      allVocab: [],
      allGrammar: [],
      allPhrases: [],
      allExercises: [],
      earlierVocab: [],
      earlierGrammar: [],
      earlierExercises: [],
      totalScoreCorrect: null,
      totalScoreQuestions: 10,
      accuracyPercent: 0,
    };
  }

  // dayLessons is ordered newest-first (index 0 is most recent).
  // Collect all contiguous 'more' lessons from index 0 until the first 'sync' (or legacy undefined) lesson, and include that 'sync' lesson.
  const activeLessons: DailyLesson[] = [];
  let cutoffIndex = 0;
  for (let i = 0; i < dayLessons.length; i++) {
    const item = dayLessons[i];
    activeLessons.push(item);
    cutoffIndex = i;
    if (item.batchMode !== 'more') {
      // We hit the base 'sync' batch for the current active session; everything after index `i` is earlier replaced data
      break;
    }
  }

  const previousLessons = dayLessons.slice(cutoffIndex + 1);
  const latestLesson =
    (preferredLevel ? activeLessons.find((l) => l.cefrLevel === preferredLevel) : null) ||
    activeLessons[0];

  // Reverse activeLessons when building allVocab so initial 5 come first (#1-#5) and '+5 More' come as #6-#10
  const orderedActive = [...activeLessons].reverse();

  const allVocab: VocabItem[] = [];
  const seenVocab = new Set<string>();
  const allGrammar: GrammarRule[] = [];
  const seenGrammar = new Set<string>();
  const allPhrases: AcademicPhrase[] = [];
  const allExercises: ExerciseItem[] = [];

  let scoredCount = 0;
  let scoreCorrectSum = 0;
  let scoreTotalSum = 0;

  orderedActive.forEach((lesson) => {
    lesson.vocab.forEach((v) => {
      const key = `${lesson.id}_${v.word.toLowerCase()}`;
      if (!seenVocab.has(key)) {
        seenVocab.add(key);
        allVocab.push(v);
      }
    });
    lesson.grammar.forEach((g) => {
      const key = `${lesson.id}_${g.ruleTitle.toLowerCase()}`;
      if (!seenGrammar.has(key)) {
        seenGrammar.add(key);
        allGrammar.push(g);
      }
    });
    lesson.phrases.forEach((p) => {
      allPhrases.push(p);
    });
    lesson.exercises.forEach((ex) => {
      allExercises.push({
        ...ex,
        id: allExercises.length + 1,
      });
    });

    if (lesson.scoreCorrect !== null && lesson.scoreCorrect !== undefined) {
      scoredCount += 1;
      scoreCorrectSum += lesson.scoreCorrect;
      scoreTotalSum += lesson.scoreTotal || 10;
    }
  });

  const earlierVocab: VocabItem[] = [];
  const earlierGrammar: GrammarRule[] = [];
  const earlierExercises: ExerciseItem[] = [];
  previousLessons.forEach((lesson) => {
    lesson.vocab.forEach((v) => earlierVocab.push(v));
    lesson.grammar.forEach((g) => earlierGrammar.push(g));
    lesson.exercises.forEach((ex) =>
      earlierExercises.push({
        ...ex,
        id: earlierExercises.length + 1,
      })
    );
  });

  const totalScoreCorrect = scoredCount > 0 ? scoreCorrectSum : null;
  const totalScoreQuestions = scoredCount > 0 ? scoreTotalSum : allExercises.length || 10;
  const accuracyPercent =
    totalScoreCorrect !== null && totalScoreQuestions > 0
      ? Math.round((totalScoreCorrect / totalScoreQuestions) * 100)
      : 0;

  return {
    dateKey,
    syncCount: dayLessons.length,
    activeLessonsCount: activeLessons.length,
    latestLesson,
    activeLessons,
    previousLessons,
    allVocab,
    allGrammar,
    allPhrases,
    allExercises,
    earlierVocab,
    earlierGrammar,
    earlierExercises,
    totalScoreCorrect,
    totalScoreQuestions,
    accuracyPercent,
  };
}

/**
 * Applies/imports the current active Academy vocabulary & grammar rules directly into a list of NewsArticles
 * (used by the News "Sync Vocab" button and "Search Updated News" feature).
 */
export function applyCurrentVocabToNewsArticles(
  articles: NewsArticle[],
  vocabPool: VocabItem[],
  grammarPool: GrammarRule[],
  searchTopic?: string
): NewsArticle[] {
  const safeVocab = vocabPool.length > 0 ? vocabPool : [];
  const safeGrammar = grammarPool.length > 0 ? grammarPool : [];
  if (safeVocab.length === 0) return articles;

  return articles.map((article, idx) => {
    // Pick 3-4 words from the active vocab pool for this article (rotating through all 5 or 10 active words)
    const count = Math.min(safeVocab.length, 4);
    const pickedVocab: VocabItem[] = [];
    for (let k = 0; k < count; k++) {
      pickedVocab.push(safeVocab[(idx * 2 + k) % safeVocab.length]);
    }
    const pickedGrammar: GrammarRule[] =
      safeGrammar.length > 0
        ? [
            safeGrammar[idx % safeGrammar.length],
            safeGrammar[(idx + 1) % safeGrammar.length],
          ].filter((g, i, arr) => arr.findIndex((x) => x.ruleTitle === g.ruleTitle) === i)
        : [];

    const w0 = pickedVocab[0]?.word || 'Pragmatic';
    const w1 = pickedVocab[1]?.word || w0;
    const w2 = pickedVocab[2]?.word || w1;
    const w3 = pickedVocab[3]?.word || w2;
    const topicLabel = searchTopic?.trim() || article.topic;

    const syncedSynthesisSentence = `Applying your active Academy vocabulary, analysts emphasize that a **${w0.toLowerCase()}** framework — reinforced by **${w1.toLowerCase()}** verification and **${w2.toLowerCase()}** risk controls — remains essential to navigate **${w3.toLowerCase()}** developments in ${topicLabel}.`;

    const baseContentWithoutOldSync = article.content.split(' Applying your active Academy vocabulary,')[0];
    const updatedContent = `${baseContentWithoutOldSync} ${syncedSynthesisSentence}`;
    const trimmedSearch = searchTopic?.trim();

    return {
      ...article,
      topic: trimmedSearch ? trimmedSearch : article.topic,
      title:
        trimmedSearch && !article.title.toLowerCase().includes(trimmedSearch.toLowerCase())
          ? `${trimmedSearch}: ${article.title}`
          : article.title,
      content: updatedContent,
      vocabUsed: pickedVocab.map((v) => ({
        word: v.word,
        cefrTag: v.cefrTag,
        bengaliMeaning: v.bengaliMeaning,
        contextNote: `Imported from active Academy Vocab: ${v.definition}`,
      })),
      grammarUsed:
        pickedGrammar.length > 0
          ? pickedGrammar.map((g) => ({
              ruleTitle: g.ruleTitle,
              levelTag: g.levelTag,
              sentenceUsed: g.examples[0] || g.commonMistake.correct,
            }))
          : article.grammarUsed,
    };
  });
}

export interface PastWeekDayItem {
  dateKey: string;
  weekdayShort: string;
  dayNumber: string;
  isToday: boolean;
  isAfterOrOnJourneyStart: boolean;
  lesson: DailyLesson | null;
  syncCount: number;
  vocabCount: number;
  scoreCorrect: number | null;
  scoreTotal: number;
  progressPercent: number;
}

/**
 * Builds the 1-week (past 6 days + today = 7 days) calendar strip for the Dashboard.
 */
export function buildPastWeekCalendar(
  todayDateKey: string,
  journeyStartDate: string,
  lessons: DailyLesson[]
): PastWeekDayItem[] {
  const [y, m, d] = todayDateKey.split('-').map(Number);
  const baseDate = new Date(y || 2026, (m || 12) - 1, d || 2);
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const items: PastWeekDayItem[] = [];
  for (let offset = 6; offset >= 0; offset--) {
    const dt = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() - offset);
    const yr = dt.getFullYear();
    const mo = String(dt.getMonth() + 1).padStart(2, '0');
    const da = String(dt.getDate()).padStart(2, '0');
    const dateKey = `${yr}-${mo}-${da}`;

    const agg = aggregateLessonsForDate(lessons, dateKey);
    const lesson = agg.latestLesson;
    const scoreCorrect = agg.totalScoreCorrect;
    const scoreTotal = agg.totalScoreQuestions;
    const progressPercent =
      scoreCorrect !== null
        ? Math.round((scoreCorrect / scoreTotal) * 100)
        : lesson
        ? Math.min(100, 35 * agg.syncCount)
        : 0;

    items.push({
      dateKey,
      weekdayShort: weekdays[dt.getDay()],
      dayNumber: da,
      isToday: offset === 0,
      isAfterOrOnJourneyStart: dateKey >= journeyStartDate,
      lesson,
      syncCount: agg.syncCount,
      vocabCount: agg.allVocab.length,
      scoreCorrect,
      scoreTotal,
      progressPercent,
    });
  }

  return items;
}

/**
 * Award points idempotently for completing study tasks
 */
export function awardTaskPoints(
  existingLedger: PointEvent[],
  currentXp: number,
  params: {
    taskKey: string;
    taskType: PointTaskType;
    label: string;
    dateKey: string;
    bonusPoints?: number;
  }
): {
  alreadyAwarded: boolean;
  pointsAwarded: number;
  newXp: number;
  updatedLedger: PointEvent[];
} {
  const exists = existingLedger.some((e) => e.taskKey === params.taskKey);
  if (exists) {
    return {
      alreadyAwarded: true,
      pointsAwarded: 0,
      newXp: currentXp,
      updatedLedger: existingLedger,
    };
  }

  const base = POINT_VALUES[params.taskType] || 15;
  const pointsAwarded = base + (params.bonusPoints || 0);
  const newEvent: PointEvent = {
    id: `pt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    taskKey: params.taskKey,
    taskType: params.taskType,
    label: params.label,
    points: pointsAwarded,
    dateKey: params.dateKey,
    timestamp: new Date().toISOString(),
  };

  // Keep ledger memory-efficient (cap at 150 most recent events)
  const updatedLedger = [newEvent, ...existingLedger].slice(0, 150);

  return {
    alreadyAwarded: false,
    pointsAwarded,
    newXp: currentXp + pointsAwarded,
    updatedLedger,
  };
}

/**
 * Memory-efficient rotation of weekly research papers:
 * Strictly keeps at most 2 papers for the active week in `currentWeekPapers`,
 * and moves older weeks' papers into `previousResearchPapers` without duplicates.
 */
export function organizeWeeklyResearchPapers(
  currentPapers: ResearchPaperItem[],
  previousPapers: ResearchPaperItem[],
  incomingPapers: ResearchPaperItem[],
  activeWeekKey: string
): {
  currentWeekPapers: ResearchPaperItem[];
  previousResearchPapers: ResearchPaperItem[];
} {
  const allCombined = [...incomingPapers, ...currentPapers];
  const forCurrentWeek = allCombined
    .filter((p) => p.weekKey === activeWeekKey)
    .slice(0, 2);

  const overflowOrOlder = allCombined.filter(
    (p) => !forCurrentWeek.some((curr) => curr.id === p.id || curr.title === p.title)
  );

  const archiveMap = new Map<string, ResearchPaperItem>();
  [...overflowOrOlder, ...previousPapers].forEach((p) => {
    if (!forCurrentWeek.some((c) => c.title === p.title)) {
      archiveMap.set(p.title, p);
    }
  });

  return {
    currentWeekPapers: forCurrentWeek,
    previousResearchPapers: Array.from(archiveMap.values()).slice(0, 30),
  };
}

// Pure calculation: Level progression ring metrics
export function calculateLevelProgress(
  cefrLevel: CefrLevel,
  xpPoints: number,
  completedLessonsCount: number
): {
  currentLevel: CefrLevel;
  nextLevel: CefrLevel;
  bridgeLabel: string;
  percent: number;
  ieltsBandEstimate: string;
  xpCurrent: number;
  xpTarget: number;
  lessonsRemaining: number;
  tierTitle: string;
} {
  const nextMap: Record<CefrLevel, CefrLevel> = {
    B1: 'B2',
    B2: 'C2',
    C1: 'C2',
    C2: 'C2',
  };

  const bridgeMap: Record<CefrLevel, string> = {
    B1: 'B1 → B2 Foundation Bridge',
    B2: 'B2 → C2 Accelerated Bridge',
    C1: 'C1 → C2 Mastery Bridge',
    C2: 'C2 Academic Mastery (IELTS 9.0)',
  };

  const bandMap: Record<CefrLevel, string> = {
    B1: 'IELTS Band 5.5 – 6.5',
    B2: 'IELTS Band 7.0 – 8.0 (C2 Stretch)',
    C1: 'IELTS Band 8.0 – 8.5',
    C2: 'IELTS Band 8.5 – 9.0',
  };

  const xpTarget = 1200;
  const clampedXp = Math.max(0, xpPoints);
  const percent = Math.min(100, Math.round((clampedXp / xpTarget) * 100));
  const lessonsRemaining = Math.max(
    1,
    Math.ceil(Math.max(0, xpTarget - clampedXp) / 85) - Math.floor(completedLessonsCount * 0.1)
  );

  const tierTitle =
    clampedXp >= 1000
      ? 'C2 Scholar Laureate'
      : clampedXp >= 700
      ? 'Band 8.0+ Synthesist'
      : clampedXp >= 400
      ? 'Academic Analyst'
      : 'IELTS Initiate';

  return {
    currentLevel: cefrLevel,
    nextLevel: nextMap[cefrLevel],
    bridgeLabel: bridgeMap[cefrLevel],
    percent,
    ieltsBandEstimate: bandMap[cefrLevel],
    xpCurrent: clampedXp,
    xpTarget,
    lessonsRemaining,
    tierTitle,
  };
}

// Pure calculation: Grade exercises and extract weak concepts for Spaced Repetition
export function gradeExercises(
  exercises: ExerciseItem[],
  answers: Record<number, number>
): {
  scoreCorrect: number;
  scoreTotal: number;
  accuracyPercent: number;
  missedTargets: string[];
  xpEarned: number;
} {
  if (!exercises.length) {
    return { scoreCorrect: 0, scoreTotal: 0, accuracyPercent: 0, missedTargets: [], xpEarned: 0 };
  }
  let scoreCorrect = 0;
  const missedTargets: string[] = [];

  exercises.forEach((ex, index) => {
    const picked = answers[index];
    if (picked === ex.correctIndex) {
      scoreCorrect += 1;
    } else {
      missedTargets.push(ex.targetRef);
    }
  });

  const scoreTotal = exercises.length;
  const accuracyPercent = Math.round((scoreCorrect / scoreTotal) * 100);
  const xpEarned = POINT_VALUES.COMPLETE_EXERCISES + scoreCorrect * 5;

  return {
    scoreCorrect,
    scoreTotal,
    accuracyPercent,
    missedTargets,
    xpEarned,
  };
}

// Pure calculation: CEFR adaptive placement test evaluator
export function evaluatePlacementTest(
  questions: PlacementQuestion[],
  answers: Record<number, number>
): {
  recommendedLevel: CefrLevel;
  estimatedIeltsBand: string;
  totalCorrect: number;
  totalQuestions: number;
  weightedScorePercent: number;
  diagnosis: string;
} {
  let totalCorrect = 0;
  let weightedEarned = 0;
  let weightedMax = 0;

  questions.forEach((q, idx) => {
    weightedMax += q.bandWeight;
    if (answers[idx] === q.correctIndex) {
      totalCorrect += 1;
      weightedEarned += q.bandWeight;
    }
  });

  const weightedScorePercent =
    weightedMax > 0 ? Math.round((weightedEarned / weightedMax) * 100) : 0;

  let recommendedLevel: CefrLevel = 'B2';
  let estimatedIeltsBand = 'Band 7.0';
  let diagnosis =
    'Strong B2 core with emerging academic control. ATLAS has configured your curriculum for the B2 + C2 Bridge.';

  if (weightedScorePercent >= 86) {
    recommendedLevel = 'C2';
    estimatedIeltsBand = 'Band 8.5 – 9.0';
    diagnosis =
      'Near-native lexical precision and C2 syntactic mastery. Your curriculum focuses on Band 9 stylistic nuance.';
  } else if (weightedScorePercent >= 68) {
    recommendedLevel = 'C1';
    estimatedIeltsBand = 'Band 7.5 – 8.0';
    diagnosis =
      'Advanced operational proficiency. ATLAS will pair C1 consolidation with high-density C2 idiomatic structures.';
  } else if (weightedScorePercent >= 42) {
    recommendedLevel = 'B2';
    estimatedIeltsBand = 'Band 6.5 – 7.5';
    diagnosis =
      'Solid upper-intermediate foundation. ATLAS activates the B2 + C2 Combined Bridge to accelerate your jump to Band 8+.';
  } else {
    recommendedLevel = 'B1';
    estimatedIeltsBand = 'Band 5.5 – 6.0';
    diagnosis =
      'Developing academic fluency. ATLAS starts with high-yield B1/B2 structural accuracy and core collocations.';
  }

  return {
    recommendedLevel,
    estimatedIeltsBand,
    totalCorrect,
    totalQuestions: questions.length,
    weightedScorePercent,
    diagnosis,
  };
}

// Pure calculation: Weekly (7-day) and Monthly (30-day) Spaced Repetition Review Builder
export function buildSpacedRepetitionReview(
  lessons: DailyLesson[],
  mode: 'weekly' | 'monthly'
): {
  mode: 'weekly' | 'monthly';
  windowDays: number;
  lessonsIncluded: number;
  vocabPool: VocabItem[];
  grammarPool: GrammarRule[];
  reviewExercises: ExerciseItem[];
} {
  const windowDays = mode === 'weekly' ? 7 : 30;
  const sorted = [...lessons].sort((a, b) => b.dateKey.localeCompare(a.dateKey));
  const slice = sorted.slice(0, windowDays);

  const seenVocab = new Set<string>();
  const vocabPool: VocabItem[] = [];
  const seenGrammar = new Set<string>();
  const grammarPool: GrammarRule[] = [];
  const reviewExercises: ExerciseItem[] = [];

  slice.forEach((lesson) => {
    lesson.vocab.forEach((v) => {
      if (!seenVocab.has(v.word.toLowerCase())) {
        seenVocab.add(v.word.toLowerCase());
        vocabPool.push(v);
      }
    });
    lesson.grammar.forEach((g) => {
      if (!seenGrammar.has(g.ruleTitle.toLowerCase())) {
        seenGrammar.add(g.ruleTitle.toLowerCase());
        grammarPool.push(g);
      }
    });
    lesson.exercises.forEach((ex) => {
      if (reviewExercises.length < (mode === 'weekly' ? 12 : 20)) {
        reviewExercises.push({
          ...ex,
          id: reviewExercises.length + 1,
        });
      }
    });
  });

  return {
    mode,
    windowDays,
    lessonsIncluded: slice.length,
    vocabPool,
    grammarPool,
    reviewExercises,
  };
}

// Pure calculation: Time-Managed Weekly Research Scheduler check
export function checkResearchSchedule(
  scheduledDayOfWeek: number,
  scheduledHour: number,
  currentDate: Date,
  manualOverride: boolean
): {
  isUnlocked: boolean;
  scheduleDescription: string;
  nextWindowLabel: string;
} {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const dayName = days[scheduledDayOfWeek] || 'Tuesday';
  const formattedHour = formatHourLabel(scheduledHour);

  const scheduleDescription = `Every ${dayName} at ${formattedHour}`;
  const currentDay = currentDate.getDay();
  const currentHour = currentDate.getHours();

  const naturalUnlock =
    currentDay === scheduledDayOfWeek
      ? currentHour >= scheduledHour
      : currentDay > scheduledDayOfWeek;

  const isUnlocked = manualOverride || naturalUnlock;

  return {
    isUnlocked,
    scheduleDescription,
    nextWindowLabel: isUnlocked
      ? `Unlocked for this week (${scheduleDescription} window)`
      : `Scheduled for ${dayName} at ${formattedHour}`,
  };
}

export interface ManualLlmPromptParams {
  cefrLevel: CefrLevel;
  dateKey: string;
  weekKey: string;
  domainInterests: DomainInterests;
  avoidWords?: string[];
  customTopicFocus?: string;
  batchMode?: 'sync' | 'more';
}

/**
 * Generates a complete, copy-ready custom prompt for the user to paste into any LLM
 * (ChatGPT, Claude, Gemini, DeepSeek, etc.) so it produces one single response that
 * ATLAS will automatically spread across English Academy, Calendar, News, Books,
 * Research, and Dashboard 3 Daily Facts.
 */
export function buildCustomLlmPrompt(params: ManualLlmPromptParams): string {
  const {
    cefrLevel,
    dateKey,
    weekKey,
    domainInterests,
    avoidWords = [],
    customTopicFocus = '',
    batchMode = 'sync',
  } = params;

  const levelDesc =
    cefrLevel === 'B2'
      ? 'B2 transitioning to C2 (IELTS Band 7.5–8.5 Combined Bridge: mix high-utility B2 academic core with C1/C2 stretch items)'
      : cefrLevel === 'C1'
      ? 'C1 transitioning to C2 (IELTS Band 8.0–9.0: advanced academic precision and syntactic nuance)'
      : cefrLevel === 'C2'
      ? 'C2 Mastery (IELTS Band 9.0: near-native scholarly, analytical, and stylistic mastery)'
      : 'B1 transitioning to B2 (IELTS Band 6.0–7.0: strong academic foundation and clear structural control)';

  const academyTopics =
    domainInterests.academy?.length > 0
      ? domainInterests.academy.join(', ')
      : 'Academic Writing, Global Economics, Science & Technology';
  const newsTopics =
    domainInterests.news?.length > 0
      ? domainInterests.news.join(', ')
      : 'Global Technology, Geopolitics, Economics';
  const researchTopics =
    domainInterests.research?.length > 0
      ? domainInterests.research.join(', ')
      : 'AI Safety, Mathematics, Cognitive Science';
  const bookTopics =
    domainInterests.books?.length > 0
      ? domainInterests.books.join(', ')
      : 'Wealth & High-Agency, Cognitive Mastery, Strategic Thinking';
  const extraFocus = [domainInterests.customNote, customTopicFocus.trim()]
    .filter(Boolean)
    .join(' | ');

  const modeInstruction =
    batchMode === 'more'
      ? `ADD +5 MORE MODE: Generate 5 ADDITIONAL vocabulary words, 5 ADDITIONAL grammar rules, and 10 ADDITIONAL exercises to expand today's active set (so 10+ total items are saved in the Calendar).`
      : `SYNC / REFRESH MODE: Generate a fresh set of 5 vocabulary words, 5 grammar rules, 10 exercises, news, book, and facts to replace the current active batch (moving earlier data to the Calendar's Earlier Generated Data archive).`;

  const avoidClause =
    avoidWords.length > 0
      ? `\nDO NOT repeat any of these recently learned vocabulary words: ${avoidWords.slice(0, 25).join(', ')}.`
      : '';

  return `You are generating a complete daily knowledge & IELTS ecosystem payload for my ATLAS learning OS.
Return ONLY a single valid JSON object (no extra commentary outside the JSON, no trailing commas, and use single quotes '...' instead of double quotes inside string values) so my website can automatically spread your response across every section (English Academy, Calendar, News, Research Papers, Books, and 3 Daily Facts).

### Target Profile & Preferences
- Study Date: ${dateKey} (Week: ${weekKey})
- Generation Mode: ${modeInstruction}
- Target CEFR Level: ${cefrLevel} — ${levelDesc}
- English Academy Themes: ${academyTopics}
- News Digest Topics: ${newsTopics}
- Research Paper Topics: ${researchTopics}
- Book & Mental Model Themes: ${bookTopics}${extraFocus ? `\n- Special Focus Note: ${extraFocus}` : ''}${avoidClause}

### Required JSON Structure (Fill every section completely)
\`\`\`json
{
  "lesson": {
    "title": "Concise Academic Theme Title for Today's Lesson",
    "vocab": [
      {
        "word": "DistinctAcademicWord",
        "partOfSpeech": "Adjective",
        "bengaliMeaning": "বাংলা অর্থ",
        "cefrTag": "${cefrLevel === 'B2' ? 'B2 / C2' : cefrLevel}",
        "definition": "Clear, precise academic English definition.",
        "collocations": ["collocation 1", "collocation 2", "collocation 3"],
        "synonyms": ["synonym 1", "synonym 2", "synonym 3", "synonym 4"],
        "examples": [
          "First academic example sentence using the word in context.",
          "Second IELTS Band 8.5+ example sentence."
        ]
      }
    ],
    "grammar": [
      {
        "ruleTitle": "Advanced Grammar Rule Title",
        "levelTag": "${cefrLevel} → C2",
        "explanation": "Clear explanation of how and why this structure elevates academic writing.",
        "structureFormula": "Formula (e.g., Had + Subject + Past Participle, Subject + would have + V3)",
        "examples": [
          "Example sentence 1.",
          "Example sentence 2.",
          "Example sentence 3."
        ],
        "comparison": {
          "title": "Standard vs. High-Band Contrast",
          "optionA": {
            "label": "Standard B1/B2 Form",
            "example": "Standard sentence.",
            "note": "Grammatically fine but lower lexical/syntactic density."
          },
          "optionB": {
            "label": "C1/C2 High-Band Form",
            "example": "Elevated academic sentence.",
            "note": "Signals Band 8.5+ stylistic control."
          }
        },
        "commonMistake": {
          "incorrect": "Common incorrect sentence.",
          "correct": "Corrected high-band sentence.",
          "explanation": "Why the mistake happens and how to avoid it."
        }
      }
    ],
    "phrases": [
      {
        "phrase": "Academic Collocation or Idiomatic Phrase",
        "meaning": "Clear explanation of meaning and register.",
        "bengaliHint": "বাংলা অর্থ / ইঙ্গিত",
        "combinedExample": "Sentence combining this phrase with one of today's vocabulary words."
      }
    ],
    "exercises": [
      {
        "id": 1,
        "category": "VOCAB",
        "targetRef": "Target Word or Grammar Rule Name",
        "question": "Challenging IELTS-style sentence completion or error-identification question?",
        "options": ["Option A", "Option B", "Option C", "Option D"],
        "correctIndex": 0,
        "explanation": "Concise explanation of why the correct option is right."
      }
    ]
  },
  "newsArticles": [
    {
      "topic": "Topic from my News Interests",
      "title": "Sharp Editorial Headline",
      "source": "Global Synthesis Desk",
      "publishedAt": "Today · Cycle ${dateKey}",
      "readTime": "2 min read",
      "content": "110-145 word analytical article that naturally weaves in 3-4 of today's vocabulary words wrapped in **bold** and uses 1-2 of today's grammar structures.",
      "vocabUsed": [
        {
          "word": "WordFromToday",
          "cefrTag": "${cefrLevel}",
          "bengaliMeaning": "বাংলা অর্থ",
          "contextNote": "How the word functions in this article."
        }
      ],
      "grammarUsed": [
        {
          "ruleTitle": "GrammarRuleFromToday",
          "levelTag": "${cefrLevel} → C2",
          "sentenceUsed": "Exact sentence from the article demonstrating the rule."
        }
      ]
    }
  ],
  "oneLineBriefs": [
    {
      "regionOrCategory": "Bangladesh",
      "headline": "Strictly one-line high-signal brief under 18 words.",
      "timestamp": "Today"
    }
  ],
  "dailyBook": {
    "bookTitle": "Title of a high-impact book matching my Book Interests",
    "bookAuthor": "Author Name",
    "category": "Strategic Thinking",
    "quote": "Memorable quote from the book (use single quotes if quoting inside).",
    "quoteAuthor": "Author Name",
    "coreThesis": "2-3 sentence synthesis of the book's central argument.",
    "mentalModels": [
      {
        "title": "Mental Model 1",
        "explanation": "How to apply this model in real decisions."
      },
      {
        "title": "Mental Model 2",
        "explanation": "How to apply this second model."
      }
    ],
    "survivalAndMoneyPrinciple": "Concrete, actionable takeaway for financial leverage, career resilience, or high-agency execution."
  },
  "dailyFacts": [
    {
      "category": "Science & Cognition",
      "title": "Crisp Fact Title",
      "fact": "2-sentence high-density factual insight."
    }
  ],
  "researchPapers": [
    {
      "topic": "Research Topic",
      "title": "Academic Paper Title",
      "authors": "Lead Author et al.",
      "publishedDate": "${weekKey}",
      "pdfUrl": "https://arxiv.org/pdf/2412.04984.pdf",
      "abstractUrl": "https://arxiv.org/abs/2412.04984",
      "isWildcard": false,
      "executiveSummary": "Clear 3-sentence executive summary of the paper's problem, method, and breakthrough.",
      "keyFindings": [
        "Key quantitative or theoretical finding 1.",
        "Key finding 2.",
        "Key finding 3."
      ],
      "methodologyNote": "Brief explanation of the experimental or theoretical methodology.",
      "academicVocab": [
        {
          "word": "ScholarlyTerm",
          "meaning": "Academic definition in context.",
          "bengali": "বাংলা অর্থ"
        }
      ]
    }
  ]
}
\`\`\`

### Strict Rules for Your Response
1. Generate **5 items** in \`lesson.vocab\`, **5 items** in \`lesson.grammar\`, **3 items** in \`lesson.phrases\`, **10 items** in \`lesson.exercises\` (IDs 1 to 10), **3 items** in \`newsArticles\`, **5 items** in \`oneLineBriefs\` (across Bangladesh, Global Tech, Geopolitics, Economics, Science), **1 object** in \`dailyBook\`, **3 items** in \`dailyFacts\`, and **2 items** in \`researchPapers\`.
2. Output **valid JSON only**. Never use unescaped double quotes inside JSON strings (use single quotes \`'...'\` inside strings).`;
}

export interface ParsedManualLlmPayload {
  lesson: DailyLesson | null;
  newsArticles: NewsArticle[];
  oneLineBriefs: OneLineBrief[];
  dailyBook: BookWisdomItem | null;
  dailyFacts: DailyFact[];
  researchPapers: ResearchPaperItem[];
  summaryCounts: {
    vocab: number;
    grammar: number;
    phrases: number;
    exercises: number;
    news: number;
    briefs: number;
    hasBook: boolean;
    facts: number;
    research: number;
    totalSectionsDetected: number;
  };
}

/**
 * Normalizes smart quotes, zero-width chars, markdown code fences, comments,
 * trailing commas, unescaped inner quotes, and truncated closing brackets.
 */
function repairMalformedJsonString(rawInput: string): string {
  let text = rawInput
    .replace(/^\uFEFF/, '')
    .replace(/[\u201C\u201D\u201E\u201F\u2033\u2036]/g, '"')
    .replace(/[\u2018\u2019\u201A\u201B\u2032\u2035]/g, "'")
    .trim();

  // Strip markdown code fences if present
  const fenceMatch = text.match(/```(?:json|javascript|ts|text)?\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]) {
    text = fenceMatch[1].trim();
  } else {
    // Handle unclosed opening fence ```json ...
    text = text.replace(/^```(?:json|javascript|ts|text)?\s*/i, '').replace(/```\s*$/i, '').trim();
  }

  // Locate first '{' or '['
  const firstBrace = text.indexOf('{');
  const firstBracket = text.indexOf('[');
  let startIdx = -1;
  if (firstBrace !== -1 && (firstBracket === -1 || firstBrace < firstBracket)) {
    startIdx = firstBrace;
  } else if (firstBracket !== -1) {
    startIdx = firstBracket;
  }

  if (startIdx > 0) {
    text = text.slice(startIdx);
  }

  // Strip block comments /* ... */ and line comments // ... (when not preceded by : as in https://)
  text = text.replace(/\/\*[\s\S]*?\*\//g, '');
  text = text.replace(/(^|[^:\\])\/\/.*$/gm, '$1');

  // State machine pass to:
  // 1) escape raw newlines/tabs inside strings
  // 2) escape unescaped inner double quotes inside string values
  // 3) track open braces/brackets so truncated JSON is automatically closed
  let out = '';
  let inString = false;
  let escapeNext = false;
  const stack: ('}' | ']')[] = [];

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];

    if (escapeNext) {
      out += ch;
      escapeNext = false;
      continue;
    }

    if (inString) {
      if (ch === '\\') {
        out += ch;
        escapeNext = true;
        continue;
      }
      if (ch === '\n') {
        out += '\\n';
        continue;
      }
      if (ch === '\r') {
        continue;
      }
      if (ch === '\t') {
        out += ' ';
        continue;
      }
      if (ch === '"') {
        // Look ahead past whitespace to see if this quote legitimately closes a JSON key or string value
        let j = i + 1;
        while (j < text.length && /\s/.test(text[j])) {
          j++;
        }
        const nextNonWs = j < text.length ? text[j] : '';
        if (
          nextNonWs === ':' ||
          nextNonWs === ',' ||
          nextNonWs === '}' ||
          nextNonWs === ']' ||
          nextNonWs === ''
        ) {
          inString = false;
          out += '"';
        } else {
          // It's an unescaped inner quote inside a string! Escape it:
          out += '\\"';
        }
        continue;
      }
      out += ch;
    } else {
      if (ch === '"') {
        inString = true;
        out += ch;
      } else if (ch === '{') {
        stack.push('}');
        out += ch;
      } else if (ch === '[') {
        stack.push(']');
        out += ch;
      } else if (ch === '}' || ch === ']') {
        if (stack.length > 0 && stack[stack.length - 1] === ch) {
          stack.pop();
        }
        out += ch;
        // Stop once the root object/array closes if there's trailing commentary
        if (stack.length === 0) {
          break;
        }
      } else {
        out += ch;
      }
    }
  }

  if (inString) {
    out += '"';
  }

  // Remove trailing commas or dangling colons before closing stack
  out = out.replace(/,\s*$/, '');
  while (stack.length > 0) {
    const closer = stack.pop()!;
    out = out.replace(/,\s*$/, '') + closer;
  }

  // Clean any trailing commas before } or ]
  out = out.replace(/,\s*([}\]])/g, '$1');

  return out;
}

/**
 * Fallback Stage 3: Scans raw text for individual `{ ... }` JSON object blocks
 * and classifies them into ATLAS categories even if the outer JSON structure was broken.
 */
function salvageObjectsFromBrokenJson(rawText: string): Record<string, any> {
  const salvaged: Record<string, any[]> = {
    vocab: [],
    grammar: [],
    phrases: [],
    exercises: [],
    newsArticles: [],
    oneLineBriefs: [],
    dailyBook: [],
    dailyFacts: [],
    researchPapers: [],
  };

  const cleaned = rawText
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2018\u2019]/g, "'");

  // Extract balanced {...} blocks of depth 1 or 2
  const blocks: string[] = [];
  for (let i = 0; i < cleaned.length; i++) {
    if (cleaned[i] === '{') {
      let depth = 0;
      let inStr = false;
      let esc = false;
      for (let j = i; j < cleaned.length; j++) {
        const c = cleaned[j];
        if (esc) {
          esc = false;
          continue;
        }
        if (c === '\\') {
          esc = true;
          continue;
        }
        if (c === '"') {
          inStr = !inStr;
          continue;
        }
        if (!inStr) {
          if (c === '{') depth++;
          else if (c === '}') {
            depth--;
            if (depth === 0) {
              const slice = cleaned.slice(i, j + 1);
              if (slice.length > 20 && slice.length < 6000) {
                blocks.push(slice);
              }
              break;
            }
          }
        }
      }
    }
  }

  for (const blk of blocks) {
    try {
      const obj = JSON.parse(repairMalformedJsonString(blk));
      if (!obj || typeof obj !== 'object' || Array.isArray(obj)) continue;

      if ((obj.word || obj.term) && (obj.definition || obj.meaning || obj.partOfSpeech || obj.bengaliMeaning)) {
        if (!salvaged.vocab.some((v) => (v.word || v.term) === (obj.word || obj.term))) {
          salvaged.vocab.push(obj);
        }
      } else if (obj.ruleTitle || obj.structureFormula || obj.commonMistake) {
        if (!salvaged.grammar.some((g) => g.ruleTitle === obj.ruleTitle)) {
          salvaged.grammar.push(obj);
        }
      } else if (obj.phrase && (obj.combinedExample || obj.bengaliHint || obj.meaning)) {
        salvaged.phrases.push(obj);
      } else if (obj.question && Array.isArray(obj.options)) {
        salvaged.exercises.push(obj);
      } else if (obj.bookTitle || obj.coreThesis || obj.survivalAndMoneyPrinciple) {
        salvaged.dailyBook.push(obj);
      } else if (obj.executiveSummary || obj.keyFindings || obj.pdfUrl) {
        salvaged.researchPapers.push(obj);
      } else if (obj.fact && (obj.category || obj.title)) {
        salvaged.dailyFacts.push(obj);
      } else if (obj.headline && (obj.regionOrCategory || obj.timestamp)) {
        salvaged.oneLineBriefs.push(obj);
      } else if ((obj.title || obj.headline) && (obj.content || obj.body)) {
        salvaged.newsArticles.push(obj);
      }
    } catch {
      // Ignore unparseable inner block
    }
  }

  return {
    lesson: {
      vocab: salvaged.vocab,
      grammar: salvaged.grammar,
      phrases: salvaged.phrases,
      exercises: salvaged.exercises,
    },
    newsArticles: salvaged.newsArticles,
    oneLineBriefs: salvaged.oneLineBriefs,
    dailyBook: salvaged.dailyBook[0] || null,
    dailyFacts: salvaged.dailyFacts,
    researchPapers: salvaged.researchPapers,
  };
}

/**
 * Fallback Stage 4: Plain-Text / Markdown Parser
 * If the user pastes non-JSON text or Markdown from an LLM (e.g. numbered vocabulary lists,
 * markdown sections, or article paragraphs), converts it into a structured ATLAS object
 * so manual entry ALWAYS works even without JSON formatting.
 */
function parsePlainTextOrMarkdownToObject(
  rawText: string,
  cefrLevel: CefrLevel
): Record<string, any> {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const vocab: any[] = [];
  const grammar: any[] = [];
  const newsArticles: any[] = [];
  const dailyFacts: any[] = [];
  const oneLineBriefs: any[] = [];
  let dailyBook: any = null;
  const researchPapers: any[] = [];

  // 1. Extract vocabulary-style lines: e.g. "1. **Word** (adjective) - definition" or "- Word: definition"
  const vocabRegex =
    /^(?:\d+[\.\)]\s*|\-\s*|\*\s*)?\*{0,2}([A-Z][a-zA-Z\-]{2,24})\*{0,2}\s*(?:\(([^)]+)\))?\s*[:\-–—]\s*(.+)$/;

  const paragraphs: string[] = [];
  let currentSection: 'vocab' | 'grammar' | 'news' | 'book' | 'facts' | 'research' = 'vocab';

  for (const line of lines) {
    const lower = line.toLowerCase();
    if (/^#{1,4}\s*.*(grammar|rule|syntax|structure)/i.test(line)) {
      currentSection = 'grammar';
      continue;
    }
    if (/^#{1,4}\s*.*(news|article|digest)/i.test(line)) {
      currentSection = 'news';
      continue;
    }
    if (/^#{1,4}\s*.*(book|wisdom|mental model|quote)/i.test(line)) {
      currentSection = 'book';
      continue;
    }
    if (/^#{1,4}\s*.*(fact|insight)/i.test(line)) {
      currentSection = 'facts';
      continue;
    }
    if (/^#{1,4}\s*.*(research|paper|arxiv)/i.test(line)) {
      currentSection = 'research';
      continue;
    }
    if (/^#{1,4}\s*.*(vocab|word|lexic)/i.test(line)) {
      currentSection = 'vocab';
      continue;
    }

    const vMatch = line.match(vocabRegex);
    if (
      vMatch &&
      currentSection === 'vocab' &&
      !['rule', 'fact', 'topic', 'title', 'quote', 'book', 'author', 'paper', 'summary', 'note'].includes(
        vMatch[1].toLowerCase()
      )
    ) {
      const word = vMatch[1].trim();
      const pos = vMatch[2]?.trim() || 'Academic';
      const def = vMatch[3].trim();
      vocab.push({
        word,
        partOfSpeech: pos,
        bengaliMeaning: 'একাডেমিক শব্দ',
        cefrTag: cefrLevel,
        definition: def,
        collocations: [`${word.toLowerCase()} analysis`, `${word.toLowerCase()} framework`],
        synonyms: ['rigorous', 'precise', 'substantive'],
        examples: [`In academic analysis, ${word.toLowerCase()} plays a pivotal role: ${def}`],
      });
      continue;
    }

    if (currentSection === 'grammar' && line.length > 12) {
      const cleanedLine = line.replace(/^(?:\d+[\.\)]\s*|\-\s*|\*\s*)/, '');
      const titleSplit = cleanedLine.match(/^(?:\*\*)?([^*:\-–—]+)(?:\*\*)?\s*[:\-–—]\s*(.+)$/);
      const ruleTitle = titleSplit
        ? titleSplit[1].trim()
        : cleanedLine.replace(/\*\*/g, '').slice(0, 75);
      const explanation = titleSplit ? titleSplit[2].trim() : cleanedLine;
      grammar.push({
        ruleTitle,
        levelTag: `${cefrLevel} → C2`,
        explanation,
        structureFormula: ruleTitle,
        examples: [explanation],
      });
      continue;
    }

    if (currentSection === 'facts' && line.length > 15) {
      dailyFacts.push({
        category: 'Science & Cognition',
        title: `Key Insight #${dailyFacts.length + 1}`,
        fact: line.replace(/^(?:\d+[\.\)]\s*|\-\s*|\*\s*)/, ''),
      });
      continue;
    }

    if (currentSection === 'book' && line.length > 15) {
      if (!dailyBook) {
        dailyBook = {
          bookTitle: line.replace(/^(?:\d+[\.\)]\s*|\-\s*|\*\s*)/, '').slice(0, 60),
          bookAuthor: 'Manual LLM Synthesis',
          category: 'Strategic Thinking',
          quote: line,
          coreThesis: line,
        };
      } else {
        dailyBook.coreThesis = `${dailyBook.coreThesis} ${line}`;
      }
      continue;
    }

    if (currentSection === 'research' && line.length > 20) {
      researchPapers.push({
        topic: 'Manual LLM Research',
        title: line.replace(/^(?:\d+[\.\)]\s*|\-\s*|\*\s*)/, '').slice(0, 90),
        authors: 'LLM Research Synthesis',
        executiveSummary: line,
      });
      continue;
    }

    if (line.length > 55 && !lower.startsWith('http')) {
      paragraphs.push(line);
    } else if (line.length > 18 && line.length <= 55) {
      oneLineBriefs.push({
        regionOrCategory: 'Global Tech',
        headline: line.replace(/^(?:\d+[\.\)]\s*|\-\s*|\*\s*)/, ''),
        timestamp: 'Today',
      });
    }
  }

  // Turn substantial paragraphs into newsArticles (and extract vocab if none were matched yet)
  paragraphs.slice(0, 4).forEach((p, idx) => {
    const firstSentence = p.split(/[\.\!\?]/)[0]?.trim() || `Manual LLM Synthesis #${idx + 1}`;
    newsArticles.push({
      topic: 'Manual Synthesis',
      title: firstSentence.slice(0, 85),
      source: 'Manual LLM Entry',
      content: p,
    });
  });

  if (vocab.length === 0 && paragraphs.length > 0) {
    // Extract top long academic words from the pasted text so English Academy also populates
    const candidateWords = Array.from(
      new Set(
        rawText
          .match(/\b[A-Za-z]{8,16}\b/g)
          ?.map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()) || []
      )
    ).slice(0, 5);

    candidateWords.forEach((word) => {
      vocab.push({
        word,
        partOfSpeech: 'Academic Term',
        bengaliMeaning: 'একাডেমিক শব্দ',
        cefrTag: cefrLevel,
        definition: `Extracted from your manual LLM text: key high-register term "${word}".`,
        collocations: [`${word.toLowerCase()} context`, `${word.toLowerCase()} application`],
        synonyms: ['analytical', 'substantive'],
        examples: [paragraphs[0] || `The study emphasized ${word.toLowerCase()} in its conclusion.`],
      });
    });
  }

  if (dailyFacts.length === 0 && paragraphs.length > 0) {
    paragraphs.slice(0, 3).forEach((p, i) => {
      dailyFacts.push({
        category: 'Science & Cognition',
        title: `Synthesized Insight #${i + 1}`,
        fact: p.slice(0, 220),
      });
    });
  }

  return {
    lesson: {
      title: 'Manual LLM Text Synthesis',
      vocab,
      grammar,
    },
    newsArticles,
    oneLineBriefs: oneLineBriefs.slice(0, 5),
    dailyBook,
    dailyFacts: dailyFacts.slice(0, 3),
    researchPapers: researchPapers.slice(0, 2),
  };
}

/**
 * Resiliently parses a user-pasted manual response from an external LLM and normalizes
 * all fields so ATLAS can automatically spread the data across English Academy, Calendar,
 * News, Books, Research, and Dashboard 3 Daily Facts.
 */
export function parseManualLlmResponse(
  rawText: string,
  options: {
    cefrLevel: CefrLevel;
    dateKey: string;
    weekKey: string;
    batchMode?: 'sync' | 'more';
  }
): { ok: true; data: ParsedManualLlmPayload } | { ok: false; error: string } {
  if (!rawText || !rawText.trim()) {
    return { ok: false, error: 'Please paste an LLM response before spreading.' };
  }

  const { cefrLevel, dateKey, weekKey, batchMode = 'sync' } = options;

  let rawObj: Record<string, any> | null = null;

  // Stage 1 & 2: Repair JSON and parse
  try {
    const repaired = repairMalformedJsonString(rawText);
    const parsed = JSON.parse(repaired);
    if (Array.isArray(parsed)) {
      // If the LLM returned a top-level array, inspect the first element to classify it
      const first = parsed[0] || {};
      if (first.word || first.term) {
        rawObj = { lesson: { vocab: parsed } };
      } else if (first.ruleTitle || first.structureFormula) {
        rawObj = { lesson: { grammar: parsed } };
      } else if (first.question && first.options) {
        rawObj = { lesson: { exercises: parsed } };
      } else if (first.executiveSummary || first.authors) {
        rawObj = { researchPapers: parsed };
      } else if (first.fact) {
        rawObj = { dailyFacts: parsed };
      } else {
        rawObj = { newsArticles: parsed };
      }
    } else if (parsed && typeof parsed === 'object') {
      rawObj = parsed as Record<string, any>;
    }
  } catch {
    // Stage 3: Salvage individual {...} object blocks from broken JSON
    const salvaged = salvageObjectsFromBrokenJson(rawText);
    const hasSalvaged =
      salvaged.lesson.vocab.length > 0 ||
      salvaged.lesson.grammar.length > 0 ||
      salvaged.lesson.exercises.length > 0 ||
      salvaged.newsArticles.length > 0 ||
      salvaged.dailyBook !== null ||
      salvaged.dailyFacts.length > 0 ||
      salvaged.researchPapers.length > 0;

    if (hasSalvaged) {
      rawObj = salvaged;
    } else {
      // Stage 4: Plain-text / Markdown intelligent parser
      rawObj = parsePlainTextOrMarkdownToObject(rawText, cefrLevel);
    }
  }

  if (!rawObj) {
    rawObj = parsePlainTextOrMarkdownToObject(rawText, cefrLevel);
  }

  const stamp = Date.now();
  const lessonSource =
    rawObj.lesson && typeof rawObj.lesson === 'object' && !Array.isArray(rawObj.lesson)
      ? rawObj.lesson
      : rawObj;

  // 1. Parse Vocab (supports lesson.vocab, lesson.vocabulary, vocab, vocabulary, words, lexicalItems)
  const rawVocabArray: any[] = Array.isArray(lessonSource.vocab)
    ? lessonSource.vocab
    : Array.isArray(lessonSource.vocabulary)
    ? lessonSource.vocabulary
    : Array.isArray(lessonSource.words)
    ? lessonSource.words
    : Array.isArray(rawObj.vocab)
    ? rawObj.vocab
    : Array.isArray(rawObj.vocabulary)
    ? rawObj.vocabulary
    : Array.isArray(rawObj.words)
    ? rawObj.words
    : Array.isArray(rawObj.lexicalItems)
    ? rawObj.lexicalItems
    : [];

  const vocab: VocabItem[] = rawVocabArray
    .filter((v) => v && (v.word || v.term || v.name || v.title))
    .map((v) => {
      const wordStr = String(v.word || v.term || v.name || v.title).trim();
      return {
        word: wordStr,
        partOfSpeech: String(v.partOfSpeech || v.pos || v.type || 'Adjective').trim(),
        bengaliMeaning: String(
          v.bengaliMeaning || v.bengali || v.meaningBn || v.bn || 'উন্নত একাডেমিক শব্দ'
        ).trim(),
        cefrTag: String(v.cefrTag || v.level || v.cefr || cefrLevel).trim(),
        definition: String(
          v.definition || v.meaning || v.explanation || 'High-utility academic vocabulary item.'
        ).trim(),
        collocations:
          Array.isArray(v.collocations) && v.collocations.length > 0
            ? v.collocations.map((c: any) => String(c))
            : [`${wordStr.toLowerCase()} analysis`, `${wordStr.toLowerCase()} framework`],
        synonyms:
          Array.isArray(v.synonyms) && v.synonyms.length > 0
            ? v.synonyms.map((s: any) => String(s))
            : ['rigorous', 'precise', 'substantive'],
        examples:
          Array.isArray(v.examples) && v.examples.length > 0
            ? v.examples.map((e: any) => String(e))
            : [String(v.example || `Analysts applied a ${wordStr.toLowerCase()} methodology.`)],
      };
    });

  // 2. Parse Grammar (supports lesson.grammar, lesson.grammarRules, grammar, grammarRules, rules)
  const rawGrammarArray: any[] = Array.isArray(lessonSource.grammar)
    ? lessonSource.grammar
    : Array.isArray(lessonSource.grammarRules)
    ? lessonSource.grammarRules
    : Array.isArray(lessonSource.rules)
    ? lessonSource.rules
    : Array.isArray(rawObj.grammar)
    ? rawObj.grammar
    : Array.isArray(rawObj.grammarRules)
    ? rawObj.grammarRules
    : Array.isArray(rawObj.rules)
    ? rawObj.rules
    : [];

  const grammar: GrammarRule[] = rawGrammarArray
    .filter((g) => g && (g.ruleTitle || g.title || g.rule || g.name))
    .map((g) => {
      const ruleTitle = String(g.ruleTitle || g.title || g.rule || g.name).trim();
      const examples =
        Array.isArray(g.examples) && g.examples.length > 0
          ? g.examples.map((e: any) => String(e))
          : [String(g.example || `This sentence demonstrates ${ruleTitle}.`)];
      return {
        ruleTitle,
        levelTag: String(g.levelTag || g.cefrTag || g.level || `${cefrLevel} → C2`).trim(),
        explanation: String(
          g.explanation || g.description || g.meaning || `Advanced syntactic control using ${ruleTitle}.`
        ).trim(),
        structureFormula: String(g.structureFormula || g.formula || g.structure || ruleTitle).trim(),
        examples,
        comparison: {
          title: String(g.comparison?.title || 'Standard vs. High-Band Register'),
          optionA: {
            label: String(g.comparison?.optionA?.label || 'Standard B1/B2 Form'),
            example: String(
              g.comparison?.optionA?.example || 'Standard clause structure in everyday prose.'
            ),
            note: String(
              g.comparison?.optionA?.note || 'Grammatically valid but lower academic density.'
            ),
          },
          optionB: {
            label: String(g.comparison?.optionB?.label || 'Elevated C1/C2 Form'),
            example: String(g.comparison?.optionB?.example || examples[0]),
            note: String(
              g.comparison?.optionB?.note || 'Demonstrates Band 8.5+ syntactic precision.'
            ),
          },
        },
        commonMistake: {
          incorrect: String(
            g.commonMistake?.incorrect || `Incorrect application of ${ruleTitle}.`
          ),
          correct: String(g.commonMistake?.correct || examples[0]),
          explanation: String(
            g.commonMistake?.explanation ||
              'Ensure clause agreement and proper register when deploying this structure.'
          ),
        },
      };
    });

  // 3. Parse Academic Phrases
  const rawPhrasesArray: any[] = Array.isArray(lessonSource.phrases)
    ? lessonSource.phrases
    : Array.isArray(lessonSource.academicPhrases)
    ? lessonSource.academicPhrases
    : Array.isArray(lessonSource.idioms)
    ? lessonSource.idioms
    : Array.isArray(rawObj.phrases)
    ? rawObj.phrases
    : Array.isArray(rawObj.academicPhrases)
    ? rawObj.academicPhrases
    : Array.isArray(rawObj.idioms)
    ? rawObj.idioms
    : [];

  const phrases: AcademicPhrase[] = rawPhrasesArray
    .filter((p) => p && (p.phrase || p.idiom || p.expression || p.title))
    .map((p) => {
      const phraseStr = String(p.phrase || p.idiom || p.expression || p.title).trim();
      return {
        phrase: phraseStr,
        meaning: String(p.meaning || p.definition || 'High-band academic collocation.').trim(),
        bengaliHint: String(p.bengaliHint || p.bengali || 'একাডেমিক বাক্যাংশ').trim(),
        combinedExample: String(
          p.combinedExample ||
            p.example ||
            `In academic discourse, "${phraseStr}" signals analytical rigor.`
        ).trim(),
      };
    });

  // 4. Parse Exercises (handles numeric 0-3, letter "A"-"D", or option-string correctAnswer)
  const rawExercisesArray: any[] = Array.isArray(lessonSource.exercises)
    ? lessonSource.exercises
    : Array.isArray(lessonSource.questions)
    ? lessonSource.questions
    : Array.isArray(rawObj.exercises)
    ? rawObj.exercises
    : Array.isArray(rawObj.questions)
    ? rawObj.questions
    : Array.isArray(rawObj.quiz)
    ? rawObj.quiz
    : [];

  const exercises: ExerciseItem[] = rawExercisesArray
    .filter((ex) => ex && ex.question && Array.isArray(ex.options) && ex.options.length >= 2)
    .map((ex, idx) => {
      const catRaw = String(ex.category || 'VOCAB').toUpperCase();
      const category: 'VOCAB' | 'GRAMMAR' | 'COMBINED' =
        catRaw.includes('GRAMMAR')
          ? 'GRAMMAR'
          : catRaw.includes('COMB')
          ? 'COMBINED'
          : 'VOCAB';
      const opts = ex.options.map((o: any) => String(o));

      let correctIndex = 0;
      const rawIdx = ex.correctIndex ?? ex.answerIndex ?? ex.correct ?? ex.answer ?? ex.correctAnswer;
      if (typeof rawIdx === 'number' && !Number.isNaN(rawIdx)) {
        if (rawIdx >= 0 && rawIdx < opts.length) {
          correctIndex = rawIdx;
        } else if (rawIdx >= 1 && rawIdx <= opts.length) {
          correctIndex = rawIdx - 1;
        }
      } else if (typeof rawIdx === 'string') {
        const trimmedAns = rawIdx.trim();
        const letterIdx = ['A', 'B', 'C', 'D'].indexOf(trimmedAns.toUpperCase());
        if (letterIdx !== -1 && letterIdx < opts.length) {
          correctIndex = letterIdx;
        } else {
          const matchedOptIdx = opts.findIndex(
            (o: string) => o.trim().toLowerCase() === trimmedAns.toLowerCase()
          );
          if (matchedOptIdx !== -1) {
            correctIndex = matchedOptIdx;
          }
        }
      }

      return {
        id: idx + 1,
        category,
        targetRef: String(
          ex.targetRef ||
            ex.target ||
            vocab[idx % Math.max(1, vocab.length)]?.word ||
            grammar[idx % Math.max(1, grammar.length)]?.ruleTitle ||
            'Academic Mastery'
        ),
        question: String(ex.question).trim(),
        options: opts,
        correctIndex,
        explanation: String(ex.explanation || ex.reason || 'Correct academic usage in context.').trim(),
      };
    });

  // Auto-generate fallback exercises if vocab/grammar were provided without exercises
  if (exercises.length === 0 && (vocab.length > 0 || grammar.length > 0)) {
    vocab.forEach((v) => {
      const distractors = vocab
        .filter((other) => other.word !== v.word)
        .slice(0, 3)
        .map((other) => other.word);
      while (distractors.length < 3) {
        distractors.push(['Empirical', 'Ubiquitous', 'Paradigm', 'Mitigate'][distractors.length]);
      }
      const options = [v.word, ...distractors];
      exercises.push({
        id: exercises.length + 1,
        category: 'VOCAB',
        targetRef: v.word,
        question: `Which ${v.cefrTag} term best matches: "${v.definition}"?`,
        options,
        correctIndex: 0,
        explanation: `"${v.word}" (${v.partOfSpeech}) means: ${v.definition}`,
      });
    });
    grammar.forEach((g) => {
      exercises.push({
        id: exercises.length + 1,
        category: 'GRAMMAR',
        targetRef: g.ruleTitle,
        question: `Select the sentence that accurately demonstrates ${g.ruleTitle}:`,
        options: [
          g.examples[0] || g.commonMistake.correct,
          g.commonMistake.incorrect,
          g.comparison.optionA.example,
          'None of the above.',
        ],
        correctIndex: 0,
        explanation: g.explanation,
      });
    });
  }

  const hasLessonContent =
    vocab.length > 0 || grammar.length > 0 || phrases.length > 0 || exercises.length > 0;

  const lesson: DailyLesson | null = hasLessonContent
    ? {
        id: `lesson-manual-${dateKey}-${cefrLevel}-${batchMode}-${stamp}`,
        dateKey,
        generatedDate: dateKey,
        generatedAt: new Date(stamp).toISOString(),
        cefrLevel,
        title: String(
          lessonSource.title ||
            rawObj.title ||
            `Custom LLM Synthesis (${cefrLevel} · ${dateKey})`
        ).trim(),
        vocab,
        grammar,
        phrases,
        exercises,
        scoreCorrect: null,
        scoreTotal: exercises.length || 10,
        vocabCompleted: false,
        grammarCompleted: false,
        completedAt: null,
        source: 'ai',
        batchMode,
      }
    : null;

  // 5. Parse News Articles (supports newsArticles, news, articles, digest)
  const rawNewsArray: any[] = Array.isArray(rawObj.newsArticles)
    ? rawObj.newsArticles
    : Array.isArray(rawObj.news)
    ? rawObj.news
    : Array.isArray(rawObj.articles)
    ? rawObj.articles
    : Array.isArray(rawObj.digest)
    ? rawObj.digest
    : [];

  let newsArticles: NewsArticle[] = rawNewsArray
    .filter((n) => n && (n.title || n.headline || n.topic) && (n.content || n.body || n.summary || n.text))
    .map((n, idx) => ({
      id: `news-manual-${dateKey}-${batchMode}-${stamp}-${idx + 1}`,
      dateKey,
      cefrLevel,
      topic: String(n.topic || n.category || 'Global Analysis').trim(),
      title: String(n.title || n.headline || n.topic).trim(),
      source: String(n.source || 'Manual LLM Synthesis').trim(),
      publishedAt: String(n.publishedAt || `Cycle ${dateKey}`).trim(),
      readTime: String(n.readTime || '2 min read').trim(),
      content: String(n.content || n.body || n.summary || n.text).trim(),
      isRead: false,
      batchMode,
      vocabUsed: Array.isArray(n.vocabUsed)
        ? n.vocabUsed
            .filter((vu: any) => vu && (vu.word || typeof vu === 'string'))
            .map((vu: any) =>
              typeof vu === 'string'
                ? {
                    word: vu,
                    cefrTag: cefrLevel,
                    bengaliMeaning: 'একাডেমিক শব্দ',
                    contextNote: 'Integrated in article context.',
                  }
                : {
                    word: String(vu.word),
                    cefrTag: String(vu.cefrTag || cefrLevel),
                    bengaliMeaning: String(vu.bengaliMeaning || vu.bengali || 'একাডেমিক শব্দ'),
                    contextNote: String(vu.contextNote || vu.meaning || 'Integrated in article context.'),
                  }
            )
        : [],
      grammarUsed: Array.isArray(n.grammarUsed)
        ? n.grammarUsed
            .filter((gu: any) => gu && (gu.ruleTitle || gu.rule || typeof gu === 'string'))
            .map((gu: any) =>
              typeof gu === 'string'
                ? {
                    ruleTitle: gu,
                    levelTag: `${cefrLevel} → C2`,
                    sentenceUsed: '',
                  }
                : {
                    ruleTitle: String(gu.ruleTitle || gu.rule),
                    levelTag: String(gu.levelTag || `${cefrLevel} → C2`),
                    sentenceUsed: String(gu.sentenceUsed || gu.example || ''),
                  }
            )
        : [],
    }));

  // If news articles didn't include vocabUsed metadata, weave in the parsed vocab
  if (newsArticles.length > 0 && vocab.length > 0) {
    newsArticles = newsArticles.map((article, idx) => {
      if (article.vocabUsed.length > 0) return article;
      const sampleVocab = vocab.slice(0, 3).map((v) => ({
        word: v.word,
        cefrTag: v.cefrTag,
        bengaliMeaning: v.bengaliMeaning,
        contextNote: v.definition,
      }));
      const sampleGrammar =
        grammar.length > 0
          ? [
              {
                ruleTitle: grammar[idx % grammar.length].ruleTitle,
                levelTag: grammar[idx % grammar.length].levelTag,
                sentenceUsed: grammar[idx % grammar.length].examples[0] || '',
              },
            ]
          : [];
      return {
        ...article,
        vocabUsed: sampleVocab,
        grammarUsed: article.grammarUsed.length > 0 ? article.grammarUsed : sampleGrammar,
      };
    });
  }

  // 6. Parse One-Line Briefs (supports oneLineBriefs, briefs, headlines, shortNews)
  const rawBriefsArray: any[] = Array.isArray(rawObj.oneLineBriefs)
    ? rawObj.oneLineBriefs
    : Array.isArray(rawObj.briefs)
    ? rawObj.briefs
    : Array.isArray(rawObj.headlines)
    ? rawObj.headlines
    : [];

  const allowedRegions: OneLineBrief['regionOrCategory'][] = [
    'Bangladesh',
    'Global Tech',
    'Geopolitics',
    'Economics',
    'Science',
  ];

  const oneLineBriefs: OneLineBrief[] = rawBriefsArray
    .filter((b) => b && (b.headline || b.text || b.title || typeof b === 'string'))
    .map((b, idx) => {
      if (typeof b === 'string') {
        return {
          id: `brief-manual-${stamp}-${idx + 1}`,
          regionOrCategory: allowedRegions[idx % allowedRegions.length],
          headline: b.trim(),
          timestamp: 'Today',
        };
      }
      const catCandidate = String(b.regionOrCategory || b.category || b.region || '').trim();
      const matchedCat =
        allowedRegions.find((r) => r.toLowerCase() === catCandidate.toLowerCase()) ||
        allowedRegions[idx % allowedRegions.length];
      return {
        id: `brief-manual-${stamp}-${idx + 1}`,
        regionOrCategory: matchedCat,
        headline: String(b.headline || b.text || b.title).trim(),
        timestamp: String(b.timestamp || 'Today').trim(),
      };
    });

  // 7. Parse Daily Book (supports object OR array in dailyBook, book, bookWisdom, books)
  const rawBookCandidate =
    rawObj.dailyBook || rawObj.book || rawObj.bookWisdom || rawObj.books || null;
  const rawBook = Array.isArray(rawBookCandidate)
    ? rawBookCandidate[0]
    : rawBookCandidate && typeof rawBookCandidate === 'object'
    ? rawBookCandidate
    : null;

  const allowedBookCategories: BookWisdomItem['category'][] = [
    'Wealth & High-Agency',
    'Cognitive Mastery',
    'Survival & Resilience',
    'Strategic Thinking',
  ];

  const dailyBook: BookWisdomItem | null =
    rawBook && (rawBook.bookTitle || rawBook.title || rawBook.name)
      ? {
          id: `book-manual-${dateKey}-${batchMode}-${stamp}`,
          dateKey,
          bookTitle: String(rawBook.bookTitle || rawBook.title || rawBook.name).trim(),
          bookAuthor: String(rawBook.bookAuthor || rawBook.author || 'Classical Strategist').trim(),
          category:
            allowedBookCategories.find(
              (c) => c.toLowerCase() === String(rawBook.category || '').trim().toLowerCase()
            ) || 'Strategic Thinking',
          quote: String(
            rawBook.quote || rawBook.coreThesis || 'Clarity of thought precedes decisive execution.'
          ).trim(),
          quoteAuthor: String(
            rawBook.quoteAuthor || rawBook.bookAuthor || rawBook.author || 'Author'
          ).trim(),
          coreThesis: String(
            rawBook.coreThesis || rawBook.summary || rawBook.thesis || rawBook.quote || 'Strategic synthesis.'
          ).trim(),
          mentalModels:
            Array.isArray(rawBook.mentalModels) && rawBook.mentalModels.length > 0
              ? rawBook.mentalModels.map((m: any, idx: number) =>
                  typeof m === 'string'
                    ? { title: `Mental Model #${idx + 1}`, explanation: m }
                    : {
                        title: String(m.title || m.name || `Mental Model #${idx + 1}`),
                        explanation: String(m.explanation || m.description || ''),
                      }
                )
              : [
                  {
                    title: 'First-Principles Execution',
                    explanation: String(
                      rawBook.coreThesis || 'Deconstruct problems to fundamental truths.'
                    ),
                  },
                ],
          survivalAndMoneyPrinciple: String(
            rawBook.survivalAndMoneyPrinciple ||
              rawBook.principle ||
              rawBook.takeaway ||
              'Compound asymmetric knowledge and protect downside risk.'
          ).trim(),
          isRead: false,
          batchMode,
        }
      : null;

  // 8. Parse Daily Facts (supports dailyFacts, facts, insights)
  const rawFactsArray: any[] = Array.isArray(rawObj.dailyFacts)
    ? rawObj.dailyFacts
    : Array.isArray(rawObj.facts)
    ? rawObj.facts
    : Array.isArray(rawObj.insights)
    ? rawObj.insights
    : [];

  const allowedFactCategories: DailyFact['category'][] = [
    'Survival & Resilience',
    'Wealth & Leverage',
    'Science & Cognition',
  ];

  const dailyFacts: DailyFact[] = rawFactsArray
    .filter((f) => f && (f.fact || f.text || f.content || f.title || typeof f === 'string'))
    .map((f, idx) => {
      if (typeof f === 'string') {
        return {
          id: `fact-manual-${dateKey}-${batchMode}-${stamp}-${idx + 1}`,
          category: allowedFactCategories[idx % allowedFactCategories.length],
          title: `Key Insight #${idx + 1}`,
          fact: f.trim(),
          batchMode,
        };
      }
      return {
        id: `fact-manual-${dateKey}-${batchMode}-${stamp}-${idx + 1}`,
        category:
          allowedFactCategories.find(
            (c) => c.toLowerCase() === String(f.category || '').trim().toLowerCase()
          ) || allowedFactCategories[idx % allowedFactCategories.length],
        title: String(f.title || `Key Insight #${idx + 1}`).trim(),
        fact: String(f.fact || f.text || f.content || f.title).trim(),
        batchMode,
      };
    });

  // 9. Parse Research Papers (supports researchPapers, currentWeekPapers, research, papers)
  const rawPapersArray: any[] = Array.isArray(rawObj.researchPapers)
    ? rawObj.researchPapers
    : Array.isArray(rawObj.currentWeekPapers)
    ? rawObj.currentWeekPapers
    : Array.isArray(rawObj.papers)
    ? rawObj.papers
    : Array.isArray(rawObj.research)
    ? rawObj.research
    : [];

  const researchPapers: ResearchPaperItem[] = rawPapersArray
    .filter((p) => p && (p.title || p.paperTitle || p.name))
    .map((p, idx) => ({
      id: `paper-manual-${weekKey}-${batchMode}-${stamp}-${idx + 1}`,
      weekKey,
      topic: String(p.topic || p.category || 'Frontier Research').trim(),
      title: String(p.title || p.paperTitle || p.name).trim(),
      authors: String(p.authors || p.author || 'Research Collective').trim(),
      publishedDate: String(p.publishedDate || weekKey).trim(),
      pdfUrl: String(p.pdfUrl || 'https://arxiv.org/pdf/2412.04984.pdf').trim(),
      abstractUrl: String(p.abstractUrl || 'https://arxiv.org/abs/2412.04984').trim(),
      isWildcard: Boolean(p.isWildcard),
      executiveSummary: String(
        p.executiveSummary || p.summary || p.abstract || 'Executive research synthesis.'
      ).trim(),
      keyFindings:
        Array.isArray(p.keyFindings) && p.keyFindings.length > 0
          ? p.keyFindings.map((k: any) => String(k))
          : ['Empirical and theoretical findings validated across benchmarks.'],
      methodologyNote: String(
        p.methodologyNote || p.methodology || 'Peer-reviewed empirical & formal evaluation.'
      ).trim(),
      academicVocab:
        Array.isArray(p.academicVocab) && p.academicVocab.length > 0
          ? p.academicVocab.map((av: any) => ({
              word: String(av.word || 'Heuristic'),
              meaning: String(av.meaning || 'Practical problem-solving method.'),
              bengali: String(av.bengali || 'অনুসন্ধানমূলক পদ্ধতি'),
            }))
          : [
              {
                word: vocab[0]?.word || 'Empirical',
                meaning: vocab[0]?.definition || 'Based on observation and experiment.',
                bengali: vocab[0]?.bengaliMeaning || 'অভিজ্ঞতালব্ধ',
              },
            ],
      isRead: false,
      batchMode,
    }));

  const totalSectionsDetected =
    (lesson ? 1 : 0) +
    (newsArticles.length > 0 ? 1 : 0) +
    (oneLineBriefs.length > 0 ? 1 : 0) +
    (dailyBook ? 1 : 0) +
    (dailyFacts.length > 0 ? 1 : 0) +
    (researchPapers.length > 0 ? 1 : 0);

  if (totalSectionsDetected === 0) {
    return {
      ok: false,
      error:
        'Could not detect any content. Paste the JSON response from your LLM (or click "Load Demo Response" to test).',
    };
  }

  return {
    ok: true,
    data: {
      lesson,
      newsArticles,
      oneLineBriefs,
      dailyBook,
      dailyFacts,
      researchPapers,
      summaryCounts: {
        vocab: vocab.length,
        grammar: grammar.length,
        phrases: phrases.length,
        exercises: exercises.length,
        news: newsArticles.length,
        briefs: oneLineBriefs.length,
        hasBook: Boolean(dailyBook),
        facts: dailyFacts.length,
        research: researchPapers.length,
        totalSectionsDetected,
      },
    },
  };
}

// ============================================================================
// PROJECT FOLDER IMPORT, CONFLICT RESOLUTION, HIDE IMPORTED DATA & REVISE ENGINE
// ============================================================================

export interface NormalizedImportedDateFile {
  dateKey: string;
  generatedDate: string;
  generatedAt: string;
  fileName: string;
  cefrLevel: CefrLevel;
  lessonsForDate: DailyLesson[];
  reviseRecord: ReviseSessionRecord | null;
  vocabCount: number;
  grammarCount: number;
}

/**
 * Normalizes any JSON object imported from a folder of previously generated data:
 * Supports `/previously_generated_data/<YYYY-MM-DD>.json` snapshots, raw `DailyLesson` objects,
 * or raw manual LLM payloads. Always extracts `dateKey` and `generatedDate` (the date when it was generated).
 */
export function normalizeImportedDateArchive(
  rawJson: any,
  fallbackFileName = '',
  defaultDateKey = '2026-12-06',
  defaultCefrLevel: CefrLevel = 'B2'
): NormalizedImportedDateFile | null {
  if (!rawJson || typeof rawJson !== 'object') return null;

  const fileNameDateMatch = fallbackFileName.match(/(\d{4}-\d{2}-\d{2})/);
  const candidateDate =
    rawJson.dateKey ||
    rawJson.generatedDate ||
    rawJson.lesson?.dateKey ||
    rawJson.lessonsForDate?.[0]?.dateKey ||
    (fileNameDateMatch ? fileNameDateMatch[1] : '') ||
    defaultDateKey;

  const dateKey = /^\d{4}-\d{2}-\d{2}$/.test(String(candidateDate).slice(0, 10))
    ? String(candidateDate).slice(0, 10)
    : defaultDateKey;

  const rawGeneratedDate =
    rawJson.generatedDate ||
    rawJson.generatedAt?.slice?.(0, 10) ||
    rawJson.updatedAt?.slice?.(0, 10) ||
    rawJson.lessonsForDate?.[0]?.generatedDate ||
    dateKey;

  const generatedDate = /^\d{4}-\d{2}-\d{2}$/.test(String(rawGeneratedDate).slice(0, 10))
    ? String(rawGeneratedDate).slice(0, 10)
    : dateKey;

  const generatedAt =
    typeof rawJson.generatedAt === 'string' && rawJson.generatedAt
      ? rawJson.generatedAt
      : typeof rawJson.updatedAt === 'string' && rawJson.updatedAt
      ? rawJson.updatedAt
      : new Date().toISOString();

  const cefrRaw = String(
    rawJson.cefrLevel || rawJson.lesson?.cefrLevel || rawJson.lessonsForDate?.[0]?.cefrLevel || defaultCefrLevel
  ).toUpperCase();
  const cefrLevel: CefrLevel = (['B1', 'B2', 'C1', 'C2'] as CefrLevel[]).includes(cefrRaw as CefrLevel)
    ? (cefrRaw as CefrLevel)
    : defaultCefrLevel;

  const importedAt = new Date().toISOString();
  let lessonsForDate: DailyLesson[] = [];

  if (Array.isArray(rawJson.lessonsForDate) && rawJson.lessonsForDate.length > 0) {
    lessonsForDate = rawJson.lessonsForDate.map((l: any, idx: number) => ({
      ...l,
      id: l.id || `imported-${dateKey}-${idx}-${Date.now()}`,
      dateKey,
      generatedDate: l.generatedDate || generatedDate,
      generatedAt: l.generatedAt || generatedAt,
      isImported: true,
      importedAt,
      cefrLevel: l.cefrLevel || cefrLevel,
      vocab: Array.isArray(l.vocab) ? l.vocab : [],
      grammar: Array.isArray(l.grammar) ? l.grammar : [],
      phrases: Array.isArray(l.phrases) ? l.phrases : [],
      exercises: Array.isArray(l.exercises) ? l.exercises : [],
      scoreCorrect: l.scoreCorrect ?? null,
      scoreTotal: l.scoreTotal || (Array.isArray(l.exercises) ? l.exercises.length : 10) || 10,
      source: l.source || 'ai',
      batchMode: l.batchMode || (idx === 0 ? 'sync' : 'more'),
    }));
  } else if (rawJson.activeData && (Array.isArray(rawJson.activeData.vocab) || Array.isArray(rawJson.activeData.grammar))) {
    const activeLesson: DailyLesson = {
      id: `imported-active-${dateKey}-${Date.now()}`,
      dateKey,
      generatedDate,
      generatedAt,
      isImported: true,
      importedAt,
      cefrLevel,
      title: rawJson.title || `Imported Study Archive (${dateKey})`,
      vocab: Array.isArray(rawJson.activeData.vocab) ? rawJson.activeData.vocab : [],
      grammar: Array.isArray(rawJson.activeData.grammar) ? rawJson.activeData.grammar : [],
      phrases: Array.isArray(rawJson.activeData.phrases) ? rawJson.activeData.phrases : [],
      exercises: Array.isArray(rawJson.activeData.exercises) ? rawJson.activeData.exercises : [],
      scoreCorrect: rawJson.activeData.scoreCorrect ?? null,
      scoreTotal: rawJson.activeData.scoreTotal || 10,
      completedAt: null,
      source: 'ai',
      batchMode: 'sync',
    };
    lessonsForDate.push(activeLesson);

    if (
      rawJson.earlierReplacedData &&
      (Array.isArray(rawJson.earlierReplacedData.earlierVocab) ||
        Array.isArray(rawJson.earlierReplacedData.earlierLessons))
    ) {
      if (
        Array.isArray(rawJson.earlierReplacedData.earlierLessons) &&
        rawJson.earlierReplacedData.earlierLessons.length > 0
      ) {
        rawJson.earlierReplacedData.earlierLessons.forEach((el: any, idx: number) => {
          lessonsForDate.push({
            ...el,
            id: el.id || `imported-earlier-${dateKey}-${idx}-${Date.now()}`,
            dateKey,
            generatedDate,
            generatedAt,
            isImported: true,
            importedAt,
            batchMode: 'sync',
          });
        });
      } else if (
        Array.isArray(rawJson.earlierReplacedData.earlierVocab) &&
        rawJson.earlierReplacedData.earlierVocab.length > 0
      ) {
        lessonsForDate.push({
          id: `imported-earlier-${dateKey}-${Date.now()}`,
          dateKey,
          generatedDate,
          generatedAt,
          isImported: true,
          importedAt,
          cefrLevel,
          title: `Earlier Archive (${dateKey})`,
          vocab: rawJson.earlierReplacedData.earlierVocab,
          grammar: Array.isArray(rawJson.earlierReplacedData.earlierGrammar)
            ? rawJson.earlierReplacedData.earlierGrammar
            : [],
          phrases: [],
          exercises: [],
          scoreCorrect: null,
          scoreTotal: 10,
          completedAt: null,
          source: 'ai',
          batchMode: 'sync',
        });
      }
    }
  } else {
    const parsed = parseManualLlmResponse(JSON.stringify(rawJson), {
      cefrLevel,
      dateKey,
      weekKey: getCurrentWeekKey(new Date(dateKey)),
      batchMode: 'sync',
    });
    if (parsed.ok && parsed.data.lesson) {
      lessonsForDate.push({
        ...parsed.data.lesson,
        dateKey,
        generatedDate,
        generatedAt,
        isImported: true,
        importedAt,
      });
    }
  }

  let reviseRecord: ReviseSessionRecord | null = null;
  if (rawJson.reviseRecord && typeof rawJson.reviseRecord === 'object') {
    reviseRecord = {
      ...rawJson.reviseRecord,
      dateKey,
      generatedDate: rawJson.reviseRecord.generatedDate || generatedDate,
    };
  }

  const dayAgg = aggregateLessonsForDate(lessonsForDate, dateKey, cefrLevel);
  if (lessonsForDate.length === 0 && !reviseRecord) {
    return null;
  }

  return {
    dateKey,
    generatedDate,
    generatedAt,
    fileName: fallbackFileName || `${dateKey}.json`,
    cefrLevel,
    lessonsForDate,
    reviseRecord,
    vocabCount: dayAgg.allVocab.length,
    grammarCount: dayAgg.allGrammar.length,
  };
}

/**
 * Resolves same-dated JSON file imports without any conflict according to the chosen strategy:
 * - 'merge_dedup' (Default): Merges vocab, grammar, phrases, and exercises into the date's active record, deduplicating by word & ruleTitle.
 * - 'archive_existing': Sets the imported lessons as the new active batch for that date and moves existing lessons for that date into earlier replaced data.
 * - 'skip_same_date': If that date already exists in `existingLessons`, skips importing for that date.
 * - 'overwrite': Replaces all lessons for that date with the imported lessons.
 */
export function mergeImportedLessonsWithStrategy(
  existingLessons: DailyLesson[],
  incomingLessonsForDate: DailyLesson[],
  dateKey: string,
  strategy: ImportConflictStrategy = 'merge_dedup'
): {
  mergedLessons: DailyLesson[];
  hadSameDateConflict: boolean;
  resolutionApplied: string;
} {
  const existingForDate = existingLessons.filter((l) => l.dateKey === dateKey);
  const otherDatesLessons = existingLessons.filter((l) => l.dateKey !== dateKey);
  const hadSameDateConflict = existingForDate.length > 0;

  if (!hadSameDateConflict) {
    return {
      mergedLessons: [...incomingLessonsForDate, ...otherDatesLessons],
      hadSameDateConflict: false,
      resolutionApplied: 'new_date_added',
    };
  }

  if (strategy === 'skip_same_date') {
    return {
      mergedLessons: existingLessons,
      hadSameDateConflict: true,
      resolutionApplied: 'skipped_existing_date',
    };
  }

  if (strategy === 'overwrite') {
    return {
      mergedLessons: [...incomingLessonsForDate, ...otherDatesLessons],
      hadSameDateConflict: true,
      resolutionApplied: 'overwrote_existing_date',
    };
  }

  if (strategy === 'archive_existing') {
    // Incoming lesson becomes the active 'sync' batch at the front; existing lessons become earlier replaced batches
    const normalizedIncoming = incomingLessonsForDate.map((l, idx) => ({
      ...l,
      batchMode: (idx === 0 ? 'sync' : 'more') as 'sync' | 'more',
      isImported: true,
    }));
    const archivedExisting = existingForDate.map((l) => ({
      ...l,
      batchMode: 'sync' as const,
    }));
    return {
      mergedLessons: [...normalizedIncoming, ...archivedExisting, ...otherDatesLessons],
      hadSameDateConflict: true,
      resolutionApplied: 'archived_existing_to_earlier',
    };
  }

  // Default: 'merge_dedup' — Smart Merge & Deduplicate (Zero conflict, zero data loss)
  const existingAgg = aggregateLessonsForDate(existingForDate, dateKey);
  const incomingAgg = aggregateLessonsForDate(incomingLessonsForDate, dateKey);

  const mergedVocabMap = new Map<string, VocabItem>();
  [...existingAgg.allVocab, ...incomingAgg.allVocab].forEach((v) => {
    const key = v.word.trim().toLowerCase();
    if (!mergedVocabMap.has(key)) {
      mergedVocabMap.set(key, v);
    }
  });

  const mergedGrammarMap = new Map<string, GrammarRule>();
  [...existingAgg.allGrammar, ...incomingAgg.allGrammar].forEach((g) => {
    const key = g.ruleTitle.trim().toLowerCase();
    if (!mergedGrammarMap.has(key)) {
      mergedGrammarMap.set(key, g);
    }
  });

  const mergedPhrasesMap = new Map<string, AcademicPhrase>();
  [...existingAgg.allPhrases, ...incomingAgg.allPhrases].forEach((p) => {
    const key = p.phrase.trim().toLowerCase();
    if (!mergedPhrasesMap.has(key)) {
      mergedPhrasesMap.set(key, p);
    }
  });

  const mergedExercisesMap = new Map<string, ExerciseItem>();
  [...existingAgg.allExercises, ...incomingAgg.allExercises].forEach((ex) => {
    const key = ex.question.trim().toLowerCase();
    if (!mergedExercisesMap.has(key)) {
      mergedExercisesMap.set(key, {
        ...ex,
        id: mergedExercisesMap.size + 1,
      });
    }
  });

  const primaryBase = incomingLessonsForDate[0] || existingForDate[0];
  const mergedActiveLesson: DailyLesson = {
    ...primaryBase,
    id: `merged-${dateKey}-${Date.now()}`,
    dateKey,
    generatedDate: primaryBase.generatedDate || dateKey,
    generatedAt: primaryBase.generatedAt || new Date().toISOString(),
    isImported: true,
    importedAt: new Date().toISOString(),
    title: `${primaryBase.title} (Merged & Deduplicated)`,
    vocab: Array.from(mergedVocabMap.values()),
    grammar: Array.from(mergedGrammarMap.values()),
    phrases: Array.from(mergedPhrasesMap.values()),
    exercises: Array.from(mergedExercisesMap.values()),
    scoreCorrect: existingAgg.totalScoreCorrect ?? incomingAgg.totalScoreCorrect,
    scoreTotal: mergedExercisesMap.size || 10,
    batchMode: 'sync',
  };

  return {
    mergedLessons: [
      mergedActiveLesson,
      ...existingAgg.previousLessons,
      ...incomingAgg.previousLessons,
      ...otherDatesLessons,
    ],
    hadSameDateConflict: true,
    resolutionApplied: 'merged_and_deduplicated',
  };
}

/**
 * Filters lessons for Calendar display when the user toggles "Hide Imported Data from Calendar"
 * (either globally via `hideAllImportedInCalendar` or per-date via `hiddenImportedDates`).
 */
export function filterLessonsForCalendarWithHiddenImports(
  lessons: DailyLesson[],
  profile: Pick<
    UserProfile,
    'hideAllImportedInCalendar' | 'hiddenImportedDates' | 'importedDates'
  >
): DailyLesson[] {
  const hiddenSet = new Set(profile.hiddenImportedDates || []);
  const importedSet = new Set(profile.importedDates || []);
  const hideAll = Boolean(profile.hideAllImportedInCalendar);

  return lessons.filter((lesson) => {
    const isDateImported = Boolean(lesson.isImported) || importedSet.has(lesson.dateKey);
    if (hideAll && isDateImported) {
      return false;
    }
    if (hiddenSet.has(lesson.dateKey)) {
      return false;
    }
    return true;
  });
}

/**
 * Evaluates how many days have actually been completed/learnt on the Calendar (not just calendar days passed),
 * whether the 6-day Weekly Revise prompt and 29-day Monthly Exam prompt are automatically ready,
 * and whether `referenceDateKey` is the 7th day (after 6 learnt days) or 30th day (after 29 learnt days)
 * which automatically makes that day a Revise Day on the Calendar and locks English Academy generation.
 */
export function evaluateReviseMilestoneStatus(
  lessons: DailyLesson[],
  referenceDateKey: string,
  reviseDays?: Record<string, ReviseSessionRecord>
): ReviseMilestoneStatus {
  const reviseMap = reviseDays || {};

  // A date counts as a completed learnt day on the Calendar if it has saved lesson vocab and is not a Revise-only lock date
  const allLearntDates = Array.from(
    new Set(
      lessons
        .filter((l) => Boolean(l.dateKey) && Array.isArray(l.vocab) && l.vocab.length > 0)
        .map((l) => l.dateKey)
    )
  ).sort();

  // Past completed learnt dates strictly prior to referenceDateKey
  const pastLearntDates = allLearntDates.filter((d) => d < referenceDateKey);

  // Find most recent saved revise day before referenceDateKey
  const previousReviseDates = Object.keys(reviseMap)
    .filter((d) => d < referenceDateKey)
    .sort();
  const lastReviseDateKey =
    previousReviseDates.length > 0
      ? previousReviseDates[previousReviseDates.length - 1]
      : '';

  const previousMonthlyReviseDates = Object.values(reviseMap)
    .filter((r) => r && r.dateKey < referenceDateKey && r.mode === 'monthly')
    .map((r) => r.dateKey)
    .sort();
  const lastMonthlyReviseDateKey =
    previousMonthlyReviseDates.length > 0
      ? previousMonthlyReviseDates[previousMonthlyReviseDates.length - 1]
      : '';

  const learntSinceLastWeekly = pastLearntDates.filter((d) => d > lastReviseDateKey);
  const learntSinceLastMonthly = pastLearntDates.filter(
    (d) => d > lastMonthlyReviseDateKey
  );

  // Prompt readiness: ready as soon as 6 saved learnt days exist (weekly) or 29 saved learnt days exist (monthly)
  const allDatesNewestFirst = [...allLearntDates].sort((a, b) => b.localeCompare(a));
  const pastDatesNewestFirst = [...pastLearntDates].sort((a, b) => b.localeCompare(a));

  const weeklySourceDates =
    pastDatesNewestFirst.length >= 6
      ? pastDatesNewestFirst.slice(0, 6)
      : allDatesNewestFirst.slice(0, 6);

  const monthlySourceDates =
    pastDatesNewestFirst.length >= 29
      ? pastDatesNewestFirst.slice(0, 29)
      : allDatesNewestFirst.slice(0, 29);

  const isWeeklyPromptReady =
    learntSinceLastWeekly.length >= 6 || allLearntDates.length >= 6;
  const isMonthlyPromptReady =
    learntSinceLastMonthly.length >= 29 || allLearntDates.length >= 29;

  // On the 7th day (after 6 completed learnt days prior to referenceDateKey) or 30th day (after 29 completed learnt days),
  // referenceDateKey is automatically the Revise Day and blocks new English Academy generation on that day.
  const explicitReviseForToday = reviseMap[referenceDateKey] || null;
  const is30thDayExamDue = learntSinceLastMonthly.length >= 29;
  const is7thDayReviseDue = learntSinceLastWeekly.length >= 6;

  const isTodayMandatoryReviseDay =
    Boolean(explicitReviseForToday) || is30thDayExamDue || is7thDayReviseDue;

  const mandatoryMode: ReviseMode | null = explicitReviseForToday
    ? explicitReviseForToday.mode
    : is30thDayExamDue
    ? 'monthly'
    : is7thDayReviseDue
    ? 'weekly'
    : null;

  return {
    totalLearntDaysCount: allLearntDates.length,
    pastLearntDates,
    allLearntDates,
    learntDaysSinceLastWeeklyRevise: learntSinceLastWeekly.length,
    learntDaysSinceLastMonthlyRevise: learntSinceLastMonthly.length,
    weeklyTargetDays: 6,
    monthlyTargetDays: 29,
    isWeeklyPromptReady,
    isMonthlyPromptReady,
    isTodayMandatoryReviseDay,
    mandatoryMode,
    weeklySourceDates,
    monthlySourceDates,
  };
}

/**
 * Checks whether a calendar date is a Revise Day (either explicitly saved in `reviseDays` OR
 * automatically triggered as the 7th day after 6 completed learnt days / 30th day after 29 completed learnt days),
 * which locks new English Academy daily generation on that date.
 */
export function isDateLockedForAcademyByRevise(
  dateKey: string,
  reviseDays?: Record<string, ReviseSessionRecord>,
  lessons?: DailyLesson[],
  defaultCefrLevel: CefrLevel = 'B2'
): {
  isLocked: boolean;
  reviseRecord: ReviseSessionRecord | null;
  isAutoMilestoneDue?: boolean;
} {
  if (reviseDays && reviseDays[dateKey]) {
    return {
      isLocked: true,
      reviseRecord: reviseDays[dateKey],
      isAutoMilestoneDue: false,
    };
  }

  if (Array.isArray(lessons) && lessons.length > 0) {
    const milestone = evaluateReviseMilestoneStatus(lessons, dateKey, reviseDays);
    if (milestone.isTodayMandatoryReviseDay && milestone.mandatoryMode) {
      const pool = collectPastDaysPoolForRevise(
        lessons,
        dateKey,
        milestone.mandatoryMode
      );
      const autoRecord = buildDemoReviseSession({
        mode: milestone.mandatoryMode,
        dateKey,
        cefrLevel: defaultCefrLevel,
        sourceDates: pool.sourceDates,
        vocabPool: pool.vocabPool,
        grammarPool: pool.grammarPool,
      });
      return {
        isLocked: true,
        reviseRecord: autoRecord,
        isAutoMilestoneDue: true,
      };
    }
  }

  return { isLocked: false, reviseRecord: null, isAutoMilestoneDue: false };
}

/**
 * Collects the past 6 days (for Weekly 7th-day Revise) or past 29 days (for 30th-day Monthly Exam Revise)
 * of generated vocabulary, grammar rules, and academic phrases from saved project data.
 */
export function collectPastDaysPoolForRevise(
  lessons: DailyLesson[],
  referenceDateKey: string,
  mode: ReviseMode
): {
  mode: ReviseMode;
  windowDays: number;
  sourceDates: string[];
  vocabPool: VocabItem[];
  grammarPool: GrammarRule[];
  phrasesPool: AcademicPhrase[];
} {
  const windowDays = mode === 'weekly' ? 6 : 29;

  // Group unique dates sorted newest first (prefer strictly past learnt dates < referenceDateKey when >= windowDays exist)
  const pastUniqueDates = Array.from(
    new Set(
      lessons
        .filter((l) => Boolean(l.dateKey) && l.dateKey < referenceDateKey && l.vocab?.length > 0)
        .map((l) => l.dateKey)
    )
  ).sort((a, b) => b.localeCompare(a));

  const allUniqueDates = Array.from(
    new Set(
      lessons
        .filter((l) => Boolean(l.dateKey) && l.dateKey <= referenceDateKey && l.vocab?.length > 0)
        .map((l) => l.dateKey)
    )
  ).sort((a, b) => b.localeCompare(a));

  const sourceDates =
    pastUniqueDates.length >= windowDays
      ? pastUniqueDates.slice(0, windowDays)
      : allUniqueDates.slice(0, windowDays);

  const seenVocab = new Set<string>();
  const vocabPool: VocabItem[] = [];
  const seenGrammar = new Set<string>();
  const grammarPool: GrammarRule[] = [];
  const seenPhrases = new Set<string>();
  const phrasesPool: AcademicPhrase[] = [];

  sourceDates.forEach((dKey) => {
    const dayAgg = aggregateLessonsForDate(lessons, dKey);
    dayAgg.allVocab.forEach((v) => {
      const k = v.word.trim().toLowerCase();
      if (!seenVocab.has(k)) {
        seenVocab.add(k);
        vocabPool.push(v);
      }
    });
    dayAgg.allGrammar.forEach((g) => {
      const k = g.ruleTitle.trim().toLowerCase();
      if (!seenGrammar.has(k)) {
        seenGrammar.add(k);
        grammarPool.push(g);
      }
    });
    dayAgg.allPhrases.forEach((p) => {
      const k = p.phrase.trim().toLowerCase();
      if (!seenPhrases.has(k)) {
        seenPhrases.add(k);
        phrasesPool.push(p);
      }
    });
  });

  return {
    mode,
    windowDays,
    sourceDates,
    vocabPool,
    grammarPool,
    phrasesPool,
  };
}

/**
 * Generates the custom LLM prompt for the Revise section:
 * - Weekly Mode (every 7th day): recalls the past 6 days of generated vocab & grammar from `/previously_generated_data/`
 *   and asks the LLM to write a Mnemonic Recall Story, memory anchors, and 12 recall exercises.
 * - Monthly 30-Day Mode (every 30th day): recalls the past 29 days of generated vocab & grammar and asks the LLM
 *   for a Master Synthesis Memory Story + a Broader Timed Exam (16-20 questions with 25-minute countdown timer).
 */
export function buildReviseLlmPrompt(params: {
  mode: ReviseMode;
  targetDateKey: string;
  cefrLevel: CefrLevel;
  sourceDates: string[];
  vocabPool: VocabItem[];
  grammarPool: GrammarRule[];
  domainInterests?: DomainInterests;
}): string {
  const { mode, targetDateKey, cefrLevel, sourceDates, vocabPool, grammarPool, domainInterests } =
    params;

  const isMonthly = mode === 'monthly';
  const windowLabel = isMonthly
    ? '30-Day Grand Revise & Timed Exam (Recalling Past 29 Days)'
    : 'Weekly 7th-Day Revise (Recalling Past 6 Days)';
  const examCount = isMonthly ? 16 : 10;
  const recommendedMinutes = isMonthly ? 25 : 15;

  const vocabListFormatted =
    vocabPool.length > 0
      ? vocabPool
          .slice(0, isMonthly ? 60 : 30)
          .map(
            (v, idx) =>
              `${idx + 1}. ${v.word} (${v.partOfSpeech}, ${v.cefrTag}) — ${v.definition} [Bengali: ${v.bengaliMeaning}]`
          )
          .join('\n')
      : '1. Pragmatic (Adjective, C1) — Practical and focused on real-world results.\n2. Empirical (Adjective, C1) — Verifiable by observation or experience.\n3. Mitigate (Verb, B2) — Make less severe or painful.';

  const grammarListFormatted =
    grammarPool.length > 0
      ? grammarPool
          .slice(0, isMonthly ? 30 : 15)
          .map((g, idx) => `${idx + 1}. ${g.ruleTitle} (${g.levelTag}) — Formula: ${g.structureFormula}`)
          .join('\n')
      : '1. Inverted Third Conditional (Had + Subject + Past Participle)\n2. Nominalization for Academic Density';

  const interestThemes = domainInterests?.academy?.join(', ') || 'Academic Synthesis, Strategic Thinking';

  return `You are generating a ${windowLabel} payload for my ATLAS learning OS on ${targetDateKey}.
This Revise session consolidates my previously generated data saved in \`/previously_generated_data/\` across these dates: ${sourceDates.join(', ') || targetDateKey}.
When I spread your response, ATLAS will save ${targetDateKey} in the Calendar as an official **${isMonthly ? '30-Day Exam Revise Day' : 'Weekly Revise Day'}** (pausing new English Academy generation on this date so I can master everything I learned over the past ${isMonthly ? '29' : '6'} days).

Return ONLY a single valid JSON object (no commentary outside JSON, use single quotes '...' inside string values).

### Past ${isMonthly ? '29' : '6'} Days Vocabulary Pool to Recall (${vocabPool.length} words)
${vocabListFormatted}

### Past ${isMonthly ? '29' : '6'} Days Grammar Rules Pool to Recall (${grammarPool.length} rules)
${grammarListFormatted}

### Preferred Narrative & Exam Themes
- Target CEFR Level: ${cefrLevel} → C2
- Preferred Themes: ${interestThemes}
- Exam Format: ${
    isMonthly
      ? `BROADER TIMED EXAM (${examCount} comprehensive IELTS/C2 exam questions across Lexical Precision, Syntactic Transformation, Context Cloze, and Error Diagnosis, timed at ${recommendedMinutes} minutes)`
      : `WEEKLY RECALL DRILL (${examCount} targeted recall questions testing the past 6 days' vocabulary & grammar, timed at ${recommendedMinutes} minutes)`
  }

### Required JSON Structure
\`\`\`json
{
  "title": "${isMonthly ? '30-Day Grand Recall & Timed Mastery Exam' : 'Weekly 6-Day Vocabulary & Grammar Recall Synthesis'}",
  "mode": "${mode}",
  "examTimeLimitSeconds": ${recommendedMinutes * 60},
  "mnemonicStory": {
    "title": "Engaging Title for the Mnemonic Recall Story",
    "narrative": "Write a rich, memorable ${isMonthly ? '280-350' : '180-240'} word story or analytical narrative that naturally weaves together at least ${isMonthly ? '12-18' : '8-12'} of the vocabulary words from the pool above wrapped in **bold** and demonstrates 3-4 of the grammar structures so I can remember them effortlessly through story context.",
    "vocabHighlighted": ["Word1", "Word2", "Word3", "Word4", "Word5"],
    "grammarHighlighted": ["Grammar Rule 1", "Grammar Rule 2"],
    "memoryAnchors": [
      "Mnemonic association trick #1 linking 2-3 hard words together.",
      "Mnemonic association trick #2 for syntactic recall.",
      "Active recall prompt for writing my own short story."
    ]
  },
  "recallExercises": [
    {
      "id": 1,
      "category": "VOCAB",
      "targetRef": "Exact Word or Grammar Rule from the Pool",
      "question": "${isMonthly ? '[Broader Exam Section A: Lexical Precision] ' : ''}Challenging context-based recall or sentence transformation question?",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctIndex": 0,
      "explanation": "Why this option is right and how to never forget this item."
    }
  ]
}
\`\`\`

### Strict Rules
1. Every word in \`mnemonicStory.vocabHighlighted\` and every \`targetRef\` in \`recallExercises\` MUST come directly from my Past ${isMonthly ? '29' : '6'} Days Vocabulary & Grammar Pools listed above.
2. Generate **${examCount} items** in \`recallExercises\` and output **valid JSON only**.`;
}

/**
 * Deterministically builds a ready-to-use ReviseSessionRecord using the user's actual saved
 * vocabulary & grammar pool from the past 6 or 29 days (used both for 1-click Demo/Instant Revise
 * and as fallback enrichment when parsing partial LLM responses).
 */
export function buildDemoReviseSession(options: {
  mode: ReviseMode;
  dateKey: string;
  cefrLevel: CefrLevel;
  sourceDates: string[];
  vocabPool: VocabItem[];
  grammarPool: GrammarRule[];
}): ReviseSessionRecord {
  const { mode, dateKey, cefrLevel, sourceDates, vocabPool, grammarPool } = options;
  const isMonthly = mode === 'monthly';
  const windowDays = isMonthly ? 29 : 6;
  const examTimeLimitSeconds = isMonthly ? 25 * 60 : 15 * 60;

  const pickedVocab = vocabPool.slice(0, isMonthly ? 14 : 8);
  const pickedGrammar = grammarPool.slice(0, isMonthly ? 6 : 4);
  const vWords = pickedVocab.map((v) => v.word);
  const w = (idx: number, fallback: string) => vWords[idx] || fallback;

  const storyParagraph1 = `In the high-stakes observatory overlooking the digital frontier, lead strategist Elena faced an unprecedented crisis that demanded a **${w(0, 'Pragmatic').toLowerCase()}** response. Had the committee heeded her earlier **${w(1, 'Empirical').toLowerCase()}** warnings, the cascading network failure would never have escalated. Instead, she had to **${w(2, 'Mitigate').toLowerCase()}** the systemic fallout while synthesizing **${w(3, 'Ubiquitous').toLowerCase()}** telemetry streams under extreme time pressure.`;

  const storyParagraph2 = `Not only did her team deploy a **${w(4, 'Resilient').toLowerCase()}** containment protocol, but they also uncovered the **${w(5, 'Catalyst').toLowerCase()}** behind the anomaly. By replacing **${w(6, 'Ambiguous').toLowerCase()}** assumptions with **${w(7, 'Rigorous').toLowerCase()}** verification, Elena transformed a near-catastrophe into a blueprint for long-term institutional mastery.`;

  const storyParagraph3 = isMonthly
    ? ` Across the broader 29-day research archive, every **${w(8, 'Substantiate').toLowerCase()}** finding reinforced a single axiom: high-agency scholars who **${w(9, 'Synthesize').toLowerCase()}** past knowledge through deliberate spaced recall retain near-native command under exam conditions.`
    : '';

  const recallExercises: ExerciseItem[] = [];

  pickedVocab.forEach((v, idx) => {
    const distractors = pickedVocab
      .filter((other) => other.word !== v.word)
      .slice(0, 3)
      .map((other) => other.word);
    while (distractors.length < 3) {
      distractors.push(['Paradigm', 'Ephemeral', 'Corroborate', 'Inherent'][distractors.length]);
    }
    const correctIndex = idx % 4;
    const opts = [...distractors];
    opts.splice(correctIndex, 0, v.word);

    recallExercises.push({
      id: recallExercises.length + 1,
      category: 'VOCAB',
      targetRef: v.word,
      question: `${isMonthly ? '[Timed Exam · Lexical Recall] ' : '[Weekly Recall] '}Which term from your past ${windowDays}-day archive means "${v.definition}"?`,
      options: opts.slice(0, 4),
      correctIndex,
      explanation: `"${v.word}" (${v.partOfSpeech}, ${v.cefrTag}) — ${v.definition} (${v.bengaliMeaning}).`,
    });
  });

  pickedGrammar.forEach((g) => {
    recallExercises.push({
      id: recallExercises.length + 1,
      category: 'GRAMMAR',
      targetRef: g.ruleTitle,
      question: `${isMonthly ? '[Timed Exam · Syntactic Mastery] ' : '[Weekly Grammar Recall] '}Which sentence accurately applies "${g.ruleTitle}" (${g.structureFormula || 'Academic Syntax'})?`,
      options: [
        g.examples?.[0] ||
          g.commonMistake?.correct ||
          `Formal sentence applying ${g.ruleTitle} (${g.structureFormula || 'C1-C2'}).`,
        g.commonMistake?.incorrect ||
          `Informal clause violating ${g.ruleTitle} agreement.`,
        g.comparison?.optionA?.example ||
          'Standard conversational clause without academic inversion.',
        'None of the options follow the target structure.',
      ],
      correctIndex: 0,
      explanation: `${g.ruleTitle}: ${g.explanation || g.structureFormula}`,
    });
  });

  return {
    id: `revise-${mode}-${dateKey}-${Date.now()}`,
    dateKey,
    generatedDate: dateKey,
    generatedAt: new Date().toISOString(),
    mode,
    windowDays,
    sourceDates: sourceDates.length > 0 ? sourceDates : [dateKey],
    cefrLevel,
    title: isMonthly
      ? `30-Day Grand Recall & Timed Mastery Exam (${sourceDates.length || 1} Days Consolidated)`
      : `Weekly 6-Day Vocabulary & Grammar Recall (${sourceDates.length || 1} Days Consolidated)`,
    mnemonicStory: {
      title: isMonthly
        ? 'The 29-Day Observatory: A Master Recall Chronicle'
        : 'The Strategist’s Protocol: A 6-Day Memory Weave',
      narrative: `${storyParagraph1}\n\n${storyParagraph2}${storyParagraph3}`,
      vocabHighlighted: pickedVocab.map((v) => v.word),
      grammarHighlighted: pickedGrammar.map((g) => g.ruleTitle),
      memoryAnchors: [
        `Link "${w(0, 'Pragmatic')}" + "${w(1, 'Empirical')}" + "${w(2, 'Mitigate')}" as a 3-step crisis chain: Observe empirically → Act pragmatically → Mitigate risk.`,
        `Use Inverted Conditionals ("Had the committee heeded...") at the opening of your recall story to lock in Band 8.5+ syntax.`,
        `Challenge: Write your own 4-sentence story below using at least 5 words from your ${windowDays}-day pool!`,
      ],
    },
    recallExercises,
    examTimeLimitSeconds,
    scoreCorrect: null,
    scoreTotal: recallExercises.length || 10,
    completedAt: null,
  };
}

/**
 * Parses a user-pasted manual LLM response for the Revise section (Weekly 6-Day or 30-Day Exam).
 */
export function parseReviseLlmResponse(
  rawText: string,
  options: {
    mode: ReviseMode;
    dateKey: string;
    cefrLevel: CefrLevel;
    sourceDates: string[];
    vocabPool: VocabItem[];
    grammarPool: GrammarRule[];
  }
): { ok: true; data: ReviseSessionRecord } | { ok: false; error: string } {
  if (!rawText || !rawText.trim()) {
    return { ok: false, error: 'Please paste your LLM Revise response before spreading.' };
  }

  const fallbackDemo = buildDemoReviseSession(options);

  try {
    const repaired = repairMalformedJsonString(rawText);
    const parsed = JSON.parse(repaired);
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'Could not parse Revise JSON response.' };
    }

    const storyObj = parsed.mnemonicStory || parsed.story || {};
    const narrative = String(
      storyObj.narrative || storyObj.content || storyObj.text || parsed.narrative || fallbackDemo.mnemonicStory.narrative
    ).trim();

    const rawExercises: any[] = Array.isArray(parsed.recallExercises)
      ? parsed.recallExercises
      : Array.isArray(parsed.exercises)
      ? parsed.exercises
      : Array.isArray(parsed.broaderTimedExam)
      ? parsed.broaderTimedExam
      : Array.isArray(parsed.questions)
      ? parsed.questions
      : [];

    const recallExercises: ExerciseItem[] =
      rawExercises.length > 0
        ? rawExercises
            .filter((ex) => ex && ex.question && Array.isArray(ex.options) && ex.options.length >= 2)
            .map((ex, idx) => {
              const opts = ex.options.map((o: any) => String(o));
              let correctIndex = 0;
              const rawIdx = ex.correctIndex ?? ex.answerIndex ?? ex.correct;
              if (typeof rawIdx === 'number' && rawIdx >= 0 && rawIdx < opts.length) {
                correctIndex = rawIdx;
              }
              return {
                id: idx + 1,
                category: String(ex.category || 'VOCAB').toUpperCase().includes('GRAMMAR')
                  ? 'GRAMMAR'
                  : 'VOCAB',
                targetRef: String(ex.targetRef || options.vocabPool[idx]?.word || 'Recall Item'),
                question: String(ex.question).trim(),
                options: opts,
                correctIndex,
                explanation: String(ex.explanation || 'Verified from your saved archive.'),
              };
            })
        : fallbackDemo.recallExercises;

    const record: ReviseSessionRecord = {
      id: `revise-${options.mode}-${options.dateKey}-${Date.now()}`,
      dateKey: options.dateKey,
      generatedDate: options.dateKey,
      generatedAt: new Date().toISOString(),
      mode: options.mode,
      windowDays: options.mode === 'monthly' ? 29 : 6,
      sourceDates: options.sourceDates.length > 0 ? options.sourceDates : [options.dateKey],
      cefrLevel: options.cefrLevel,
      title: String(parsed.title || fallbackDemo.title).trim(),
      mnemonicStory: {
        title: String(storyObj.title || fallbackDemo.mnemonicStory.title).trim(),
        narrative,
        vocabHighlighted: Array.isArray(storyObj.vocabHighlighted)
          ? storyObj.vocabHighlighted.map((w: any) => String(w))
          : fallbackDemo.mnemonicStory.vocabHighlighted,
        grammarHighlighted: Array.isArray(storyObj.grammarHighlighted)
          ? storyObj.grammarHighlighted.map((g: any) => String(g))
          : fallbackDemo.mnemonicStory.grammarHighlighted,
        memoryAnchors: Array.isArray(storyObj.memoryAnchors)
          ? storyObj.memoryAnchors.map((a: any) => String(a))
          : fallbackDemo.mnemonicStory.memoryAnchors,
      },
      recallExercises,
      examTimeLimitSeconds:
        typeof parsed.examTimeLimitSeconds === 'number' && parsed.examTimeLimitSeconds > 60
          ? parsed.examTimeLimitSeconds
          : fallbackDemo.examTimeLimitSeconds,
      scoreCorrect: null,
      scoreTotal: recallExercises.length || 10,
      completedAt: null,
    };

    return { ok: true, data: record };
  } catch {
    // Plain text story fallback
    if (rawText.trim().length > 30) {
      return {
        ok: true,
        data: {
          ...fallbackDemo,
          mnemonicStory: {
            ...fallbackDemo.mnemonicStory,
            narrative: rawText.trim(),
          },
        },
      };
    }
    return {
      ok: false,
      error: 'Could not parse LLM response. Paste valid JSON or click "Load Demo Revise Response".',
    };
  }
}

/**
 * Evaluates the user's own written recall story against the past 6 or 29 days' vocabulary pool.
 */
export function evaluateUserRecallStory(
  storyText: string,
  vocabPool: VocabItem[]
): {
  matchedWords: string[];
  missingWords: string[];
  coveragePercent: number;
  wordCount: number;
  estimatedBand: string;
  feedback: string;
} {
  const cleanStory = (storyText || '').trim();
  const wordsInStory = cleanStory ? cleanStory.split(/\s+/).length : 0;
  const lowerStory = cleanStory.toLowerCase();

  const matchedWords: string[] = [];
  const missingWords: string[] = [];

  vocabPool.forEach((v) => {
    const target = v.word.trim();
    const stem = target.toLowerCase().slice(0, Math.max(4, target.length - 2));
    if (
      lowerStory.includes(target.toLowerCase()) ||
      (stem.length >= 5 && lowerStory.includes(stem))
    ) {
      matchedWords.push(target);
    } else {
      missingWords.push(target);
    }
  });

  const denom = Math.max(1, Math.min(vocabPool.length, 10));
  const coveragePercent = Math.min(100, Math.round((matchedWords.length / denom) * 100));

  const estimatedBand =
    matchedWords.length >= 6 && wordsInStory >= 45
      ? 'IELTS Band 8.5 – 9.0 (C2 Recall Mastery)'
      : matchedWords.length >= 3 && wordsInStory >= 25
      ? 'IELTS Band 7.5 – 8.0 (Strong Active Recall)'
      : matchedWords.length >= 1
      ? 'IELTS Band 6.5 – 7.0 (Emerging Recall)'
      : 'Write 2–4 sentences using words from your recall pool';

  const feedback =
    matchedWords.length >= 5
      ? `Outstanding active recall! You wove ${matchedWords.length} archived vocabulary words (${matchedWords.join(', ')}) into a cohesive narrative.`
      : matchedWords.length >= 1
      ? `Good start — you recalled ${matchedWords.length} word(s) (${matchedWords.join(', ')}). Try weaving in ${missingWords.slice(0, 3).join(', ')} to strengthen retention.`
      : `Try incorporating target words from your past archive (such as ${missingWords.slice(0, 4).join(', ')}) into your story.`;

  return {
    matchedWords,
    missingWords,
    coveragePercent,
    wordCount: wordsInStory,
    estimatedBand,
    feedback,
  };
}

export const ONE_MONTH_TRASH_RETENTION_DAYS = 30;
export const ONE_MONTH_TRASH_RETENTION_MS =
  ONE_MONTH_TRASH_RETENTION_DAYS * 24 * 60 * 60 * 1000;

/**
 * Creates a 1-month (30-day) Trash record when a date-named JSON file is deleted from `/previously_generated_data/`.
 */
export function createTrashedHistoryFileItem(params: {
  dateKey: string;
  generatedDate?: string;
  generatedAt?: string;
  cefrLevel?: CefrLevel;
  lessonsForDate: DailyLesson[];
  reviseRecord?: ReviseSessionRecord | null;
  rawArchiveJson?: Record<string, any>;
  deletedAtIso?: string;
}): TrashedHistoryFileItem {
  const deletedAt = params.deletedAtIso || new Date().toISOString();
  const deletedMs = new Date(deletedAt).getTime() || Date.now();
  const expiresAt = new Date(deletedMs + ONE_MONTH_TRASH_RETENTION_MS).toISOString();
  const dayAgg = aggregateLessonsForDate(
    params.lessonsForDate,
    params.dateKey,
    params.cefrLevel
  );

  return {
    dateKey: params.dateKey,
    fileName: `${params.dateKey}.json`,
    generatedDate:
      params.generatedDate ||
      params.lessonsForDate[0]?.generatedDate ||
      params.reviseRecord?.generatedDate ||
      params.dateKey,
    generatedAt:
      params.generatedAt ||
      params.lessonsForDate[0]?.generatedAt ||
      params.reviseRecord?.generatedAt ||
      deletedAt,
    deletedAt,
    expiresAt,
    daysRemaining: ONE_MONTH_TRASH_RETENTION_DAYS,
    cefrLevel:
      params.cefrLevel ||
      params.lessonsForDate[0]?.cefrLevel ||
      params.reviseRecord?.cefrLevel ||
      'B2',
    activeVocabCount: dayAgg.allVocab.length,
    activeGrammarCount: dayAgg.allGrammar.length,
    rawArchiveJson: params.rawArchiveJson,
    lessonsSnapshot: params.lessonsForDate,
    reviseRecordSnapshot: params.reviseRecord || null,
  };
}

/**
 * Retains deleted JSON files in Trash for 1 month (30 days), pruning any expired items
 * and computing exact `daysRemaining` for each active trash item.
 */
export function pruneAndFormatTrashedHistoryFiles(
  trashedItems: TrashedHistoryFileItem[] | undefined,
  nowMs: number = Date.now()
): TrashedHistoryFileItem[] {
  if (!Array.isArray(trashedItems) || trashedItems.length === 0) return [];

  const byDateKey = new Map<string, TrashedHistoryFileItem>();
  for (const item of trashedItems) {
    if (!item || !item.dateKey) continue;
    const deletedMs = new Date(item.deletedAt || nowMs).getTime() || nowMs;
    const expiresMs = item.expiresAt
      ? new Date(item.expiresAt).getTime()
      : deletedMs + ONE_MONTH_TRASH_RETENTION_MS;
    if (expiresMs <= nowMs) {
      continue; // Auto-purged after 1 month (30 days)
    }
    const daysRemaining = Math.max(
      1,
      Math.min(
        ONE_MONTH_TRASH_RETENTION_DAYS,
        Math.ceil((expiresMs - nowMs) / (24 * 60 * 60 * 1000))
      )
    );
    byDateKey.set(item.dateKey, {
      ...item,
      fileName: item.fileName || `${item.dateKey}.json`,
      expiresAt: new Date(expiresMs).toISOString(),
      daysRemaining,
    });
  }

  return Array.from(byDateKey.values()).sort((a, b) =>
    (b.deletedAt || '').localeCompare(a.deletedAt || '')
  );
}

/**
 * Pure-TypeScript zero-dependency ZIP archive generator (`STORE` uncompressed format with CRC-32).
 * Packs selected JSON files into a folder (`previously_generated_data/<YYYY-MM-DD>.json`) inside a standard `.zip` file
 * so the user can export selected or all JSON files as a folder to their computer.
 */
export function buildZipArchiveFromJsonFiles(
  files: { fileName: string; content: string }[],
  folderName = 'previously_generated_data'
): Uint8Array {
  const encoder = new TextEncoder();

  // Precompute standard IEEE 802.3 CRC-32 lookup table
  const crcTable = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    crcTable[n] = c >>> 0;
  }

  const computeCrc32 = (bytes: Uint8Array): number => {
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) {
      crc = crcTable[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
  };

  const localChunks: Uint8Array[] = [];
  const centralChunks: Uint8Array[] = [];
  let localOffset = 0;

  files.forEach((f) => {
    const cleanBase = f.fileName.replace(/^.*[\\/]/, '');
    const entryPath = folderName ? `${folderName}/${cleanBase}` : cleanBase;
    const nameBytes = encoder.encode(entryPath);
    const dataBytes = encoder.encode(f.content);
    const crc = computeCrc32(dataBytes);
    const size = dataBytes.length;

    // Local file header (30 bytes + fileName + data)
    const localHeader = new Uint8Array(30 + nameBytes.length + size);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true); // Local file header signature
    lv.setUint16(4, 20, true); // Version needed to extract
    lv.setUint16(6, 0, true); // Flags
    lv.setUint16(8, 0, true); // Compression method (0 = STORE)
    lv.setUint16(10, 0, true); // Mod time
    lv.setUint16(12, 0, true); // Mod date
    lv.setUint32(14, crc, true); // CRC-32
    lv.setUint32(18, size, true); // Compressed size
    lv.setUint32(22, size, true); // Uncompressed size
    lv.setUint16(26, nameBytes.length, true); // File name length
    lv.setUint16(28, 0, true); // Extra field length
    localHeader.set(nameBytes, 30);
    localHeader.set(dataBytes, 30 + nameBytes.length);
    localChunks.push(localHeader);

    // Central directory file header (46 bytes + fileName)
    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true); // Central directory signature
    cv.setUint16(4, 20, true); // Version made by
    cv.setUint16(6, 20, true); // Version needed
    cv.setUint16(8, 0, true); // Flags
    cv.setUint16(10, 0, true); // Compression (0 = STORE)
    cv.setUint16(12, 0, true); // Mod time
    cv.setUint16(14, 0, true); // Mod date
    cv.setUint32(16, crc, true); // CRC-32
    cv.setUint32(20, size, true); // Compressed size
    cv.setUint32(24, size, true); // Uncompressed size
    cv.setUint16(28, nameBytes.length, true); // File name length
    cv.setUint16(30, 0, true); // Extra field length
    cv.setUint16(32, 0, true); // File comment length
    cv.setUint16(34, 0, true); // Disk number start
    cv.setUint16(36, 0, true); // Internal file attributes
    cv.setUint32(38, 0, true); // External file attributes
    cv.setUint32(42, localOffset, true); // Relative offset of local header
    centralHeader.set(nameBytes, 46);
    centralChunks.push(centralHeader);

    localOffset += localHeader.length;
  });

  const centralDirSize = centralChunks.reduce((acc, c) => acc + c.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true); // End of central directory signature
  ev.setUint16(4, 0, true); // Disk number
  ev.setUint16(6, 0, true); // Disk with central dir
  ev.setUint16(8, files.length, true); // Entries on this disk
  ev.setUint16(10, files.length, true); // Total entries
  ev.setUint32(12, centralDirSize, true); // Size of central directory
  ev.setUint32(16, localOffset, true); // Offset of start of central directory
  ev.setUint16(20, 0, true); // Comment length

  const totalLength = localOffset + centralDirSize + eocd.length;
  const output = new Uint8Array(totalLength);
  let pos = 0;
  for (const chunk of localChunks) {
    output.set(chunk, pos);
    pos += chunk.length;
  }
  for (const chunk of centralChunks) {
    output.set(chunk, pos);
    pos += chunk.length;
  }
  output.set(eocd, pos);
  return output;
}




