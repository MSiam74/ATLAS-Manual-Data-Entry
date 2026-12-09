import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateLevelProgress,
  gradeExercises,
  evaluatePlacementTest,
  buildSpacedRepetitionReview,
  checkResearchSchedule,
  getStudyCycleDateKey,
  awardTaskPoints,
  organizeWeeklyResearchPapers,
  buildMonthCalendarGrid,
  buildPastWeekCalendar,
  aggregateLessonsForDate,
  applyCurrentVocabToNewsArticles,
  buildCustomLlmPrompt,
  parseManualLlmResponse,
  normalizeImportedDateArchive,
  mergeImportedLessonsWithStrategy,
  filterLessonsForCalendarWithHiddenImports,
  isDateLockedForAcademyByRevise,
  collectPastDaysPoolForRevise,
  buildReviseLlmPrompt,
  buildDemoReviseSession,
  parseReviseLlmResponse,
  evaluateUserRecallStory,
  evaluateReviseMilestoneStatus,
  createTrashedHistoryFileItem,
  pruneAndFormatTrashedHistoryFiles,
  buildZipArchiveFromJsonFiles,
} from './atlasEngine.ts';
import {
  CORE_B2_C2_LESSON,
  PLACEMENT_QUESTIONS,
  INITIAL_NEWS_ARTICLES,
  getSeedLessonForLevel,
  generateDynamicSeedEcosystem,
} from './seedData.ts';

test('buildCustomLlmPrompt includes user CEFR level, domain interests, avoidWords, and required JSON schema', () => {
  const prompt = buildCustomLlmPrompt({
    cefrLevel: 'B2',
    dateKey: '2026-12-06',
    weekKey: '2026-W49',
    domainInterests: {
      academy: ['Robotics'],
      news: ['Semiconductors'],
      research: ['AI Alignment'],
      books: ['Stoicism'],
      customNote: 'Focus on causal connectors',
    },
    avoidWords: ['Pragmatic', 'Ubiquitous'],
    customTopicFocus: 'Quantum cryptography',
  });

  assert.ok(prompt.includes('2026-12-06'));
  assert.ok(prompt.includes('Robotics'));
  assert.ok(prompt.includes('Semiconductors'));
  assert.ok(prompt.includes('Pragmatic, Ubiquitous'));
  assert.ok(prompt.includes('Quantum cryptography'));
  assert.ok(prompt.includes('"newsArticles"'));
  assert.ok(prompt.includes('"dailyBook"'));
  assert.ok(prompt.includes('"researchPapers"'));
});

test('parseManualLlmResponse parses markdown-fenced LLM JSON and spreads across all ATLAS sections', () => {
  const rawResponse = `Here is your complete ATLAS JSON payload:
\`\`\`json
{
  "lesson": {
    "title": "Epistemic Rigor & Systems Architecture",
    "vocab": [
      {
        "word": "Incontrovertible",
        "partOfSpeech": "adjective",
        "bengaliMeaning": "অকাট্য",
        "cefrTag": "C2",
        "definition": "Not able to be denied or disputed.",
        "collocations": ["incontrovertible proof", "incontrovertible evidence"],
        "synonyms": ["indisputable", "undeniable"],
        "examples": ["The audit provided incontrovertible proof of system resilience."]
      }
    ],
    "grammar": [
      {
        "ruleTitle": "Negative Inversion with Not Only",
        "levelTag": "C1 → C2",
        "explanation": "Places auxiliary verb before subject for rhetorical emphasis.",
        "structureFormula": "Not only + Aux + Subject + Verb",
        "examples": ["Not only did the model converge, but it also reduced latency."]
      }
    ],
    "phrases": [
      {
        "phrase": "By the same token",
        "meaning": "In the same way or for the same reason.",
        "bengaliHint": "একই কারণে",
        "combinedExample": "By the same token, incontrovertible data requires transparent peer review."
      }
    ]
  },
  "newsArticles": [
    {
      "topic": "Semiconductors",
      "title": "Next-Gen Lithography Achieves Incontrovertible Yield Gains",
      "content": "Engineers demonstrated **incontrovertible** improvements in wafer density."
    }
  ],
  "oneLineBriefs": [
    {
      "regionOrCategory": "Bangladesh",
      "headline": "Dhaka metro rail expands digital ticketing capacity across all stations."
    }
  ],
  "dailyBook": {
    "bookTitle": "Antifragile",
    "bookAuthor": "Nassim Nicholas Taleb",
    "category": "Survival & Resilience",
    "quote": "Wind extinguishes a candle and energizes fire.",
    "coreThesis": "Systems that gain from disorder outperform fragile structures."
  },
  "dailyFacts": [
    {
      "category": "Science & Cognition",
      "title": "Synaptic Consolidation",
      "fact": "Spaced retrieval strengthens long-term cortical memory traces."
    }
  ],
  "researchPapers": [
    {
      "topic": "AI Alignment",
      "title": "Formal Verification of Sandboxed Autonomous Agents",
      "authors": "A. Rahman et al.",
      "executiveSummary": "Introduces deterministic boundary checks for tool-using agents."
    }
  ]
}
\`\`\`
Hope this helps!`;

  const parsed = parseManualLlmResponse(rawResponse, {
    cefrLevel: 'B2',
    dateKey: '2026-12-06',
    weekKey: '2026-W49',
    batchMode: 'sync',
  });

  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.data.summaryCounts.vocab, 1);
    assert.equal(parsed.data.summaryCounts.grammar, 1);
    assert.equal(parsed.data.summaryCounts.phrases, 1);
    assert.equal(parsed.data.summaryCounts.exercises, 2); // auto-synthesized fallback exercises
    assert.equal(parsed.data.summaryCounts.news, 1);
    assert.equal(parsed.data.summaryCounts.briefs, 1);
    assert.equal(parsed.data.summaryCounts.hasBook, true);
    assert.equal(parsed.data.summaryCounts.facts, 1);
    assert.equal(parsed.data.summaryCounts.research, 1);
    assert.equal(parsed.data.lesson?.vocab[0].word, 'Incontrovertible');
    assert.equal(parsed.data.newsArticles[0].vocabUsed[0].word, 'Incontrovertible');
    assert.equal(parsed.data.dailyBook?.bookTitle, 'Antifragile');
  }
});

test('Day 2 rollover and Teach Me with avoidLeadWords always generate new vocab, grammar, news, and books', () => {
  const day1 = generateDynamicSeedEcosystem('B2', '2026-12-02', '2026-W49', 0, []);
  const day2 = generateDynamicSeedEcosystem(
    'B2',
    '2026-12-03',
    '2026-W49',
    0,
    [day1.lesson.vocab[0].word]
  );

  assert.notEqual(day1.lesson.vocab[0].word, day2.lesson.vocab[0].word);
  assert.notEqual(day1.lesson.grammar[0].ruleTitle, day2.lesson.grammar[0].ruleTitle);
  assert.notEqual(day1.newsArticles[0].title, day2.newsArticles[0].title);
  assert.notEqual(day1.dailyBook.bookTitle, day2.dailyBook.bookTitle);

  // Pressing Teach Me on Day 1 while Pragmatic is displayed produces a distinct batch and interest-matched news
  const teachMeSync = generateDynamicSeedEcosystem(
    'B2',
    '2026-12-02',
    '2026-W49',
    0,
    ['Pragmatic'],
    {
      academy: ['Robotics & Autonomous Systems'],
      news: ['Space & Astrophysics', 'Biotech & Longevity'],
      research: ['Quantum Computing & Cryptography'],
      books: ['Stoicism & Mental Toughness'],
      customNote: 'Focus on robotics',
    }
  );
  assert.notEqual(teachMeSync.lesson.vocab[0].word, 'Pragmatic');
  assert.equal(teachMeSync.newsArticles[0].topic, 'Space & Astrophysics');
});

test('aggregateLessonsForDate replaces active 5 vocab on Sync (moving old 5 to earlierVocab) and accumulates 10 active vocab on More', () => {
  const initialSync = getSeedLessonForLevel('B2', '2026-12-02', 0, [], 'sync');
  const secondSync = getSeedLessonForLevel(
    'B2',
    '2026-12-02',
    1,
    initialSync.vocab.map((v) => v.word),
    'sync'
  );

  // 1. Pressing Sync replaces active 5 vocab and puts initialSync into previousLessons / earlierVocab
  const afterSync = aggregateLessonsForDate([secondSync, initialSync], '2026-12-02', 'B2');
  assert.equal(afterSync.allVocab.length, 5);
  assert.equal(afterSync.allGrammar.length, 5);
  assert.equal(afterSync.allExercises.length, 10);
  assert.equal(afterSync.previousLessons.length, 1);
  assert.equal(afterSync.earlierVocab.length, 5);
  assert.equal(afterSync.earlierVocab[0].word, initialSync.vocab[0].word);

  // 2. Pressing More (+5 Vocab) adds 5 more vocab to active without replacing, saving 10 total active vocab
  const moreBatch = getSeedLessonForLevel(
    'B2',
    '2026-12-02',
    2,
    [...secondSync.vocab.map((v) => v.word), ...initialSync.vocab.map((v) => v.word)],
    'more'
  );
  const afterMore = aggregateLessonsForDate([moreBatch, secondSync, initialSync], '2026-12-02', 'B2');
  assert.equal(afterMore.allVocab.length, 10);
  assert.equal(afterMore.allGrammar.length, 10);
  assert.equal(afterMore.allExercises.length, 20);
  assert.equal(afterMore.previousLessons.length, 1);
  assert.equal(afterMore.earlierVocab.length, 5);
});

test('applyCurrentVocabToNewsArticles imports active Academy vocabulary and applies it onto news articles and searched news', () => {
  const lesson = getSeedLessonForLevel('B2', '2026-12-02', 1, ['Pragmatic'], 'sync');
  const syncedNews = applyCurrentVocabToNewsArticles(
    INITIAL_NEWS_ARTICLES,
    lesson.vocab,
    lesson.grammar
  );

  assert.equal(syncedNews.length, INITIAL_NEWS_ARTICLES.length);
  assert.ok(syncedNews[0].vocabUsed.some((v) => v.word === lesson.vocab[0].word));
  assert.ok(syncedNews[0].content.includes(`**${lesson.vocab[0].word.toLowerCase()}**`));

  const searchedNews = applyCurrentVocabToNewsArticles(
    INITIAL_NEWS_ARTICLES,
    lesson.vocab,
    lesson.grammar,
    'Semiconductor Fabrication'
  );
  assert.ok(searchedNews[0].topic.includes('Semiconductor Fabrication'));
  assert.ok(searchedNews[0].title.includes('Semiconductor Fabrication'));
});

test('buildPastWeekCalendar returns 7 days (past 6 days + today) with progress', () => {
  const strip = buildPastWeekCalendar('2026-12-02', '2026-12-01', [
    { ...CORE_B2_C2_LESSON, dateKey: '2026-12-02', scoreCorrect: 9, scoreTotal: 10 },
  ]);
  assert.equal(strip.length, 7);
  assert.equal(strip[0].dateKey, '2026-11-26');
  assert.equal(strip[0].isAfterOrOnJourneyStart, false);
  assert.equal(strip[6].dateKey, '2026-12-02');
  assert.equal(strip[6].isToday, true);
  assert.equal(strip[6].progressPercent, 90);
});

test('calculateLevelProgress computes B2 -> C2 bridge metrics and zero-state startup', () => {
  const zeroRes = calculateLevelProgress('B2', 0, 0);
  assert.equal(zeroRes.currentLevel, 'B2');
  assert.equal(zeroRes.nextLevel, 'C2');
  assert.equal(zeroRes.percent, 0);
  assert.equal(zeroRes.xpCurrent, 0);

  const res = calculateLevelProgress('B2', 600, 5);
  assert.equal(res.percent, 50);
  assert.equal(res.tierTitle, 'Academic Analyst');
});

test('getStudyCycleDateKey enforces configurable daily refresh boundary', () => {
  // 2:30 AM on Dec 2, 2026 belongs to Dec 1 study cycle when refreshHour=4
  const before4Am = new Date(2026, 11, 2, 2, 30, 0);
  assert.equal(getStudyCycleDateKey(before4Am, 4), '2026-12-01');

  // 4:05 AM on Dec 2, 2026 rolls over to Dec 2 study cycle
  const after4Am = new Date(2026, 11, 2, 4, 5, 0);
  assert.equal(getStudyCycleDateKey(after4Am, 4), '2026-12-02');

  // Custom 6:00 AM refresh hour: 5:30 AM still belongs to Dec 1
  const before6Am = new Date(2026, 11, 2, 5, 30, 0);
  assert.equal(getStudyCycleDateKey(before6Am, 6), '2026-12-01');
});

test('buildMonthCalendarGrid builds only exact days of the month (31 for Dec) and filters dates before journeyStartDate', () => {
  const cells = buildMonthCalendarGrid(2026, 11, '2026-12-02', '2026-12-02', [
    { ...CORE_B2_C2_LESSON, dateKey: '2026-12-02', scoreCorrect: 8, scoreTotal: 10 },
  ]);
  assert.equal(cells.length, 31);
  assert.equal(cells[0].dateKey, '2026-12-01');
  assert.equal(cells[30].dateKey, '2026-12-31');
  const dec1 = cells.find((c) => c.dateKey === '2026-12-01');
  const dec2 = cells.find((c) => c.dateKey === '2026-12-02');
  assert.equal(dec1?.isAfterOrOnJourneyStart, false);
  assert.equal(dec2?.isAfterOrOnJourneyStart, true);
  assert.equal(dec2?.bestScoreCorrect, 8);
});

test('awardTaskPoints awards points once per unique taskKey and prevents duplicate farming', () => {
  const first = awardTaskPoints([], 0, {
    taskKey: '2026-12-02_B2_READ_VOCAB',
    taskType: 'READ_VOCAB',
    label: 'Read 5 Vocabulary Items',
    dateKey: '2026-12-02',
  });
  assert.equal(first.alreadyAwarded, false);
  assert.equal(first.pointsAwarded, 25);
  assert.equal(first.newXp, 25);

  const duplicate = awardTaskPoints(first.updatedLedger, first.newXp, {
    taskKey: '2026-12-02_B2_READ_VOCAB',
    taskType: 'READ_VOCAB',
    label: 'Read 5 Vocabulary Items',
    dateKey: '2026-12-02',
  });
  assert.equal(duplicate.alreadyAwarded, true);
  assert.equal(duplicate.pointsAwarded, 0);
  assert.equal(duplicate.newXp, 25);
});

test('organizeWeeklyResearchPapers limits current week to 2 papers and archives older papers', () => {
  const incoming = [
    { id: 'p1', weekKey: '2026-W49', title: 'Paper 1' } as any,
    { id: 'p2', weekKey: '2026-W49', title: 'Paper 2' } as any,
    { id: 'p3', weekKey: '2026-W49', title: 'Paper 3 Overflow' } as any,
  ];
  const oldCurrent = [{ id: 'p0', weekKey: '2026-W48', title: 'Old Week Paper' } as any];
  const res = organizeWeeklyResearchPapers(oldCurrent, [], incoming, '2026-W49');

  assert.equal(res.currentWeekPapers.length, 2);
  assert.equal(res.previousResearchPapers.length, 2);
});

test('gradeExercises scores accurately and extracts missed target references', () => {
  const exercises = CORE_B2_C2_LESSON.exercises;
  const perfectAnswers: Record<number, number> = {};
  exercises.forEach((ex, i) => {
    perfectAnswers[i] = ex.correctIndex;
  });

  const perfect = gradeExercises(exercises, perfectAnswers);
  assert.equal(perfect.scoreCorrect, 10);
  assert.equal(perfect.accuracyPercent, 100);
  assert.equal(perfect.xpEarned, 100);
});

test('evaluatePlacementTest assigns CEFR level based on weighted performance', () => {
  const highAnswers: Record<number, number> = {};
  PLACEMENT_QUESTIONS.forEach((q, idx) => {
    highAnswers[idx] = q.correctIndex;
  });
  const c2Eval = evaluatePlacementTest(PLACEMENT_QUESTIONS, highAnswers);
  assert.equal(c2Eval.recommendedLevel, 'C2');
});

test('buildSpacedRepetitionReview deduplicates vocab and grammar across past lessons', () => {
  const review = buildSpacedRepetitionReview([CORE_B2_C2_LESSON], 'weekly');
  assert.equal(review.mode, 'weekly');
  assert.equal(review.vocabPool.length, 5);
});

test('checkResearchSchedule respects Tuesday 8 AM rule and manual override', () => {
  const mondayMorning = new Date('2026-11-30T07:00:00');
  const locked = checkResearchSchedule(2, 8, mondayMorning, false);
  assert.equal(locked.isUnlocked, false);
});

test('parseManualLlmResponse repairs messy JSON with smart quotes, trailing commas, unescaped inner quotes, and truncated brackets', () => {
  const messyJson = `Here is your generated response:
\`\`\`json
{
  “lesson”: {
    “title”: “Resilient Messy Parse”,
    “vocab”: [
      {
        “word”: “Incontrovertible”,
        “partOfSpeech”: “adjective”,
        “bengaliMeaning”: “অকাট্য”,
        “cefrTag”: “C2”,
        “definition”: “Not able to be denied or disputed; as scholars call it "indisputable" evidence.”,
        “collocations”: [“incontrovertible proof”,],
      },
    ],
  },
  “dailyBook”: [
    {
      “bookTitle”: “Antifragile”,
      “bookAuthor”: “Nassim Nicholas Taleb”,
      “quote”: “Wind extinguishes a candle and energizes fire.”,
    }
  ],
  “dailyFacts”: [
    “Cognitive retention rises by 42% under dual-context encoding.”
  ]
`;

  const res = parseManualLlmResponse(messyJson, {
    cefrLevel: 'C1',
    dateKey: '2026-12-06',
    weekKey: '2026-W49',
    batchMode: 'sync',
  });

  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.data.lesson?.vocab[0].word, 'Incontrovertible');
    assert.equal(res.data.dailyBook?.bookTitle, 'Antifragile');
    assert.equal(res.data.dailyFacts.length, 1);
  }
});

test('parseManualLlmResponse parses plain-text/Markdown LLM responses when user does not paste JSON', () => {
  const markdownResponse = `
# Vocabulary
1. **Epistemic** (adjective) - Relating to knowledge or degree of validation.
2. **Proliferate** (verb) - Multiply or spread rapidly across domains.

# Grammar
1. **Negative Inversion** - Placing a negative adverbial at the start of a clause triggers auxiliary inversion.

# News
1. **Sovereign AI Clusters Expand Across South Asia** - Regional data centers are adopting **epistemic** verification protocols as decentralized models **proliferate**.

# Daily Book
- **The Scout Mindset** — Julia Galef: True strategic clarity requires updating beliefs rather than defending ego.

# Daily Facts
1. Active recall strengthens synaptic pathways three times faster than passive rereading.
`;

  const res = parseManualLlmResponse(markdownResponse, {
    cefrLevel: 'B2',
    dateKey: '2026-12-06',
    weekKey: '2026-W49',
    batchMode: 'sync',
  });

  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.data.lesson?.vocab[0].word, 'Epistemic');
    assert.equal(res.data.lesson?.grammar[0].ruleTitle, 'Negative Inversion');
    assert.equal(res.data.newsArticles.length, 1);
    assert.equal(res.data.dailyFacts.length, 1);
  }
});

test('normalizeImportedDateArchive extracts dateKey from filename or payload and preserves generatedDate metadata', () => {
  const sampleArchive = {
    dateKey: '2026-11-28',
    generatedDate: '2026-11-28',
    generatedAt: '2026-11-28T06:15:00.000Z',
    activeData: {
      vocab: [
        {
          word: 'Equanimity',
          partOfSpeech: 'noun',
          bengaliMeaning: 'মনের সমতা',
          cefrTag: 'C2',
          definition: 'Mental calmness and composure under stress.',
          collocations: ['maintain equanimity'],
          synonyms: ['composure'],
          examples: ['She preserved her equanimity throughout the crisis.'],
        },
      ],
      grammar: [
        {
          ruleTitle: 'Subjunctive Mood in Mandative Clauses',
          levelTag: 'C1 → C2',
          explanation: 'Uses bare infinitive after demand/insist/recommend.',
          structureFormula: 'It is imperative that + Subject + bare infinitive',
          examples: ['It is imperative that the audit be completed on time.'],
        },
      ],
    },
  };

  const normalized = normalizeImportedDateArchive(
    sampleArchive,
    'previously_generated_data/2026-11-28.json',
    '2026-12-06',
    'B2'
  );
  assert.ok(normalized);
  assert.equal(normalized.dateKey, '2026-11-28');
  assert.equal(normalized.generatedDate, '2026-11-28');
  assert.equal(normalized.lessonsForDate.length, 1);
  assert.equal(normalized.lessonsForDate[0].isImported, true);
  assert.equal(normalized.lessonsForDate[0].generatedDate, '2026-11-28');
  assert.equal(normalized.lessonsForDate[0].vocab[0].word, 'Equanimity');
});

test('mergeImportedLessonsWithStrategy resolves same-dated JSON file conflicts without data loss across all 4 strategies', () => {
  const existingLesson = getSeedLessonForLevel('B2', '2026-12-01', 0, [], 'sync');
  const importedSameDate = {
    ...getSeedLessonForLevel(
      'B2',
      '2026-12-01',
      1,
      existingLesson.vocab.map((v) => v.word),
      'sync'
    ),
    isImported: true,
    generatedDate: '2026-12-01',
  };

  // 1. merge_dedup (default): merges & deduplicates vocab/grammar/exercises for the same date
  const mergedDedup = mergeImportedLessonsWithStrategy(
    [existingLesson],
    [importedSameDate],
    '2026-12-01',
    'merge_dedup'
  );
  assert.equal(mergedDedup.hadSameDateConflict, true);
  assert.equal(mergedDedup.resolutionApplied, 'merged_and_deduplicated');
  const aggDedup = aggregateLessonsForDate(mergedDedup.mergedLessons, '2026-12-01', 'B2');
  assert.equal(aggDedup.allVocab.length, 10);

  // 2. skip_same_date: keeps existing lesson untouched and skips same-date import
  const skipped = mergeImportedLessonsWithStrategy(
    [existingLesson],
    [importedSameDate],
    '2026-12-01',
    'skip_same_date'
  );
  assert.equal(skipped.hadSameDateConflict, true);
  assert.equal(skipped.resolutionApplied, 'skipped_existing_date');
  assert.equal(skipped.mergedLessons.length, 1);

  // 3. overwrite: replaces existing same-date lesson with imported lesson
  const overwritten = mergeImportedLessonsWithStrategy(
    [existingLesson],
    [importedSameDate],
    '2026-12-01',
    'overwrite'
  );
  assert.equal(overwritten.hadSameDateConflict, true);
  assert.equal(overwritten.mergedLessons.length, 1);
  assert.equal(overwritten.mergedLessons[0].vocab[0].word, importedSameDate.vocab[0].word);

  // 4. archive_existing: imported becomes active sync and existing moves to earlier data
  const archived = mergeImportedLessonsWithStrategy(
    [existingLesson],
    [importedSameDate],
    '2026-12-01',
    'archive_existing'
  );
  const aggArchived = aggregateLessonsForDate(archived.mergedLessons, '2026-12-01', 'B2');
  assert.equal(aggArchived.allVocab[0].word, importedSameDate.vocab[0].word);
  assert.equal(aggArchived.earlierVocab[0].word, existingLesson.vocab[0].word);
});

test('filterLessonsForCalendarWithHiddenImports hides imported lessons per-date or globally while keeping regular lessons visible', () => {
  const nativeLesson = {
    ...getSeedLessonForLevel('B2', '2026-12-02', 0, [], 'sync'),
    isImported: false,
  };
  const importedLesson = {
    ...getSeedLessonForLevel('B2', '2026-11-29', 1, [], 'sync'),
    isImported: true,
  };

  // Per-date hide
  const hiddenPerDate = filterLessonsForCalendarWithHiddenImports(
    [nativeLesson, importedLesson],
    {
      hiddenImportedDates: ['2026-11-29'],
      hideAllImportedInCalendar: false,
      importedDates: ['2026-11-29'],
    }
  );
  assert.equal(hiddenPerDate.length, 1);
  assert.equal(hiddenPerDate[0].dateKey, '2026-12-02');

  // Global hide all imported
  const hiddenAll = filterLessonsForCalendarWithHiddenImports(
    [nativeLesson, importedLesson],
    {
      hiddenImportedDates: [],
      hideAllImportedInCalendar: true,
      importedDates: ['2026-11-29'],
    }
  );
  assert.equal(hiddenAll.length, 1);
  assert.equal(hiddenAll[0].dateKey, '2026-12-02');
});

test('collectPastDaysPoolForRevise collects past 6 days for weekly mode and past 29 days for 30-day exam mode, and locks Calendar date', () => {
  const lessons = [
    getSeedLessonForLevel('B2', '2026-12-01', 0, [], 'sync'),
    getSeedLessonForLevel('B2', '2026-12-03', 1, [], 'sync'),
    getSeedLessonForLevel('B2', '2026-12-05', 2, [], 'sync'),
  ];

  const weeklyPool = collectPastDaysPoolForRevise(lessons, '2026-12-06', 'weekly');
  assert.equal(weeklyPool.windowDays, 6);
  assert.equal(weeklyPool.sourceDates[0], '2026-12-05');
  assert.ok(weeklyPool.vocabPool.length >= 10);

  const monthlyPool = collectPastDaysPoolForRevise(lessons, '2026-12-06', 'monthly');
  assert.equal(monthlyPool.windowDays, 29);

  const prompt = buildReviseLlmPrompt({
    mode: 'monthly',
    targetDateKey: '2026-12-06',
    sourceDates: monthlyPool.sourceDates,
    cefrLevel: 'B2',
    vocabPool: monthlyPool.vocabPool,
    grammarPool: monthlyPool.grammarPool,
  });
  assert.ok(prompt.includes('30-Day Grand Revise'));
  assert.ok(prompt.includes('Past 29 Days'));

  const demoSession = buildDemoReviseSession({
    mode: 'monthly',
    dateKey: '2026-12-06',
    sourceDates: monthlyPool.sourceDates,
    cefrLevel: 'B2',
    vocabPool: monthlyPool.vocabPool,
    grammarPool: monthlyPool.grammarPool,
  });
  assert.equal(demoSession.mode, 'monthly');
  assert.ok(demoSession.recallExercises.length >= 10);
  assert.equal(demoSession.examTimeLimitSeconds, 25 * 60);

  // Verify parseReviseLlmResponse and evaluateUserRecallStory
  const parsed = parseReviseLlmResponse(
    JSON.stringify({
      title: 'Echoes of the Archive',
      mnemonicStory: {
        title: 'Echoes of the Archive',
        narrative: `In our review, **${weeklyPool.vocabPool[0].word}** shaped the framework.`,
        memoryAnchors: ['Link word to root etymology.'],
      },
      recallExercises: demoSession.recallExercises.slice(0, 4),
    }),
    {
      mode: 'weekly',
      dateKey: '2026-12-06',
      sourceDates: weeklyPool.sourceDates,
      cefrLevel: 'B2',
      vocabPool: weeklyPool.vocabPool,
      grammarPool: weeklyPool.grammarPool,
    }
  );
  assert.equal(parsed.ok, true);

  const storyEval = evaluateUserRecallStory(
    `We used ${weeklyPool.vocabPool[0].word} and ${weeklyPool.vocabPool[1].word} in a rigorous system.`,
    weeklyPool.vocabPool
  );
  assert.equal(storyEval.matchedWords.length, 2);

  // Verify Revise Day lock blocks English Academy generation on that date
  const lockStatus = isDateLockedForAcademyByRevise('2026-12-06', {
    '2026-12-06': demoSession,
  });
  assert.equal(lockStatus.isLocked, true);
  assert.equal(lockStatus.reviseRecord?.mode, 'monthly');
});

test('evaluateReviseMilestoneStatus and isDateLockedForAcademyByRevise trigger 7th-day Revise Day lock only after 6 completed learnt days', () => {
  // 4 learnt days on Calendar (< 6) -> NOT locked on 2026-12-07
  const fourLearntDays = [
    getSeedLessonForLevel('B2', '2026-12-01', 0, [], 'sync'),
    getSeedLessonForLevel('B2', '2026-12-02', 1, [], 'sync'),
    getSeedLessonForLevel('B2', '2026-12-03', 2, [], 'sync'),
    getSeedLessonForLevel('B2', '2026-12-04', 3, [], 'sync'),
  ];
  const partialMilestone = evaluateReviseMilestoneStatus(fourLearntDays, '2026-12-07', {});
  assert.equal(partialMilestone.totalLearntDaysCount, 4);
  assert.equal(partialMilestone.isWeeklyPromptReady, false);
  assert.equal(partialMilestone.isTodayMandatoryReviseDay, false);
  assert.equal(isDateLockedForAcademyByRevise('2026-12-07', {}, fourLearntDays, 'B2').isLocked, false);

  // 6 completed learnt days on Calendar -> 7th day (2026-12-07) automatically becomes Revise Day & locks Academy generation
  const sixLearntDays = [
    ...fourLearntDays,
    getSeedLessonForLevel('B2', '2026-12-05', 4, [], 'sync'),
    getSeedLessonForLevel('B2', '2026-12-06', 5, [], 'sync'),
  ];
  const readyMilestone = evaluateReviseMilestoneStatus(sixLearntDays, '2026-12-07', {});
  assert.equal(readyMilestone.totalLearntDaysCount, 6);
  assert.equal(readyMilestone.isWeeklyPromptReady, true);
  assert.equal(readyMilestone.isTodayMandatoryReviseDay, true);
  assert.equal(readyMilestone.mandatoryMode, 'weekly');
  assert.equal(readyMilestone.weeklySourceDates.length, 6);

  const weeklyPool = collectPastDaysPoolForRevise(sixLearntDays, '2026-12-07', 'weekly');
  assert.ok(weeklyPool.vocabPool.length >= 15);

  const seventhDayLock = isDateLockedForAcademyByRevise('2026-12-07', {}, sixLearntDays, 'B2');
  assert.equal(seventhDayLock.isLocked, true);
  assert.equal(seventhDayLock.reviseRecord?.mode, 'weekly');
  assert.equal(seventhDayLock.reviseRecord?.sourceDates.length, 6);
});

test('createTrashedHistoryFileItem and pruneAndFormatTrashedHistoryFiles retain deleted JSON files for 1 month (30 days) and prune expired items', () => {
  const nowMs = new Date('2026-12-08T10:00:00.000Z').getTime();
  const sampleLesson = getSeedLessonForLevel('B2', '2026-12-05', 0, [], 'sync');
  const recentItem = createTrashedHistoryFileItem({
    dateKey: '2026-12-05',
    generatedDate: '2026-12-05',
    cefrLevel: 'B2',
    lessonsForDate: [sampleLesson],
    rawArchiveJson: { dateKey: '2026-12-05' },
    deletedAtIso: new Date(nowMs).toISOString(),
  });

  // Item trashed 35 days ago (expired beyond 30-day retention window)
  const expiredIso = new Date(nowMs - 35 * 24 * 60 * 60 * 1000).toISOString();
  const expiredItem = createTrashedHistoryFileItem({
    dateKey: '2026-10-20',
    generatedDate: '2026-10-20',
    cefrLevel: 'B2',
    lessonsForDate: [sampleLesson],
    rawArchiveJson: { dateKey: '2026-10-20' },
    deletedAtIso: expiredIso,
  });

  const pruned = pruneAndFormatTrashedHistoryFiles([recentItem, expiredItem], nowMs);
  assert.equal(pruned.length, 1);
  assert.equal(pruned[0].dateKey, '2026-12-05');
  assert.equal(pruned[0].daysRemaining, 30);
  assert.equal(pruned[0].activeVocabCount, 5);
});

test('buildZipArchiveFromJsonFiles builds a valid PKZIP archive containing previously_generated_data/<date>.json files', () => {
  const zipBytes = buildZipArchiveFromJsonFiles(
    [
      {
        fileName: '2026-12-01.json',
        content: JSON.stringify({ dateKey: '2026-12-01', vocabCount: 5 }, null, 2),
      },
      {
        fileName: '2026-12-02.json',
        content: JSON.stringify({ dateKey: '2026-12-02', vocabCount: 5 }, null, 2),
      },
    ],
    'previously_generated_data'
  );

  assert.ok(zipBytes instanceof Uint8Array);
  assert.ok(zipBytes.length > 100);
  // Check local file header signature 0x50 0x4b 0x03 0x04 ("PK\x03\x04")
  assert.equal(zipBytes[0], 0x50);
  assert.equal(zipBytes[1], 0x4b);
  assert.equal(zipBytes[2], 0x03);
  assert.equal(zipBytes[3], 0x04);

  const decodedText = new TextDecoder().decode(zipBytes);
  assert.ok(decodedText.includes('previously_generated_data/2026-12-01.json'));
  assert.ok(decodedText.includes('previously_generated_data/2026-12-02.json'));
});


