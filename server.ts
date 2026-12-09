import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  DEFAULT_USER_PROFILE,
  HISTORICAL_LESSONS,
  INITIAL_NEWS_ARTICLES,
  INITIAL_ONE_LINE_BRIEFS,
  INITIAL_CURRENT_WEEK_PAPERS,
  INITIAL_PREVIOUS_PAPERS,
  INITIAL_DAILY_BOOK,
  INITIAL_DAILY_FACTS,
  INITIAL_SAVED_ITEMS,
  INITIAL_POINTS_LEDGER,
  getSeedLessonForLevel,
  generateDynamicSeedEcosystem,
} from './src/lib/seedData.ts';
import {
  getStudyCycleDateKey,
  getCurrentWeekKey,
  awardTaskPoints,
  organizeWeeklyResearchPapers,
  aggregateLessonsForDate,
  applyCurrentVocabToNewsArticles,
  normalizeImportedDateArchive,
  mergeImportedLessonsWithStrategy,
  isDateLockedForAcademyByRevise,
  createTrashedHistoryFileItem,
  pruneAndFormatTrashedHistoryFiles,
  type CefrLevel,
  type DailyLesson,
  type NewsArticle,
  type OneLineBrief,
  type ResearchPaperItem,
  type BookWisdomItem,
  type DailyFact,
  type SavedItem,
  type UserProfile,
  type PointEvent,
  type PointTaskType,
  type DomainInterests,
  type VocabItem,
  type GrammarRule,
  type ImportConflictStrategy,
  type ReviseSessionRecord,
} from './src/lib/atlasEngine.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'atlas-store.json');
const PREVIOUS_DATA_DIR = path.resolve(__dirname, 'previously_generated_data');
const TRASH_DATA_DIR = path.resolve(PREVIOUS_DATA_DIR, '.trash');

interface AtlasStore {
  activeCycleDateKey: string;
  activeWeekKey: string;
  syncCounter?: number;
  profile: UserProfile;
  lessons: DailyLesson[]; // Permanent history of all generated vocab, grammar & exercise batches (2 syncs/day = 10 vocab saved)
  newsArticles: NewsArticle[]; // Today's synced news articles (latest sync + previous syncs today)
  earlierNewsArticles?: NewsArticle[];
  oneLineBriefs: OneLineBrief[];
  currentWeekPapers: ResearchPaperItem[]; // Strictly 2 active papers
  previousResearchPapers: ResearchPaperItem[]; // Archive of previous research papers
  dailyBook: BookWisdomItem; // Latest synced book today
  extraActiveBooks?: BookWisdomItem[];
  previousBooks?: BookWisdomItem[]; // Previous synced books today
  dailyFacts?: DailyFact[]; // Today's synced facts (3 per sync)
  earlierDailyFacts?: DailyFact[];
  savedItems: SavedItem[];
  pointsLedger: PointEvent[];
}

function enforceCycleAndMemoryEfficiency(store: AtlasStore): AtlasStore {
  const refreshHour = store?.profile?.dailyRefreshHour ?? 4;
  const nowDateKey = getStudyCycleDateKey(new Date(), refreshHour);
  const nowWeekKey = getCurrentWeekKey(new Date(), refreshHour);
  let dirty = false;

  // Ensure new fields exist if migrating from older store version
  if (!store.profile.domainInterests) {
    store.profile.domainInterests = { ...DEFAULT_USER_PROFILE.domainInterests };
    dirty = true;
  }
  if (!store.profile.generatedCycles) {
    store.profile.generatedCycles = {};
    dirty = true;
  }
  if (!Array.isArray(store.profile.importedDates)) {
    store.profile.importedDates = [];
    dirty = true;
  }
  if (!Array.isArray(store.profile.hiddenImportedDates)) {
    store.profile.hiddenImportedDates = [];
    dirty = true;
  }
  if (typeof store.profile.hideAllImportedInCalendar !== 'boolean') {
    store.profile.hideAllImportedInCalendar = false;
    dirty = true;
  }
  if (!store.profile.reviseDays || typeof store.profile.reviseDays !== 'object') {
    store.profile.reviseDays = {};
    dirty = true;
  }
  const prunedTrash = pruneAndFormatTrashedHistoryFiles(store.profile.trashedHistoryFiles);
  if (
    !Array.isArray(store.profile.trashedHistoryFiles) ||
    prunedTrash.length !== store.profile.trashedHistoryFiles.length
  ) {
    store.profile.trashedHistoryFiles = prunedTrash;
    dirty = true;
  }
  if (!store.profile.journeyStartDate) {
    store.profile.journeyStartDate = nowDateKey;
    dirty = true;
  }
  if (typeof store.profile.dailyRefreshHour !== 'number') {
    store.profile.dailyRefreshHour = 4;
    dirty = true;
  }
  if (typeof store.profile.allowManualRefresh !== 'boolean') {
    store.profile.allowManualRefresh = false;
    dirty = true;
  }
  if (typeof store.syncCounter !== 'number') {
    store.syncCounter = store.lessons?.length || 0;
    dirty = true;
  }
  if (!Array.isArray(store.profile.reminders) || store.profile.reminders.length === 0) {
    store.profile.reminders = [...DEFAULT_USER_PROFILE.reminders];
    dirty = true;
  }
  if (!Array.isArray(store.pointsLedger)) {
    store.pointsLedger = [...INITIAL_POINTS_LEDGER];
    dirty = true;
  }
  if (!Array.isArray(store.currentWeekPapers)) {
    store.currentWeekPapers = [...INITIAL_CURRENT_WEEK_PAPERS].slice(0, 2);
    dirty = true;
  }
  if (!Array.isArray(store.previousResearchPapers)) {
    store.previousResearchPapers = [...INITIAL_PREVIOUS_PAPERS];
    dirty = true;
  }
  if (!store.dailyBook) {
    store.dailyBook = { ...INITIAL_DAILY_BOOK, dateKey: nowDateKey };
    dirty = true;
  }
  if (!Array.isArray(store.previousBooks)) {
    store.previousBooks = [];
    dirty = true;
  }
  if (!Array.isArray(store.dailyFacts) || store.dailyFacts.length === 0) {
    store.dailyFacts = [...INITIAL_DAILY_FACTS];
    dirty = true;
  }

  // 1. Daily Cycle Date Rollover at configured refreshHour (4:00 AM default or user's chosen time):
  // Updates activeCycleDateKey without overwriting user's manually imported data
  if (store.activeCycleDateKey !== nowDateKey) {
    store.activeCycleDateKey = nowDateKey;
    dirty = true;
  }

  // 2. Weekly Research Rollover: Strictly 2 papers in current week, move older papers to previousResearchPapers
  if (store.activeWeekKey !== nowWeekKey || store.currentWeekPapers.length > 2) {
    store.activeWeekKey = nowWeekKey;
    const organized = organizeWeeklyResearchPapers(
      store.currentWeekPapers,
      store.previousResearchPapers,
      [],
      nowWeekKey
    );
    store.currentWeekPapers =
      organized.currentWeekPapers.length > 0
        ? organized.currentWeekPapers.slice(0, 2)
        : INITIAL_CURRENT_WEEK_PAPERS.map((p) => ({ ...p, weekKey: nowWeekKey })).slice(0, 2);
    store.previousResearchPapers = organized.previousResearchPapers;
    dirty = true;
  }

  // 3. Memory Compaction: Keep lessons compact, max 90 past lessons
  if (store.lessons.length > 90) {
    store.lessons = store.lessons.slice(0, 90);
    dirty = true;
  }

  if (dirty) {
    saveStore(store);
  }
  return store;
}

function hydrateStoreFromDiskHistoryFiles(
  store: AtlasStore,
  resetScores = false
): AtlasStore {
  try {
    if (!fs.existsSync(PREVIOUS_DATA_DIR)) return store;
    const trashedDateSet = new Set(
      (store.profile.trashedHistoryFiles || []).map((t) => t.dateKey)
    );
    const files = fs
      .readdirSync(PREVIOUS_DATA_DIR)
      .filter((f) => f.endsWith('.json'))
      .sort((a, b) => b.localeCompare(a));

    if (files.length === 0) return store;

    const existingLessonDates = new Set(store.lessons.map((l) => l.dateKey));
    const hydratedLessons: DailyLesson[] = [...store.lessons];

    files.forEach((fileName) => {
      const dKey = fileName.replace(/\.json$/i, '');
      if (trashedDateSet.has(dKey)) return;
      if (existingLessonDates.has(dKey)) return;

      const fullPath = path.resolve(PREVIOUS_DATA_DIR, fileName);
      try {
        const raw = fs.readFileSync(fullPath, 'utf-8');
        const parsed = JSON.parse(raw);
        const normalized = normalizeImportedDateArchive(
          parsed,
          fileName,
          dKey,
          store.profile.cefrLevel
        );
        if (normalized && normalized.lessonsForDate.length > 0) {
          normalized.lessonsForDate.forEach((lesson) => {
            hydratedLessons.push(
              resetScores
                ? {
                    ...lesson,
                    scoreCorrect: null,
                  }
                : lesson
            );
          });
          existingLessonDates.add(dKey);
        }
      } catch {
        // Skip unreadable file
      }
    });

    if (resetScores) {
      store.lessons = hydratedLessons.map((l) => ({
        ...l,
        scoreCorrect: null,
      }));
    } else {
      store.lessons = hydratedLessons;
    }

    // Sort lessons so the latest JSON file date comes first by default
    store.lessons.sort((a, b) => b.dateKey.localeCompare(a.dateKey));

    // Ensure journeyStartDate covers the earliest JSON file date
    const allDates = [
      store.profile.journeyStartDate || store.activeCycleDateKey,
      ...store.lessons.map((l) => l.dateKey).filter(Boolean),
    ].sort();
    if (allDates[0]) {
      store.profile.journeyStartDate = allDates[0];
    }
  } catch {
    // Keep existing store
  }
  return store;
}

function loadStore(): AtlasStore {
  const nowDateKey = getStudyCycleDateKey(new Date(), DEFAULT_USER_PROFILE.dailyRefreshHour ?? 4);
  const nowWeekKey = getCurrentWeekKey(new Date(), DEFAULT_USER_PROFILE.dailyRefreshHour ?? 4);
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as AtlasStore;
      if (parsed && parsed.profile && Array.isArray(parsed.lessons)) {
        const hydrated = hydrateStoreFromDiskHistoryFiles(parsed, false);
        const enforced = enforceCycleAndMemoryEfficiency(hydrated);
        syncDateHistoryFiles(enforced);
        return enforced;
      }
    }
  } catch (err) {
    console.warn('Initializing fresh local store:', err);
  }

  const initial: AtlasStore = hydrateStoreFromDiskHistoryFiles(
    {
      activeCycleDateKey: nowDateKey,
      activeWeekKey: nowWeekKey,
      profile: { ...DEFAULT_USER_PROFILE },
      lessons: [...HISTORICAL_LESSONS],
      newsArticles: [...INITIAL_NEWS_ARTICLES],
      oneLineBriefs: [...INITIAL_ONE_LINE_BRIEFS],
      currentWeekPapers: [...INITIAL_CURRENT_WEEK_PAPERS].slice(0, 2),
      previousResearchPapers: [...INITIAL_PREVIOUS_PAPERS],
      dailyBook: { ...INITIAL_DAILY_BOOK, dateKey: nowDateKey },
      savedItems: [...INITIAL_SAVED_ITEMS],
      pointsLedger: [...INITIAL_POINTS_LEDGER],
    },
    false
  );
  saveStore(initial);
  return initial;
}

function syncDateHistoryFiles(store: AtlasStore): void {
  try {
    if (!fs.existsSync(PREVIOUS_DATA_DIR)) {
      fs.mkdirSync(PREVIOUS_DATA_DIR, { recursive: true });
    }
    const reviseDateKeys = Object.keys(store.profile.reviseDays || {});
    const allDateKeys = Array.from(
      new Set([
        ...store.lessons.map((l) => l.dateKey).filter(Boolean),
        ...reviseDateKeys,
      ])
    );

    const importedSet = new Set(store.profile.importedDates || []);
    const hiddenSet = new Set(store.profile.hiddenImportedDates || []);
    const hideAll = Boolean(store.profile.hideAllImportedInCalendar);

    allDateKeys.forEach((dateKey) => {
      if (!dateKey || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return;
      const lessonsForDate = store.lessons.filter((l) => l.dateKey === dateKey);
      const reviseRecord = store.profile.reviseDays?.[dateKey] || null;
      if (lessonsForDate.length === 0 && !reviseRecord) return;

      const targetLevel =
        lessonsForDate[0]?.cefrLevel || reviseRecord?.cefrLevel || store.profile.cefrLevel;
      const dayAgg = aggregateLessonsForDate(store.lessons, dateKey, targetLevel);
      const isCurrentActiveDate = dateKey === store.activeCycleDateKey;

      // Read existing file's generatedDate / generatedAt if already saved on disk
      let existingGeneratedDate =
        lessonsForDate[0]?.generatedDate || reviseRecord?.generatedDate || dateKey;
      let existingGeneratedAt =
        lessonsForDate[0]?.generatedAt || reviseRecord?.generatedAt || new Date().toISOString();

      const filePath = path.resolve(PREVIOUS_DATA_DIR, `${dateKey}.json`);
      if (fs.existsSync(filePath)) {
        try {
          const prevRaw = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
          if (prevRaw.generatedDate) existingGeneratedDate = prevRaw.generatedDate;
          if (prevRaw.generatedAt) existingGeneratedAt = prevRaw.generatedAt;
        } catch {
          // Use lesson metadata
        }
      }

      const isImported =
        importedSet.has(dateKey) || lessonsForDate.some((l) => Boolean(l.isImported));
      const isHiddenFromCalendar = (hideAll && isImported) || hiddenSet.has(dateKey);

      const dateSnapshot = {
        dateKey,
        generatedDate: existingGeneratedDate,
        generatedAt: existingGeneratedAt,
        updatedAt: new Date().toISOString(),
        fileName: `${dateKey}.json`,
        folderPath: `/previously_generated_data/${dateKey}.json`,
        cefrLevel: targetLevel,
        isImported,
        isHiddenFromCalendar,
        isReviseDay: Boolean(reviseRecord),
        reviseMode: reviseRecord?.mode || null,
        reviseRecord,
        domainInterests: store.profile.domainInterests,
        activeData: {
          vocabCount: dayAgg.allVocab.length,
          grammarCount: dayAgg.allGrammar.length,
          exercisesCount: dayAgg.allExercises.length,
          vocab: dayAgg.allVocab,
          grammar: dayAgg.allGrammar,
          phrases: dayAgg.allPhrases,
          exercises: dayAgg.allExercises,
          scoreCorrect: dayAgg.totalScoreCorrect,
          scoreTotal: dayAgg.totalScoreQuestions,
          accuracyPercent: dayAgg.accuracyPercent,
          newsArticles: isCurrentActiveDate ? store.newsArticles : [],
          oneLineBriefs: isCurrentActiveDate ? store.oneLineBriefs : [],
          dailyBook: isCurrentActiveDate ? store.dailyBook : null,
          extraActiveBooks: isCurrentActiveDate ? store.extraActiveBooks || [] : [],
          dailyFacts: isCurrentActiveDate ? store.dailyFacts || [] : [],
          currentWeekPapers: isCurrentActiveDate ? store.currentWeekPapers : [],
        },
        earlierReplacedData: {
          replacedBatchesCount: dayAgg.previousLessons.length,
          earlierVocabCount: dayAgg.earlierVocab.length,
          earlierGrammarCount: dayAgg.earlierGrammar.length,
          earlierVocab: dayAgg.earlierVocab,
          earlierGrammar: dayAgg.earlierGrammar,
          earlierLessons: dayAgg.previousLessons,
          earlierNewsArticles: isCurrentActiveDate ? store.earlierNewsArticles || [] : [],
          previousBooks: isCurrentActiveDate ? store.previousBooks || [] : [],
          earlierDailyFacts: isCurrentActiveDate ? store.earlierDailyFacts || [] : [],
          previousResearchPapers: isCurrentActiveDate ? store.previousResearchPapers : [],
        },
        lessonsForDate,
      };

      fs.writeFileSync(filePath, JSON.stringify(dateSnapshot, null, 2), 'utf-8');
    });
  } catch (err) {
    console.error('Failed to sync date history files:', err);
  }
}

function listDateHistoryFiles(store?: AtlasStore) {
  try {
    if (!fs.existsSync(PREVIOUS_DATA_DIR)) {
      return [];
    }
    const importedSet = new Set(store?.profile?.importedDates || []);
    const hiddenSet = new Set(store?.profile?.hiddenImportedDates || []);
    const hideAll = Boolean(store?.profile?.hideAllImportedInCalendar);
    const reviseDays = store?.profile?.reviseDays || {};

    const files = fs
      .readdirSync(PREVIOUS_DATA_DIR)
      .filter((f) => f.endsWith('.json'))
      .sort((a, b) => b.localeCompare(a));

    return files.map((fileName) => {
      const fullPath = path.resolve(PREVIOUS_DATA_DIR, fileName);
      const stat = fs.statSync(fullPath);
      const raw = fs.readFileSync(fullPath, 'utf-8');
      const parsed = JSON.parse(raw);
      const dKey = parsed.dateKey || fileName.replace('.json', '');
      const isImported = Boolean(parsed.isImported) || importedSet.has(dKey);
      const isHiddenFromCalendar =
        (hideAll && isImported) || hiddenSet.has(dKey) || Boolean(parsed.isHiddenFromCalendar);
      const reviseRec = reviseDays[dKey] || parsed.reviseRecord || null;

      return {
        dateKey: dKey,
        generatedDate:
          parsed.generatedDate ||
          parsed.generatedAt?.slice?.(0, 10) ||
          parsed.updatedAt?.slice?.(0, 10) ||
          dKey,
        generatedAt: parsed.generatedAt || parsed.updatedAt || stat.mtime.toISOString(),
        fileName,
        folderPath: `/previously_generated_data/${fileName}`,
        sizeKb: Number((stat.size / 1024).toFixed(1)),
        updatedAt: parsed.updatedAt || stat.mtime.toISOString(),
        cefrLevel: parsed.cefrLevel || 'B2',
        isImported,
        isHiddenFromCalendar,
        isReviseDay: Boolean(reviseRec || parsed.isReviseDay),
        reviseMode: reviseRec?.mode || parsed.reviseMode || null,
        reviseTitle: reviseRec?.title || null,
        activeVocabCount: parsed.activeData?.vocabCount ?? 0,
        activeGrammarCount: parsed.activeData?.grammarCount ?? 0,
        earlierVocabCount: parsed.earlierReplacedData?.earlierVocabCount ?? 0,
        replacedBatchesCount: parsed.earlierReplacedData?.replacedBatchesCount ?? 0,
        activeVocabWords: Array.isArray(parsed.activeData?.vocab)
          ? parsed.activeData.vocab.map((v: any) => v.word)
          : [],
        earlierVocabWords: Array.isArray(parsed.earlierReplacedData?.earlierVocab)
          ? parsed.earlierReplacedData.earlierVocab.map((v: any) => v.word)
          : [],
      };
    });
  } catch {
    return [];
  }
}

function saveStore(store: AtlasStore): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    // Compact JSON serialization for memory efficiency
    fs.writeFileSync(STORE_PATH, JSON.stringify(store), 'utf-8');
    // Also save separate date-named files in /previously_generated_data/<YYYY-MM-DD>.json
    syncDateHistoryFiles(store);
  } catch (err) {
    console.error('Failed to write store:', err);
  }
}

function getStorageStats(store: AtlasStore) {
  let sizeBytes = 0;
  try {
    if (fs.existsSync(STORE_PATH)) {
      sizeBytes = fs.statSync(STORE_PATH).size;
    } else {
      sizeBytes = Buffer.byteLength(JSON.stringify(store), 'utf-8');
    }
  } catch {
    sizeBytes = Buffer.byteLength(JSON.stringify(store), 'utf-8');
  }
  const historyFiles = listDateHistoryFiles(store);
  return {
    sizeKb: Number((sizeBytes / 1024).toFixed(1)),
    permanentLessonsCount: store.lessons.length,
    savedItemsCount: store.savedItems.length,
    currentWeekPapersCount: store.currentWeekPapers.length,
    previousResearchCount: store.previousResearchPapers.length,
    ephemeralNewsCount: store.newsArticles.length,
    activeCycleDateKey: store.activeCycleDateKey,
    activeWeekKey: store.activeWeekKey,
    historyFilesCount: historyFiles.length,
    historyFolderPath: '/previously_generated_data',
  };
}

async function fetchTwoArxivPapersForTopics(
  topics: string[],
  weekKey: string
): Promise<ResearchPaperItem[]> {
  try {
    const primaryTopic = topics[0] || 'AI agent sandbox safety';
    const secondaryTopic = topics[1] || 'mathematics theorem proving';
    const searchQ = encodeURIComponent(`all:"${primaryTopic}" OR all:"${secondaryTopic}"`);
    const arxivUrl = `https://export.arxiv.org/api/query?search_query=${searchQ}&sortBy=submittedDate&sortOrder=descending&max_results=2`;
    const resp = await fetch(arxivUrl);
    const xml = await resp.text();

    const entries = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)]
      .slice(0, 2)
      .map((m, idx) => {
        const block = m[1];
        const title =
          block.match(/<title>([\s\S]*?)<\/title>/)?.[1].replace(/\s+/g, ' ').trim() ||
          `Frontier Paper on ${idx === 0 ? primaryTopic : secondaryTopic}`;
        const absUrl =
          block.match(/<id>([\s\S]*?)<\/id>/)?.[1].trim() || 'https://arxiv.org/abs/2412.04984';
        const pdfUrl = absUrl.replace('/abs/', '/pdf/') + '.pdf';
        const summary =
          block.match(/<summary>([\s\S]*?)<\/summary>/)?.[1].replace(/\s+/g, ' ').trim() || '';
        const authors = [...block.matchAll(/<name>([\s\S]*?)<\/name>/g)]
          .map((a) => a[1].trim())
          .slice(0, 4)
          .join(', ');

        const paper: ResearchPaperItem = {
          id: `arxiv-${weekKey}-${idx + 1}`,
          weekKey,
          topic: idx === 0 ? primaryTopic : secondaryTopic,
          title,
          authors: authors || 'arXiv Research Collective',
          publishedDate: `Weekly Slot #${idx + 1} of 2`,
          pdfUrl,
          abstractUrl: absUrl,
          isWildcard:
            title.toLowerCase().includes('sandbox') ||
            title.toLowerCase().includes('agent') ||
            idx === 0,
          executiveSummary: summary.slice(0, 500) + (summary.length > 500 ? '...' : ''),
          keyFindings: [
            'Direct PDF and abstract indexed from official arXiv repository for your weekly 2-paper quota.',
            'Selected based on your custom Research Interests profile.',
          ],
          methodologyNote: 'Empirical & theoretical pre-print retrieved via arXiv API.',
          academicVocab: [
            { word: 'Empirical', meaning: 'Verifiable by observation or experiment.', bengali: 'অভিজ্ঞতালব্ধ' },
            { word: 'Formalism', meaning: 'Strict adherence to symbolic and mathematical rules.', bengali: 'আনুষ্ঠানিক কাঠামো' },
          ],
          isRead: false,
        };
        return paper;
      });

    return entries;
  } catch {
    return [];
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  let store = loadStore();

  // 1. Get complete application state (automatically enforces 4:00 AM daily cycle & memory pruning)
  app.get('/api/state', (_req, res) => {
    store = enforceCycleAndMemoryEfficiency(store);
    res.json({
      ...store,
      historyFiles: listDateHistoryFiles(store),
      storageStats: getStorageStats(store),
    });
  });

  // 1b. Synchronize full client state to local project store + /previously_generated_data/<YYYY-MM-DD>.json
  app.post('/api/state/sync', (req, res) => {
    const incoming = req.body as Partial<AtlasStore>;
    if (incoming && typeof incoming === 'object') {
      if (incoming.activeCycleDateKey) store.activeCycleDateKey = incoming.activeCycleDateKey;
      if (incoming.profile) {
        store.profile = {
          ...store.profile,
          ...incoming.profile,
        };
      }
      if (Array.isArray(incoming.lessons)) store.lessons = incoming.lessons;
      if (Array.isArray(incoming.newsArticles)) store.newsArticles = incoming.newsArticles;
      if (Array.isArray(incoming.earlierNewsArticles))
        store.earlierNewsArticles = incoming.earlierNewsArticles;
      if (Array.isArray(incoming.oneLineBriefs)) store.oneLineBriefs = incoming.oneLineBriefs;
      if (Array.isArray(incoming.currentWeekPapers))
        store.currentWeekPapers = incoming.currentWeekPapers;
      if (Array.isArray(incoming.previousResearchPapers))
        store.previousResearchPapers = incoming.previousResearchPapers;
      if (incoming.dailyBook) store.dailyBook = incoming.dailyBook;
      if (Array.isArray(incoming.extraActiveBooks))
        store.extraActiveBooks = incoming.extraActiveBooks;
      if (Array.isArray(incoming.previousBooks)) store.previousBooks = incoming.previousBooks;
      if (Array.isArray(incoming.dailyFacts)) store.dailyFacts = incoming.dailyFacts;
      if (Array.isArray(incoming.earlierDailyFacts))
        store.earlierDailyFacts = incoming.earlierDailyFacts;
      if (Array.isArray(incoming.savedItems)) store.savedItems = incoming.savedItems;
      if (Array.isArray(incoming.pointsLedger)) store.pointsLedger = incoming.pointsLedger;
      saveStore(store);
    }
    res.json({
      ok: true,
      historyFiles: listDateHistoryFiles(store),
      storageStats: getStorageStats(store),
    });
  });

  // 1c. List all date-named files in /previously_generated_data/<YYYY-MM-DD>.json
  app.get('/api/history-files', (_req, res) => {
    syncDateHistoryFiles(store);
    res.json({
      folderPath: '/previously_generated_data',
      files: listDateHistoryFiles(store),
    });
  });

  // 1d. Get a specific date-named file from /previously_generated_data/<dateKey>.json
  app.get('/api/history-files/:dateKey', (req, res) => {
    const cleanDate = String(req.params.dateKey || '').replace(/[^0-9-]/g, '');
    const filePath = path.resolve(PREVIOUS_DATA_DIR, `${cleanDate}.json`);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: `No saved file for date ${cleanDate}` });
    }
    try {
      const raw = fs.readFileSync(filePath, 'utf-8');
      return res.json(JSON.parse(raw));
    } catch {
      return res.status(500).json({ error: 'Failed to read date archive file' });
    }
  });

  // 1e. DELETE a specific date-named file from /previously_generated_data/<dateKey>.json -> Moves to 1-Month (30-Day) Trash
  app.delete('/api/history-files/:dateKey', (req, res) => {
    const cleanDate = String(req.params.dateKey || '').replace(/[^0-9-]/g, '');
    if (!cleanDate) {
      return res.status(400).json({ error: 'Invalid dateKey' });
    }

    const filePath = path.resolve(PREVIOUS_DATA_DIR, `${cleanDate}.json`);
    let rawArchiveJson: Record<string, any> | undefined;
    if (fs.existsSync(filePath)) {
      try {
        rawArchiveJson = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
      } catch {
        // Fallback to lessons snapshot
      }
      try {
        fs.unlinkSync(filePath);
      } catch (err) {
        console.error('Failed to delete history file:', err);
      }
    }

    const lessonsForDate = store.lessons.filter((l) => l.dateKey === cleanDate);
    const reviseForDate = store.profile.reviseDays?.[cleanDate] || null;

    // Move deleted JSON file into 1-Month (30-Day) Trash so it can be restored in the Revise section
    const trashedItem = createTrashedHistoryFileItem({
      dateKey: cleanDate,
      generatedDate:
        (rawArchiveJson?.generatedDate as string) ||
        lessonsForDate[0]?.generatedDate ||
        reviseForDate?.generatedDate ||
        cleanDate,
      generatedAt:
        (rawArchiveJson?.generatedAt as string) ||
        lessonsForDate[0]?.generatedAt ||
        reviseForDate?.generatedAt ||
        new Date().toISOString(),
      cefrLevel: lessonsForDate[0]?.cefrLevel || store.profile.cefrLevel,
      lessonsForDate,
      reviseRecord: reviseForDate,
      rawArchiveJson,
    });

    try {
      if (!fs.existsSync(TRASH_DATA_DIR)) {
        fs.mkdirSync(TRASH_DATA_DIR, { recursive: true });
      }
      fs.writeFileSync(
        path.resolve(TRASH_DATA_DIR, `${cleanDate}.json`),
        JSON.stringify(trashedItem, null, 2),
        'utf-8'
      );
    } catch {
      // Stored in store.profile.trashedHistoryFiles
    }

    store.profile.trashedHistoryFiles = pruneAndFormatTrashedHistoryFiles([
      trashedItem,
      ...(store.profile.trashedHistoryFiles || []).filter((t) => t.dateKey !== cleanDate),
    ]);

    // Remove lessons, imported date markers, hidden markers, and revise locks for this date from active store
    store.lessons = store.lessons.filter((l) => l.dateKey !== cleanDate);
    store.profile.importedDates = (store.profile.importedDates || []).filter(
      (d) => d !== cleanDate
    );
    store.profile.hiddenImportedDates = (store.profile.hiddenImportedDates || []).filter(
      (d) => d !== cleanDate
    );
    if (store.profile.reviseDays && store.profile.reviseDays[cleanDate]) {
      const nextRevise = { ...store.profile.reviseDays };
      delete nextRevise[cleanDate];
      store.profile.reviseDays = nextRevise;
    }

    // Clear generatedCycles keys for that date
    if (store.profile.generatedCycles) {
      const nextCycles: Record<string, string> = {};
      Object.entries(store.profile.generatedCycles).forEach(([k, v]) => {
        if (!k.startsWith(`${cleanDate}_`)) {
          nextCycles[k] = v;
        }
      });
      store.profile.generatedCycles = nextCycles;
    }

    saveStore(store);
    return res.json({
      ok: true,
      deletedDateKey: cleanDate,
      trashedItem,
      profile: store.profile,
      lessons: store.lessons,
      store,
      historyFiles: listDateHistoryFiles(store),
      storageStats: getStorageStats(store),
    });
  });

  // 1e-batch. BATCH DELETE multiple date-named JSON files from /previously_generated_data/ -> Moves all selected files to 1-Month Trash atomically
  app.post('/api/history-files/delete-batch', (req, res) => {
    const { dateKeys = [] } = (req.body || {}) as { dateKeys?: string[] };
    const cleanDates = Array.from(
      new Set(
        (Array.isArray(dateKeys) ? dateKeys : [])
          .map((d) => String(d || '').replace(/[^0-9-]/g, ''))
          .filter(Boolean)
      )
    );
    if (cleanDates.length === 0) {
      return res.status(400).json({ error: 'No valid dateKeys provided' });
    }

    const newTrashedItems = cleanDates.map((cleanDate) => {
      const filePath = path.resolve(PREVIOUS_DATA_DIR, `${cleanDate}.json`);
      let rawArchiveJson: Record<string, any> | undefined;
      if (fs.existsSync(filePath)) {
        try {
          rawArchiveJson = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
        } catch {
          // Fallback to lessons snapshot
        }
        try {
          fs.unlinkSync(filePath);
        } catch (err) {
          console.error('Failed to delete history file:', err);
        }
      }

      const lessonsForDate = store.lessons.filter((l) => l.dateKey === cleanDate);
      const reviseForDate = store.profile.reviseDays?.[cleanDate] || null;
      const item = createTrashedHistoryFileItem({
        dateKey: cleanDate,
        generatedDate:
          (rawArchiveJson?.generatedDate as string) ||
          lessonsForDate[0]?.generatedDate ||
          reviseForDate?.generatedDate ||
          cleanDate,
        generatedAt:
          (rawArchiveJson?.generatedAt as string) ||
          lessonsForDate[0]?.generatedAt ||
          reviseForDate?.generatedAt ||
          new Date().toISOString(),
        cefrLevel: lessonsForDate[0]?.cefrLevel || store.profile.cefrLevel,
        lessonsForDate,
        reviseRecord: reviseForDate,
        rawArchiveJson,
      });

      try {
        if (!fs.existsSync(TRASH_DATA_DIR)) {
          fs.mkdirSync(TRASH_DATA_DIR, { recursive: true });
        }
        fs.writeFileSync(
          path.resolve(TRASH_DATA_DIR, `${cleanDate}.json`),
          JSON.stringify(item, null, 2),
          'utf-8'
        );
      } catch {
        // Stored in store.profile.trashedHistoryFiles
      }
      return item;
    });

    const dateSet = new Set(cleanDates);
    store.profile.trashedHistoryFiles = pruneAndFormatTrashedHistoryFiles([
      ...newTrashedItems,
      ...(store.profile.trashedHistoryFiles || []).filter((t) => !dateSet.has(t.dateKey)),
    ]);

    store.lessons = store.lessons.filter((l) => !dateSet.has(l.dateKey));
    store.profile.importedDates = (store.profile.importedDates || []).filter(
      (d) => !dateSet.has(d)
    );
    store.profile.hiddenImportedDates = (store.profile.hiddenImportedDates || []).filter(
      (d) => !dateSet.has(d)
    );
    if (store.profile.reviseDays) {
      const nextRevise = { ...store.profile.reviseDays };
      cleanDates.forEach((dk) => {
        delete nextRevise[dk];
      });
      store.profile.reviseDays = nextRevise;
    }
    if (store.profile.generatedCycles) {
      const nextCycles: Record<string, string> = {};
      Object.entries(store.profile.generatedCycles).forEach(([k, v]) => {
        if (!cleanDates.some((dk) => k.startsWith(`${dk}_`))) {
          nextCycles[k] = v;
        }
      });
      store.profile.generatedCycles = nextCycles;
    }

    saveStore(store);
    return res.json({
      ok: true,
      deletedDateKeys: cleanDates,
      trashedItems: newTrashedItems,
      profile: store.profile,
      lessons: store.lessons,
      historyFiles: listDateHistoryFiles(store),
      storageStats: getStorageStats(store),
    });
  });

  // 1e-2. RESTORE a deleted JSON file from the 1-Month Trash back into /previously_generated_data/ and Calendar
  app.post('/api/history-files/trash/:dateKey/restore', (req, res) => {
    const cleanDate = String(req.params.dateKey || '').replace(/[^0-9-]/g, '');
    const currentTrash = pruneAndFormatTrashedHistoryFiles(
      store.profile.trashedHistoryFiles
    );
    const found = currentTrash.find((t) => t.dateKey === cleanDate);
    if (!found) {
      return res.status(404).json({ error: `No trashed JSON file found for ${cleanDate}` });
    }

    if (Array.isArray(found.lessonsSnapshot) && found.lessonsSnapshot.length > 0) {
      const existingOther = store.lessons.filter((l) => l.dateKey !== cleanDate);
      store.lessons = [...found.lessonsSnapshot, ...existingOther];
    } else if (found.rawArchiveJson) {
      const normalized = normalizeImportedDateArchive(
        found.rawArchiveJson,
        found.fileName,
        cleanDate,
        found.cefrLevel
      );
      if (normalized && normalized.lessonsForDate.length > 0) {
        const existingOther = store.lessons.filter((l) => l.dateKey !== cleanDate);
        store.lessons = [...normalized.lessonsForDate, ...existingOther];
      }
    }

    if (found.reviseRecordSnapshot) {
      store.profile.reviseDays = {
        ...(store.profile.reviseDays || {}),
        [cleanDate]: found.reviseRecordSnapshot,
      };
    }

    if (cleanDate < (store.profile.journeyStartDate || store.activeCycleDateKey)) {
      store.profile.journeyStartDate = cleanDate;
    }

    store.profile.trashedHistoryFiles = currentTrash.filter((t) => t.dateKey !== cleanDate);

    try {
      const trashFilePath = path.resolve(TRASH_DATA_DIR, `${cleanDate}.json`);
      if (fs.existsSync(trashFilePath)) {
        fs.unlinkSync(trashFilePath);
      }
    } catch {
      // Cleaned from store
    }

    saveStore(store);
    return res.json({
      ok: true,
      restoredDateKey: cleanDate,
      profile: store.profile,
      lessons: store.lessons,
      historyFiles: listDateHistoryFiles(store),
      storageStats: getStorageStats(store),
    });
  });

  // 1e-3. PERMANENTLY DELETE a JSON file from the 1-Month Trash before its 30-day expiration
  app.delete('/api/history-files/trash/:dateKey', (req, res) => {
    const cleanDate = String(req.params.dateKey || '').replace(/[^0-9-]/g, '');
    store.profile.trashedHistoryFiles = pruneAndFormatTrashedHistoryFiles(
      store.profile.trashedHistoryFiles
    ).filter((t) => t.dateKey !== cleanDate);

    try {
      const trashFilePath = path.resolve(TRASH_DATA_DIR, `${cleanDate}.json`);
      if (fs.existsSync(trashFilePath)) {
        fs.unlinkSync(trashFilePath);
      }
    } catch {
      // Cleaned from store
    }

    saveStore(store);
    return res.json({
      ok: true,
      purgedDateKey: cleanDate,
      profile: store.profile,
      historyFiles: listDateHistoryFiles(store),
    });
  });

  // 1e-4. BATCH PERMANENTLY DELETE single, multiple, or ALL JSON files from Trash forever
  app.post('/api/history-files/trash/purge-batch', (req, res) => {
    const { dateKeys = [], purgeAll = false } = (req.body || {}) as {
      dateKeys?: string[];
      purgeAll?: boolean;
    };
    const currentTrash = pruneAndFormatTrashedHistoryFiles(
      store.profile.trashedHistoryFiles
    );
    const targetDates = purgeAll
      ? currentTrash.map((t) => t.dateKey)
      : Array.from(
          new Set(
            (Array.isArray(dateKeys) ? dateKeys : []).map((d) =>
              String(d || '').replace(/[^0-9-]/g, '')
            )
          )
        ).filter(Boolean);

    const targetSet = new Set(targetDates);
    store.profile.trashedHistoryFiles = currentTrash.filter(
      (t) => !targetSet.has(t.dateKey)
    );

    targetDates.forEach((cleanDate) => {
      try {
        const trashFilePath = path.resolve(TRASH_DATA_DIR, `${cleanDate}.json`);
        if (fs.existsSync(trashFilePath)) {
          fs.unlinkSync(trashFilePath);
        }
      } catch {
        // Cleaned from store
      }
    });

    saveStore(store);
    return res.json({
      ok: true,
      purgedDateKeys: targetDates,
      profile: store.profile,
      historyFiles: listDateHistoryFiles(store),
    });
  });

  // 1f. IMPORT & SYNC a folder / batch of previously generated JSON files into /previously_generated_data/ and align Calendar dates
  app.post('/api/history-files/import-sync', (req, res) => {
    store = enforceCycleAndMemoryEfficiency(store);
    const {
      files = [],
      conflictStrategy = 'merge_dedup',
      hideImportedOnCalendar = false,
    } = req.body as {
      files: { fileName?: string; content?: any; rawContent?: any }[];
      conflictStrategy?: ImportConflictStrategy;
      hideImportedOnCalendar?: boolean;
    };

    if (!Array.isArray(files) || files.length === 0) {
      return res.status(400).json({ error: 'No JSON files provided to import.' });
    }

    let importedCount = 0;
    let conflictResolvedCount = 0;
    const newlyImportedDates: string[] = [];

    files.forEach((fileObj, idx) => {
      let parsedContent = fileObj.content ?? fileObj.rawContent;
      if (typeof parsedContent === 'string') {
        try {
          parsedContent = JSON.parse(parsedContent);
        } catch {
          return;
        }
      }
      const normalized = normalizeImportedDateArchive(
        parsedContent,
        fileObj.fileName || `imported-${idx}.json`,
        store.activeCycleDateKey,
        store.profile.cefrLevel
      );
      if (!normalized) return;

      const mergeResult = mergeImportedLessonsWithStrategy(
        store.lessons,
        normalized.lessonsForDate,
        normalized.dateKey,
        conflictStrategy
      );
      store.lessons = mergeResult.mergedLessons;
      if (mergeResult.hadSameDateConflict) {
        conflictResolvedCount += 1;
      }

      if (normalized.reviseRecord) {
        store.profile.reviseDays = {
          ...(store.profile.reviseDays || {}),
          [normalized.dateKey]: normalized.reviseRecord,
        };
      }

      newlyImportedDates.push(normalized.dateKey);
      importedCount += 1;
    });

    if (newlyImportedDates.length > 0) {
      const updatedImportedDates = Array.from(
        new Set([...(store.profile.importedDates || []), ...newlyImportedDates])
      );
      store.profile.importedDates = updatedImportedDates;

      if (hideImportedOnCalendar) {
        store.profile.hiddenImportedDates = Array.from(
          new Set([...(store.profile.hiddenImportedDates || []), ...newlyImportedDates])
        );
      }

      // Align journeyStartDate with earliest imported date so Calendar dates become selectable
      const allDates = [
        store.profile.journeyStartDate || store.activeCycleDateKey,
        ...newlyImportedDates,
      ].sort();
      store.profile.journeyStartDate = allDates[0];
    }

    saveStore(store);
    return res.json({
      ok: true,
      importedCount,
      conflictResolvedCount,
      importedDates: newlyImportedDates,
      conflictStrategy,
      lessons: store.lessons,
      profile: store.profile,
      store,
      historyFiles: listDateHistoryFiles(store),
      storageStats: getStorageStats(store),
    });
  });

  // 1g. Toggle hiding imported data from the Calendar (per date or globally)
  app.post('/api/history-files/toggle-hide', (req, res) => {
    const { dateKey, hideAll } = req.body as {
      dateKey?: string;
      hideAll?: boolean;
    };

    if (typeof hideAll === 'boolean') {
      store.profile.hideAllImportedInCalendar = hideAll;
    }

    if (dateKey) {
      const currentHidden = new Set(store.profile.hiddenImportedDates || []);
      if (currentHidden.has(dateKey)) {
        currentHidden.delete(dateKey);
      } else {
        currentHidden.add(dateKey);
      }
      store.profile.hiddenImportedDates = Array.from(currentHidden);
    }

    saveStore(store);
    return res.json({
      ok: true,
      profile: store.profile,
      historyFiles: listDateHistoryFiles(store),
    });
  });

  // 1h. Save a Weekly (past 6 days) or Monthly (past 29 days) Revise Session for a date (locks English Academy generation on that date)
  app.post('/api/revise/save', (req, res) => {
    store = enforceCycleAndMemoryEfficiency(store);
    const bodyObj = req.body as {
      reviseRecord?: ReviseSessionRecord;
      record?: ReviseSessionRecord;
    };
    const reviseRecord = bodyObj.reviseRecord || bodyObj.record;
    if (!reviseRecord || !reviseRecord.dateKey) {
      return res.status(400).json({ error: 'Invalid revise session record' });
    }

    store.profile.reviseDays = {
      ...(store.profile.reviseDays || {}),
      [reviseRecord.dateKey]: reviseRecord,
    };

    const ptResult = awardTaskPoints(store.pointsLedger, store.profile.xpPoints, {
      taskKey: `${reviseRecord.dateKey}_REVISE_${reviseRecord.mode.toUpperCase()}`,
      taskType: 'COMPLETE_REVISE',
      label:
        reviseRecord.mode === 'monthly'
          ? `30-Day Grand Revise & Timed Exam (${reviseRecord.dateKey})`
          : `Weekly 6-Day Recall & Story Revise (${reviseRecord.dateKey})`,
      dateKey: reviseRecord.dateKey,
      bonusPoints: (reviseRecord.scoreCorrect || 0) * 5,
    });

    store.pointsLedger = ptResult.updatedLedger;
    store.profile.xpPoints = ptResult.newXp;

    saveStore(store);
    return res.json({
      ok: true,
      reviseRecord,
      pointsAwarded: ptResult.pointsAwarded,
      profile: store.profile,
      pointsLedger: store.pointsLedger,
      historyFiles: listDateHistoryFiles(store),
      storageStats: getStorageStats(store),
    });
  });

  // 1i. Unlock / Remove Revise Day lock from a date (if user wants to re-enable English Academy on that date)
  app.delete('/api/revise/:dateKey', (req, res) => {
    const cleanDate = String(req.params.dateKey || '').replace(/[^0-9-]/g, '');
    if (store.profile.reviseDays && store.profile.reviseDays[cleanDate]) {
      const nextRevise = { ...store.profile.reviseDays };
      delete nextRevise[cleanDate];
      store.profile.reviseDays = nextRevise;
      saveStore(store);
    }
    return res.json({
      ok: true,
      profile: store.profile,
      historyFiles: listDateHistoryFiles(store),
    });
  });

  // 2. Update user profile & domain interests
  app.post('/api/profile', (req, res) => {
    store = enforceCycleAndMemoryEfficiency(store);
    const updates = req.body as Partial<UserProfile>;
    store.profile = {
      ...store.profile,
      ...updates,
      domainInterests: updates.domainInterests
        ? { ...store.profile.domainInterests, ...updates.domainInterests }
        : store.profile.domainInterests,
    };
    if (updates.domainInterests?.news) {
      store.profile.interests = updates.domainInterests.news;
    } else if (updates.interests) {
      store.profile.domainInterests.news = updates.interests;
    }
    saveStore(store);
    res.json({
      profile: store.profile,
      storageStats: getStorageStats(store),
    });
  });

  // 3. MASTER "Teach Me Today's Lesson" Daily Cycle Endpoint:
  // Brings ALL LLM-assisted data (5 Vocab, 5 Grammar, 10 Exercises, Rewritten News, Daily Book Knowledge, & Weekly 2 Research Papers)
  // Once per day (4:00 AM boundary) for every CEFR level!
  app.post('/api/daily-cycle/teach-me', async (req, res) => {
    store = enforceCycleAndMemoryEfficiency(store);
    const {
      cefrLevel = store.profile.cefrLevel,
      forceRegenerate = false,
      batchMode = 'sync',
      currentDisplayedWord,
      avoidLeadWords: clientAvoidWords,
      domainInterests: incomingInterests,
      dateKey: clientDateKey,
      dailyRefreshHour: clientRefreshHour,
    } = req.body as {
      cefrLevel?: CefrLevel;
      forceRegenerate?: boolean;
      batchMode?: 'sync' | 'more';
      currentDisplayedWord?: string;
      avoidLeadWords?: string[];
      domainInterests?: DomainInterests;
      dateKey?: string;
      dailyRefreshHour?: number;
    };

    if (typeof clientRefreshHour === 'number') {
      store.profile.dailyRefreshHour = clientRefreshHour;
    }
    const dateKey = clientDateKey || store.activeCycleDateKey;
    store.activeCycleDateKey = dateKey;
    const weekKey = store.activeWeekKey;
    const cycleKey = `${dateKey}_${cefrLevel}`;

    store.profile.cefrLevel = cefrLevel;
    if (incomingInterests) {
      store.profile.domainInterests = {
        ...store.profile.domainInterests,
        ...incomingInterests,
      };
      if (Array.isArray(incomingInterests.news) && incomingInterests.news.length > 0) {
        store.profile.interests = incomingInterests.news;
      }
    }

    const existingLessonsTodayForLevel = store.lessons.filter(
      (l) => l.dateKey === dateKey && l.cefrLevel === cefrLevel
    );
    const totalLessonsToday = store.lessons.filter((l) => l.dateKey === dateKey).length;
    const alreadyGeneratedForLevelToday =
      Boolean(store.profile.generatedCycles[cycleKey]) && existingLessonsTodayForLevel.length > 0;
    const canForceRefresh = Boolean(forceRegenerate || store.profile.allowManualRefresh);

    if (alreadyGeneratedForLevelToday && !canForceRefresh) {
      return res.json({
        alreadyGeneratedToday: true,
        cycleKey,
        dateKey,
        cefrLevel,
        lesson: existingLessonsTodayForLevel[0],
        lessons: store.lessons,
        newsArticles: store.newsArticles,
        oneLineBriefs: store.oneLineBriefs,
        dailyBook: store.dailyBook,
        previousBooks: store.previousBooks || [],
        dailyFacts: store.dailyFacts || INITIAL_DAILY_FACTS,
        currentWeekPapers: store.currentWeekPapers,
        previousResearchPapers: store.previousResearchPapers,
        profile: store.profile,
        storageStats: getStorageStats(store),
        notice: `Synced ${cefrLevel}. Enable Manual in Settings to generate another batch.`,
      });
    }

    store.syncCounter = (store.syncCounter || 0) + 1;
    const syncBatchIndex = store.syncCounter;
    const avoidLeadWords = Array.from(
      new Set(
        [
          ...(Array.isArray(clientAvoidWords) ? clientAvoidWords : []),
          currentDisplayedWord,
          ...store.lessons.slice(0, 4).flatMap((l) => l.vocab.map((v) => v.word)),
        ].filter((w): w is string => Boolean(w))
      )
    );

    const di: DomainInterests =
      store.profile.domainInterests || DEFAULT_USER_PROFILE.domainInterests;

    const applyLocalSeedSync = () => {
      const bundle = generateDynamicSeedEcosystem(
        cefrLevel,
        dateKey,
        weekKey,
        syncBatchIndex,
        avoidLeadWords,
        di,
        batchMode
      );

      // 1. Prepend new lesson with batchMode ('sync' replaces active and pushes old to earlier; 'more' adds +5 to active)
      store.lessons.unshift(bundle.lesson);

      // 2. Update news articles
      if (batchMode === 'more') {
        store.newsArticles = [...store.newsArticles, ...bundle.newsArticles].slice(0, 15);
      } else {
        store.newsArticles = bundle.newsArticles;
      }
      store.oneLineBriefs = bundle.oneLineBriefs;

      // 3. Set new daily book and push old daily book to previousBooks if syncing again
      if (totalLessonsToday > 0 && store.dailyBook && batchMode === 'sync') {
        store.previousBooks = [
          store.dailyBook,
          ...(store.previousBooks || []).filter((b) => b.bookTitle !== store.dailyBook.bookTitle),
        ].slice(0, 10);
      }
      store.dailyBook = bundle.dailyBook;

      // 4. Update daily facts
      if (batchMode === 'more') {
        store.dailyFacts = [...(store.dailyFacts || []), ...bundle.dailyFacts].slice(0, 15);
      } else {
        store.dailyFacts = bundle.dailyFacts;
      }

      // 5. Rotate research papers on manual refresh / multi-sync
      if (totalLessonsToday > 0 || incomingInterests) {
        const archived = [...store.currentWeekPapers, ...store.previousResearchPapers];
        const uniqueArchive = Array.from(
          new Map(archived.map((item) => [item.title, item])).values()
        ).slice(0, 30);
        store.currentWeekPapers = bundle.researchPapers.slice(0, 2);
        store.previousResearchPapers = uniqueArchive.filter(
          (p) => !store.currentWeekPapers.some((c) => c.title === p.title)
        );
      }

      if (store.profile.streakDays === 0) {
        store.profile.streakDays = 1;
      }
      store.profile.generatedCycles[cycleKey] = new Date().toISOString();
      saveStore(store);

      const dayAgg = aggregateLessonsForDate(store.lessons, dateKey, cefrLevel);

      return {
        alreadyGeneratedToday: false,
        cycleKey,
        dateKey,
        cefrLevel,
        lesson: bundle.lesson,
        lessons: store.lessons,
        newsArticles: store.newsArticles,
        oneLineBriefs: store.oneLineBriefs,
        dailyBook: store.dailyBook,
        previousBooks: store.previousBooks || [],
        dailyFacts: store.dailyFacts,
        currentWeekPapers: store.currentWeekPapers,
        previousResearchPapers: store.previousResearchPapers,
        profile: store.profile,
        storageStats: getStorageStats(store),
        notice:
          batchMode === 'more'
            ? `Added +5 More ${cefrLevel} Vocab (${dayAgg.allVocab.length} active vocab saved in Calendar).`
            : `Synced 5 new ${cefrLevel} Vocab (${dayAgg.allVocab.length} active vocab · ${dayAgg.earlierVocab.length} in collapsed Earlier Data).`,
      };
    };

    return res.json(applyLocalSeedSync());
  });

  // 3b. Manual LLM Response Auto-Spread Endpoint:
  // Accepts a parsed manual LLM payload from the client and spreads it across the server store
  app.post('/api/daily-cycle/manual-import', (req, res) => {
    store = enforceCycleAndMemoryEfficiency(store);
    const {
      payload,
      batchMode = 'sync',
      cefrLevel = store.profile.cefrLevel,
    } = req.body as {
      payload: {
        lesson?: DailyLesson | null;
        newsArticles?: NewsArticle[];
        oneLineBriefs?: OneLineBrief[];
        dailyBook?: BookWisdomItem | null;
        dailyFacts?: DailyFact[];
        researchPapers?: ResearchPaperItem[];
      };
      batchMode?: 'sync' | 'more';
      cefrLevel?: CefrLevel;
    };

    if (!payload || typeof payload !== 'object') {
      return res.status(400).json({ error: 'Invalid manual payload' });
    }

    const dateKey = store.activeCycleDateKey;
    const lockCheck = isDateLockedForAcademyByRevise(
      dateKey,
      store.profile.reviseDays,
      store.lessons,
      store.profile.cefrLevel
    );
    if (lockCheck.isLocked) {
      return res.status(409).json({
        error: `${dateKey} is saved as a ${
          lockCheck.reviseRecord?.mode === 'monthly' ? '30-Day Exam Revise Day' : 'Weekly Revise Day'
        } in the Calendar. Regular English Academy generation is locked for this date.`,
        isReviseLocked: true,
        reviseRecord: lockCheck.reviseRecord,
      });
    }

    const cycleKey = `${dateKey}_${cefrLevel}`;
    store.profile.cefrLevel = cefrLevel;

    if (payload.lesson) {
      const incomingLesson: DailyLesson = {
        ...payload.lesson,
        dateKey,
        generatedDate: payload.lesson.generatedDate || dateKey,
        generatedAt: payload.lesson.generatedAt || new Date().toISOString(),
        cefrLevel,
        batchMode,
      };
      store.lessons = [
        incomingLesson,
        ...store.lessons.filter((l) => l.id !== incomingLesson.id),
      ];
    }

    if (Array.isArray(payload.newsArticles) && payload.newsArticles.length > 0) {
      if (batchMode === 'more') {
        store.newsArticles = [...store.newsArticles, ...payload.newsArticles].slice(0, 15);
      } else {
        store.earlierNewsArticles = [
          ...store.newsArticles,
          ...(store.earlierNewsArticles || []),
        ].slice(0, 15);
        store.newsArticles = payload.newsArticles;
      }
    }

    if (Array.isArray(payload.oneLineBriefs) && payload.oneLineBriefs.length > 0) {
      store.oneLineBriefs = payload.oneLineBriefs;
    }

    if (payload.dailyBook) {
      if (batchMode === 'more') {
        store.extraActiveBooks = [
          ...(store.extraActiveBooks || []),
          { ...payload.dailyBook, dateKey, batchMode },
        ];
      } else {
        if (store.dailyBook) {
          store.previousBooks = [
            store.dailyBook,
            ...(store.extraActiveBooks || []),
            ...(store.previousBooks || []).filter(
              (b) => b.bookTitle !== store.dailyBook.bookTitle
            ),
          ].slice(0, 10);
        }
        store.extraActiveBooks = [];
        store.dailyBook = {
          ...payload.dailyBook,
          dateKey,
          batchMode,
        };
      }
    }

    if (Array.isArray(payload.dailyFacts) && payload.dailyFacts.length > 0) {
      if (batchMode === 'more') {
        store.dailyFacts = [...(store.dailyFacts || []), ...payload.dailyFacts].slice(0, 15);
      } else {
        store.earlierDailyFacts = [
          ...(store.dailyFacts || []),
          ...(store.earlierDailyFacts || []),
        ].slice(0, 15);
        store.dailyFacts = payload.dailyFacts;
      }
    }

    if (Array.isArray(payload.researchPapers) && payload.researchPapers.length > 0) {
      if (batchMode === 'more') {
        store.currentWeekPapers = [...store.currentWeekPapers, ...payload.researchPapers];
      } else {
        const archived = [...store.currentWeekPapers, ...store.previousResearchPapers];
        const uniqueArchive = Array.from(
          new Map(archived.map((item) => [item.title, item])).values()
        ).slice(0, 30);
        store.currentWeekPapers = payload.researchPapers;
        store.previousResearchPapers = uniqueArchive.filter(
          (p) => !store.currentWeekPapers.some((c) => c.title === p.title)
        );
      }
    }

    store.profile.streakDays = Math.max(1, store.profile.streakDays);
    store.profile.generatedCycles[cycleKey] = new Date().toISOString();
    saveStore(store);

    return res.json({
      ok: true,
      store,
      historyFiles: listDateHistoryFiles(store),
      storageStats: getStorageStats(store),
    });
  });

  // Legacy lesson generate route routed to same store logic
  app.post('/api/lesson/generate', async (req, res) => {
    const { cefrLevel = store.profile.cefrLevel } = req.body;
    const dateKey = store.activeCycleDateKey;
    const existing = store.lessons.find(
      (l) => l.dateKey === dateKey && l.cefrLevel === cefrLevel
    );
    if (existing) {
      return res.json({ lesson: existing, cached: true });
    }
    const seeded = getSeedLessonForLevel(cefrLevel, dateKey);
    store.lessons.unshift(seeded);
    saveStore(store);
    return res.json({ lesson: seeded, cached: true });
  });

  // 4. Award Task Points (Reading Vocab, Reading Grammar, Exercises, News, Research, Book)
  app.post('/api/points/award', (req, res) => {
    store = enforceCycleAndMemoryEfficiency(store);
    const { taskKey, taskType, label, bonusPoints = 0 } = req.body as {
      taskKey: string;
      taskType: PointTaskType;
      label: string;
      bonusPoints?: number;
    };

    const result = awardTaskPoints(store.pointsLedger, store.profile.xpPoints, {
      taskKey,
      taskType,
      label,
      dateKey: store.activeCycleDateKey,
      bonusPoints,
    });

    store.pointsLedger = result.updatedLedger;
    store.profile.xpPoints = result.newXp;

    // Mark domain flags if applicable
    const todayLesson = store.lessons.find(
      (l) =>
        l.dateKey === store.activeCycleDateKey && l.cefrLevel === store.profile.cefrLevel
    );
    if (todayLesson) {
      if (taskType === 'READ_VOCAB') todayLesson.vocabCompleted = true;
      if (taskType === 'READ_GRAMMAR') todayLesson.grammarCompleted = true;
    }
    if (taskType === 'READ_BOOK') {
      store.dailyBook.isRead = true;
    }

    saveStore(store);
    res.json({
      ...result,
      profile: store.profile,
      pointsLedger: store.pointsLedger,
      dailyBook: store.dailyBook,
      storageStats: getStorageStats(store),
    });
  });

  // 5. Submit Exercise Score & Update Calendar + Points Ledger
  app.post('/api/lesson/score', (req, res) => {
    store = enforceCycleAndMemoryEfficiency(store);
    const { lessonId, scoreCorrect, scoreTotal, userAnswers } = req.body as {
      lessonId: string;
      scoreCorrect: number;
      scoreTotal: number;
      userAnswers?: Record<number, number>;
    };

    const lesson = store.lessons.find((l) => l.id === lessonId);
    if (lesson) {
      lesson.scoreCorrect = scoreCorrect;
      lesson.scoreTotal = scoreTotal;
      lesson.userAnswers = userAnswers;
      lesson.completedAt = new Date().toISOString();
    }

    const ptResult = awardTaskPoints(store.pointsLedger, store.profile.xpPoints, {
      taskKey: `${store.activeCycleDateKey}_${store.profile.cefrLevel}_COMPLETE_EXERCISES`,
      taskType: 'COMPLETE_EXERCISES',
      label: `Completed 10 Exercises (${scoreCorrect}/${scoreTotal} Correct)`,
      dateKey: store.activeCycleDateKey,
      bonusPoints: scoreCorrect * 5,
    });

    store.pointsLedger = ptResult.updatedLedger;
    store.profile.xpPoints = ptResult.newXp;
    saveStore(store);

    res.json({
      lesson,
      profile: store.profile,
      pointsLedger: store.pointsLedger,
      pointsAwarded: ptResult.pointsAwarded,
    });
  });

  // 6. Mark News Article Read & Award Points
  app.post('/api/news/read', (req, res) => {
    store = enforceCycleAndMemoryEfficiency(store);
    const { articleId } = req.body as { articleId: string };
    const article = store.newsArticles.find((a) => a.id === articleId);
    if (article) {
      article.isRead = true;
    }

    const ptResult = awardTaskPoints(store.pointsLedger, store.profile.xpPoints, {
      taskKey: `${store.activeCycleDateKey}_READ_NEWS_${articleId}`,
      taskType: 'READ_NEWS',
      label: `Read News: ${article?.title.slice(0, 48) || articleId}...`,
      dateKey: store.activeCycleDateKey,
    });

    store.pointsLedger = ptResult.updatedLedger;
    store.profile.xpPoints = ptResult.newXp;
    saveStore(store);

    res.json({
      newsArticles: store.newsArticles,
      profile: store.profile,
      pointsLedger: store.pointsLedger,
      pointsAwarded: ptResult.pointsAwarded,
    });
  });

  // 6b. Sync Current Academy Vocabulary onto News Articles
  app.post('/api/news/sync-vocab', (req, res) => {
    store = enforceCycleAndMemoryEfficiency(store);
    const { vocab, grammar } = req.body as {
      vocab?: VocabItem[];
      grammar?: GrammarRule[];
    };
    const dayAgg = aggregateLessonsForDate(
      store.lessons,
      store.activeCycleDateKey,
      store.profile.cefrLevel
    );
    const activeVocab =
      Array.isArray(vocab) && vocab.length > 0 ? vocab : dayAgg.allVocab;
    const activeGrammar =
      Array.isArray(grammar) && grammar.length > 0 ? grammar : dayAgg.allGrammar;

    store.newsArticles = applyCurrentVocabToNewsArticles(
      store.newsArticles,
      activeVocab,
      activeGrammar
    );
    saveStore(store);
    res.json({
      newsArticles: store.newsArticles,
      storageStats: getStorageStats(store),
    });
  });

  // 6c. Search Updated News on a Topic and Weave in Current Academy Vocabulary
  app.post('/api/news/search', async (req, res) => {
    store = enforceCycleAndMemoryEfficiency(store);
    const {
      query = 'Global Technology & Economy',
      vocab,
      grammar,
      cefrLevel = store.profile.cefrLevel,
      dateKey = store.activeCycleDateKey,
    } = req.body as {
      query?: string;
      vocab?: VocabItem[];
      grammar?: GrammarRule[];
      cefrLevel?: CefrLevel;
      dateKey?: string;
    };

    const dayAgg = aggregateLessonsForDate(store.lessons, dateKey, cefrLevel);
    const activeVocab =
      Array.isArray(vocab) && vocab.length > 0 ? vocab : dayAgg.allVocab;
    const activeGrammar =
      Array.isArray(grammar) && grammar.length > 0 ? grammar : dayAgg.allGrammar;

    store.syncCounter = (store.syncCounter || 0) + 1;
    const baseBundle = generateDynamicSeedEcosystem(
      cefrLevel,
      dateKey,
      store.activeWeekKey,
      store.syncCounter,
      [],
      {
        ...(store.profile.domainInterests || DEFAULT_USER_PROFILE.domainInterests),
        news: [query, `${query} · Market & Policy`, `${query} · Frontier`],
      },
      'sync'
    );
    const searchedArticles = applyCurrentVocabToNewsArticles(
      baseBundle.newsArticles,
      activeVocab,
      activeGrammar,
      query
    );
    store.newsArticles = searchedArticles;
    saveStore(store);

    res.json({
      newsArticles: store.newsArticles,
      storageStats: getStorageStats(store),
    });
  });

  // 7. Weekly Research Rotation (Sync replaces 2 active & moves old to previousResearchPapers; More adds +2 to active)
  app.post('/api/research/rotate-week', async (req, res) => {
    store = enforceCycleAndMemoryEfficiency(store);
    const { queryTopic, batchMode = 'sync' } = req.body as {
      queryTopic?: string;
      batchMode?: 'sync' | 'more';
    };
    const topics = queryTopic
      ? [queryTopic, ...(store.profile.domainInterests?.research || [])]
      : store.profile.domainInterests?.research || ['AI agent sandbox safety', 'mathematics'];

    const fetched = await fetchTwoArxivPapersForTopics(topics, store.activeWeekKey);
    const fallbackPapers = generateDynamicSeedEcosystem(
      store.profile.cefrLevel,
      store.activeCycleDateKey,
      store.activeWeekKey,
      store.previousResearchPapers.length + store.currentWeekPapers.length + 1,
      [],
      store.profile.domainInterests,
      batchMode
    ).researchPapers;

    const incoming = (fetched.length >= 2 ? fetched.slice(0, 2) : fallbackPapers.slice(0, 2)).map(
      (p, i) => ({
        ...p,
        id: `${p.id}-${batchMode}-${Date.now()}-${i}`,
        batchMode,
      })
    );

    if (batchMode === 'more') {
      store.currentWeekPapers = [...store.currentWeekPapers, ...incoming];
    } else {
      const archived = [...store.currentWeekPapers, ...store.previousResearchPapers];
      const uniqueArchive = Array.from(
        new Map(archived.map((item) => [item.title, item])).values()
      ).slice(0, 30);
      store.currentWeekPapers = incoming;
      store.previousResearchPapers = uniqueArchive.filter(
        (p) => !store.currentWeekPapers.some((c) => c.title === p.title)
      );
    }
    saveStore(store);

    res.json({
      currentWeekPapers: store.currentWeekPapers,
      previousResearchPapers: store.previousResearchPapers,
      storageStats: getStorageStats(store),
    });
  });

  // 8. Toggle Research Paper Read Status & Award Points
  app.post('/api/research/toggle-read', (req, res) => {
    store = enforceCycleAndMemoryEfficiency(store);
    const { paperId } = req.body as { paperId: string };
    let targetPaper =
      store.currentWeekPapers.find((p) => p.id === paperId) ||
      store.previousResearchPapers.find((p) => p.id === paperId);

    let pointsAwarded = 0;
    if (targetPaper) {
      targetPaper.isRead = !targetPaper.isRead;
      if (targetPaper.isRead) {
        const ptResult = awardTaskPoints(store.pointsLedger, store.profile.xpPoints, {
          taskKey: `READ_RESEARCH_${targetPaper.id}`,
          taskType: 'READ_RESEARCH',
          label: `Completed Research Paper: ${targetPaper.title.slice(0, 45)}...`,
          dateKey: store.activeCycleDateKey,
        });
        store.pointsLedger = ptResult.updatedLedger;
        store.profile.xpPoints = ptResult.newXp;
        pointsAwarded = ptResult.pointsAwarded;
      }
      saveStore(store);
    }

    res.json({
      currentWeekPapers: store.currentWeekPapers,
      previousResearchPapers: store.previousResearchPapers,
      profile: store.profile,
      pointsLedger: store.pointsLedger,
      pointsAwarded,
    });
  });

  // 9. Active Production Check: Grade user's custom sentence & award points
  app.post('/api/sentence/evaluate', async (req, res) => {
    store = enforceCycleAndMemoryEfficiency(store);
    const { sentence, targetWordOrRule } = req.body as {
      sentence: string;
      targetWordOrRule: string;
    };

    if (!sentence || !sentence.trim()) {
      return res.status(400).json({ error: 'Please write a sentence to evaluate.' });
    }

    const ptResult = awardTaskPoints(store.pointsLedger, store.profile.xpPoints, {
      taskKey: `${store.activeCycleDateKey}_DRILL_${targetWordOrRule}`,
      taskType: 'SENTENCE_DRILL',
      label: `Active Sentence Production: "${targetWordOrRule}"`,
      dateKey: store.activeCycleDateKey,
    });
    store.pointsLedger = ptResult.updatedLedger;
    store.profile.xpPoints = ptResult.newXp;
    saveStore(store);

    const buildLocalEvaluation = () => {
      const hasTarget = sentence
        .toLowerCase()
        .includes(targetWordOrRule.split(' ')[0].toLowerCase());
      return {
        bandEstimate: hasTarget ? 'IELTS Band 8.0' : 'IELTS Band 7.0',
        feedback: hasTarget
          ? `Strong active usage of "${targetWordOrRule}". Your clause structure is clear and academically grounded.`
          : `Good effort, though try incorporating "${targetWordOrRule}" explicitly with an academic collocation.`,
        c2Upgrade: `Not only has this ${targetWordOrRule.toLowerCase()} framework been mitigating systemic friction, but it has also substantiated long-term efficiency.`,
        pointsAwarded: ptResult.pointsAwarded,
        profile: store.profile,
        pointsLedger: store.pointsLedger,
      };
    };

    return res.json(buildLocalEvaluation());
  });

  // 10. Saved Bookmarks CRUD (Permanent User Vault for News, Books, Vocab, Grammar, Research)
  app.post('/api/saved', (req, res) => {
    store = enforceCycleAndMemoryEfficiency(store);
    const item = req.body as SavedItem;
    const exists = store.savedItems.some((s) => s.title === item.title);
    if (!exists) {
      store.savedItems.unshift({
        ...item,
        id: item.id || `saved-${Date.now()}`,
        savedAt: item.savedAt || store.activeCycleDateKey,
      });
      saveStore(store);
    }
    res.json({
      savedItems: store.savedItems,
      storageStats: getStorageStats(store),
    });
  });

  app.delete('/api/saved/:id', (req, res) => {
    store = enforceCycleAndMemoryEfficiency(store);
    store.savedItems = store.savedItems.filter((s) => s.id !== req.params.id);
    saveStore(store);
    res.json({
      savedItems: store.savedItems,
      storageStats: getStorageStats(store),
    });
  });

  // 11. Reset Progress to Zero while keeping JSON files in /previously_generated_data/ intact
  app.post('/api/reset', (req, res) => {
    const clearFiles = req.query.clearFiles === 'true';
    const refreshHour = 4;
    const nowDateKey = getStudyCycleDateKey(new Date(), refreshHour);
    const nowWeekKey = getCurrentWeekKey(new Date(), refreshHour);

    if (clearFiles) {
      try {
        if (fs.existsSync(PREVIOUS_DATA_DIR)) {
          fs.readdirSync(PREVIOUS_DATA_DIR)
            .filter((f) => f.endsWith('.json'))
            .forEach((f) => fs.unlinkSync(path.resolve(PREVIOUS_DATA_DIR, f)));
        }
        if (fs.existsSync(TRASH_DATA_DIR)) {
          fs.readdirSync(TRASH_DATA_DIR)
            .filter((f) => f.endsWith('.json'))
            .forEach((f) => fs.unlinkSync(path.resolve(TRASH_DATA_DIR, f)));
        }
      } catch {
        // Ignore cleanup errors
      }
    }

    // Preserve existing lessons/JSON files (with exercise scores reset) unless clearFiles=true
    const preservedLessons: DailyLesson[] = clearFiles
      ? []
      : store.lessons.map((l) => ({
          ...l,
          scoreCorrect: null,
        }));

    store = {
      activeCycleDateKey: nowDateKey,
      activeWeekKey: nowWeekKey,
      profile: {
        ...DEFAULT_USER_PROFILE,
        xpPoints: 0,
        streakDays: 0,
        journeyStartDate: nowDateKey,
        generatedCycles: {},
        reviseDays: {},
        importedDates: clearFiles ? [] : store.profile.importedDates || [],
        hiddenImportedDates: clearFiles ? [] : store.profile.hiddenImportedDates || [],
        hideAllImportedInCalendar: clearFiles
          ? false
          : Boolean(store.profile.hideAllImportedInCalendar),
        trashedHistoryFiles: clearFiles
          ? []
          : pruneAndFormatTrashedHistoryFiles(store.profile.trashedHistoryFiles),
      },
      lessons: preservedLessons,
      newsArticles: [...INITIAL_NEWS_ARTICLES],
      oneLineBriefs: [...INITIAL_ONE_LINE_BRIEFS],
      currentWeekPapers: [...INITIAL_CURRENT_WEEK_PAPERS].slice(0, 2),
      previousResearchPapers: [],
      dailyBook: { ...INITIAL_DAILY_BOOK, dateKey: nowDateKey, isRead: false },
      savedItems: [],
      pointsLedger: [],
    };

    if (!clearFiles) {
      store = hydrateStoreFromDiskHistoryFiles(store, true);
    }

    saveStore(store);
    res.json({
      ...store,
      historyFiles: listDateHistoryFiles(store),
      storageStats: getStorageStats(store),
      notice:
        'Reset progress to zero while keeping your saved JSON files in /previously_generated_data/ intact.',
    });
  });

  // Mount Vite or Static Build
  const isProd =
    process.env.NODE_ENV === 'production' && fs.existsSync(path.resolve(__dirname, 'dist'));
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ATLAS server listening on http://localhost:${PORT}`);
  });
}

startServer();
