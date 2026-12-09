import React, { useState, useMemo, useRef } from 'react';
import {
  X,
  Copy,
  Check,
  FileCode2,
  Layers,
  Plus,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  ClipboardPaste,
  ChevronDown,
  ChevronUp,
  Trash2,
  Sparkles,
} from 'lucide-react';
import {
  buildCustomLlmPrompt,
  parseManualLlmResponse,
  type CefrLevel,
  type DomainInterests,
  type ParsedManualLlmPayload,
} from '../lib/atlasEngine';
import { generateDynamicSeedEcosystem } from '../lib/seedData';

interface ManualLlmStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  cefrLevel: CefrLevel;
  dateKey: string;
  weekKey: string;
  domainInterests: DomainInterests;
  avoidWords: string[];
  initialMode?: 'sync' | 'more';
  onSpreadManualPayload: (
    payload: ParsedManualLlmPayload,
    batchMode: 'sync' | 'more',
    targetLevel: CefrLevel
  ) => void;
}

export function ManualLlmStudioModal({
  isOpen,
  onClose,
  cefrLevel,
  dateKey,
  weekKey,
  domainInterests,
  avoidWords,
  initialMode = 'sync',
  onSpreadManualPayload,
}: ManualLlmStudioModalProps) {
  const [showPromptBox, setShowPromptBox] = useState<boolean>(false);
  const [selectedLevel, setSelectedLevel] = useState<CefrLevel>(cefrLevel);
  const [customTopicFocus, setCustomTopicFocus] = useState<string>('');
  const [batchMode, setBatchMode] = useState<'sync' | 'more'>(initialMode);
  const [rawResponseText, setRawResponseText] = useState<string>('');
  const [copiedPrompt, setCopiedPrompt] = useState<boolean>(false);
  const responseTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  React.useEffect(() => {
    setSelectedLevel(cefrLevel);
  }, [cefrLevel]);

  React.useEffect(() => {
    setBatchMode(initialMode);
  }, [initialMode, isOpen]);

  const customPromptText = useMemo(
    () =>
      buildCustomLlmPrompt({
        cefrLevel: selectedLevel,
        dateKey,
        weekKey,
        domainInterests,
        avoidWords,
        customTopicFocus,
        batchMode,
      }),
    [selectedLevel, dateKey, weekKey, domainInterests, avoidWords, customTopicFocus, batchMode]
  );

  const liveParseResult = useMemo(() => {
    if (!rawResponseText.trim()) return null;
    return parseManualLlmResponse(rawResponseText, {
      cefrLevel: selectedLevel,
      dateKey,
      weekKey,
      batchMode,
    });
  }, [rawResponseText, selectedLevel, dateKey, weekKey, batchMode]);

  if (!isOpen) return null;

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(customPromptText);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = customPromptText;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2500);
  };

  const handlePasteFromClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text && text.trim()) {
        setRawResponseText(text);
      }
    } catch {
      responseTextareaRef.current?.focus();
    }
  };

  const handleLoadSampleResponse = () => {
    const sampleBundle = generateDynamicSeedEcosystem(
      selectedLevel,
      dateKey,
      weekKey,
      (Date.now() % 8) + 1,
      avoidWords,
      domainInterests,
      batchMode
    );
    const sampleJson = {
      lesson: {
        title: `Manual LLM Synthesis: ${sampleBundle.lesson.title}`,
        vocab: sampleBundle.lesson.vocab,
        grammar: sampleBundle.lesson.grammar,
        phrases: sampleBundle.lesson.phrases,
        exercises: sampleBundle.lesson.exercises,
      },
      newsArticles: sampleBundle.newsArticles,
      oneLineBriefs: sampleBundle.oneLineBriefs,
      dailyBook: sampleBundle.dailyBook,
      dailyFacts: sampleBundle.dailyFacts,
      researchPapers: sampleBundle.researchPapers.slice(0, 2),
    };
    setRawResponseText(JSON.stringify(sampleJson, null, 2));
  };

  const handleApplySpread = () => {
    if (!liveParseResult || !liveParseResult.ok) return;
    onSpreadManualPayload(liveParseResult.data, batchMode, selectedLevel);
    setRawResponseText('');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Manual LLM Prompt and Response Studio"
      data-testid="manual-llm-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs"
    >
      <div className="w-full max-w-4xl max-h-[92vh] rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] text-zinc-900 dark:text-zinc-100 flex flex-col overflow-hidden shadow-xl">
        {/* Header */}
        <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <FileCode2 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight">
                Manual LLM Prompt & Auto-Spread Studio (100% Manual Mode)
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                1. Copy your custom prompt into ChatGPT, Claude, Gemini, or DeepSeek · 2. Paste its single response below to spread across all ATLAS tabs &amp; save to <code className="font-mono-tabular">/previously_generated_data/{dateKey}.json</code>.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Manual LLM Studio"
            className="p-2 rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Top Control Bar: Level Selector + Spread Mode + Quick Actions */}
        <div className="px-5 py-3 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-[#0E1014] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-zinc-600 dark:text-zinc-400">
              Target Level:
            </span>
            <div className="flex items-center gap-1">
              {(['B1', 'B2', 'C1', 'C2'] as CefrLevel[]).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setSelectedLevel(lvl)}
                  className={`px-2.5 py-1 rounded-md text-xs font-mono-tabular font-semibold transition cursor-pointer ${
                    selectedLevel === lvl
                      ? 'bg-emerald-600 text-white'
                      : 'bg-zinc-200/70 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>

            <span className="text-zinc-300 dark:text-zinc-700">|</span>

            {/* Spread Mode Selection: Re-enter to Refresh (Sync) vs Add +5 More (+More) */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                data-testid="manual-llm-mode-sync"
                onClick={() => setBatchMode('sync')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                  batchMode === 'sync'
                    ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-950'
                    : 'bg-zinc-200/70 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400'
                }`}
              >
                <RefreshCw className="w-3 h-3" />
                <span>Re-enter to Refresh (Replace Active)</span>
              </button>

              <button
                type="button"
                data-testid="manual-llm-mode-more"
                onClick={() => setBatchMode('more')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                  batchMode === 'more'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-zinc-200/70 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400'
                }`}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+5 More (Add to Active &amp; Calendar)</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="manual-llm-tab-prompt"
              onClick={() => setShowPromptBox((prev) => !prev)}
              className="px-2.5 py-1 rounded-lg border border-zinc-300 dark:border-zinc-700 text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition flex items-center gap-1 cursor-pointer"
            >
              <span>{showPromptBox ? 'Hide Prompt Text' : 'View Prompt Text'}</span>
              {showPromptBox ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>

            <button
              type="button"
              data-testid="manual-llm-load-sample-btn"
              onClick={handleLoadSampleResponse}
              className="px-2.5 py-1 rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-xs font-semibold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-500/20 transition flex items-center gap-1 cursor-pointer"
            >
              <Sparkles className="w-3 h-3" />
              <span>Load Sample Response</span>
            </button>
          </div>
        </div>

        {/* Body Content — Both Step 1 (Copy Prompt) and Step 2 (Editable Paste Response Box) are immediately accessible */}
        <div className="p-5 overflow-y-auto flex-1 space-y-4">
          {/* STEP 1: Custom Prompt Card */}
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 block">
                  Step 1 · Get Your Custom Prompt ({selectedLevel} · {dateKey})
                </span>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">
                  Includes your custom Interests ({domainInterests.news.slice(0, 2).join(', ')}) and avoids your {avoidWords.length} recent vocabulary words.
                </p>
              </div>

              <button
                type="button"
                data-testid="manual-llm-copy-prompt-btn"
                onClick={handleCopyPrompt}
                className="py-2 px-4 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500 transition flex items-center gap-2 cursor-pointer shadow-xs shrink-0"
              >
                {copiedPrompt ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Copied Custom Prompt to Clipboard!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Custom Prompt for LLM</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <label
                htmlFor="manual-llm-custom-focus"
                className="text-xs font-medium text-zinc-600 dark:text-zinc-400 shrink-0"
              >
                Optional topic focus:
              </label>
              <input
                id="manual-llm-custom-focus"
                type="text"
                value={customTopicFocus}
                onChange={(e) => setCustomTopicFocus(e.target.value)}
                placeholder="e.g., Semiconductor supply chains, Stoic resilience, Band 8.5 inversion clauses..."
                className="flex-1 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-emerald-500"
              />
            </div>

            {showPromptBox && (
              <div className="pt-1 space-y-1">
                <div className="flex items-center justify-between text-[11px] text-zinc-500">
                  <span>Prompt Preview (if you paste your LLM response here by mistake, ATLAS automatically routes it to Step 2 below):</span>
                </div>
                <textarea
                  readOnly
                  aria-label="Generated Custom LLM Prompt"
                  data-testid="manual-llm-prompt-textarea"
                  value={customPromptText}
                  onPaste={(e) => {
                    const pasted = e.clipboardData?.getData('text');
                    if (pasted && pasted.trim()) {
                      e.preventDefault();
                      setRawResponseText(pasted);
                      responseTextareaRef.current?.focus();
                    }
                  }}
                  rows={7}
                  className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0C0E] p-3 text-xs font-mono-tabular text-zinc-700 dark:text-zinc-300 leading-relaxed focus:outline-none"
                />
              </div>
            )}
          </div>

          {/* STEP 2: Immediately Editable Paste LLM Response Area */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <label
                  htmlFor="manual-llm-response-input"
                  data-testid="manual-llm-tab-response"
                  className="text-xs font-bold uppercase tracking-wider text-zinc-900 dark:text-zinc-100 block"
                >
                  Step 2 · Paste Your LLM Response Below (JSON, Markdown Code Block, or Plain Text)
                </label>
                <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  {batchMode === 'sync'
                    ? 'Sync Mode: Replaces active data across all sections and archives old items into "Earlier Generated Data".'
                    : 'More Mode: Adds new items (+Vocab, +Grammar, +News, +Book, +Facts) onto your active sections.'}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  data-testid="manual-llm-paste-clipboard-btn"
                  onClick={handlePasteFromClipboard}
                  className="px-2.5 py-1 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-1 cursor-pointer"
                >
                  <ClipboardPaste className="w-3 h-3" />
                  <span>Paste Clipboard</span>
                </button>
                {rawResponseText.trim().length > 0 && (
                  <button
                    type="button"
                    data-testid="manual-llm-clear-btn"
                    onClick={() => setRawResponseText('')}
                    className="px-2.5 py-1 rounded-lg border border-zinc-300 dark:border-zinc-700 text-xs font-semibold text-zinc-500 hover:text-red-600 dark:hover:text-red-400 flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Clear</span>
                  </button>
                )}
              </div>
            </div>

            <textarea
              ref={responseTextareaRef}
              id="manual-llm-response-input"
              data-testid="manual-llm-response-textarea"
              value={rawResponseText}
              onChange={(e) => setRawResponseText(e.target.value)}
              placeholder='Paste the full response from your LLM here... (Supports raw JSON, ```json ... ``` blocks, smart quotes, trailing commas, partial sections, or structured Markdown)'
              rows={10}
              className="w-full rounded-xl border-2 border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#0B0C0E] p-3.5 text-xs font-mono-tabular text-zinc-900 dark:text-zinc-100 leading-relaxed focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Live Detection Status & Extracted Content Preview */}
          {liveParseResult && (
            <div
              data-testid="manual-llm-parse-status"
              className={`p-4 rounded-xl border text-xs ${
                liveParseResult.ok
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-950 dark:text-emerald-200'
                  : 'border-red-500/40 bg-red-500/10 text-red-900 dark:text-red-200'
              }`}
            >
              {liveParseResult.ok ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 font-bold">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span>
                        Parsed & Ready to Spread Across {liveParseResult.data.summaryCounts.totalSectionsDetected} ATLAS Sections!
                      </span>
                    </div>
                    <span className="font-mono-tabular text-[11px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-800 dark:text-emerald-300">
                      {selectedLevel} · {batchMode === 'sync' ? 'Sync (Replace)' : 'More (+Add)'}
                    </span>
                  </div>

                  <p className="font-mono-tabular text-[11px] pl-6">
                    {liveParseResult.data.summaryCounts.vocab} Vocab ·{' '}
                    {liveParseResult.data.summaryCounts.grammar} Grammar ·{' '}
                    {liveParseResult.data.summaryCounts.phrases} Phrases ·{' '}
                    {liveParseResult.data.summaryCounts.exercises} Exercises ·{' '}
                    {liveParseResult.data.summaryCounts.news} News Articles ·{' '}
                    {liveParseResult.data.summaryCounts.briefs} One-Line Briefs ·{' '}
                    {liveParseResult.data.summaryCounts.hasBook ? '1 Daily Book' : '0 Books'} ·{' '}
                    {liveParseResult.data.summaryCounts.facts} Daily Facts ·{' '}
                    {liveParseResult.data.summaryCounts.research} Research Papers
                  </p>

                  {/* Live Preview of Detected Items */}
                  <div className="pl-6 pt-1 grid sm:grid-cols-2 gap-2 text-[11px] opacity-90">
                    {liveParseResult.data.lesson && liveParseResult.data.lesson.vocab.length > 0 && (
                      <div className="truncate">
                        <strong>Vocab:</strong>{' '}
                        {liveParseResult.data.lesson.vocab.map((v) => v.word).join(', ')}
                      </div>
                    )}
                    {liveParseResult.data.dailyBook && (
                      <div className="truncate">
                        <strong>Book:</strong> {liveParseResult.data.dailyBook.bookTitle} ({liveParseResult.data.dailyBook.bookAuthor})
                      </div>
                    )}
                    {liveParseResult.data.newsArticles.length > 0 && (
                      <div className="truncate">
                        <strong>News:</strong> {liveParseResult.data.newsArticles[0].title}
                      </div>
                    )}
                    {liveParseResult.data.researchPapers.length > 0 && (
                      <div className="truncate">
                        <strong>Research:</strong> {liveParseResult.data.researchPapers[0].title}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2 font-medium">
                  <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                  <span>{liveParseResult.error}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Actions — "Spread Across ATLAS" is ALWAYS visible */}
        <div className="px-5 py-3.5 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-[#0E1014] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
          >
            Cancel
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleCopyPrompt}
              className="px-3.5 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition flex items-center gap-1.5 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>{copiedPrompt ? 'Copied Prompt!' : 'Copy Prompt'}</span>
            </button>

            <button
              type="button"
              data-testid="manual-llm-spread-btn"
              disabled={!liveParseResult || !liveParseResult.ok}
              onClick={handleApplySpread}
              className="px-5 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500 transition flex items-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shadow-xs"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Spread Across ATLAS</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
