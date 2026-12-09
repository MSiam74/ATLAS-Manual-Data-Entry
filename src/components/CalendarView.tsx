import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  ArrowRight,
  ArrowLeft,
  Sparkles,
  Calendar as CalendarIcon,
  History,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Plus,
  FolderOpen,
  FileJson,
  Download,
  Eye,
  Trash2,
  Upload,
  EyeOff,
  RotateCcw,
  Lock,
  Unlock,
  CheckCircle2,
  ShieldCheck,
  Search,
  FolderArchive,
  ArrowUpRight,
  X,
  Table,
  Code2,
} from 'lucide-react';
import {
  buildMonthCalendarGrid,
  getStudyCycleDateKey,
  aggregateLessonsForDate,
  filterLessonsForCalendarWithHiddenImports,
  isDateLockedForAcademyByRevise,
  evaluateReviseMilestoneStatus,
  buildZipArchiveFromJsonFiles,
  pruneAndFormatTrashedHistoryFiles,
  type DailyLesson,
  type UserProfile,
  type ImportConflictStrategy,
  type ReviseMode,
} from '../lib/atlasEngine';
import { getSeedLessonForLevel } from '../lib/seedData';

export interface DateHistoryFileSummary {
  dateKey: string;
  generatedDate?: string;
  generatedAt?: string;
  fileName: string;
  folderPath: string;
  sizeKb: number;
  updatedAt: string;
  cefrLevel: string;
  activeVocabCount: number;
  activeGrammarCount: number;
  earlierVocabCount: number;
  replacedBatchesCount: number;
  activeVocabWords?: string[];
  earlierVocabWords?: string[];
  isImported?: boolean;
  isHiddenFromCalendar?: boolean;
  isReviseDay?: boolean;
  reviseMode?: ReviseMode | null;
}

interface InspectedFileModalData {
  dateKey: string;
  fileName: string;
  generatedDate: string;
  cefrLevel: string;
  vocab: {
    word: string;
    partOfSpeech: string;
    bengaliMeaning?: string;
    cefrTag: string;
    definition: string;
    example: string;
  }[];
  grammar: {
    ruleTitle: string;
    levelTag: string;
    explanation: string;
    example: string;
  }[];
  rawJsonText: string;
}

interface CalendarViewProps {
  profile: UserProfile;
  lessons: DailyLesson[];
  historyFiles?: DateHistoryFileSummary[];
  onNavigate: (view: string) => void;
  onTriggerTeachLesson: (mode?: 'sync' | 'more') => void;
  onDeleteHistoryFile?: (dateKey: string) => Promise<void> | void;
  onBatchDeleteHistoryFiles?: (dateKeys: string[]) => Promise<void> | void;
  onRestoreTrashedFile?: (dateKey: string) => Promise<void> | void;
  onPurgeTrashedFile?: (dateKey: string) => Promise<void> | void;
  onBatchPurgeTrashedFiles?: (dateKeys: string[], purgeAll?: boolean) => Promise<void> | void;
  onImportFolderAndSync?: (
    files: { fileName: string; rawContent: unknown }[],
    conflictStrategy: ImportConflictStrategy,
    hideImportedOnCalendar: boolean
  ) => Promise<void> | void;
  onToggleHideImported?: (opts: { dateKey?: string; hideAll?: boolean }) => Promise<void> | void;
  onOpenReviseForDate?: (dateKey: string) => void;
  onUnlockReviseDate?: (dateKey: string) => Promise<void> | void;
}

const WEEKDAY_HEADERS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

// 2 rows in a 3-column grid = 6 cards shown initially before clicking the option arrow
const TWO_ROWS_JSON_CARD_LIMIT = 6;

function shiftDateKeyByDays(baseDateKey: string, deltaDays: number): string {
  const [y, m, d] = baseDateKey.split('-').map(Number);
  const dt = new Date(y || 2026, (m || 12) - 1, d || 1);
  dt.setDate(dt.getDate() + deltaDays);
  const ny = dt.getFullYear();
  const nm = String(dt.getMonth() + 1).padStart(2, '0');
  const nd = String(dt.getDate()).padStart(2, '0');
  return `${ny}-${nm}-${nd}`;
}

export function CalendarView({
  profile,
  lessons,
  historyFiles = [],
  onNavigate,
  onTriggerTeachLesson,
  onDeleteHistoryFile,
  onBatchDeleteHistoryFiles,
  onRestoreTrashedFile,
  onPurgeTrashedFile,
  onBatchPurgeTrashedFiles,
  onImportFolderAndSync,
  onToggleHideImported,
  onOpenReviseForDate,
  onUnlockReviseDate,
}: CalendarViewProps) {
  const todayKey = getStudyCycleDateKey(new Date(), profile.dailyRefreshHour ?? 4);

  const visibleCalendarLessons = useMemo(
    () => filterLessonsForCalendarWithHiddenImports(lessons, profile),
    [lessons, profile]
  );

  // Derive date-named JSON files in /previously_generated_data/
  const effectiveHistoryFiles: DateHistoryFileSummary[] = useMemo(() => {
    if (historyFiles.length > 0) {
      return [...historyFiles].sort((a, b) => b.dateKey.localeCompare(a.dateKey));
    }
    const uniqueDates = Array.from(
      new Set([
        ...lessons.map((l) => l.dateKey).filter(Boolean),
        ...Object.keys(profile.reviseDays || {}),
      ])
    ).sort((a, b) => b.localeCompare(a));

    const importedSet = new Set(profile.importedDates || []);
    const hiddenSet = new Set(profile.hiddenImportedDates || []);

    return uniqueDates.map((dKey) => {
      const agg = aggregateLessonsForDate(lessons, dKey, profile.cefrLevel);
      const lessonsForDate = lessons.filter((l) => l.dateKey === dKey);
      const isImported =
        importedSet.has(dKey) || lessonsForDate.some((l) => Boolean(l.isImported));
      const isHiddenFromCalendar =
        Boolean(profile.hideAllImportedInCalendar && isImported) || hiddenSet.has(dKey);
      const reviseRecord = profile.reviseDays?.[dKey] || null;
      const generatedDate =
        lessonsForDate[0]?.generatedDate || reviseRecord?.generatedDate || dKey;
      const generatedAt =
        lessonsForDate[0]?.generatedAt ||
        reviseRecord?.generatedAt ||
        new Date().toISOString();

      return {
        dateKey: dKey,
        generatedDate,
        generatedAt,
        fileName: `${dKey}.json`,
        folderPath: `/previously_generated_data/${dKey}.json`,
        sizeKb: Number(
          (
            JSON.stringify({
              dateKey: dKey,
              generatedDate,
              vocab: agg.allVocab,
              grammar: agg.allGrammar,
              earlierVocab: agg.earlierVocab,
            }).length / 1024
          ).toFixed(1)
        ),
        updatedAt: generatedAt,
        cefrLevel: agg.latestLesson?.cefrLevel || profile.cefrLevel,
        activeVocabCount: agg.allVocab.length,
        activeGrammarCount: agg.allGrammar.length,
        earlierVocabCount: agg.earlierVocab.length,
        replacedBatchesCount: agg.previousLessons.length,
        activeVocabWords: agg.allVocab.map((v) => v.word),
        earlierVocabWords: agg.earlierVocab.map((v) => v.word),
        isImported,
        isHiddenFromCalendar,
        isReviseDay: Boolean(reviseRecord),
        reviseMode: reviseRecord?.mode || null,
      };
    });
  }, [historyFiles, lessons, profile]);

  // By default represent the latest JSON file from previously generated data
  const latestJsonDateKey = useMemo(() => {
    if (effectiveHistoryFiles.length > 0) {
      return effectiveHistoryFiles[0].dateKey;
    }
    if (visibleCalendarLessons.length > 0) {
      const sorted = [...visibleCalendarLessons].sort((a, b) =>
        b.dateKey.localeCompare(a.dateKey)
      );
      return sorted[0].dateKey;
    }
    return todayKey;
  }, [effectiveHistoryFiles, visibleCalendarLessons, todayKey]);

  const effectiveJourneyStart = useMemo(() => {
    const candidates = [
      profile.journeyStartDate || todayKey,
      ...lessons.map((l) => l.dateKey).filter(Boolean),
      ...effectiveHistoryFiles.map((f) => f.dateKey).filter(Boolean),
      ...Object.keys(profile.reviseDays || {}),
    ].sort();
    return candidates[0] || todayKey;
  }, [profile.journeyStartDate, lessons, effectiveHistoryFiles, profile.reviseDays, todayKey]);

  const initialYear = Number(latestJsonDateKey.split('-')[0]) || 2026;
  const initialMonth = (Number(latestJsonDateKey.split('-')[1]) || 12) - 1;
  const [viewYear, setViewYear] = useState<number>(initialYear);
  const [viewMonth, setViewMonth] = useState<number>(initialMonth);

  const [selectedDateKey, setSelectedDateKey] = useState<string>(latestJsonDateKey);
  const userManuallyPickedDateRef = useRef<boolean>(false);

  // Keep default selection aligned with the latest JSON file when files load or change
  useEffect(() => {
    const selectedExistsInFiles =
      effectiveHistoryFiles.some((f) => f.dateKey === selectedDateKey) ||
      visibleCalendarLessons.some((l) => l.dateKey === selectedDateKey);

    if (!userManuallyPickedDateRef.current || !selectedExistsInFiles) {
      if (latestJsonDateKey && latestJsonDateKey !== selectedDateKey) {
        setSelectedDateKey(latestJsonDateKey);
        const [ly, lm] = latestJsonDateKey.split('-').map(Number);
        if (ly && lm) {
          setViewYear(ly);
          setViewMonth(lm - 1);
        }
      }
    }
  }, [latestJsonDateKey, effectiveHistoryFiles, visibleCalendarLessons, selectedDateKey]);

  const [earlierCalendarExpanded, setEarlierCalendarExpanded] = useState<boolean>(false);
  const [inspectedFileModal, setInspectedFileModal] = useState<InspectedFileModalData | null>(null);
  const [showRawJsonInModal, setShowRawJsonInModal] = useState<boolean>(false);

  // Import Folder / JSON Files & Sync Studio state
  const [importPanelOpen, setImportPanelOpen] = useState<boolean>(false);
  const [stagedImportFiles, setStagedImportFiles] = useState<
    { fileName: string; dateHint: string; generatedDateHint: string; rawContent: unknown }[]
  >([]);
  const [conflictStrategy, setConflictStrategy] =
    useState<ImportConflictStrategy>('merge_dedup');
  const [hideImportedOnSync, setHideImportedOnSync] = useState<boolean>(false);
  const [isSyncingImport, setIsSyncingImport] = useState<boolean>(false);

  // JSON Section: 2-row initial limit + option arrow for vertical scroll & search + Export/Delete Popup Modals + Trash exclusive view
  const [jsonMoreExpanded, setJsonMoreExpanded] = useState<boolean>(false);
  const [jsonSearchQuery, setJsonSearchQuery] = useState<string>('');
  const [selectionMode, setSelectionMode] = useState<'none' | 'export' | 'delete'>('none');
  const [selectedJsonDates, setSelectedJsonDates] = useState<Set<string>>(new Set());
  const [isExportingFolder, setIsExportingFolder] = useState<boolean>(false);
  const [isDeletingBatch, setIsDeletingBatch] = useState<boolean>(false);

  // Trash exclusive view + batch permanent delete state
  const [trashPanelOpen, setTrashPanelOpen] = useState<boolean>(false);
  const [selectedTrashDates, setSelectedTrashDates] = useState<Set<string>>(new Set());
  const [isPurgingTrash, setIsPurgingTrash] = useState<boolean>(false);

  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const filesInputRef = useRef<HTMLInputElement | null>(null);

  const cells = useMemo(
    () =>
      buildMonthCalendarGrid(
        viewYear,
        viewMonth,
        effectiveJourneyStart,
        todayKey,
        visibleCalendarLessons
      ),
    [viewYear, viewMonth, effectiveJourneyStart, todayKey, visibleCalendarLessons]
  );

  const leadingEmptySlots = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    return (firstDay.getDay() + 6) % 7;
  }, [viewYear, viewMonth]);

  const dayAgg = useMemo(
    () => aggregateLessonsForDate(visibleCalendarLessons, selectedDateKey, profile.cefrLevel),
    [visibleCalendarLessons, selectedDateKey, profile.cefrLevel]
  );
  const activeLesson = dayAgg.latestLesson;

  // Milestone evaluation (6 completed learnt days -> 7th day Revise lock; 29 completed learnt days -> 30th day Exam lock)
  const todayMilestone = useMemo(
    () => evaluateReviseMilestoneStatus(lessons, todayKey, profile.reviseDays),
    [lessons, todayKey, profile.reviseDays]
  );

  const selectedDateReviseLock = useMemo(
    () =>
      isDateLockedForAcademyByRevise(
        selectedDateKey,
        profile.reviseDays,
        lessons,
        profile.cefrLevel
      ),
    [selectedDateKey, profile.reviseDays, lessons, profile.cefrLevel]
  );
  const todayReviseLock = useMemo(
    () =>
      isDateLockedForAcademyByRevise(
        todayKey,
        profile.reviseDays,
        lessons,
        profile.cefrLevel
      ),
    [todayKey, profile.reviseDays, lessons, profile.cefrLevel]
  );

  const isSelectedDateHiddenImport = useMemo(() => {
    const importedSet = new Set(profile.importedDates || []);
    const hiddenSet = new Set(profile.hiddenImportedDates || []);
    const hasRawLesson = lessons.some((l) => l.dateKey === selectedDateKey);
    if (!hasRawLesson) return false;
    return (
      hiddenSet.has(selectedDateKey) ||
      (Boolean(profile.hideAllImportedInCalendar) &&
        (importedSet.has(selectedDateKey) ||
          lessons.some((l) => l.dateKey === selectedDateKey && l.isImported)))
    );
  }, [selectedDateKey, lessons, profile]);

  const correctCount = dayAgg.totalScoreCorrect ?? 0;
  const totalCount = dayAgg.totalScoreQuestions || 10;
  const hasScore = dayAgg.totalScoreCorrect !== null;
  const accuracyPct = dayAgg.accuracyPercent;

  // Filter JSON files by search query when "More" is expanded
  const filteredHistoryFiles = useMemo(() => {
    const q = jsonSearchQuery.trim().toLowerCase();
    if (!q) return effectiveHistoryFiles;
    return effectiveHistoryFiles.filter((file) => {
      if (file.fileName.toLowerCase().includes(q)) return true;
      if (file.dateKey.toLowerCase().includes(q)) return true;
      if ((file.generatedDate || '').toLowerCase().includes(q)) return true;
      if (file.cefrLevel.toLowerCase().includes(q)) return true;
      if (file.activeVocabWords?.some((w) => w.toLowerCase().includes(q))) return true;
      const dayPool = aggregateLessonsForDate(lessons, file.dateKey, profile.cefrLevel);
      if (dayPool.allVocab.some((v) => v.word.toLowerCase().includes(q))) return true;
      if (dayPool.allGrammar.some((g) => g.ruleTitle.toLowerCase().includes(q))) return true;
      return false;
    });
  }, [effectiveHistoryFiles, jsonSearchQuery, lessons, profile.cefrLevel]);

  // Enforce 2-row initial display (6 cards in 3-column grid) unless the option arrow ("More") was clicked
  const displayedHistoryFiles = useMemo(() => {
    if (jsonMoreExpanded) return filteredHistoryFiles;
    return filteredHistoryFiles.slice(0, TWO_ROWS_JSON_CARD_LIMIT);
  }, [filteredHistoryFiles, jsonMoreExpanded]);

  const trashedFiles = useMemo(
    () => pruneAndFormatTrashedHistoryFiles(profile.trashedHistoryFiles),
    [profile.trashedHistoryFiles]
  );

  const importedFilesCount = useMemo(
    () =>
      effectiveHistoryFiles.filter(
        (f) => f.isImported || (profile.importedDates || []).includes(f.dateKey)
      ).length,
    [effectiveHistoryFiles, profile.importedDates]
  );

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleJumpToday = () => {
    const [ty, tm] = todayKey.split('-').map(Number);
    setViewYear(ty || 2026);
    setViewMonth((tm || 12) - 1);
    userManuallyPickedDateRef.current = true;
    setSelectedDateKey(todayKey);
  };

  const handleFileInputSelection = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const loaded: {
      fileName: string;
      dateHint: string;
      generatedDateHint: string;
      rawContent: unknown;
    }[] = [];

    for (let i = 0; i < fileList.length; i++) {
      const f = fileList[i];
      if (!f.name.toLowerCase().endsWith('.json')) continue;
      try {
        const text = await f.text();
        const parsed = JSON.parse(text);
        const nameMatch = f.name.match(/(\d{4}-\d{2}-\d{2})/);
        const dateHint =
          parsed.dateKey ||
          parsed.generatedDate ||
          (nameMatch ? nameMatch[1] : todayKey);
        const generatedDateHint =
          parsed.generatedDate ||
          parsed.generatedAt?.slice?.(0, 10) ||
          dateHint;
        loaded.push({
          fileName: f.webkitRelativePath || f.name,
          dateHint,
          generatedDateHint,
          rawContent: parsed,
        });
      } catch {
        // Skip invalid JSON files
      }
    }

    if (loaded.length > 0) {
      setStagedImportFiles((prev) => [...prev, ...loaded]);
    }
  };

  const handleStageSampleFolder = (daysCount = 3) => {
    const sampleFiles: {
      fileName: string;
      dateHint: string;
      generatedDateHint: string;
      rawContent: unknown;
    }[] = [];
    const usedWords: string[] = [];

    for (let i = daysCount; i >= 1; i--) {
      const dKey = shiftDateKeyByDays(todayKey, -i);
      const lesson = getSeedLessonForLevel(
        profile.cefrLevel,
        dKey,
        i,
        usedWords,
        'sync'
      );
      lesson.vocab.forEach((v) => usedWords.push(v.word));

      sampleFiles.push({
        fileName: `previously_generated_data/${dKey}.json`,
        dateHint: dKey,
        generatedDateHint: dKey,
        rawContent: {
          dateKey: dKey,
          generatedDate: dKey,
          generatedAt: `${dKey}T08:30:00.000Z`,
          fileName: `${dKey}.json`,
          folderPath: `/previously_generated_data/${dKey}.json`,
          cefrLevel: profile.cefrLevel,
          activeData: {
            vocabCount: lesson.vocab.length,
            vocab: lesson.vocab,
            grammar: lesson.grammar,
            phrases: lesson.phrases,
            exercises: lesson.exercises,
          },
          lessonsForDate: [
            {
              ...lesson,
              generatedDate: dKey,
              generatedAt: `${dKey}T08:30:00.000Z`,
              isImported: true,
            },
          ],
        },
      });
    }

    setStagedImportFiles(sampleFiles);
  };

  const handleConfirmImportAndSync = async () => {
    if (!onImportFolderAndSync || stagedImportFiles.length === 0) return;
    setIsSyncingImport(true);
    try {
      await onImportFolderAndSync(
        stagedImportFiles.map((f) => ({
          fileName: f.fileName,
          rawContent: f.rawContent,
        })),
        conflictStrategy,
        hideImportedOnSync
      );
      // Select the latest imported date by default
      const sortedDates = stagedImportFiles
        .map((f) => f.dateHint)
        .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
        .sort((a, b) => b.localeCompare(a));
      const latestImported = sortedDates[0];
      if (latestImported) {
        const [iy, im] = latestImported.split('-').map(Number);
        if (iy && im) {
          setViewYear(iy);
          setViewMonth(im - 1);
        }
        userManuallyPickedDateRef.current = false;
        setSelectedDateKey(latestImported);
      }
      setStagedImportFiles([]);
      setImportPanelOpen(false);
      setTrashPanelOpen(false);
    } finally {
      setIsSyncingImport(false);
    }
  };

  const buildJsonContentForDate = async (dateKey: string): Promise<string> => {
    try {
      const res = await fetch(`/api/history-files/${dateKey}`);
      if (res.ok) {
        const data = await res.json();
        return JSON.stringify(data, null, 2);
      }
    } catch {
      // Fallback below
    }
    const agg = aggregateLessonsForDate(lessons, dateKey, profile.cefrLevel);
    const matchingFile = effectiveHistoryFiles.find((f) => f.dateKey === dateKey);
    return JSON.stringify(
      {
        dateKey,
        generatedDate: matchingFile?.generatedDate || dateKey,
        generatedAt: matchingFile?.generatedAt || new Date().toISOString(),
        fileName: `${dateKey}.json`,
        folderPath: `/previously_generated_data/${dateKey}.json`,
        cefrLevel: agg.latestLesson?.cefrLevel || profile.cefrLevel,
        activeData: {
          vocabCount: agg.allVocab.length,
          vocab: agg.allVocab,
          grammar: agg.allGrammar,
          exercises: agg.allExercises,
        },
        earlierReplacedData: {
          replacedBatchesCount: agg.previousLessons.length,
          earlierVocab: agg.earlierVocab,
          earlierGrammar: agg.earlierGrammar,
        },
      },
      null,
      2
    );
  };

  // Open a clean Popup Modal showing Vocabulary, Grammar, and Examples in concise table format
  const handleInspectDateFile = async (dateKey: string) => {
    if (inspectedFileModal?.dateKey === dateKey) {
      setInspectedFileModal(null);
      return;
    }

    userManuallyPickedDateRef.current = true;
    setSelectedDateKey(dateKey);
    const [fy, fm] = dateKey.split('-').map(Number);
    if (fy && fm) {
      setViewYear(fy);
      setViewMonth(fm - 1);
    }

    const rawJsonText = await buildJsonContentForDate(dateKey);
    const agg = aggregateLessonsForDate(lessons, dateKey, profile.cefrLevel);
    const matchingFile = effectiveHistoryFiles.find((f) => f.dateKey === dateKey);

    let parsedVocab = agg.allVocab;
    let parsedGrammar = agg.allGrammar;
    let parsedCefr: string =
      matchingFile?.cefrLevel || agg.latestLesson?.cefrLevel || profile.cefrLevel;
    let parsedGenDate: string = matchingFile?.generatedDate || dateKey;

    try {
      const parsedObj = JSON.parse(rawJsonText);
      if (parsedObj.cefrLevel) parsedCefr = parsedObj.cefrLevel;
      if (parsedObj.generatedDate) parsedGenDate = parsedObj.generatedDate;
      if (Array.isArray(parsedObj.activeData?.vocab) && parsedObj.activeData.vocab.length > 0) {
        parsedVocab = parsedObj.activeData.vocab;
      }
      if (
        Array.isArray(parsedObj.activeData?.grammar) &&
        parsedObj.activeData.grammar.length > 0
      ) {
        parsedGrammar = parsedObj.activeData.grammar;
      }
    } catch {
      // Use aggregated lesson data
    }

    setShowRawJsonInModal(false);
    setInspectedFileModal({
      dateKey,
      fileName: `${dateKey}.json`,
      generatedDate: parsedGenDate,
      cefrLevel: parsedCefr,
      vocab: parsedVocab.map((v: any) => ({
        word: v.word || '',
        partOfSpeech: v.partOfSpeech || 'Word',
        bengaliMeaning: v.bengaliMeaning || '',
        cefrTag: v.cefrTag || parsedCefr,
        definition: v.definition || '',
        example:
          (Array.isArray(v.examples) && v.examples[0]) ||
          v.example ||
          v.collocations?.[0] ||
          '',
      })),
      grammar: parsedGrammar.map((g: any) => ({
        ruleTitle: g.ruleTitle || '',
        levelTag: (g.levelTag || parsedCefr).replace(' Level', ''),
        explanation: g.structureFormula || g.explanation || '',
        example: (Array.isArray(g.examples) && g.examples[0]) || g.example || '',
      })),
      rawJsonText,
    });
  };

  const toggleSelectJsonDate = (dateKey: string) => {
    setSelectedJsonDates((prev) => {
      const next = new Set(prev);
      if (next.has(dateKey)) {
        next.delete(dateKey);
      } else {
        next.add(dateKey);
      }
      return next;
    });
  };

  const allTargetDateKeys = useMemo(
    () => effectiveHistoryFiles.map((f) => f.dateKey),
    [effectiveHistoryFiles]
  );

  const isAllSelected =
    allTargetDateKeys.length > 0 &&
    allTargetDateKeys.every((dKey) => selectedJsonDates.has(dKey));

  const handleToggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedJsonDates(new Set());
    } else {
      setSelectedJsonDates(new Set(allTargetDateKeys));
    }
  };

  const handleToggleSelectionMode = (targetMode: 'export' | 'delete') => {
    if (selectionMode === targetMode) {
      setSelectionMode('none');
      setSelectedJsonDates(new Set());
    } else {
      setSelectionMode(targetMode);
      setSelectedJsonDates(new Set());
    }
  };

  // Export checked JSON files into a folder (.zip archive containing previously_generated_data/<date>.json)
  const handleExportFolderBundle = async (dateKeysToExport: string[], label: string) => {
    if (dateKeysToExport.length === 0) return;
    setIsExportingFolder(true);
    try {
      const filesPayload: { fileName: string; content: string }[] = [];
      for (const dKey of dateKeysToExport) {
        const content = await buildJsonContentForDate(dKey);
        filesPayload.push({
          fileName: `${dKey}.json`,
          content,
        });
      }

      const zipBytes = buildZipArchiveFromJsonFiles(
        filesPayload,
        'previously_generated_data'
      );
      const blob = new Blob([zipBytes.buffer as ArrayBuffer], { type: 'application/zip' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `previously_generated_data_${label}_${todayKey}.zip`;
      a.click();
      URL.revokeObjectURL(url);
      setSelectionMode('none');
      setSelectedJsonDates(new Set());
    } finally {
      setIsExportingFolder(false);
    }
  };

  // Delete checked JSON files (moves them to 1-month Trash in Calendar)
  const handleConfirmBatchDelete = async () => {
    const targets = Array.from(selectedJsonDates);
    if (targets.length === 0) return;
    setIsDeletingBatch(true);
    try {
      if (onBatchDeleteHistoryFiles) {
        await onBatchDeleteHistoryFiles(targets);
      } else if (onDeleteHistoryFile) {
        for (const dKey of targets) {
          await onDeleteHistoryFile(dKey);
        }
      }
      setSelectedJsonDates(new Set());
      setSelectionMode('none');
      userManuallyPickedDateRef.current = false;
      setTrashPanelOpen(true);
    } finally {
      setIsDeletingBatch(false);
    }
  };

  // Trash selection & permanent deletion ("Delete Forever" for single, multiple, or All trashed files)
  const toggleSelectTrashDate = (dateKey: string) => {
    setSelectedTrashDates((prev) => {
      const next = new Set(prev);
      if (next.has(dateKey)) {
        next.delete(dateKey);
      } else {
        next.add(dateKey);
      }
      return next;
    });
  };

  const allTrashedDateKeys = useMemo(
    () => trashedFiles.map((t) => t.dateKey),
    [trashedFiles]
  );

  const isAllTrashSelected =
    allTrashedDateKeys.length > 0 &&
    allTrashedDateKeys.every((dKey) => selectedTrashDates.has(dKey));

  const handleToggleSelectAllTrash = () => {
    if (isAllTrashSelected) {
      setSelectedTrashDates(new Set());
    } else {
      setSelectedTrashDates(new Set(allTrashedDateKeys));
    }
  };

  const handlePermanentDeleteTrash = async (targetDates: string[], purgeAll = false) => {
    const dates = purgeAll ? allTrashedDateKeys : targetDates;
    if (dates.length === 0) return;
    setIsPurgingTrash(true);
    try {
      if (onBatchPurgeTrashedFiles) {
        await onBatchPurgeTrashedFiles(dates, purgeAll);
      } else if (onPurgeTrashedFile) {
        for (const dk of dates) {
          await onPurgeTrashedFile(dk);
        }
      }
      setSelectedTrashDates((prev) => {
        const next = new Set(prev);
        dates.forEach((d) => next.delete(d));
        return next;
      });
    } finally {
      setIsPurgingTrash(false);
    }
  };

  return (
    <div className="w-full space-y-5" data-testid="calendar-view">
      {/* Concise 1-Month Header with Month Navigation & Revise Lock Awareness */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-zinc-200 dark:border-zinc-800">
        <div className="flex items-center gap-2.5">
          <CalendarIcon className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          <h1 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
            {MONTH_NAMES[viewMonth]} {viewYear}
          </h1>
          <div className="flex items-center gap-1 ml-1">
            <button
              type="button"
              onClick={handlePrevMonth}
              aria-label="Previous month"
              className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleJumpToday}
              className="px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
            >
              Today
            </button>
            <button
              type="button"
              onClick={handleNextMonth}
              aria-label="Next month"
              className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <span className="text-xs font-mono-tabular text-zinc-500">
            ({todayMilestone.learntDaysSinceLastWeeklyRevise}/6 Learnt Days)
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="calendar-open-revise-btn"
            onClick={() =>
              onOpenReviseForDate ? onOpenReviseForDate(selectedDateKey) : onNavigate('revise')
            }
            className="px-3 py-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300 text-xs font-semibold hover:bg-amber-500/20 transition flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Revise</span>
          </button>

          <button
            type="button"
            data-testid="calendar-refresh-btn"
            disabled={todayReviseLock.isLocked}
            onClick={() => onTriggerTeachLesson('sync')}
            title={
              todayReviseLock.isLocked
                ? 'Locked: Today is a Revise Day (6 learnt days completed)'
                : 'Re-enter to refresh active batch'
            }
            className="px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#111317] text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {todayReviseLock.isLocked ? (
              <Lock className="w-3.5 h-3.5 text-amber-500" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5" />
            )}
            <span>{todayReviseLock.isLocked ? 'Revise Locked' : 'Refresh'}</span>
          </button>

          <button
            type="button"
            data-testid="calendar-more-btn"
            disabled={todayReviseLock.isLocked}
            onClick={() => onTriggerTeachLesson('more')}
            className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500 transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>+5 More</span>
          </button>
        </div>
      </div>

      {/* 7th-Day / 30th-Day Mandatory Revise Alert Banner on Calendar when 6 Learnt Days are Completed */}
      {todayReviseLock.isLocked && (
        <div
          data-testid="calendar-mandatory-revise-banner"
          className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
        >
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <p className="text-xs font-bold text-amber-900 dark:text-amber-200">
                {todayReviseLock.reviseRecord?.mode === 'monthly'
                  ? '30th Day Grand Exam Day (29 Learnt Days Completed on Calendar)'
                  : '7th Day Revise Day (6 Learnt Days Completed on Calendar)'}{' '}
                — Take Revise Today ({todayKey})
              </p>
            </div>
            <p className="text-xs text-amber-800/90 dark:text-amber-300/90">
              You completed {todayMilestone.learntDaysSinceLastWeeklyRevise} learnt days on the
              Calendar. Today is reserved as your Revise Day — new English Academy generation is
              disabled for today.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="calendar-banner-take-revise-btn"
              onClick={() =>
                onOpenReviseForDate ? onOpenReviseForDate(todayKey) : onNavigate('revise')
              }
              className="px-3.5 py-2 rounded-lg bg-amber-600 text-white text-xs font-semibold hover:bg-amber-500 transition flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Take Revise →</span>
            </button>
          </div>
        </div>
      )}

      {/* Strictly 1 Month Calendar Grid (Only 1..daysInMonth) */}
      <section
        aria-label="Monthly Study Calendar"
        className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-5 space-y-3"
      >
        <div className="grid grid-cols-7 gap-2 text-center text-xs font-semibold text-zinc-500 dark:text-zinc-400 pb-1">
          {WEEKDAY_HEADERS.map((d) => (
            <div key={d}>{d}</div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-2" data-testid="single-month-days-grid">
          {Array.from({ length: leadingEmptySlots }).map((_, idx) => (
            <div key={`spacer-${idx}`} aria-hidden="true" className="h-16" />
          ))}

          {cells.map((cell) => {
            const explicitCellRevise = profile.reviseDays?.[cell.dateKey] || null;
            const isAutoTodayRevise =
              cell.dateKey === todayKey && todayReviseLock.isLocked;
            const cellReviseRecord =
              explicitCellRevise ||
              (isAutoTodayRevise ? todayReviseLock.reviseRecord : null);

            const hasGenerated = cell.lessonsForDay.length > 0;
            const isImportedDate =
              (profile.importedDates || []).includes(cell.dateKey) ||
              cell.lessonsForDay.some((l) => Boolean(l.isImported));
            const isSelectable =
              (cell.isAfterOrOnJourneyStart && !cell.isFuture) ||
              hasGenerated ||
              Boolean(cellReviseRecord);
            const isSelected = cell.dateKey === selectedDateKey;

            const cellAgg = hasGenerated
              ? aggregateLessonsForDate(
                  visibleCalendarLessons,
                  cell.dateKey,
                  profile.cefrLevel
                )
              : null;
            const cellPct =
              cell.bestScoreCorrect !== null
                ? Math.round((cell.bestScoreCorrect / cell.bestScoreTotal) * 100)
                : 0;

            if (!isSelectable && !cell.isAfterOrOnJourneyStart) {
              return (
                <div
                  key={cell.dateKey}
                  aria-disabled="true"
                  className="h-16 rounded-xl border border-dashed border-zinc-200/40 dark:border-zinc-800/40 p-2.5 flex flex-col justify-between opacity-25 select-none"
                >
                  <span className="text-xs font-mono-tabular text-zinc-400">
                    {cell.dayOfMonth}
                  </span>
                  <span className="text-[10px] text-zinc-400">—</span>
                </div>
              );
            }

            return (
              <button
                key={cell.dateKey}
                type="button"
                disabled={!isSelectable}
                onClick={() => {
                  userManuallyPickedDateRef.current = true;
                  setSelectedDateKey(cell.dateKey);
                }}
                aria-label={`Calendar date ${cell.dateKey}`}
                data-testid={`calendar-cell-${cell.dateKey}`}
                className={`h-16 rounded-xl border p-2.5 text-left transition flex flex-col justify-between ${
                  isSelected
                    ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                    : cellReviseRecord
                    ? 'border-amber-500/50 bg-amber-500/10 hover:border-amber-500 cursor-pointer'
                    : isSelectable
                    ? 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/60 hover:border-zinc-400 dark:hover:border-zinc-600 cursor-pointer'
                    : 'border-zinc-200/50 dark:border-zinc-800/50 opacity-45 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center justify-between w-full gap-1">
                  <span className="text-xs font-bold font-mono-tabular">
                    {cell.dayOfMonth}
                  </span>
                  {cellReviseRecord ? (
                    <span className="text-[9px] font-mono-tabular font-bold px-1 py-0.5 rounded bg-amber-500/20 text-amber-600 dark:text-amber-300">
                      {cellReviseRecord.mode === 'monthly' ? 'EXAM 29D' : 'REVISE 6D'}
                    </span>
                  ) : hasGenerated ? (
                    <span className="text-[10px] font-mono-tabular font-semibold text-emerald-500">
                      {cellAgg?.allVocab.length || 5}V{isImportedDate ? ' · IMP' : ''}
                    </span>
                  ) : cell.isToday ? (
                    <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                  ) : null}
                </div>

                {cellReviseRecord ? (
                  <span className="text-[9px] font-mono-tabular font-semibold text-amber-600 dark:text-amber-400 truncate">
                    Revise Day
                  </span>
                ) : hasGenerated ? (
                  <div className="space-y-1 w-full">
                    <div className="w-full h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                      <div
                        className="h-full bg-emerald-500"
                        style={{ width: `${cellPct}%` }}
                      />
                    </div>
                  </div>
                ) : (
                  <span className="text-[10px] font-mono-tabular opacity-60">
                    {cell.isToday ? 'Today' : ''}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Selected Date Summary (Defaults to Latest JSON File from /previously_generated_data/) */}
      <section
        aria-label="Selected Date Details"
        data-testid="calendar-selected-date-section"
        className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2
              data-testid="calendar-selected-date-heading"
              className="text-sm font-bold font-mono-tabular text-zinc-900 dark:text-zinc-100"
            >
              {selectedDateKey}
            </h2>
            <span className="text-xs font-mono-tabular text-zinc-500">
              (/previously_generated_data/{selectedDateKey}.json)
            </span>
            {selectedDateKey === latestJsonDateKey && effectiveHistoryFiles.length > 0 && (
              <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-mono-tabular font-semibold">
                LATEST JSON
              </span>
            )}
            {activeLesson?.generatedDate && (
              <span className="text-xs font-mono-tabular text-zinc-500">
                · Generated: {activeLesson.generatedDate}
              </span>
            )}
            {activeLesson && (
              <span className="text-xs font-mono-tabular text-emerald-600 dark:text-emerald-400 font-semibold">
                · {activeLesson.cefrLevel} · {dayAgg.allVocab.length} Active Vocab
                {dayAgg.earlierVocab.length > 0
                  ? ` · ${dayAgg.earlierVocab.length} Earlier Vocab`
                  : ''}
              </span>
            )}
          </div>

          {activeLesson ? (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => handleInspectDateFile(selectedDateKey)}
                className="text-xs font-semibold text-zinc-600 dark:text-zinc-300 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Table className="w-3.5 h-3.5 text-emerald-500" />
                <span>View Table</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('academy')}
                className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
              >
                Open in Academy
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            selectedDateKey === todayKey &&
            !selectedDateReviseLock.isLocked && (
              <button
                type="button"
                onClick={() => onTriggerTeachLesson('sync')}
                className="px-3 py-1.5 rounded-lg bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Manual Entry
              </button>
            )
          )}
        </div>

        {/* Revise Day Banner inside Selected Date Summary */}
        {selectedDateReviseLock.isLocked && selectedDateReviseLock.reviseRecord && (
          <div
            data-testid="calendar-selected-date-revise-card"
            className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <p className="text-xs font-bold text-amber-900 dark:text-amber-200">
                  {selectedDateReviseLock.reviseRecord.mode === 'monthly'
                    ? '30th Day Grand Exam Day (Past 29 Learnt Days)'
                    : '7th Day Revise Day (Past 6 Learnt Days)'}{' '}
                  · Academy Generation Locked
                </p>
              </div>
              <p className="text-xs text-amber-800/90 dark:text-amber-300/90">
                {selectedDateReviseLock.reviseRecord.recallExercises.length} Recall Questions ·
                Generated: {selectedDateReviseLock.reviseRecord.generatedDate}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() =>
                  onOpenReviseForDate
                    ? onOpenReviseForDate(selectedDateKey)
                    : onNavigate('revise')
                }
                className="px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-semibold hover:bg-amber-500 transition flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Take Revise</span>
              </button>
              {onUnlockReviseDate && !selectedDateReviseLock.isAutoMilestoneDue && (
                <button
                  type="button"
                  onClick={() => onUnlockReviseDate(selectedDateKey)}
                  className="px-2.5 py-1.5 rounded-lg border border-amber-500/40 bg-white dark:bg-zinc-900 text-amber-800 dark:text-amber-300 text-xs font-semibold hover:bg-amber-500/10 transition flex items-center gap-1 cursor-pointer"
                >
                  <Unlock className="w-3.5 h-3.5" />
                  <span>Unlock</span>
                </button>
              )}
            </div>
          </div>
        )}

        {isSelectedDateHiddenImport && (
          <div className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900/60 p-3 flex items-center justify-between gap-3 text-xs">
            <span className="text-zinc-600 dark:text-zinc-300">
              Imported data for <strong>{selectedDateKey}</strong> is hidden from Calendar.
            </span>
            {onToggleHideImported && (
              <button
                type="button"
                onClick={() =>
                  onToggleHideImported(
                    profile.hideAllImportedInCalendar
                      ? { hideAll: false }
                      : { dateKey: selectedDateKey }
                  )
                }
                className="px-2.5 py-1 rounded-md bg-emerald-600 text-white font-semibold hover:bg-emerald-500 transition shrink-0 cursor-pointer"
              >
                Unhide
              </button>
            )}
          </div>
        )}

        {activeLesson ? (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-mono-tabular">
                <span className="text-zinc-500">
                  Exercises ({dayAgg.allExercises.length})
                </span>
                <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                  {hasScore
                    ? `${correctCount}/${totalCount}`
                    : `0/${dayAgg.allExercises.length || 10}`}
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                <div
                  className="h-full bg-emerald-500 transition-all"
                  style={{ width: `${accuracyPct}%` }}
                />
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-3.5 space-y-2">
                <p
                  className="text-xs font-bold text-zinc-900 dark:text-zinc-100"
                  data-testid="calendar-day-vocab-count"
                >
                  Active Vocab ({dayAgg.allVocab.length})
                </p>
                <ul className="divide-y divide-zinc-100 dark:divide-zinc-800/80 text-xs">
                  {dayAgg.allVocab.map((v, i) => (
                    <li
                      key={`${v.word}-${i}`}
                      className="py-1.5 flex items-center justify-between gap-2"
                    >
                      <span className="font-medium text-zinc-900 dark:text-zinc-100">
                        {i + 1}. {v.word}{' '}
                        {profile.bengaliHints && (
                          <span className="text-amber-700 dark:text-amber-400 ml-1">
                            ({v.bengaliMeaning})
                          </span>
                        )}
                      </span>
                      <span className="font-mono-tabular text-zinc-500">{v.cefrTag}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-3.5 space-y-2">
                <p
                  className="text-xs font-bold text-zinc-900 dark:text-zinc-100"
                  data-testid="calendar-day-grammar-count"
                >
                  Active Grammar ({dayAgg.allGrammar.length})
                </p>
                <ul className="divide-y divide-zinc-100 dark:divide-zinc-800/80 text-xs">
                  {dayAgg.allGrammar.map((g, i) => (
                    <li
                      key={`${g.ruleTitle}-${i}`}
                      className="py-1.5 flex items-center justify-between gap-2"
                    >
                      <span className="font-medium text-zinc-900 dark:text-zinc-100 truncate">
                        R{i + 1}. {g.ruleTitle}
                      </span>
                      <span className="font-mono-tabular text-emerald-700 dark:text-emerald-400 shrink-0">
                        {g.levelTag.replace(' Level', '')}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {dayAgg.previousLessons.length > 0 && (
              <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800/80 space-y-2.5">
                <button
                  type="button"
                  data-testid="calendar-toggle-earlier-btn"
                  aria-expanded={earlierCalendarExpanded}
                  onClick={() => setEarlierCalendarExpanded((prev) => !prev)}
                  className="flex items-center justify-between w-full px-3.5 py-2 rounded-lg border border-amber-500/40 bg-amber-500/10 text-xs font-semibold text-amber-900 dark:text-amber-200 hover:bg-amber-500/15 transition cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <History className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                    <span>
                      Earlier Data ({dayAgg.earlierVocab.length}V · {dayAgg.earlierGrammar.length}G)
                    </span>
                  </span>
                  {earlierCalendarExpanded ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>

                {earlierCalendarExpanded && (
                  <div
                    data-testid="calendar-earlier-data-panel"
                    className="grid md:grid-cols-2 gap-3 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3.5 text-xs"
                  >
                    <div className="space-y-1">
                      <p className="font-bold text-zinc-800 dark:text-zinc-200">
                        Earlier Vocab ({dayAgg.earlierVocab.length})
                      </p>
                      <ul className="divide-y divide-zinc-200/70 dark:divide-zinc-800/70">
                        {dayAgg.earlierVocab.map((v, i) => (
                          <li
                            key={`${v.word}-${i}`}
                            className="py-1 flex items-center justify-between"
                          >
                            <span>
                              {i + 1}. {v.word}
                            </span>
                            <span className="font-mono-tabular text-zinc-500">{v.cefrTag}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="space-y-1">
                      <p className="font-bold text-zinc-800 dark:text-zinc-200">
                        Earlier Grammar ({dayAgg.earlierGrammar.length})
                      </p>
                      <ul className="divide-y divide-zinc-200/70 dark:divide-zinc-800/70">
                        {dayAgg.earlierGrammar.map((g, i) => (
                          <li key={`${g.ruleTitle}-${i}`} className="py-1 truncate">
                            R{i + 1}. {g.ruleTitle}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          !selectedDateReviseLock.isLocked && (
            <p className="text-xs font-mono-tabular text-zinc-500 dark:text-zinc-400">
              0 lessons
            </p>
          )
        )}
      </section>

      {/* Local Project Folder Archive (/previously_generated_data/<YYYY-MM-DD>.json) */}
      <section
        aria-label="Local Project Date Folder Archive"
        data-testid="project-history-folder-card"
        className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FolderOpen className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
              <code className="font-mono-tabular text-emerald-700 dark:text-emerald-400">
                /previously_generated_data/
              </code>
            </h2>
            <span className="text-xs font-mono-tabular text-zinc-500">
              ({trashPanelOpen ? `${trashedFiles.length} Trashed` : `${effectiveHistoryFiles.length} JSON`})
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Global Hide/Show Imported Data from Calendar Toggle */}
            {onToggleHideImported && !trashPanelOpen && (
              <button
                type="button"
                data-testid="calendar-toggle-hide-all-imported-btn"
                onClick={() =>
                  onToggleHideImported({
                    hideAll: !profile.hideAllImportedInCalendar,
                  })
                }
                className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${
                  profile.hideAllImportedInCalendar
                    ? 'border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300'
                    : 'border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                }`}
              >
                {profile.hideAllImportedInCalendar ? (
                  <>
                    <Eye className="w-3.5 h-3.5" />
                    <span>Show Imported ({importedFilesCount})</span>
                  </>
                ) : (
                  <>
                    <EyeOff className="w-3.5 h-3.5" />
                    <span>Hide Imported</span>
                  </>
                )}
              </button>
            )}

            {/* Open Import Folder / JSON Files & Sync Studio */}
            <button
              type="button"
              data-testid="calendar-toggle-import-panel-btn"
              onClick={() => {
                setTrashPanelOpen(false);
                setImportPanelOpen((prev) => !prev);
              }}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500 transition flex items-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Import</span>
            </button>

            {/* Export Popup Window Trigger (Beside Import) */}
            <button
              type="button"
              data-testid="calendar-export-mode-btn"
              disabled={effectiveHistoryFiles.length === 0}
              onClick={() => handleToggleSelectionMode('export')}
              className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50 ${
                selectionMode === 'export'
                  ? 'border-emerald-500 bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'
                  : 'border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800'
              }`}
            >
              <Download className="w-3.5 h-3.5 text-emerald-500" />
              <span>Export</span>
            </button>

            {/* Delete Popup Window Trigger (Beside Import & Export) */}
            <button
              type="button"
              data-testid="calendar-delete-mode-btn"
              disabled={effectiveHistoryFiles.length === 0}
              onClick={() => handleToggleSelectionMode('delete')}
              className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50 ${
                selectionMode === 'delete'
                  ? 'border-red-500 bg-red-500/15 text-red-700 dark:text-red-300'
                  : 'border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800'
              }`}
            >
              <Trash2 className="w-3.5 h-3.5 text-red-500" />
              <span>Delete</span>
            </button>

            {/* 1-Month Trash Toggle in Calendar Section (Pressing Trash shows ONLY trashed files) */}
            <button
              type="button"
              data-testid="calendar-trash-toggle-btn"
              onClick={() => {
                setImportPanelOpen(false);
                setTrashPanelOpen((prev) => !prev);
              }}
              className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${
                trashPanelOpen
                  ? 'border-amber-500/50 bg-amber-500/15 text-amber-800 dark:text-amber-300'
                  : 'border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800'
              }`}
            >
              <History className="w-3.5 h-3.5 text-amber-500" />
              <span>Trash ({trashedFiles.length})</span>
            </button>
          </div>
        </div>

        {/* Collapsible Import Folder / JSON Files & Sync to Calendar Studio */}
        {importPanelOpen && (
          <div
            data-testid="calendar-import-folder-panel"
            className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 space-y-3 text-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-bold text-zinc-900 dark:text-zinc-100">
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Import Folder / JSON &amp; Sync</span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={folderInputRef}
                  type="file"
                  multiple
                  webkitdirectory="true"
                  className="hidden"
                  onChange={(e) => handleFileInputSelection(e.target.files)}
                />
                <input
                  ref={filesInputRef}
                  type="file"
                  accept=".json,application/json"
                  multiple
                  className="hidden"
                  onChange={(e) => handleFileInputSelection(e.target.files)}
                />

                <button
                  type="button"
                  onClick={() => folderInputRef.current?.click()}
                  className="px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition flex items-center gap-1.5 cursor-pointer"
                >
                  <FolderOpen className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Folder</span>
                </button>

                <button
                  type="button"
                  onClick={() => filesInputRef.current?.click()}
                  className="px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition flex items-center gap-1.5 cursor-pointer"
                >
                  <FileJson className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Files</span>
                </button>

                <button
                  type="button"
                  data-testid="calendar-stage-sample-folder-btn"
                  onClick={() => handleStageSampleFolder(7)}
                  className="px-2.5 py-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 font-semibold hover:bg-emerald-500/20 transition cursor-pointer"
                >
                  Stage 7 Learnt Days
                </button>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label
                  htmlFor="calendar-import-conflict-strategy"
                  className="block font-semibold text-zinc-800 dark:text-zinc-200"
                >
                  Same-Date Conflict Strategy
                </label>
                <select
                  id="calendar-import-conflict-strategy"
                  data-testid="calendar-conflict-strategy-select"
                  value={conflictStrategy}
                  onChange={(e) =>
                    setConflictStrategy(e.target.value as ImportConflictStrategy)
                  }
                  className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100"
                >
                  <option value="merge_dedup">Smart Merge &amp; Deduplicate</option>
                  <option value="archive_existing">Move Existing to Earlier Data</option>
                  <option value="skip_same_date">Skip Same-Dated File</option>
                  <option value="overwrite">Overwrite Existing Date</option>
                </select>
              </div>

              <div className="flex flex-col justify-end">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={hideImportedOnSync}
                    onChange={(e) => setHideImportedOnSync(e.target.checked)}
                    className="rounded border-zinc-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  <span className="font-medium text-zinc-800 dark:text-zinc-200">
                    Hide imported from Calendar grid
                  </span>
                </label>
              </div>
            </div>

            {stagedImportFiles.length > 0 && (
              <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-zinc-900 dark:text-zinc-100">
                    Staged ({stagedImportFiles.length} JSON)
                  </span>
                  <button
                    type="button"
                    onClick={() => setStagedImportFiles([])}
                    className="text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 underline cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    data-testid="calendar-import-sync-btn"
                    disabled={isSyncingImport}
                    onClick={handleConfirmImportAndSync}
                    className="px-3.5 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-500 transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>
                      {isSyncingImport
                        ? 'Syncing...'
                        : `Sync ${stagedImportFiles.length} File(s)`}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* EXCLUSIVE TRASH VIEW: When Trash is pressed, ONLY show trashed files (hide non-deleted JSON files) */}
        {trashPanelOpen ? (
          <div
            data-testid="calendar-trash-section"
            className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 space-y-3 text-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-amber-500/20">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  data-testid="calendar-trash-back-btn"
                  onClick={() => setTrashPanelOpen(false)}
                  className="px-2.5 py-1 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3 h-3" />
                  <span>Back to JSON Files</span>
                </button>
                <div className="flex items-center gap-1.5 font-bold text-zinc-900 dark:text-zinc-100">
                  <Trash2 className="w-3.5 h-3.5 text-amber-500" />
                  <span>Trash · 1-Month Retention ({trashedFiles.length})</span>
                </div>
              </div>

              {trashedFiles.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <label className="flex items-center gap-1.5 font-bold text-zinc-900 dark:text-zinc-100 cursor-pointer select-none px-2 py-1 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900">
                    <input
                      type="checkbox"
                      data-testid="trash-select-all-checkbox"
                      checked={isAllTrashSelected}
                      onChange={handleToggleSelectAllTrash}
                      className="rounded border-zinc-300 text-red-600 focus:ring-red-500 cursor-pointer"
                    />
                    <span>All ({selectedTrashDates.size}/{trashedFiles.length})</span>
                  </label>

                  <button
                    type="button"
                    data-testid="trash-delete-selected-forever-btn"
                    disabled={isPurgingTrash || selectedTrashDates.size === 0}
                    onClick={() =>
                      handlePermanentDeleteTrash(Array.from(selectedTrashDates), false)
                    }
                    className="px-2.5 py-1 rounded-lg bg-red-600 text-white font-semibold hover:bg-red-500 transition flex items-center gap-1 cursor-pointer disabled:opacity-45"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Forever ({selectedTrashDates.size})</span>
                  </button>

                  <button
                    type="button"
                    data-testid="trash-delete-all-forever-btn"
                    disabled={isPurgingTrash}
                    onClick={() => handlePermanentDeleteTrash(allTrashedDateKeys, true)}
                    className="px-2.5 py-1 rounded-lg border border-red-500/40 bg-red-500/15 text-red-700 dark:text-red-300 font-semibold hover:bg-red-500/25 transition flex items-center gap-1 cursor-pointer disabled:opacity-45"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Empty All Trash</span>
                  </button>
                </div>
              )}
            </div>

            {trashedFiles.length === 0 ? (
              <div className="py-6 text-center text-zinc-500">
                Trash is empty. Deleted JSON files stay here for 1 month (30 days) before permanent removal.
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-72 overflow-y-auto pr-1">
                {trashedFiles.map((item) => {
                  const isTrashChecked = selectedTrashDates.has(item.dateKey);
                  return (
                    <div
                      key={item.dateKey}
                      data-testid={`trashed-file-card-${item.dateKey}`}
                      className={`rounded-lg border p-3 flex flex-col justify-between gap-2 transition ${
                        isTrashChecked
                          ? 'border-red-500 bg-red-500/5'
                          : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317]'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <label className="font-mono-tabular font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              data-testid={`select-trashed-file-${item.dateKey}`}
                              checked={isTrashChecked}
                              onChange={() => toggleSelectTrashDate(item.dateKey)}
                              className="rounded border-zinc-300 text-red-600 focus:ring-red-500 cursor-pointer"
                            />
                            <FileJson className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                            <span>{item.fileName}</span>
                          </label>
                          <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 font-mono-tabular text-[10px] font-semibold">
                            {item.daysRemaining}d left
                          </span>
                        </div>
                        <p className="text-[11px] font-mono-tabular text-zinc-500">
                          Generated: {item.generatedDate} · {item.activeVocabCount}V ·{' '}
                          {item.activeGrammarCount}G
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 pt-1">
                        {onRestoreTrashedFile && (
                          <button
                            type="button"
                            data-testid={`restore-trashed-file-${item.dateKey}`}
                            onClick={() => onRestoreTrashedFile(item.dateKey)}
                            className="flex-1 py-1 px-2 rounded-md bg-emerald-600 text-white font-semibold hover:bg-emerald-500 transition flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <ArrowUpRight className="w-3 h-3" />
                            <span>Restore</span>
                          </button>
                        )}
                        <button
                          type="button"
                          data-testid={`purge-trashed-file-${item.dateKey}`}
                          onClick={() => handlePermanentDeleteTrash([item.dateKey], false)}
                          title="Delete permanently forever"
                          aria-label={`Permanently delete ${item.fileName}`}
                          className="py-1 px-2 rounded-md border border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/20 transition flex items-center gap-1 font-semibold cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete Forever</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <>
            {/* Search Input inside the JSON Section (Revealed when pressing the option arrow) */}
            {jsonMoreExpanded && (
              <div
                data-testid="json-section-search-bar"
                className="flex items-center gap-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2"
              >
                <Search className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                <input
                  type="text"
                  data-testid="json-section-search-input"
                  value={jsonSearchQuery}
                  onChange={(e) => setJsonSearchQuery(e.target.value)}
                  placeholder="Search JSON files by date (YYYY-MM-DD), level, or vocab word..."
                  className="w-full bg-transparent text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none"
                />
                {jsonSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setJsonSearchQuery('')}
                    className="text-[11px] text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
            )}

            {/* Date-Named JSON File Cards in /previously_generated_data/ (2 rows initially, or vertical-scroll container when option arrow is clicked) */}
            {displayedHistoryFiles.length === 0 ? (
              <div className="rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800 p-6 text-center text-xs text-zinc-500">
                No JSON files found.
              </div>
            ) : (
              <div
                data-testid="json-files-scroll-container"
                className={
                  jsonMoreExpanded
                    ? 'max-h-[268px] overflow-y-auto pr-1.5 scroll-smooth'
                    : ''
                }
              >
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {displayedHistoryFiles.map((file, idx) => {
                    const isImported =
                      Boolean(file.isImported) ||
                      (profile.importedDates || []).includes(file.dateKey);
                    const isHidden =
                      Boolean(file.isHiddenFromCalendar) ||
                      (profile.hiddenImportedDates || []).includes(file.dateKey) ||
                      (Boolean(profile.hideAllImportedInCalendar) && isImported);
                    const isRevise =
                      Boolean(file.isReviseDay) || Boolean(profile.reviseDays?.[file.dateKey]);
                    const displayGeneratedDate = file.generatedDate || file.dateKey;
                    const isLatestFile = idx === 0 && file.dateKey === latestJsonDateKey;

                    return (
                      <div
                        key={file.dateKey}
                        data-testid={`history-file-card-${file.dateKey}`}
                        className={`rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 text-xs transition ${
                          selectedDateKey === file.dateKey
                            ? 'border-emerald-500/60 bg-emerald-500/5'
                            : isHidden
                            ? 'border-dashed border-zinc-300 dark:border-zinc-700 bg-zinc-50/40 dark:bg-zinc-900/30 opacity-75'
                            : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50'
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                const [fy, fm] = file.dateKey.split('-').map(Number);
                                if (fy && fm) {
                                  setViewYear(fy);
                                  setViewMonth(fm - 1);
                                }
                                userManuallyPickedDateRef.current = true;
                                setSelectedDateKey(file.dateKey);
                              }}
                              className="font-mono-tabular font-bold text-zinc-900 dark:text-zinc-100 hover:text-emerald-600 dark:hover:text-emerald-400 flex items-center gap-1.5 cursor-pointer"
                            >
                              <FileJson className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                              <span>{file.fileName}</span>
                            </button>
                            <span className="font-mono-tabular text-[11px] text-zinc-500">
                              {file.cefrLevel} · {file.sizeKb} KB
                            </span>
                          </div>

                          <p
                            data-testid={`history-file-generated-date-${file.dateKey}`}
                            className="text-[11px] font-mono-tabular text-zinc-600 dark:text-zinc-300"
                          >
                            Generated: <strong className="font-semibold">{displayGeneratedDate}</strong>
                          </p>

                          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                            <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold">
                              {file.activeVocabCount}V · {file.activeGrammarCount}G
                            </span>

                            {isLatestFile && (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 font-mono-tabular text-[10px] font-semibold">
                                LATEST
                              </span>
                            )}
                            {isImported && (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-mono-tabular text-[10px] font-semibold">
                                IMP
                              </span>
                            )}
                            {isHidden && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 font-mono-tabular text-[10px] font-semibold">
                                HIDDEN
                              </span>
                            )}
                            {isRevise && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-800 dark:text-amber-300 font-mono-tabular text-[10px] font-semibold">
                                REVISE
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 pt-1">
                          <button
                            type="button"
                            data-testid={`inspect-history-file-${file.dateKey}`}
                            onClick={() => handleInspectDateFile(file.dateKey)}
                            className="flex-1 py-1 px-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3 h-3" />
                            <span>View</span>
                          </button>

                          {isImported && onToggleHideImported && (
                            <button
                              type="button"
                              data-testid={`toggle-hide-imported-${file.dateKey}`}
                              onClick={() => onToggleHideImported({ dateKey: file.dateKey })}
                              title={isHidden ? 'Show on Calendar' : 'Hide from Calendar'}
                              className="py-1 px-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition flex items-center justify-center cursor-pointer"
                            >
                              {isHidden ? (
                                <Eye className="w-3.5 h-3.5 text-amber-500" />
                              ) : (
                                <EyeOff className="w-3.5 h-3.5" />
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Option Arrow to View More in Vertical Scroll & Open JSON Search */}
            <div className="flex justify-center pt-1">
              <button
                type="button"
                data-testid="json-section-more-btn"
                aria-label={
                  jsonMoreExpanded ? 'Collapse to 2 rows' : 'Expand more JSON files to scroll'
                }
                title={
                  jsonMoreExpanded
                    ? 'Collapse to 2 rows'
                    : 'View more JSON files (vertical scroll & search)'
                }
                onClick={() => setJsonMoreExpanded((prev) => !prev)}
                className="px-4 py-1.5 rounded-full border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition flex items-center gap-1.5 cursor-pointer"
              >
                {jsonMoreExpanded ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>
            </div>
          </>
        )}
      </section>

      {/* POPUP WINDOW 1: JSON File Data Viewer (Concise Vocab, Grammar & Examples Tables) */}
      {inspectedFileModal && (
        <div
          role="dialog"
          aria-modal="true"
          data-testid="inspected-history-file-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
        >
          <div className="w-full max-w-4xl max-h-[85vh] rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] shadow-2xl flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="px-5 py-3.5 border-b border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <FileJson className="w-4 h-4 text-emerald-500" />
                <h3 className="text-sm font-bold font-mono-tabular text-zinc-900 dark:text-zinc-100">
                  {inspectedFileModal.fileName}
                </h3>
                <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-xs font-mono-tabular font-semibold">
                  {inspectedFileModal.cefrLevel}
                </span>
                <span className="text-xs font-mono-tabular text-zinc-500">
                  Generated: {inspectedFileModal.generatedDate} · {inspectedFileModal.vocab.length}V ·{' '}
                  {inspectedFileModal.grammar.length}G
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  data-testid="toggle-json-modal-raw-btn"
                  onClick={() => setShowRawJsonInModal((prev) => !prev)}
                  className="px-2.5 py-1 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition flex items-center gap-1 cursor-pointer"
                >
                  {showRawJsonInModal ? (
                    <>
                      <Table className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Table View</span>
                    </>
                  ) : (
                    <>
                      <Code2 className="w-3.5 h-3.5 text-zinc-500" />
                      <span>Raw JSON</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  data-testid="close-inspected-file-modal-btn"
                  onClick={() => setInspectedFileModal(null)}
                  className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
                  aria-label="Close JSON file preview"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Modal Body: Short & Concise Vocab + Grammar Tables */}
            <div className="p-5 overflow-y-auto space-y-5 text-xs">
              {showRawJsonInModal ? (
                <pre className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#0B0C0E] p-3.5 text-[11px] font-mono-tabular text-zinc-800 dark:text-zinc-200 leading-relaxed whitespace-pre-wrap">
                  {inspectedFileModal.rawJsonText}
                </pre>
              ) : (
                <>
                  {/* Vocabulary Table */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                      Vocabulary ({inspectedFileModal.vocab.length})
                    </h4>
                    <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
                      <table
                        data-testid="json-modal-vocab-table"
                        className="w-full text-left border-collapse"
                      >
                        <thead>
                          <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/70 text-[11px] font-bold text-zinc-600 dark:text-zinc-300">
                            <th className="py-2 px-3 w-1/4">Vocab</th>
                            <th className="py-2 px-3 w-1/3">Definition</th>
                            <th className="py-2 px-3">Example</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-200/70 dark:divide-zinc-800/70">
                          {inspectedFileModal.vocab.map((v, i) => (
                            <tr
                              key={`${v.word}-${i}`}
                              className="hover:bg-zinc-50/60 dark:hover:bg-zinc-900/40"
                            >
                              <td className="py-2 px-3 align-top font-semibold text-zinc-900 dark:text-zinc-100">
                                <div>
                                  {i + 1}. {v.word}{' '}
                                  <span className="text-[11px] font-normal text-zinc-500">
                                    ({v.partOfSpeech})
                                  </span>
                                </div>
                                {profile.bengaliHints && v.bengaliMeaning && (
                                  <div className="text-[11px] font-normal text-amber-700 dark:text-amber-400">
                                    {v.bengaliMeaning}
                                  </div>
                                )}
                              </td>
                              <td className="py-2 px-3 align-top text-zinc-700 dark:text-zinc-300">
                                {v.definition}
                              </td>
                              <td className="py-2 px-3 align-top italic text-zinc-600 dark:text-zinc-400">
                                {v.example}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Grammar Table */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                      Grammar ({inspectedFileModal.grammar.length})
                    </h4>
                    <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
                      <table
                        data-testid="json-modal-grammar-table"
                        className="w-full text-left border-collapse"
                      >
                        <thead>
                          <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/70 text-[11px] font-bold text-zinc-600 dark:text-zinc-300">
                            <th className="py-2 px-3 w-1/4">Grammar Rule</th>
                            <th className="py-2 px-3 w-1/3">Rule / Structure</th>
                            <th className="py-2 px-3">Example</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-200/70 dark:divide-zinc-800/70">
                          {inspectedFileModal.grammar.map((g, i) => (
                            <tr
                              key={`${g.ruleTitle}-${i}`}
                              className="hover:bg-zinc-50/60 dark:hover:bg-zinc-900/40"
                            >
                              <td className="py-2 px-3 align-top font-semibold text-zinc-900 dark:text-zinc-100">
                                R{i + 1}. {g.ruleTitle}
                              </td>
                              <td className="py-2 px-3 align-top text-zinc-700 dark:text-zinc-300">
                                {g.explanation}
                              </td>
                              <td className="py-2 px-3 align-top italic text-zinc-600 dark:text-zinc-400">
                                {g.example}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* POPUP WINDOW 2: Export / Delete JSON Files Selection Modal (List + Select All Checkbox) */}
      {selectionMode !== 'none' && (
        <div
          role="dialog"
          aria-modal="true"
          data-testid="calendar-selection-action-bar"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
        >
          <div
            data-testid="calendar-selection-modal"
            className="w-full max-w-lg rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] shadow-2xl overflow-hidden flex flex-col"
          >
            {/* Modal Header */}
            <div className="px-5 py-3.5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                {selectionMode === 'delete' ? (
                  <Trash2 className="w-4 h-4 text-red-500" />
                ) : (
                  <Download className="w-4 h-4 text-emerald-500" />
                )}
                <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  {selectionMode === 'delete'
                    ? 'Delete JSON Files (Move to Trash)'
                    : 'Export JSON Files Folder'}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectionMode('none');
                  setSelectedJsonDates(new Set());
                }}
                className="p-1 rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
                aria-label="Close selection popup"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Select All Checkbox Bar */}
            <div
              className={`px-5 py-2.5 border-b flex items-center justify-between text-xs ${
                selectionMode === 'delete'
                  ? 'border-red-500/20 bg-red-500/10'
                  : 'border-emerald-500/20 bg-emerald-500/10'
              }`}
            >
              <label className="flex items-center gap-2 font-bold text-zinc-900 dark:text-zinc-100 cursor-pointer select-none">
                <input
                  type="checkbox"
                  data-testid="calendar-select-all-checkbox"
                  checked={isAllSelected}
                  onChange={handleToggleSelectAll}
                  className="rounded border-zinc-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                />
                <span>All ({allTargetDateKeys.length} JSON files)</span>
              </label>
              <span className="font-mono-tabular text-zinc-600 dark:text-zinc-300">
                {selectedJsonDates.size}/{allTargetDateKeys.length} selected
              </span>
            </div>

            {/* Scrollable JSON Files Checklist */}
            <div
              data-testid="calendar-popup-file-list"
              className="max-h-72 overflow-y-auto divide-y divide-zinc-200/70 dark:divide-zinc-800/70 p-2"
            >
              {effectiveHistoryFiles.map((file) => {
                const isChecked = selectedJsonDates.has(file.dateKey);
                return (
                  <label
                    key={file.dateKey}
                    className={`flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-xs cursor-pointer select-none transition ${
                      isChecked
                        ? selectionMode === 'delete'
                          ? 'bg-red-500/10 text-zinc-900 dark:text-zinc-100'
                          : 'bg-emerald-500/10 text-zinc-900 dark:text-zinc-100'
                        : 'hover:bg-zinc-100 dark:hover:bg-zinc-900/60 text-zinc-700 dark:text-zinc-300'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        data-testid={`select-json-file-${file.dateKey}`}
                        checked={isChecked}
                        onChange={() => toggleSelectJsonDate(file.dateKey)}
                        className={`rounded border-zinc-300 cursor-pointer ${
                          selectionMode === 'delete'
                            ? 'text-red-600 focus:ring-red-500'
                            : 'text-emerald-600 focus:ring-emerald-500'
                        }`}
                      />
                      <FileJson className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <div>
                        <div className="font-mono-tabular font-bold text-zinc-900 dark:text-zinc-100">
                          {file.fileName}
                        </div>
                        <div className="text-[11px] font-mono-tabular text-zinc-500">
                          Generated: {file.generatedDate || file.dateKey}
                        </div>
                      </div>
                    </div>

                    <div className="text-right font-mono-tabular text-[11px] text-zinc-500">
                      <div className="font-semibold text-emerald-700 dark:text-emerald-400">
                        {file.cefrLevel} · {file.activeVocabCount}V · {file.activeGrammarCount}G
                      </div>
                      <div>{file.sizeKb} KB</div>
                    </div>
                  </label>
                );
              })}
            </div>

            {/* Modal Footer */}
            <div className="px-5 py-3.5 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-end gap-2 text-xs">
              <button
                type="button"
                data-testid="calendar-cancel-selection-btn"
                onClick={() => {
                  setSelectionMode('none');
                  setSelectedJsonDates(new Set());
                }}
                className="px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
              >
                Cancel
              </button>

              {selectionMode === 'export' ? (
                <button
                  type="button"
                  data-testid="export-selected-json-btn"
                  disabled={isExportingFolder || selectedJsonDates.size === 0}
                  onClick={() =>
                    handleExportFolderBundle(
                      Array.from(selectedJsonDates),
                      isAllSelected ? 'all' : 'selected'
                    )
                  }
                  className="px-3.5 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-500 transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <FolderArchive className="w-3.5 h-3.5" />
                  <span>
                    {isExportingFolder
                      ? 'Exporting...'
                      : `Export Folder (${selectedJsonDates.size})`}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  data-testid="calendar-confirm-delete-btn"
                  disabled={isDeletingBatch || selectedJsonDates.size === 0}
                  onClick={handleConfirmBatchDelete}
                  className="px-3.5 py-1.5 rounded-lg bg-red-600 text-white font-semibold hover:bg-red-500 transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>
                    {isDeletingBatch
                      ? 'Deleting...'
                      : `Move to Trash (${selectedJsonDates.size})`}
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
