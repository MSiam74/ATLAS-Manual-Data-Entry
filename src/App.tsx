import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  LayoutDashboard,
  Calendar as CalendarIcon,
  GraduationCap,
  Newspaper,
  FlaskConical,
  BookOpen,
  SlidersHorizontal,
  Bookmark,
  BarChart3,
  Settings,
  Sun,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Award,
  Bell,
  RefreshCw,
  Plus,
  RotateCcw,
} from 'lucide-react';
import {
  DEFAULT_USER_PROFILE,
  HISTORICAL_LESSONS,
  INITIAL_NEWS_ARTICLES,
  INITIAL_ONE_LINE_BRIEFS,
  INITIAL_CURRENT_WEEK_PAPERS,
  INITIAL_PREVIOUS_PAPERS,
  INITIAL_DAILY_BOOK,
  INITIAL_SAVED_ITEMS,
  INITIAL_POINTS_LEDGER,
  INITIAL_DAILY_FACTS,
  getSeedLessonForLevel,
  generateDynamicSeedEcosystem,
} from './lib/seedData';
import {
  getNext4AmRefreshInfo,
  getStudyCycleDateKey,
  getCurrentWeekKey,
  awardTaskPoints,
  aggregateLessonsForDate,
  applyCurrentVocabToNewsArticles,
  isDateLockedForAcademyByRevise,
  normalizeImportedDateArchive,
  mergeImportedLessonsWithStrategy,
  createTrashedHistoryFileItem,
  pruneAndFormatTrashedHistoryFiles,
  type CefrLevel,
  type DailyLesson,
  type NewsArticle,
  type OneLineBrief,
  type ResearchPaperItem,
  type BookWisdomItem,
  type SavedItem,
  type UserProfile,
  type PointEvent,
  type PointTaskType,
  type DomainInterests,
  type SectionReminder,
  type DailyFact,
  type ParsedManualLlmPayload,
  type ImportConflictStrategy,
  type ReviseSessionRecord,
} from './lib/atlasEngine';
import { DashboardView } from './components/DashboardView';
import { CalendarView, type DateHistoryFileSummary } from './components/CalendarView';
import { ReviseView } from './components/ReviseView';
import { EnglishAcademyView } from './components/EnglishAcademyView';
import { NewsView } from './components/NewsView';
import { ResearchView } from './components/ResearchView';
import { BooksAndWisdomView } from './components/BooksAndWisdomView';
import { InterestsView } from './components/InterestsView';
import {
  SavedView,
  AnalyticsView,
  SettingsView,
  type StorageStatsInfo,
} from './components/SavedAndAnalyticsView';
import { PlacementTestModal } from './components/PlacementTestModal';
import { ManualLlmStudioModal } from './components/ManualLlmStudioModal';

const LOCAL_STORAGE_KEY = 'atlas_local_state_v1';

export type NavSection =
  | 'dashboard'
  | 'academy'
  | 'calendar'
  | 'revise'
  | 'news'
  | 'research'
  | 'books'
  | 'interests'
  | 'saved'
  | 'analytics'
  | 'settings';

const SIDEBAR_ITEMS: {
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'academy', label: 'English Academy', icon: GraduationCap },
  { id: 'calendar', label: 'Calendar', icon: CalendarIcon },
  { id: 'revise', label: 'Revise', icon: RotateCcw },
  { id: 'news', label: 'News', icon: Newspaper },
  { id: 'research', label: 'Research', icon: FlaskConical },
  { id: 'books', label: 'Books', icon: BookOpen },
  { id: 'interests', label: 'Interests', icon: SlidersHorizontal },
  { id: 'saved', label: 'Saved', icon: Bookmark },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

interface LocalPersistedState {
  activeCycleDateKey?: string;
  profile: UserProfile;
  lessons: DailyLesson[];
  newsArticles: NewsArticle[];
  earlierNewsArticles?: NewsArticle[];
  oneLineBriefs: OneLineBrief[];
  currentWeekPapers: ResearchPaperItem[];
  previousResearchPapers: ResearchPaperItem[];
  dailyBook: BookWisdomItem;
  extraActiveBooks?: BookWisdomItem[];
  previousBooks?: BookWisdomItem[];
  dailyFacts: DailyFact[];
  earlierDailyFacts?: DailyFact[];
  savedItems: SavedItem[];
  pointsLedger: PointEvent[];
}

function loadInitialLocalStorageState(): LocalPersistedState {
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<LocalPersistedState>;
        if (parsed && parsed.profile) {
          const parsedRefreshHour = parsed.profile.dailyRefreshHour ?? 4;
          return {
            activeCycleDateKey:
              parsed.activeCycleDateKey ||
              parsed.lessons?.[0]?.dateKey ||
              getStudyCycleDateKey(new Date(), parsedRefreshHour),
            profile: {
              ...DEFAULT_USER_PROFILE,
              ...parsed.profile,
              reminders:
                Array.isArray(parsed.profile.reminders) &&
                parsed.profile.reminders.length > 0
                  ? parsed.profile.reminders
                  : DEFAULT_USER_PROFILE.reminders,
            },
            lessons: Array.isArray(parsed.lessons) ? parsed.lessons : [],
            newsArticles:
              Array.isArray(parsed.newsArticles) && parsed.newsArticles.length > 0
                ? parsed.newsArticles
                : INITIAL_NEWS_ARTICLES,
            earlierNewsArticles: Array.isArray(parsed.earlierNewsArticles)
              ? parsed.earlierNewsArticles
              : [],
            oneLineBriefs:
              Array.isArray(parsed.oneLineBriefs) && parsed.oneLineBriefs.length > 0
                ? parsed.oneLineBriefs
                : INITIAL_ONE_LINE_BRIEFS,
            currentWeekPapers:
              Array.isArray(parsed.currentWeekPapers) &&
              parsed.currentWeekPapers.length > 0
                ? parsed.currentWeekPapers
                : INITIAL_CURRENT_WEEK_PAPERS,
            previousResearchPapers: Array.isArray(parsed.previousResearchPapers)
              ? parsed.previousResearchPapers
              : [],
            dailyBook: parsed.dailyBook || INITIAL_DAILY_BOOK,
            extraActiveBooks: Array.isArray(parsed.extraActiveBooks)
              ? parsed.extraActiveBooks
              : [],
            previousBooks: Array.isArray(parsed.previousBooks) ? parsed.previousBooks : [],
            dailyFacts:
              Array.isArray(parsed.dailyFacts) && parsed.dailyFacts.length > 0
                ? parsed.dailyFacts
                : INITIAL_DAILY_FACTS,
            earlierDailyFacts: Array.isArray(parsed.earlierDailyFacts)
              ? parsed.earlierDailyFacts
              : [],
            savedItems: Array.isArray(parsed.savedItems) ? parsed.savedItems : [],
            pointsLedger: Array.isArray(parsed.pointsLedger) ? parsed.pointsLedger : [],
          };
        }
      }
    } catch {
      // Fall back to fresh zero-state defaults
    }
  }
  return {
    activeCycleDateKey: getStudyCycleDateKey(new Date(), DEFAULT_USER_PROFILE.dailyRefreshHour ?? 4),
    profile: DEFAULT_USER_PROFILE,
    lessons: HISTORICAL_LESSONS,
    newsArticles: INITIAL_NEWS_ARTICLES,
    earlierNewsArticles: [],
    oneLineBriefs: INITIAL_ONE_LINE_BRIEFS,
    currentWeekPapers: INITIAL_CURRENT_WEEK_PAPERS,
    previousResearchPapers: INITIAL_PREVIOUS_PAPERS,
    dailyBook: INITIAL_DAILY_BOOK,
    extraActiveBooks: [],
    previousBooks: [],
    dailyFacts: INITIAL_DAILY_FACTS,
    earlierDailyFacts: [],
    savedItems: INITIAL_SAVED_ITEMS,
    pointsLedger: INITIAL_POINTS_LEDGER,
  };
}

export default function App() {
  const initialLocal = useMemo(() => loadInitialLocalStorageState(), []);

  const [activeNav, setActiveNav] = useState<NavSection>('dashboard');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);
  const [desktopSidebarCollapsed, setDesktopSidebarCollapsed] = useState<boolean>(false);
  const [placementTestOpen, setPlacementTestOpen] = useState<boolean>(false);
  const [manualLlmOpen, setManualLlmOpen] = useState<boolean>(false);
  const [manualLlmInitialMode, setManualLlmInitialMode] = useState<'sync' | 'more'>('sync');

  // Persisted Application State (starts at zero on first run, progressively saved in localStorage)
  const [profile, setProfile] = useState<UserProfile>(initialLocal.profile);
  const [pendingCefrLevel, setPendingCefrLevel] = useState<CefrLevel>(
    initialLocal.profile.cefrLevel
  );
  const [lessons, setLessons] = useState<DailyLesson[]>(initialLocal.lessons);
  const [newsArticles, setNewsArticles] = useState<NewsArticle[]>(initialLocal.newsArticles);
  const [earlierNewsArticles, setEarlierNewsArticles] = useState<NewsArticle[]>(
    initialLocal.earlierNewsArticles || []
  );
  const [oneLineBriefs, setOneLineBriefs] = useState<OneLineBrief[]>(initialLocal.oneLineBriefs);
  const [currentWeekPapers, setCurrentWeekPapers] = useState<ResearchPaperItem[]>(
    initialLocal.currentWeekPapers
  );
  const [previousResearchPapers, setPreviousResearchPapers] = useState<ResearchPaperItem[]>(
    initialLocal.previousResearchPapers
  );
  const [dailyBook, setDailyBook] = useState<BookWisdomItem>(initialLocal.dailyBook);
  const [extraActiveBooks, setExtraActiveBooks] = useState<BookWisdomItem[]>(
    initialLocal.extraActiveBooks || []
  );
  const [previousBooks, setPreviousBooks] = useState<BookWisdomItem[]>(
    initialLocal.previousBooks || []
  );
  const [dailyFacts, setDailyFacts] = useState<DailyFact[]>(initialLocal.dailyFacts);
  const [earlierDailyFacts, setEarlierDailyFacts] = useState<DailyFact[]>(
    initialLocal.earlierDailyFacts || []
  );
  const [savedItems, setSavedItems] = useState<SavedItem[]>(initialLocal.savedItems);
  const [pointsLedger, setPointsLedger] = useState<PointEvent[]>(initialLocal.pointsLedger);
  const [storageStats, setStorageStats] = useState<StorageStatsInfo | null>(null);
  const [historyFiles, setHistoryFiles] = useState<DateHistoryFileSummary[]>([]);

  // Async flags & notification banner
  const [isGeneratingDailyCycle, setIsGeneratingDailyCycle] = useState<boolean>(false);
  const [isSyncingNews, setIsSyncingNews] = useState<boolean>(false);
  const [isRotatingResearch, setIsRotatingResearch] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [activeReminderBanner, setActiveReminderBanner] = useState<{
    section: NavSection;
    title: string;
    message: string;
  } | null>(null);

  const hasLocalDataOnMount = useRef<boolean>(
    typeof window !== 'undefined' && Boolean(window.localStorage.getItem(LOCAL_STORAGE_KEY))
  );

  const [nowTick, setNowTick] = useState<Date>(() => new Date());
  const refreshHour = profile.dailyRefreshHour ?? 4;
  const todayCycleKey = getStudyCycleDateKey(nowTick, refreshHour);
  const todayWeekKey = getCurrentWeekKey(nowTick, refreshHour);
  const refreshInfo = getNext4AmRefreshInfo(nowTick, refreshHour);
  const [activeCycleDateKey, setActiveCycleDateKey] = useState<string>(
    initialLocal.activeCycleDateKey || todayCycleKey
  );

  // Live clock ticker to detect 4:00 AM (or user-configured refreshHour) daily boundary rollover automatically
  useEffect(() => {
    const clockInterval = setInterval(() => {
      setNowTick(new Date());
    }, 10000);
    return () => clearInterval(clockInterval);
  }, []);

  useEffect(() => {
    setPendingCefrLevel(profile.cefrLevel);
  }, [profile.cefrLevel]);

  // Sync theme with <html class="dark">
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  // Progressively save state into window.localStorage whenever user behaviour updates state
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const payload: LocalPersistedState = {
        activeCycleDateKey,
        profile,
        lessons,
        newsArticles,
        earlierNewsArticles,
        oneLineBriefs,
        currentWeekPapers,
        previousResearchPapers,
        dailyBook,
        extraActiveBooks,
        previousBooks,
        dailyFacts,
        earlierDailyFacts,
        savedItems,
        pointsLedger,
      };
      const serialized = JSON.stringify(payload);
      window.localStorage.setItem(LOCAL_STORAGE_KEY, serialized);
      setStorageStats({
        sizeKb: Number((serialized.length / 1024).toFixed(1)),
        permanentLessonsCount: lessons.length,
        savedItemsCount: savedItems.length,
        currentWeekPapersCount: currentWeekPapers.length,
        previousResearchCount: previousResearchPapers.length,
        ephemeralNewsCount: newsArticles.length,
        activeCycleDateKey: todayCycleKey,
      });

      const timer = setTimeout(async () => {
        try {
          const res = await fetch('/api/state/sync', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: serialized,
          });
          if (res.ok) {
            const data = await res.json();
            if (Array.isArray(data.historyFiles)) {
              setHistoryFiles(data.historyFiles);
            }
          }
        } catch {
          // Persisted in localStorage
        }
      }, 150);
      return () => clearTimeout(timer);
    } catch {
      // Ignore quota errors
    }
  }, [
    activeCycleDateKey,
    profile,
    lessons,
    newsArticles,
    earlierNewsArticles,
    oneLineBriefs,
    currentWeekPapers,
    previousResearchPapers,
    dailyBook,
    extraActiveBooks,
    previousBooks,
    dailyFacts,
    earlierDailyFacts,
    savedItems,
    pointsLedger,
    todayCycleKey,
  ]);

  // Hydrate initial state and load /previously_generated_data/<date>.json history files
  useEffect(() => {
    async function fetchInitialState() {
      try {
        const res = await fetch('/api/state');
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data.historyFiles)) {
          setHistoryFiles(data.historyFiles);
        }
        if (hasLocalDataOnMount.current) return;
        if (data.profile) setProfile(data.profile);
        if (Array.isArray(data.lessons)) setLessons(data.lessons);
        if (Array.isArray(data.newsArticles) && data.newsArticles.length > 0)
          setNewsArticles(data.newsArticles);
        if (Array.isArray(data.earlierNewsArticles))
          setEarlierNewsArticles(data.earlierNewsArticles);
        if (Array.isArray(data.oneLineBriefs) && data.oneLineBriefs.length > 0)
          setOneLineBriefs(data.oneLineBriefs);
        if (Array.isArray(data.currentWeekPapers) && data.currentWeekPapers.length > 0)
          setCurrentWeekPapers(data.currentWeekPapers);
        if (Array.isArray(data.previousResearchPapers))
          setPreviousResearchPapers(data.previousResearchPapers);
        if (data.dailyBook) setDailyBook(data.dailyBook);
        if (Array.isArray(data.extraActiveBooks))
          setExtraActiveBooks(data.extraActiveBooks);
        if (Array.isArray(data.previousBooks)) setPreviousBooks(data.previousBooks);
        if (Array.isArray(data.dailyFacts) && data.dailyFacts.length > 0)
          setDailyFacts(data.dailyFacts);
        if (Array.isArray(data.earlierDailyFacts))
          setEarlierDailyFacts(data.earlierDailyFacts);
        if (Array.isArray(data.savedItems)) setSavedItems(data.savedItems);
        if (Array.isArray(data.pointsLedger)) setPointsLedger(data.pointsLedger);
      } catch {
        // Fallback to zero-state initial seed
      }
    }
    fetchInitialState();
  }, []);

  // Scheduled Section Reminder Notification Checker
  useEffect(() => {
    const checkReminders = () => {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const currentHm = `${hh}:${mm}`;
      const dateStr = getStudyCycleDateKey(now, refreshHour);

      const reminders = profile.reminders || [];
      reminders.forEach((rem) => {
        if (rem.enabled && rem.time === currentHm && rem.lastTriggeredDate !== dateStr) {
          triggerReminderAlert(rem, dateStr);
        }
      });
    };

    const timer = setInterval(checkReminders, 25000);
    return () => clearInterval(timer);
  }, [profile.reminders, refreshHour]);

  const triggerReminderAlert = (rem: SectionReminder, markDateKey?: string) => {
    const navTarget: NavSection =
      rem.id === 'academy'
        ? 'academy'
        : rem.id === 'news'
        ? 'news'
        : rem.id === 'books'
        ? 'books'
        : 'research';

    setActiveReminderBanner({
      section: navTarget,
      title: `${rem.sectionLabel} Reminder (${rem.time})`,
      message: rem.message,
    });

    if (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      window.Notification.permission === 'granted'
    ) {
      try {
        new window.Notification(`ATLAS · ${rem.sectionLabel}`, {
          body: rem.message,
        });
      } catch {
        // Handled by in-app notification banner
      }
    }

    if (markDateKey) {
      const updated = (profile.reminders || []).map((r) =>
        r.id === rem.id ? { ...r, lastTriggeredDate: markDateKey } : r
      );
      setProfile((prev) => ({ ...prev, reminders: updated }));
    }
  };

  const showToast = (msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => {
      setStatusMessage((prev) => (prev === msg ? null : prev));
    }, 4500);
  };

  const openManualLlmStudio = (mode: 'sync' | 'more' = 'sync', levelOverride?: CefrLevel) => {
    const lockInfo = isDateLockedForAcademyByRevise(
      todayCycleKey,
      profile.reviseDays,
      lessons,
      profile.cefrLevel
    );
    if (lockInfo.isLocked) {
      showToast(
        `Today (${todayCycleKey}) is a Revise Day — take your ${
          lockInfo.reviseRecord?.mode === 'monthly' ? '30-Day Exam' : '6-Day Revise'
        } before generating new English Academy data.`
      );
      setActiveNav('revise');
      return;
    }
    if (levelOverride) {
      setPendingCefrLevel(levelOverride);
    }
    setManualLlmInitialMode(mode);
    setManualLlmOpen(true);
  };

  // Current active daily lesson for selected CEFR level
  // Defaults to the latest JSON file from previously generated data when today's lesson has not been generated yet
  const currentLesson: DailyLesson = useMemo(() => {
    const exactMatch = lessons.find(
      (l) => l.dateKey === todayCycleKey && l.cefrLevel === profile.cefrLevel
    );
    if (exactMatch) return exactMatch;
    const anyTodayMatch = lessons.find((l) => l.dateKey === todayCycleKey);
    if (anyTodayMatch) return anyTodayMatch;

    if (lessons.length > 0) {
      const sortedByDateDesc = [...lessons].sort((a, b) =>
        b.dateKey.localeCompare(a.dateKey)
      );
      const latestDateKey = sortedByDateDesc[0].dateKey;
      const latestMatchingLevel = sortedByDateDesc.find(
        (l) => l.dateKey === latestDateKey && l.cefrLevel === profile.cefrLevel
      );
      return latestMatchingLevel || sortedByDateDesc[0];
    }

    const previousWords = lessons
      .map((l) => l.vocab?.[0]?.word)
      .filter((w): w is string => Boolean(w));
    return getSeedLessonForLevel(
      profile.cefrLevel,
      todayCycleKey,
      lessons.length,
      previousWords
    );
  }, [lessons, profile.cefrLevel, todayCycleKey]);

  const alreadyGeneratedTodayForCurrentLevel = Boolean(
    profile.generatedCycles?.[`${todayCycleKey}_${profile.cefrLevel}`]
  ) || lessons.some(
    (l) =>
      l.dateKey === todayCycleKey &&
      (l.source === 'ai' || l.batchMode === 'sync' || l.batchMode === 'more')
  );

  const savedTitles = useMemo(
    () => new Set(savedItems.map((s) => s.title)),
    [savedItems]
  );

  const handleUpdateProfile = async (updates: Partial<UserProfile>) => {
    const next = { ...profile, ...updates };
    setProfile(next);
    try {
      await fetch('/api/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
    } catch {
      // Saved in localStorage automatically
    }
  };

  const handleSaveDomainInterests = async (domainInterests: DomainInterests) => {
    await handleUpdateProfile({
      domainInterests,
      interests: domainInterests.news,
    });
    showToast('Saved custom interests to local storage.');
  };

  const handleApplyInterestsAndSync = async (domainInterests: DomainInterests) => {
    await handleUpdateProfile({
      domainInterests,
      interests: domainInterests.news,
    });
    openManualLlmStudio('sync', profile.cefrLevel);
    showToast('Saved custom interests — copy your updated custom prompt in the Manual LLM Studio.');
  };

  const handleTopBarLevelSelect = (val: string) => {
    if (val === 'TAKE_PLACEMENT_TEST') {
      setPlacementTestOpen(true);
      return;
    }
    const newLevel = val as CefrLevel;
    setPendingCefrLevel(newLevel);
  };

  // Active Academy aggregation for today (used to pass active 5 or 10 vocab/grammar to News)
  const todayAcademyAgg = useMemo(() => {
    const hasCurrentInList = lessons.some(
      (l) => l.dateKey === currentLesson.dateKey && l.cefrLevel === currentLesson.cefrLevel
    );
    const pool = hasCurrentInList ? lessons : [currentLesson, ...lessons];
    return aggregateLessonsForDate(pool, currentLesson.dateKey, profile.cefrLevel);
  }, [lessons, currentLesson, profile.cefrLevel]);

  // Master Daily Generation & Apply Sync ("Teach Me" / "Sync" / "More (+5 Vocab)" / Automatic 4:00 AM Rollover)
  // - When batchMode === 'sync': refreshes 5 new vocab, 5 grammar, 10 exercises replacing the old active ones,
  //   saves the 5 active items in the Calendar, and places earlier generated data into the collapsed "Earlier Generated Data" drawer.
  // - When batchMode === 'more': generates 5 MORE vocab, 5 grammar, 10 exercises and ADDS them to the active batch
  //   so English Academy and Calendar now save 10 total active vocab (or 15, etc.).
  const handleTeachMeDailyCycle = async (
    forceRegenerate = true,
    targetLevelOverride?: CefrLevel,
    domainInterestsOverride?: DomainInterests,
    stayOnCurrentTab = false,
    batchMode: 'sync' | 'more' = 'sync'
  ) => {
    const targetLevel: CefrLevel = targetLevelOverride || pendingCefrLevel || profile.cefrLevel;
    const activeInterests: DomainInterests =
      domainInterestsOverride ||
      profile.domainInterests ||
      DEFAULT_USER_PROFILE.domainInterests;

    if (targetLevel !== profile.cefrLevel) {
      await handleUpdateProfile({ cefrLevel: targetLevel });
    }
    if (!stayOnCurrentTab) {
      setActiveNav('academy');
    }
    setIsGeneratingDailyCycle(true);

    const displayedWord = currentLesson.vocab?.[0]?.word;
    const avoidLeadWords = Array.from(
      new Set(
        [
          displayedWord,
          ...currentLesson.vocab.map((v) => v.word),
          ...lessons.slice(0, 4).flatMap((l) => l.vocab.map((v) => v.word)),
        ].filter((w): w is string => Boolean(w))
      )
    );

    const shouldForce = forceRegenerate || Boolean(profile.allowManualRefresh);
    try {
      const res = await fetch('/api/daily-cycle/teach-me', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cefrLevel: targetLevel,
          forceRegenerate: shouldForce,
          batchMode,
          currentDisplayedWord: displayedWord,
          avoidLeadWords,
          domainInterests: activeInterests,
          dateKey: todayCycleKey,
          dailyRefreshHour: refreshHour,
        }),
      });
      const data = await res.json();
      if (data.lesson) {
        const incomingLesson: DailyLesson = {
          ...data.lesson,
          batchMode,
        };
        setLessons((prev) => {
          const hasSeededToday = prev.some(
            (l) => l.dateKey === todayCycleKey && l.cefrLevel === targetLevel
          );
          const baseList = hasSeededToday ? prev : [currentLesson, ...prev];
          const filtered = baseList.filter((l) => l.id !== incomingLesson.id);
          return [incomingLesson, ...filtered];
        });
      } else if (Array.isArray(data.lessons) && data.lessons.length > 0) {
        setLessons(data.lessons);
      }
      if (Array.isArray(data.newsArticles) && data.newsArticles.length > 0) {
        if (batchMode === 'more') {
          setNewsArticles((prev) => [...prev, ...data.newsArticles].slice(0, 15));
        } else {
          setEarlierNewsArticles((prevEarlier) =>
            [...newsArticles, ...prevEarlier].slice(0, 15)
          );
          setNewsArticles(data.newsArticles);
        }
      }
      if (Array.isArray(data.oneLineBriefs) && data.oneLineBriefs.length > 0) {
        setOneLineBriefs(data.oneLineBriefs);
      }
      if (data.dailyBook) {
        if (batchMode === 'more') {
          setExtraActiveBooks((prev) => [...prev, data.dailyBook]);
        } else {
          setPreviousBooks((prev) =>
            [
              dailyBook,
              ...extraActiveBooks,
              ...prev.filter((b) => b.bookTitle !== dailyBook.bookTitle),
            ].slice(0, 10)
          );
          setExtraActiveBooks([]);
          setDailyBook(data.dailyBook);
        }
      }
      if (Array.isArray(data.dailyFacts) && data.dailyFacts.length > 0) {
        if (batchMode === 'more') {
          setDailyFacts((prev) => [...prev, ...data.dailyFacts].slice(0, 15));
        } else {
          setEarlierDailyFacts((prev) => [...dailyFacts, ...prev].slice(0, 15));
          setDailyFacts(data.dailyFacts);
        }
      }
      if (Array.isArray(data.currentWeekPapers) && data.currentWeekPapers.length > 0) {
        setCurrentWeekPapers(data.currentWeekPapers);
      }
      if (Array.isArray(data.previousResearchPapers)) {
        setPreviousResearchPapers(data.previousResearchPapers);
      }
      setActiveCycleDateKey(todayCycleKey);
      setProfile((prev) => ({
        ...prev,
        cefrLevel: targetLevel,
        domainInterests: activeInterests,
        interests: activeInterests.news,
        streakDays: Math.max(1, prev.streakDays),
        generatedCycles: {
          ...(prev.generatedCycles || {}),
          [`${todayCycleKey}_${targetLevel}`]: new Date().toISOString(),
        },
      }));
      showToast(
        batchMode === 'more'
          ? `Added +5 More ${targetLevel} Vocab, 5 Grammar & 10 Exercises (saved to Calendar).`
          : data.notice ||
              `Synced new 5 ${targetLevel} Vocab (earlier data saved in collapsed drawer).`
      );
    } catch {
      const fallbackBundle = generateDynamicSeedEcosystem(
        targetLevel,
        todayCycleKey,
        todayWeekKey,
        lessons.length + 1,
        avoidLeadWords,
        activeInterests,
        batchMode
      );
      setLessons((prev) => {
        const hasSeededToday = prev.some(
          (l) => l.dateKey === todayCycleKey && l.cefrLevel === targetLevel
        );
        const baseList = hasSeededToday ? prev : [currentLesson, ...prev];
        return [{ ...fallbackBundle.lesson, batchMode }, ...baseList];
      });
      if (batchMode === 'more') {
        setNewsArticles((prev) => [...prev, ...fallbackBundle.newsArticles].slice(0, 15));
        setExtraActiveBooks((prev) => [...prev, fallbackBundle.dailyBook]);
        setDailyFacts((prev) => [...prev, ...fallbackBundle.dailyFacts].slice(0, 15));
      } else {
        setEarlierNewsArticles((prev) => [...newsArticles, ...prev].slice(0, 15));
        setNewsArticles(fallbackBundle.newsArticles);
        setPreviousBooks((prev) =>
          [
            dailyBook,
            ...extraActiveBooks,
            ...prev.filter((b) => b.bookTitle !== dailyBook.bookTitle),
          ].slice(0, 10)
        );
        setExtraActiveBooks([]);
        setDailyBook(fallbackBundle.dailyBook);
        setEarlierDailyFacts((prev) => [...dailyFacts, ...prev].slice(0, 15));
        setDailyFacts(fallbackBundle.dailyFacts);
      }
      setOneLineBriefs(fallbackBundle.oneLineBriefs);
      setCurrentWeekPapers(fallbackBundle.researchPapers.slice(0, 2));
      setActiveCycleDateKey(todayCycleKey);
      setProfile((prev) => ({
        ...prev,
        cefrLevel: targetLevel,
        domainInterests: activeInterests,
        interests: activeInterests.news,
        streakDays: Math.max(1, prev.streakDays),
        generatedCycles: {
          ...(prev.generatedCycles || {}),
          [`${todayCycleKey}_${targetLevel}`]: new Date().toISOString(),
        },
      }));
      showToast(
        batchMode === 'more'
          ? `Added +5 More ${targetLevel} Vocab, 5 Grammar & 10 Exercises locally.`
          : `Synced new 5 ${targetLevel} Vocab locally (earlier data moved to collapsed drawer).`
      );
    } finally {
      setIsGeneratingDailyCycle(false);
    }
  };

  // Manual LLM Response Auto-Spread Handler:
  // Takes a single parsed LLM response from the user and spreads it across Academy, Calendar, News, Books, Facts, and Research
  const handleSpreadManualPayload = async (
    payload: ParsedManualLlmPayload,
    batchMode: 'sync' | 'more',
    targetLevel: CefrLevel
  ) => {
    if (payload.lesson) {
      const incomingLesson: DailyLesson = {
        ...payload.lesson,
        dateKey: todayCycleKey,
        cefrLevel: targetLevel,
        batchMode,
      };
      setLessons((prev) => {
        const hasSeededToday = prev.some(
          (l) => l.dateKey === todayCycleKey && l.cefrLevel === targetLevel
        );
        const baseList =
          batchMode === 'more' && !hasSeededToday ? [currentLesson, ...prev] : prev;
        const filtered = baseList.filter((l) => l.id !== incomingLesson.id);
        return [incomingLesson, ...filtered];
      });
    }

    if (payload.newsArticles.length > 0) {
      if (batchMode === 'more') {
        setNewsArticles((prev) => [...prev, ...payload.newsArticles].slice(0, 15));
      } else {
        setEarlierNewsArticles((prevEarlier) =>
          [...newsArticles, ...prevEarlier].slice(0, 15)
        );
        setNewsArticles(payload.newsArticles);
      }
    }

    if (payload.oneLineBriefs.length > 0) {
      setOneLineBriefs(payload.oneLineBriefs);
    }

    if (payload.dailyBook) {
      if (batchMode === 'more') {
        setExtraActiveBooks((prev) => [...prev, payload.dailyBook!]);
      } else {
        setPreviousBooks((prev) =>
          [
            dailyBook,
            ...extraActiveBooks,
            ...prev.filter((b) => b.bookTitle !== dailyBook.bookTitle),
          ].slice(0, 10)
        );
        setExtraActiveBooks([]);
        setDailyBook(payload.dailyBook);
      }
    }

    if (payload.dailyFacts.length > 0) {
      if (batchMode === 'more') {
        setDailyFacts((prev) => [...prev, ...payload.dailyFacts].slice(0, 15));
      } else {
        setEarlierDailyFacts((prev) => [...dailyFacts, ...prev].slice(0, 15));
        setDailyFacts(payload.dailyFacts);
      }
    }

    if (payload.researchPapers.length > 0) {
      if (batchMode === 'more') {
        setCurrentWeekPapers((prev) => [...prev, ...payload.researchPapers]);
      } else {
        setPreviousResearchPapers((prev) =>
          [...currentWeekPapers, ...prev].slice(0, 25)
        );
        setCurrentWeekPapers(payload.researchPapers);
      }
    }

    setActiveCycleDateKey(todayCycleKey);
    setPendingCefrLevel(targetLevel);
    setProfile((prev) => ({
      ...prev,
      cefrLevel: targetLevel,
      streakDays: Math.max(1, prev.streakDays),
      generatedCycles: {
        ...(prev.generatedCycles || {}),
        [`${todayCycleKey}_${targetLevel}`]: new Date().toISOString(),
      },
    }));

    try {
      const res = await fetch('/api/daily-cycle/manual-import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          payload,
          batchMode,
          cefrLevel: targetLevel,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.historyFiles)) {
          setHistoryFiles(data.historyFiles);
        }
      }
    } catch {
      // Persisted in localStorage
    }

    const c = payload.summaryCounts;
    showToast(
      `Spread manual LLM response across ATLAS (${c.vocab} Vocab, ${c.grammar} Grammar, ${c.exercises} Exercises, ${c.news} News, ${c.hasBook ? '1 Book' : '0 Books'}, ${c.facts} Facts, ${c.research} Research).`
    );
  };

  // News Section: Sync Button — Imports current active Academy vocabulary (all 5 or 10 words) and applies them onto the news articles
  const handleSyncVocabToNews = async () => {
    setIsSyncingNews(true);
    const activeVocab = todayAcademyAgg.allVocab;
    const activeGrammar = todayAcademyAgg.allGrammar;
    const updatedArticles = applyCurrentVocabToNewsArticles(
      newsArticles,
      activeVocab,
      activeGrammar
    );
    setNewsArticles(updatedArticles);

    try {
      await fetch('/api/news/sync-vocab', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          vocab: activeVocab,
          grammar: activeGrammar,
        }),
      });
    } catch {
      // Saved locally
    } finally {
      setIsSyncingNews(false);
      showToast(
        `Synced & applied ${activeVocab.length} current Academy vocabulary words into News articles.`
      );
    }
  };

  // News Section: Search Button — Finds updated news on a topic and uses the current active Academy vocabulary
  const handleSearchUpdatedNews = async (query: string) => {
    setIsSyncingNews(true);
    const activeVocab = todayAcademyAgg.allVocab;
    const activeGrammar = todayAcademyAgg.allGrammar;
    const searchTopic =
      query.trim() || profile.domainInterests?.news?.[0] || 'Global Technology & Economy';

    try {
      const res = await fetch('/api/news/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: searchTopic,
          vocab: activeVocab,
          grammar: activeGrammar,
          cefrLevel: profile.cefrLevel,
          dateKey: todayCycleKey,
        }),
      });
      const data = await res.json();
      if (Array.isArray(data.newsArticles) && data.newsArticles.length > 0) {
        setEarlierNewsArticles((prev) => [...newsArticles, ...prev].slice(0, 15));
        setNewsArticles(data.newsArticles);
        showToast(
          `Found updated news for "${searchTopic}" with ${activeVocab.length} active vocab applied.`
        );
        return;
      }
    } catch {
      // Fall back to deterministic local synthesis with active vocab woven in
    } finally {
      setIsSyncingNews(false);
    }

    const baseBundle = generateDynamicSeedEcosystem(
      profile.cefrLevel,
      todayCycleKey,
      todayWeekKey,
      newsArticles.length + earlierNewsArticles.length + 1,
      [],
      {
        ...(profile.domainInterests || DEFAULT_USER_PROFILE.domainInterests),
        news: [searchTopic, `${searchTopic} · Market & Policy`, `${searchTopic} · Frontier`],
      },
      'sync'
    );
    const searchedWithVocab = applyCurrentVocabToNewsArticles(
      baseBundle.newsArticles,
      activeVocab,
      activeGrammar,
      searchTopic
    );
    setEarlierNewsArticles((prev) => [...newsArticles, ...prev].slice(0, 15));
    setNewsArticles(searchedWithVocab);
    showToast(
      `Found updated news for "${searchTopic}" using your ${activeVocab.length} active Academy vocab words.`
    );
  };

  // News Section: Bottom More Button — Generates 3 more vocab-integrated news articles and ADDS them (does not replace)
  const handleMoreNews = () => {
    const activeVocab = todayAcademyAgg.allVocab;
    const activeGrammar = todayAcademyAgg.allGrammar;
    const bundle = generateDynamicSeedEcosystem(
      profile.cefrLevel,
      todayCycleKey,
      todayWeekKey,
      newsArticles.length + earlierNewsArticles.length + 2,
      [],
      profile.domainInterests || DEFAULT_USER_PROFILE.domainInterests,
      'more'
    );
    const extraArticles = applyCurrentVocabToNewsArticles(
      bundle.newsArticles,
      activeVocab,
      activeGrammar
    ).map((a, idx) => ({
      ...a,
      id: `news-more-${Date.now()}-${idx}`,
      batchMode: 'more' as const,
    }));
    setNewsArticles((prev) => [...prev, ...extraArticles]);
    showToast(
      `Added +${extraArticles.length} more news articles with ${activeVocab.length} Academy vocab words applied.`
    );
  };

  // Books Section: Sync (replaces active book & moves old to collapsed Earlier Generated Data) vs More (adds +1 book)
  const handleSyncBook = () => {
    const bundle = generateDynamicSeedEcosystem(
      profile.cefrLevel,
      todayCycleKey,
      todayWeekKey,
      previousBooks.length + extraActiveBooks.length + 2,
      [],
      profile.domainInterests || DEFAULT_USER_PROFILE.domainInterests,
      'sync'
    );
    setPreviousBooks((prev) =>
      [
        dailyBook,
        ...extraActiveBooks,
        ...prev.filter((b) => b.bookTitle !== dailyBook.bookTitle),
      ].slice(0, 10)
    );
    setExtraActiveBooks([]);
    setDailyBook({
      ...bundle.dailyBook,
      id: `book-sync-${Date.now()}`,
      batchMode: 'sync',
    });
    showToast('Synced new daily book (earlier book moved to collapsed drawer).');
  };

  const handleMoreBook = () => {
    const bundle = generateDynamicSeedEcosystem(
      profile.cefrLevel,
      todayCycleKey,
      todayWeekKey,
      previousBooks.length + extraActiveBooks.length + 3,
      [],
      profile.domainInterests || DEFAULT_USER_PROFILE.domainInterests,
      'more'
    );
    const nextBook: BookWisdomItem = {
      ...bundle.dailyBook,
      id: `book-more-${Date.now()}`,
      batchMode: 'more',
    };
    setExtraActiveBooks((prev) => [...prev, nextBook]);
    showToast(`Added "${nextBook.bookTitle}" to active Books.`);
  };

  // Dashboard 3 Daily Facts: Sync (replaces 3 facts & moves old to collapsed drawer) vs More (adds +3 facts)
  const handleSyncFacts = () => {
    const bundle = generateDynamicSeedEcosystem(
      profile.cefrLevel,
      todayCycleKey,
      todayWeekKey,
      dailyFacts.length + earlierDailyFacts.length + 2,
      [],
      profile.domainInterests || DEFAULT_USER_PROFILE.domainInterests,
      'sync'
    );
    setEarlierDailyFacts((prev) => [...dailyFacts, ...prev].slice(0, 15));
    setDailyFacts(
      bundle.dailyFacts.map((f, i) => ({
        ...f,
        id: `fact-sync-${Date.now()}-${i}`,
        batchMode: 'sync',
      }))
    );
    showToast('Synced 3 new Daily Facts (earlier facts moved to collapsed drawer).');
  };

  const handleMoreFacts = () => {
    const bundle = generateDynamicSeedEcosystem(
      profile.cefrLevel,
      todayCycleKey,
      todayWeekKey,
      dailyFacts.length + earlierDailyFacts.length + 3,
      [],
      profile.domainInterests || DEFAULT_USER_PROFILE.domainInterests,
      'more'
    );
    const extraFacts = bundle.dailyFacts.map((f, i) => ({
      ...f,
      id: `fact-more-${Date.now()}-${i}`,
      batchMode: 'more' as const,
    }));
    setDailyFacts((prev) => [...prev, ...extraFacts]);
    showToast('Added +3 more Daily Facts.');
  };

  // Keep activeCycleDateKey synchronized with todayCycleKey without overwriting user's manual LLM data
  useEffect(() => {
    if (activeCycleDateKey !== todayCycleKey) {
      setActiveCycleDateKey(todayCycleKey);
    }
  }, [todayCycleKey, activeCycleDateKey]);

  // Award Task Completion Points
  const handleAwardPoints = async (
    taskType: PointTaskType,
    taskKey: string,
    label: string,
    bonusPoints = 0
  ) => {
    if (taskType === 'READ_VOCAB' || taskType === 'READ_GRAMMAR') {
      setLessons((prev) => {
        const exists = prev.some(
          (l) => l.dateKey === currentLesson.dateKey && l.cefrLevel === currentLesson.cefrLevel
        );
        return exists ? prev : [currentLesson, ...prev];
      });
    }
    const localAward = awardTaskPoints(pointsLedger, profile.xpPoints, {
      taskKey,
      taskType,
      label,
      dateKey: todayCycleKey,
      bonusPoints,
    });

    if (!localAward.alreadyAwarded) {
      setPointsLedger(localAward.updatedLedger);
      setProfile((prev) => ({
        ...prev,
        xpPoints: localAward.newXp,
        streakDays: Math.max(1, prev.streakDays),
      }));
      showToast(`+${localAward.pointsAwarded} pts · ${label}`);
    } else {
      showToast(`Points already claimed for "${label}" today.`);
    }

    try {
      await fetch('/api/points/award', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ taskKey, taskType, label, bonusPoints }),
      });
    } catch {
      // Already persisted in localStorage
    }
  };

  const handleSubmitExerciseScore = async (
    lessonId: string,
    scoreCorrect: number,
    scoreTotal: number,
    userAnswers: Record<number, number>,
    xpEarned: number
  ) => {
    setLessons((prev) => {
      const exists = prev.some((l) => l.id === lessonId);
      const baseList = exists ? prev : [currentLesson, ...prev];
      return baseList.map((l) =>
        l.id === lessonId
          ? {
              ...l,
              scoreCorrect,
              scoreTotal,
              userAnswers,
              completedAt: new Date().toISOString(),
            }
          : l
      );
    });

    // If autoSaveMistakesToVault is enabled in Settings, automatically bookmark missed exercise concepts
    if (profile.autoSaveMistakesToVault ?? true) {
      todayAcademyAgg.allExercises.forEach((ex, idx) => {
        if (userAnswers[idx] !== ex.correctIndex) {
          const title = `Review: ${ex.targetRef}`;
          if (!savedTitles.has(title)) {
            handleSaveItem({
              type: ex.category === 'GRAMMAR' ? 'GRAMMAR' : 'VOCAB',
              title,
              subtitle: `Missed Exercise Q${idx + 1} · ${currentLesson.cefrLevel}`,
              tag: 'Auto-Saved Mistake',
              content: `${ex.question} — Answer: ${ex.options[ex.correctIndex]}. ${ex.explanation}`,
            });
          }
        }
      });
    }

    await handleAwardPoints(
      'COMPLETE_EXERCISES',
      `${todayCycleKey}_${profile.cefrLevel}_COMPLETE_EXERCISES_${scoreTotal}`,
      `Completed ${scoreTotal} Exercises (${scoreCorrect}/${scoreTotal})`,
      scoreCorrect * 5
    );

    try {
      await fetch('/api/lesson/score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lessonId,
          scoreCorrect,
          scoreTotal,
          userAnswers,
          xpEarned,
        }),
      });
    } catch {
      // Saved in localStorage
    }
  };

  const handleMarkArticleRead = async (articleId: string, title: string) => {
    setNewsArticles((prev) =>
      prev.map((a) => (a.id === articleId ? { ...a, isRead: true } : a))
    );
    await handleAwardPoints(
      'READ_NEWS',
      `${todayCycleKey}_READ_NEWS_${articleId}`,
      `Read News: ${title.slice(0, 36)}...`
    );
  };

  const handleRotateWeeklyResearch = async (
    queryTopic: string,
    mode: 'sync' | 'more' = 'sync'
  ) => {
    setIsRotatingResearch(true);
    try {
      const res = await fetch('/api/research/rotate-week', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ queryTopic, batchMode: mode }),
      });
      const data = await res.json();
      if (Array.isArray(data.currentWeekPapers)) {
        setCurrentWeekPapers(data.currentWeekPapers);
      }
      if (Array.isArray(data.previousResearchPapers)) {
        setPreviousResearchPapers(data.previousResearchPapers);
      }
      showToast(
        mode === 'more'
          ? 'Added +2 more research papers to active list.'
          : 'Synced 2 new research papers (earlier papers moved to collapsed drawer).'
      );
    } catch {
      const fallbackPapers = generateDynamicSeedEcosystem(
        profile.cefrLevel,
        todayCycleKey,
        todayWeekKey,
        currentWeekPapers.length + previousResearchPapers.length + 1,
        [],
        profile.domainInterests || DEFAULT_USER_PROFILE.domainInterests,
        mode
      ).researchPapers.slice(0, 2);
      if (mode === 'more') {
        setCurrentWeekPapers((prev) => [...prev, ...fallbackPapers]);
        showToast('Added +2 more research papers locally.');
      } else {
        setPreviousResearchPapers((prev) =>
          [...currentWeekPapers, ...prev].slice(0, 25)
        );
        setCurrentWeekPapers(fallbackPapers);
        showToast('Synced 2 new research papers locally.');
      }
    } finally {
      setIsRotatingResearch(false);
    }
  };

  const handleTogglePaperRead = async (paperId: string) => {
    const target =
      currentWeekPapers.find((p) => p.id === paperId) ||
      previousResearchPapers.find((p) => p.id === paperId);
    const willBeRead = target ? !target.isRead : true;

    setCurrentWeekPapers((prev) =>
      prev.map((p) => (p.id === paperId ? { ...p, isRead: !p.isRead } : p))
    );
    setPreviousResearchPapers((prev) =>
      prev.map((p) => (p.id === paperId ? { ...p, isRead: !p.isRead } : p))
    );

    if (willBeRead && target) {
      await handleAwardPoints(
        'READ_RESEARCH',
        `READ_RESEARCH_${paperId}`,
        `Read Research: ${target.title.slice(0, 36)}...`
      );
    }
  };

  const handleSaveItem = async (item: Omit<SavedItem, 'id' | 'savedAt'>) => {
    const newItem: SavedItem = {
      ...item,
      id: `saved-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      savedAt: todayCycleKey,
    };
    if (!savedTitles.has(newItem.title)) {
      setSavedItems((prev) => [newItem, ...prev]);
      showToast(`Saved "${newItem.title}" to Saved tab.`);
      try {
        await fetch('/api/saved', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newItem),
        });
      } catch {
        // Persisted in localStorage
      }
    }
  };

  const handleDeleteSaved = async (id: string) => {
    setSavedItems((prev) => prev.filter((s) => s.id !== id));
    try {
      await fetch(`/api/saved/${id}`, { method: 'DELETE' });
    } catch {
      // Persisted in localStorage
    }
  };

  // Calendar Project Folder: Delete a date-named JSON file from /previously_generated_data/<dateKey>.json (moves to 1-Month Trash in Revise)
  const handleDeleteHistoryFile = async (dateKey: string) => {
    const deletedLessons = lessons.filter((l) => l.dateKey === dateKey);
    const existingFileSummary = historyFiles.find((f) => f.dateKey === dateKey);
    const trashedItem = createTrashedHistoryFileItem({
      dateKey,
      generatedDate: existingFileSummary?.generatedDate || dateKey,
      cefrLevel: (existingFileSummary?.cefrLevel as CefrLevel) || profile.cefrLevel,
      lessonsForDate: deletedLessons,
      reviseRecord: profile.reviseDays?.[dateKey] || null,
      rawArchiveJson: {
        dateKey,
        generatedDate: existingFileSummary?.generatedDate || dateKey,
        lessonsForDate: deletedLessons,
      },
    });

    setLessons((prev) => prev.filter((l) => l.dateKey !== dateKey));
    setHistoryFiles((prev) => prev.filter((f) => f.dateKey !== dateKey));
    setProfile((prev) => {
      const nextImported = (prev.importedDates || []).filter((d) => d !== dateKey);
      const nextHidden = (prev.hiddenImportedDates || []).filter((d) => d !== dateKey);
      const nextReviseDays = { ...(prev.reviseDays || {}) };
      delete nextReviseDays[dateKey];
      const nextGenerated = { ...(prev.generatedCycles || {}) };
      Object.keys(nextGenerated).forEach((k) => {
        if (k.startsWith(`${dateKey}_`)) {
          delete nextGenerated[k];
        }
      });
      const existingTrash = (prev.trashedHistoryFiles || []).filter(
        (t) => t.dateKey !== dateKey
      );
      const nextTrash = pruneAndFormatTrashedHistoryFiles([trashedItem, ...existingTrash]);
      return {
        ...prev,
        importedDates: nextImported,
        hiddenImportedDates: nextHidden,
        reviseDays: nextReviseDays,
        generatedCycles: nextGenerated,
        trashedHistoryFiles: nextTrash,
      };
    });

    try {
      const res = await fetch(`/api/history-files/${encodeURIComponent(dateKey)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        const data = await res.json();
        if (data.profile) {
          setProfile(data.profile);
        }
        if (Array.isArray(data.historyFiles)) {
          setHistoryFiles(data.historyFiles);
        }
      }
    } catch {
      // Updated in local state
    }
    showToast(`Moved ${dateKey}.json to Calendar Trash (kept for 1 month).`);
  };

  // Calendar Project Folder: Batch delete multiple selected JSON files to 1-Month Trash
  const handleBatchDeleteHistoryFiles = async (dateKeys: string[]) => {
    const uniqueDates = Array.from(new Set(dateKeys));
    if (uniqueDates.length === 0) return;

    const newTrashedItems = uniqueDates.map((dateKey) => {
      const deletedLessons = lessons.filter((l) => l.dateKey === dateKey);
      const existingFileSummary = historyFiles.find((f) => f.dateKey === dateKey);
      return createTrashedHistoryFileItem({
        dateKey,
        generatedDate: existingFileSummary?.generatedDate || dateKey,
        cefrLevel: (existingFileSummary?.cefrLevel as CefrLevel) || profile.cefrLevel,
        lessonsForDate: deletedLessons,
        reviseRecord: profile.reviseDays?.[dateKey] || null,
        rawArchiveJson: {
          dateKey,
          generatedDate: existingFileSummary?.generatedDate || dateKey,
          lessonsForDate: deletedLessons,
        },
      });
    });

    const dateSet = new Set(uniqueDates);
    setLessons((prev) => prev.filter((l) => !dateSet.has(l.dateKey)));
    setHistoryFiles((prev) => prev.filter((f) => !dateSet.has(f.dateKey)));
    setProfile((prev) => {
      const nextImported = (prev.importedDates || []).filter((d) => !dateSet.has(d));
      const nextHidden = (prev.hiddenImportedDates || []).filter((d) => !dateSet.has(d));
      const nextReviseDays = { ...(prev.reviseDays || {}) };
      uniqueDates.forEach((dk) => {
        delete nextReviseDays[dk];
      });
      const nextGenerated = { ...(prev.generatedCycles || {}) };
      Object.keys(nextGenerated).forEach((k) => {
        if (uniqueDates.some((dk) => k.startsWith(`${dk}_`))) {
          delete nextGenerated[k];
        }
      });
      const existingTrash = (prev.trashedHistoryFiles || []).filter(
        (t) => !dateSet.has(t.dateKey)
      );
      const nextTrash = pruneAndFormatTrashedHistoryFiles([...newTrashedItems, ...existingTrash]);
      return {
        ...prev,
        importedDates: nextImported,
        hiddenImportedDates: nextHidden,
        reviseDays: nextReviseDays,
        generatedCycles: nextGenerated,
        trashedHistoryFiles: nextTrash,
      };
    });

    try {
      const res = await fetch('/api/history-files/delete-batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dateKeys: uniqueDates }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.profile) setProfile(data.profile);
        if (Array.isArray(data.lessons)) setLessons(data.lessons);
        if (Array.isArray(data.historyFiles)) setHistoryFiles(data.historyFiles);
      }
    } catch {
      // Updated in local state
    }

    showToast(
      `Moved ${uniqueDates.length} JSON file${uniqueDates.length === 1 ? '' : 's'} to Calendar Trash (kept for 1 month).`
    );
  };

  // Revise 1-Month Trash: Restore a trashed JSON file back into /previously_generated_data/ and Calendar
  const handleRestoreTrashedFile = async (dateKey: string) => {
    try {
      const res = await fetch(
        `/api/history-files/trash/${encodeURIComponent(dateKey)}/restore`,
        { method: 'POST' }
      );
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.lessons)) setLessons(data.lessons);
        if (data.profile) setProfile(data.profile);
        if (Array.isArray(data.historyFiles)) setHistoryFiles(data.historyFiles);
        showToast(`Restored ${dateKey}.json from Trash to Calendar.`);
        return;
      }
    } catch {
      // Local fallback below
    }

    const foundTrash = (profile.trashedHistoryFiles || []).find(
      (t) => t.dateKey === dateKey
    );
    if (foundTrash) {
      if (
        Array.isArray(foundTrash.lessonsSnapshot) &&
        foundTrash.lessonsSnapshot.length > 0
      ) {
        setLessons((prev) => [
          ...foundTrash.lessonsSnapshot!,
          ...prev.filter((l) => l.dateKey !== dateKey),
        ]);
      } else if (foundTrash.rawArchiveJson) {
        const normalized = normalizeImportedDateArchive(
          foundTrash.rawArchiveJson,
          foundTrash.fileName,
          dateKey,
          profile.cefrLevel
        );
        if (normalized && normalized.lessonsForDate.length > 0) {
          setLessons((prev) => [
            ...normalized.lessonsForDate,
            ...prev.filter((l) => l.dateKey !== dateKey),
          ]);
        }
      }
    }
    setProfile((prev) => ({
      ...prev,
      trashedHistoryFiles: (prev.trashedHistoryFiles || []).filter(
        (t) => t.dateKey !== dateKey
      ),
    }));
    showToast(`Restored ${dateKey}.json from Trash.`);
  };

  // Calendar 1-Month Trash: Permanently delete a JSON file from Trash
  const handlePurgeTrashedFile = async (dateKey: string) => {
    setProfile((prev) => ({
      ...prev,
      trashedHistoryFiles: (prev.trashedHistoryFiles || []).filter(
        (t) => t.dateKey !== dateKey
      ),
    }));
    try {
      const res = await fetch(`/api/history-files/trash/${encodeURIComponent(dateKey)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        const data = await res.json();
        if (data.profile) setProfile(data.profile);
      }
    } catch {
      // Removed locally
    }
    showToast(`Permanently deleted ${dateKey}.json from Trash forever.`);
  };

  // Calendar 1-Month Trash: Batch permanently delete single, multiple, or ALL trashed files forever
  const handleBatchPurgeTrashedFiles = async (dateKeys: string[], purgeAll = false) => {
    const uniqueDates = Array.from(new Set(dateKeys));
    const dateSet = new Set(uniqueDates);
    setProfile((prev) => ({
      ...prev,
      trashedHistoryFiles: purgeAll
        ? []
        : (prev.trashedHistoryFiles || []).filter((t) => !dateSet.has(t.dateKey)),
    }));
    try {
      const res = await fetch('/api/history-files/trash/purge-batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dateKeys: uniqueDates, purgeAll }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.profile) setProfile(data.profile);
        if (Array.isArray(data.historyFiles)) setHistoryFiles(data.historyFiles);
      }
    } catch {
      // Removed locally
    }
    showToast(
      purgeAll
        ? 'Permanently emptied all trashed JSON files forever.'
        : `Permanently deleted ${uniqueDates.length} file${uniqueDates.length === 1 ? '' : 's'} from Trash forever.`
    );
  };

  // Calendar Project Folder: Import a folder / batch of date JSON files & Sync with Calendar dates
  const handleImportFolderAndSync = async (
    files: { fileName: string; rawContent: unknown }[],
    conflictStrategy: ImportConflictStrategy,
    hideImportedOnCalendar: boolean
  ) => {
    try {
      const res = await fetch('/api/history-files/import-sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          files,
          conflictStrategy,
          hideImportedOnCalendar,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const lessonsFromRes = data.lessons || data.store?.lessons;
        const profileFromRes = data.profile || data.store?.profile;
        if (Array.isArray(lessonsFromRes)) setLessons(lessonsFromRes);
        if (profileFromRes) setProfile(profileFromRes);
        if (Array.isArray(data.historyFiles)) setHistoryFiles(data.historyFiles);
        showToast(
          `Synced ${data.importedCount || files.length} date JSON file(s) to Calendar (${data.conflictResolvedCount || 0} same-date conflicts resolved cleanly).`
        );
        return;
      }
    } catch {
      // Local fallback below
    }

    let workingLessons = [...lessons];
    const importedDateSet = new Set<string>(profile.importedDates || []);
    const hiddenDateSet = new Set<string>(profile.hiddenImportedDates || []);
    const nextReviseDays: Record<string, ReviseSessionRecord> = { ...(profile.reviseDays || {}) };
    let earliestDate = profile.journeyStartDate || todayCycleKey;

    for (const fileItem of files) {
      const normalized = normalizeImportedDateArchive(
        fileItem.rawContent,
        fileItem.fileName,
        todayCycleKey,
        profile.cefrLevel
      );
      if (!normalized) continue;
      if (normalized.dateKey < earliestDate) {
        earliestDate = normalized.dateKey;
      }
      if (normalized.lessonsForDate.length > 0) {
        const merged = mergeImportedLessonsWithStrategy(
          workingLessons,
          normalized.lessonsForDate,
          normalized.dateKey,
          conflictStrategy
        );
        workingLessons = merged.mergedLessons;
        importedDateSet.add(normalized.dateKey);
        if (hideImportedOnCalendar) {
          hiddenDateSet.add(normalized.dateKey);
        }
      }
      if (normalized.reviseRecord) {
        nextReviseDays[normalized.dateKey] = normalized.reviseRecord;
        importedDateSet.add(normalized.dateKey);
      }
    }

    setLessons(workingLessons);
    setProfile((prev) => ({
      ...prev,
      journeyStartDate: earliestDate,
      importedDates: Array.from(importedDateSet).sort(),
      hiddenImportedDates: Array.from(hiddenDateSet).sort(),
      hideAllImportedInCalendar: hideImportedOnCalendar
        ? true
        : prev.hideAllImportedInCalendar,
      reviseDays: nextReviseDays,
    }));
    showToast(`Imported and aligned ${files.length} JSON file(s) with Calendar dates.`);
  };

  // Calendar Project Folder: Toggle hiding imported data from Calendar (either per-date or globally)
  const handleToggleHideImported = async (opts: { dateKey?: string; hideAll?: boolean }) => {
    setProfile((prev) => {
      const currentHidden = new Set<string>(prev.hiddenImportedDates || []);
      let nextHideAll = Boolean(prev.hideAllImportedInCalendar);
      if (typeof opts.hideAll === 'boolean') {
        nextHideAll = opts.hideAll;
        if (opts.hideAll) {
          (prev.importedDates || []).forEach((d) => currentHidden.add(d));
        } else {
          currentHidden.clear();
        }
      } else if (opts.dateKey) {
        if (currentHidden.has(opts.dateKey)) {
          currentHidden.delete(opts.dateKey);
          nextHideAll = false;
        } else {
          currentHidden.add(opts.dateKey);
        }
      }
      return {
        ...prev,
        hiddenImportedDates: Array.from(currentHidden).sort(),
        hideAllImportedInCalendar: nextHideAll,
      };
    });

    setHistoryFiles((prev) =>
      prev.map((f) => {
        if (typeof opts.hideAll === 'boolean' && f.isImported) {
          return { ...f, isHiddenFromCalendar: opts.hideAll };
        }
        if (opts.dateKey && f.dateKey === opts.dateKey) {
          return { ...f, isHiddenFromCalendar: !f.isHiddenFromCalendar };
        }
        return f;
      })
    );

    try {
      const res = await fetch('/api/history-files/toggle-hide', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(opts),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.profile) setProfile(data.profile);
        if (Array.isArray(data.historyFiles)) setHistoryFiles(data.historyFiles);
      }
    } catch {
      // Updated locally
    }
    showToast(
      typeof opts.hideAll === 'boolean'
        ? opts.hideAll
          ? 'Hidden all imported data from Calendar dates.'
          : 'Restored all imported data onto Calendar dates.'
        : `Toggled Calendar visibility for imported date ${opts.dateKey}.`
    );
  };

  // Revise Studio: Save a Weekly (6-day) or 30-Day (29-day) Revise session & lock that date as a Revise day in Calendar
  const handleSaveReviseSession = async (record: ReviseSessionRecord) => {
    setProfile((prev) => ({
      ...prev,
      reviseDays: {
        ...(prev.reviseDays || {}),
        [record.dateKey]: record,
      },
    }));

    try {
      const res = await fetch('/api/revise/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ record }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.profile) setProfile(data.profile);
        if (Array.isArray(data.pointsLedger)) setPointsLedger(data.pointsLedger);
        if (Array.isArray(data.historyFiles)) setHistoryFiles(data.historyFiles);
      }
    } catch {
      // Persisted locally
    }

    showToast(
      `Saved ${record.dateKey} as a ${
        record.mode === 'monthly' ? '30-Day Grand Exam (Past 29 Days)' : 'Weekly Revise (Past 6 Days)'
      } day in Calendar (English Academy generation locked for this date).`
    );
  };

  // Revise Studio / Calendar: Unlock a Revise day so regular English Academy generation is permitted again
  const handleUnlockReviseDate = async (dateKey: string) => {
    setProfile((prev) => {
      const nextReviseDays = { ...(prev.reviseDays || {}) };
      delete nextReviseDays[dateKey];
      return {
        ...prev,
        reviseDays: nextReviseDays,
      };
    });

    try {
      const res = await fetch(`/api/revise/${encodeURIComponent(dateKey)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        const data = await res.json();
        if (data.profile) setProfile(data.profile);
        if (Array.isArray(data.historyFiles)) setHistoryFiles(data.historyFiles);
      }
    } catch {
      // Persisted locally
    }

    showToast(`Unlocked Revise day ${dateKey} — English Academy generation is enabled again.`);
  };

  const handleExportBackup = () => {
    const payload: LocalPersistedState = {
      profile,
      lessons,
      newsArticles,
      earlierNewsArticles,
      oneLineBriefs,
      currentWeekPapers,
      previousResearchPapers,
      dailyBook,
      extraActiveBooks,
      previousBooks,
      dailyFacts,
      earlierDailyFacts,
      savedItems,
      pointsLedger,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `atlas-backup-${todayCycleKey}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported local storage backup (.json).');
  };

  const handleImportBackup = (jsonText: string) => {
    try {
      const parsed = JSON.parse(jsonText) as Partial<LocalPersistedState>;
      if (parsed.profile) setProfile({ ...DEFAULT_USER_PROFILE, ...parsed.profile });
      if (Array.isArray(parsed.lessons)) setLessons(parsed.lessons);
      if (Array.isArray(parsed.savedItems)) setSavedItems(parsed.savedItems);
      if (Array.isArray(parsed.pointsLedger)) setPointsLedger(parsed.pointsLedger);
      if (Array.isArray(parsed.currentWeekPapers))
        setCurrentWeekPapers(parsed.currentWeekPapers);
      if (Array.isArray(parsed.previousResearchPapers))
        setPreviousResearchPapers(parsed.previousResearchPapers);
      showToast('Restored progress and lessons from JSON backup!');
    } catch {
      showToast('Invalid JSON backup file.');
    }
  };

  const handleResetAllProgress = async () => {
    const nowKey = getStudyCycleDateKey(new Date(), 4);
    const earliestLessonDate = [
      nowKey,
      ...lessons.map((l) => l.dateKey).filter(Boolean),
    ].sort()[0];
    const freshProfile: UserProfile = {
      ...DEFAULT_USER_PROFILE,
      xpPoints: 0,
      streakDays: 0,
      journeyStartDate: earliestLessonDate || nowKey,
      generatedCycles: {},
      reviseDays: {},
      importedDates: profile.importedDates || [],
      hiddenImportedDates: profile.hiddenImportedDates || [],
      hideAllImportedInCalendar: Boolean(profile.hideAllImportedInCalendar),
      trashedHistoryFiles: profile.trashedHistoryFiles || [],
    };
    setProfile(freshProfile);
    // Keep existing JSON lessons intact, resetting only exercise scores
    setLessons((prev) =>
      prev.map((l) => ({
        ...l,
        scoreCorrect: null,
      }))
    );
    setSavedItems([]);
    setPointsLedger([]);
    setPreviousResearchPapers([]);
    setNewsArticles(INITIAL_NEWS_ARTICLES.map((a) => ({ ...a, isRead: false })));
    setEarlierNewsArticles([]);
    setDailyBook({ ...INITIAL_DAILY_BOOK, dateKey: nowKey, isRead: false });
    setExtraActiveBooks([]);
    setPreviousBooks([]);
    setDailyFacts(INITIAL_DAILY_FACTS);
    setEarlierDailyFacts([]);

    try {
      const res = await fetch('/api/reset', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        if (data.profile) setProfile(data.profile);
        if (Array.isArray(data.lessons)) setLessons(data.lessons);
        if (Array.isArray(data.historyFiles)) setHistoryFiles(data.historyFiles);
      }
    } catch {
      // Local reset complete
    }
    showToast(
      'Reset progress to zero (all JSON files in /previously_generated_data/ kept intact).'
    );
  };

  const isExpanded = !desktopSidebarCollapsed || sidebarOpen;

  return (
    <div className="w-full min-h-screen flex bg-zinc-50 text-zinc-900 dark:bg-[#0B0C0E] dark:text-zinc-100 relative">
      {/* Clickable Empty-Space Backdrop Overlay when mobile/drawer sidebar is open */}
      {sidebarOpen && (
        <div
          role="presentation"
          data-testid="sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/40 backdrop-blur-[1px] lg:hidden cursor-pointer"
        />
      )}

      {/* Sidebar Navigator Wrapper — Static/pinned to viewport (sticky top-0 h-screen) even when scrolling down pages */}
      <aside
        aria-label="Primary Sidebar Navigation"
        data-testid="primary-sidebar"
        className={`fixed inset-y-0 left-0 h-screen z-40 border-r border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#0E1014] flex flex-col justify-between transition-all duration-200 lg:sticky lg:top-0 lg:h-screen lg:shrink-0 ${
          sidebarOpen ? 'translate-x-0 w-60 p-4' : '-translate-x-full lg:translate-x-0'
        } ${
          desktopSidebarCollapsed
            ? 'lg:w-16 lg:p-2.5'
            : 'lg:w-60 lg:p-4'
        }`}
      >
        {/* Outside Floating Collapse Button when Expanded (sits outside the right border of the sidebar) */}
        <button
          type="button"
          data-testid="sidebar-collapse-outside-btn"
          onClick={() => {
            if (sidebarOpen) {
              setSidebarOpen(false);
            } else {
              setDesktopSidebarCollapsed((prev) => !prev);
            }
          }}
          aria-label="Collapse sidebar navigation"
          title={isExpanded ? 'Collapse sidebar' : 'Expand sidebar'}
          className={`hidden lg:flex items-center justify-center w-7 h-7 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] text-zinc-500 hover:text-zinc-900 dark:hover:text-white shadow-xs transition cursor-pointer ${
            isExpanded
              ? 'absolute -right-9 top-4 z-50'
              : 'mx-auto mt-1 mb-2'
          }`}
        >
          {isExpanded ? (
            <PanelLeftClose className="w-3.5 h-3.5" />
          ) : (
            <PanelLeftOpen className="w-3.5 h-3.5" />
          )}
        </button>

        {/* Mobile Outside Collapse Button when Mobile Drawer is Open */}
        {sidebarOpen && (
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Collapse mobile sidebar"
            className="lg:hidden absolute -right-10 top-3.5 z-50 w-8 h-8 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#111317] text-zinc-700 dark:text-zinc-200 flex items-center justify-center shadow-sm cursor-pointer"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        )}

        <div className="space-y-6">
          {/* ATLAS Brand Identity */}
          {isExpanded && (
            <div className="flex items-center justify-between px-1 pt-1">
              <button
                type="button"
                onClick={() => {
                  setActiveNav('dashboard');
                  setSidebarOpen(false);
                }}
                className="flex items-center gap-2.5 text-left cursor-pointer"
              >
                <div className="w-8 h-8 rounded-lg bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 font-bold text-sm flex items-center justify-center shrink-0">
                  A
                </div>
                <div>
                  <span className="text-base font-bold tracking-tight block leading-none">
                    ATLAS
                  </span>
                  <span className="text-[11px] text-zinc-500 dark:text-zinc-400 block mt-0.5">
                    IELTS OS
                  </span>
                </div>
              </button>
            </div>
          )}

          {/* 10 Sidebar Navigation Items */}
          <nav aria-label="Main Menu" className="space-y-1">
            {SIDEBAR_ITEMS.map(({ id, label, icon: Icon }) => {
              const isActive = activeNav === id;
              return (
                <button
                  key={id}
                  type="button"
                  title={label}
                  onClick={() => {
                    setActiveNav(id);
                    setSidebarOpen(false);
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full flex items-center ${
                    !isExpanded
                      ? 'justify-center px-2 py-2.5'
                      : 'justify-between px-3 py-2.5'
                  } rounded-lg text-sm font-medium transition cursor-pointer ${
                    isActive
                      ? 'bg-zinc-900 text-white dark:bg-zinc-800/90 dark:text-white font-semibold'
                      : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900 hover:text-zinc-900 dark:hover:text-zinc-200'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4 shrink-0" />
                    {isExpanded && <span>{label}</span>}
                  </span>
                  {isExpanded && id === 'saved' && savedItems.length > 0 && (
                    <span className="text-xs font-mono-tabular opacity-75">
                      {savedItems.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Quiet Sidebar Footer */}
        {isExpanded && (
          <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800/80 px-2 space-y-1 text-xs text-zinc-500 dark:text-zinc-400">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                {profile.cefrLevel} → {profile.targetLevel}
              </span>
              <span className="font-mono-tabular font-bold text-emerald-700 dark:text-emerald-400">
                {profile.xpPoints} pts
              </span>
            </div>
          </div>
        )}
      </aside>

      {/* Main Content Area — Clicking empty space collapses open sidebar navigator */}
      <div
        className="flex-1 w-full min-h-screen flex flex-col min-w-0"
        onClick={() => {
          if (sidebarOpen) {
            setSidebarOpen(false);
          }
        }}
      >
        {/* Top Bar (with left padding when sidebar is expanded so outside collapse button has breathing room) */}
        <header
          className={`h-16 border-b border-zinc-200 dark:border-zinc-800/90 bg-white/90 dark:bg-[#0E1014]/90 backdrop-blur-xs pr-6 ${
            isExpanded ? 'pl-6 lg:pl-12' : 'px-6'
          } flex items-center justify-between gap-4 sticky top-0 z-20 transition-all`}
        >
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSidebarOpen((prev) => !prev);
              }}
              aria-label="Toggle navigation drawer"
              className="lg:hidden p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 cursor-pointer"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
              <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                {SIDEBAR_ITEMS.find((i) => i.id === activeNav)?.label}
              </span>
              <span aria-hidden="true" className="hidden sm:inline">
                ·
              </span>
              <span className="hidden sm:inline font-mono-tabular">
                {todayCycleKey}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Live Points Sign */}
            <div
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-xs font-mono-tabular font-semibold text-emerald-700 dark:text-emerald-400"
              data-testid="topbar-points-badge"
            >
              <Award className="w-3.5 h-3.5" />
              <span>{profile.xpPoints} pts</span>
            </div>

            {/* CEFR Level Dropdown + Apply Button */}
            <div className="flex items-center gap-1.5">
              <label htmlFor="top-cefr-selector" className="sr-only">
                Select CEFR Level
              </label>
              <select
                id="top-cefr-selector"
                aria-label="Select CEFR Level"
                value={pendingCefrLevel}
                onChange={(e) => handleTopBarLevelSelect(e.target.value)}
                className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-2.5 py-1.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-emerald-500 cursor-pointer"
              >
                <option value="B1">B1</option>
                <option value="B2">B2 → C2</option>
                <option value="C1">C1</option>
                <option value="C2">C2</option>
                <option value="TAKE_PLACEMENT_TEST">Level Test...</option>
              </select>

              <button
                type="button"
                data-testid="topbar-apply-cefr-btn"
                onClick={async () => {
                  await handleUpdateProfile({ cefrLevel: pendingCefrLevel });
                  openManualLlmStudio('sync', pendingCefrLevel);
                }}
                className="px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 text-xs font-semibold hover:bg-zinc-100 dark:hover:bg-zinc-800 transition whitespace-nowrap cursor-pointer"
              >
                Apply
              </button>
            </div>

            {/* Manual LLM Entry / Post-Entry Re-enter to Refresh & +5 More Buttons */}
            <button
              type="button"
              data-testid="topbar-manual-llm-btn"
              onClick={() => openManualLlmStudio('sync', pendingCefrLevel)}
              className="px-3.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500 transition whitespace-nowrap flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              {alreadyGeneratedTodayForCurrentLevel ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Re-enter to Refresh</span>
                </>
              ) : (
                <span>Manual LLM Entry</span>
              )}
            </button>

            {alreadyGeneratedTodayForCurrentLevel && (
              <button
                type="button"
                data-testid="topbar-more-llm-btn"
                onClick={() => openManualLlmStudio('more', pendingCefrLevel)}
                className="px-3 py-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 text-xs font-semibold hover:bg-emerald-500/20 transition whitespace-nowrap flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+5 More</span>
              </button>
            )}

            {/* Light / Dark Mode Toggle */}
            <button
              type="button"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              aria-label={
                theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
              }
              className="p-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>
          </div>
        </header>

        {/* Scheduled Section Reminder Alert Banner */}
        {activeReminderBanner && (
          <div
            role="alert"
            data-testid="reminder-notification-banner"
            className="bg-amber-500/15 border-b border-amber-500/30 text-amber-900 dark:text-amber-200 text-xs px-6 py-2.5 flex items-center justify-between gap-4"
          >
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-amber-500 shrink-0" />
              <span>
                <strong>{activeReminderBanner.title}:</strong>{' '}
                {activeReminderBanner.message}
              </span>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setActiveNav(activeReminderBanner.section);
                  setActiveReminderBanner(null);
                }}
                className="font-semibold underline cursor-pointer"
              >
                Open Section →
              </button>
              <button
                type="button"
                onClick={() => setActiveReminderBanner(null)}
                className="opacity-75 hover:opacity-100 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Feedback Toast Banner */}
        {statusMessage && (
          <div
            role="status"
            className="bg-emerald-600 text-white text-xs font-medium px-6 py-2 flex items-center justify-between"
          >
            <span>{statusMessage}</span>
            <button
              type="button"
              onClick={() => setStatusMessage(null)}
              className="text-white/80 hover:text-white ml-4 text-xs underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Active View Container — Balanced max-w-6xl so expanding/collapsing sidebar doesn't over-stretch cards */}
        <main
          className="flex-1 w-full max-w-6xl mx-auto p-5 sm:p-6 flex flex-col"
          onClick={(e) => {
            if (e.target === e.currentTarget && !desktopSidebarCollapsed) {
              setDesktopSidebarCollapsed(true);
            }
          }}
        >
          {activeNav === 'dashboard' && (
            <DashboardView
              profile={profile}
              lessons={lessons}
              pointsLedger={pointsLedger}
              dailyFacts={dailyFacts}
              earlierFacts={earlierDailyFacts}
              onNavigate={(view) => setActiveNav(view as NavSection)}
              onOpenPlacementTest={() => setPlacementTestOpen(true)}
              onTriggerTeachLesson={() => openManualLlmStudio('sync')}
              onOpenManualLlm={() => openManualLlmStudio('sync')}
              onOpenMoreManualLlm={() => openManualLlmStudio('more')}
              hasManualEntryToday={alreadyGeneratedTodayForCurrentLevel}
              onSyncFacts={handleSyncFacts}
              onMoreFacts={handleMoreFacts}
            />
          )}

          {activeNav === 'calendar' && (
            <CalendarView
              profile={profile}
              lessons={lessons}
              historyFiles={historyFiles}
              onNavigate={(view) => setActiveNav(view as NavSection)}
              onTriggerTeachLesson={(mode = 'sync') => openManualLlmStudio(mode)}
              onDeleteHistoryFile={handleDeleteHistoryFile}
              onBatchDeleteHistoryFiles={handleBatchDeleteHistoryFiles}
              onRestoreTrashedFile={handleRestoreTrashedFile}
              onPurgeTrashedFile={handlePurgeTrashedFile}
              onBatchPurgeTrashedFiles={handleBatchPurgeTrashedFiles}
              onImportFolderAndSync={handleImportFolderAndSync}
              onToggleHideImported={handleToggleHideImported}
              onOpenReviseForDate={() => setActiveNav('revise')}
              onUnlockReviseDate={handleUnlockReviseDate}
            />
          )}

          {activeNav === 'revise' && (
            <ReviseView
              profile={profile}
              lessons={lessons}
              todayDateKey={todayCycleKey}
              onSaveReviseSession={handleSaveReviseSession}
              onUnlockReviseDate={handleUnlockReviseDate}
              onAwardStoryPoints={(dateKey, matchedCount) =>
                handleAwardPoints(
                  'REVISE_STORY',
                  `${dateKey}_REVISE_STORY_${matchedCount}`,
                  `Wrote Recall Story (${matchedCount} vocab words recalled)`,
                  matchedCount * 3
                )
              }
              onSaveItem={handleSaveItem}
              savedTitles={savedTitles}
              onNavigate={(view) => setActiveNav(view as NavSection)}
            />
          )}

          {activeNav === 'academy' && (
            <EnglishAcademyView
              lesson={currentLesson}
              allLessons={lessons}
              showBengali={profile.bengaliHints}
              isGenerating={isGeneratingDailyCycle}
              alreadyGeneratedToday={alreadyGeneratedTodayForCurrentLevel}
              refreshCountdownLabel={`Resets ${refreshInfo.refreshHourLabel} (${refreshInfo.hoursRemaining}h ${refreshInfo.minutesRemaining}m)`}
              onGenerateLesson={(_force, mode = 'sync') =>
                openManualLlmStudio(mode, profile.cefrLevel)
              }
              onSubmitExerciseScore={handleSubmitExerciseScore}
              onCompleteSectionTask={(taskType) =>
                handleAwardPoints(
                  taskType,
                  `${currentLesson.dateKey}_${currentLesson.cefrLevel}_${taskType}_${todayAcademyAgg.allVocab.length}`,
                  taskType === 'READ_VOCAB'
                    ? `Read ${todayAcademyAgg.allVocab.length} ${currentLesson.cefrLevel} Vocabulary Cards`
                    : `Read ${todayAcademyAgg.allGrammar.length} ${currentLesson.cefrLevel} Grammar Rules`
                )
              }
              onSaveItem={handleSaveItem}
              savedTitles={savedTitles}
              reviseLockRecord={
                isDateLockedForAcademyByRevise(
                  currentLesson.dateKey,
                  profile.reviseDays,
                  lessons,
                  profile.cefrLevel
                ).reviseRecord
              }
              onNavigateRevise={() => setActiveNav('revise')}
              onUnlockReviseDate={handleUnlockReviseDate}
            />
          )}

          {activeNav === 'news' && (
            <NewsView
              articles={newsArticles}
              earlierArticles={earlierNewsArticles}
              oneLineBriefs={oneLineBriefs}
              interests={profile.domainInterests?.news || profile.interests}
              currentVocab={todayAcademyAgg.allVocab}
              currentGrammar={todayAcademyAgg.allGrammar}
              showBengali={profile.bengaliHints}
              isSyncingNews={isSyncingNews}
              refreshCountdownLabel={`Resets ${refreshInfo.refreshHourLabel} (${refreshInfo.hoursRemaining}h ${refreshInfo.minutesRemaining}m)`}
              onSyncVocabToNews={handleSyncVocabToNews}
              onSearchUpdatedNews={handleSearchUpdatedNews}
              onMoreNews={handleMoreNews}
              onMarkArticleRead={(articleId) => {
                const found = newsArticles.find((a) => a.id === articleId);
                handleMarkArticleRead(articleId, found?.title || 'News Digest');
              }}
              onNavigateInterests={() => setActiveNav('interests')}
              onSaveItem={handleSaveItem}
              savedTitles={savedTitles}
            />
          )}

          {activeNav === 'research' && (
            <ResearchView
              currentWeekPapers={currentWeekPapers}
              previousResearchPapers={previousResearchPapers}
              profile={profile}
              showBengali={profile.bengaliHints}
              isFetchingArxiv={isRotatingResearch}
              onRotateWeeklyResearch={(topic, mode = 'sync') =>
                handleRotateWeeklyResearch(
                  topic || profile.domainInterests?.research?.[0] || 'AI Safety',
                  mode
                )
              }
              onToggleRead={handleTogglePaperRead}
              onUpdateProfile={handleUpdateProfile}
              onNavigateInterests={() => setActiveNav('interests')}
              onSaveItem={handleSaveItem}
              savedTitles={savedTitles}
            />
          )}

          {activeNav === 'books' && (
            <BooksAndWisdomView
              dailyBook={dailyBook}
              extraActiveBooks={extraActiveBooks}
              previousBooks={previousBooks}
              isGenerating={isGeneratingDailyCycle}
              refreshCountdownLabel={`Resets ${refreshInfo.refreshHourLabel} (${refreshInfo.hoursRemaining}h ${refreshInfo.minutesRemaining}m)`}
              onSyncBook={handleSyncBook}
              onMoreBook={handleMoreBook}
              onMarkBookRead={(bookId, bookTitle) => {
                const targetId = bookId || dailyBook.id;
                const targetTitle = bookTitle || dailyBook.bookTitle;
                if (targetId === dailyBook.id) {
                  setDailyBook((prev) => ({ ...prev, isRead: true }));
                } else {
                  setExtraActiveBooks((prev) =>
                    prev.map((b) => (b.id === targetId ? { ...b, isRead: true } : b))
                  );
                }
                handleAwardPoints(
                  'READ_BOOK',
                  targetId,
                  `Read Daily Book: ${targetTitle}`
                );
              }}
              onNavigateInterests={() => setActiveNav('interests')}
              onSaveItem={handleSaveItem}
              savedTitles={savedTitles}
            />
          )}

          {activeNav === 'interests' && (
            <InterestsView
              domainInterests={
                profile.domainInterests || DEFAULT_USER_PROFILE.domainInterests
              }
              cefrLevel={profile.cefrLevel}
              dateKey={todayCycleKey}
              weekKey={todayWeekKey}
              avoidWords={Array.from(
                new Set(
                  [
                    ...currentLesson.vocab.map((v) => v.word),
                    ...lessons.slice(0, 4).flatMap((l) => l.vocab.map((v) => v.word)),
                  ].filter((w): w is string => Boolean(w))
                )
              )}
              onSaveDomainInterests={handleSaveDomainInterests}
              onApplyInterestsAndSync={handleApplyInterestsAndSync}
            />
          )}

          {activeNav === 'saved' && (
            <SavedView
              savedItems={savedItems}
              onDeleteSaved={handleDeleteSaved}
            />
          )}

          {activeNav === 'analytics' && (
            <AnalyticsView
              profile={profile}
              lessons={lessons}
              pointsLedger={pointsLedger}
              storageStats={storageStats}
            />
          )}

          {activeNav === 'settings' && (
            <SettingsView
              profile={profile}
              onUpdateProfile={handleUpdateProfile}
              onOpenPlacementTest={() => setPlacementTestOpen(true)}
              onApplyLevelAndSync={async (lvl) => {
                await handleUpdateProfile({ cefrLevel: lvl });
                openManualLlmStudio('sync', lvl);
              }}
              onTriggerManualRefresh={() => openManualLlmStudio('sync', profile.cefrLevel)}
              onTestReminderNotification={(rem) => triggerReminderAlert(rem)}
              onResetAllProgress={handleResetAllProgress}
              onExportBackup={handleExportBackup}
              onImportBackup={handleImportBackup}
              onOpenManualLlm={() => openManualLlmStudio('sync', profile.cefrLevel)}
            />
          )}
        </main>
      </div>

      {/* Interactive CEFR Level Placement Test Modal */}
      <PlacementTestModal
        isOpen={placementTestOpen}
        onClose={() => setPlacementTestOpen(false)}
        onApplyLevel={async (level) => {
          setPendingCefrLevel(level);
          await handleUpdateProfile({ cefrLevel: level });
          openManualLlmStudio('sync', level);
        }}
      />

      {/* Manual LLM Prompt Generator & Response Auto-Spread Studio Modal */}
      <ManualLlmStudioModal
        isOpen={manualLlmOpen}
        onClose={() => setManualLlmOpen(false)}
        cefrLevel={pendingCefrLevel}
        dateKey={todayCycleKey}
        weekKey={todayWeekKey}
        initialMode={manualLlmInitialMode}
        domainInterests={
          profile.domainInterests || DEFAULT_USER_PROFILE.domainInterests
        }
        avoidWords={Array.from(
          new Set(
            [
              ...currentLesson.vocab.map((v) => v.word),
              ...lessons.slice(0, 4).flatMap((l) => l.vocab.map((v) => v.word)),
            ].filter((w): w is string => Boolean(w))
          )
        )}
        onSpreadManualPayload={handleSpreadManualPayload}
      />
    </div>
  );
}
