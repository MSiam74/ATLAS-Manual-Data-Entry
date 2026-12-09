import React, { useState, useMemo, useEffect } from 'react';
import {
  Plus,
  Check,
  GraduationCap,
  Newspaper,
  FlaskConical,
  BookOpen,
  Save,
  Copy,
  FileCode2,
} from 'lucide-react';
import {
  buildCustomLlmPrompt,
  type CefrLevel,
  type DomainInterests,
} from '../lib/atlasEngine';

interface InterestsViewProps {
  domainInterests: DomainInterests;
  cefrLevel?: CefrLevel;
  dateKey?: string;
  weekKey?: string;
  avoidWords?: string[];
  onSaveDomainInterests: (updated: DomainInterests) => void;
  onApplyInterestsAndSync: (updated: DomainInterests) => void;
}

const PRESET_OPTIONS: Record<keyof Omit<DomainInterests, 'customNote'>, string[]> = {
  academy: [
    'IELTS Academic Task 2 Synthesis',
    'AI Governance & Ethics',
    'Macroeconomic Policy',
    'Empirical Scientific Inquiry',
    'Geopolitical Diplomacy',
    'Cognitive Psychology & Epistemology',
    'Climate & Energy Infrastructure',
  ],
  news: [
    'Artificial Intelligence',
    'Mathematics',
    'Geopolitics',
    'Finance & Economics',
    'Cybersecurity & Systems',
    'Theoretical Physics',
    'Biotechnology & Longevity',
  ],
  research: [
    'AI Agent Sandbox Containment & Scheming',
    'Automated Theorem Proving & Combinatorics',
    'Test-Time Compute Scaling',
    'Neuro-Symbolic Mathematics',
    'Distributed Systems & Cryptography',
    'Quantitative Game Theory',
  ],
  books: [
    'Antifragility & Tail-Risk Survival',
    'Permissionless Leverage & Wealth Creation',
    'Cognitive Biases & Quantitative Decision Theory',
    'High-Agency Execution & Mental Models',
    'Stoic Resilience & Strategic Thinking',
    'History of Science & Epistemology',
  ],
};

export function InterestsView({
  domainInterests,
  cefrLevel = 'B2',
  dateKey = '2026-12-07',
  weekKey = '2026-W49',
  avoidWords = [],
  onSaveDomainInterests,
  onApplyInterestsAndSync,
}: InterestsViewProps) {
  const [draft, setDraft] = useState<DomainInterests>(domainInterests);
  const [copiedPrompt, setCopiedPrompt] = useState<boolean>(false);
  const [customInputs, setCustomInputs] = useState<Record<string, string>>({
    academy: '',
    news: '',
    research: '',
    books: '',
  });

  useEffect(() => {
    setDraft(domainInterests);
  }, [domainInterests]);

  const toggleTag = (domain: keyof Omit<DomainInterests, 'customNote'>, tag: string) => {
    const list = draft[domain] || [];
    const exists = list.includes(tag);
    const nextList = exists ? list.filter((t) => t !== tag) : [...list, tag];
    if (nextList.length === 0) return;
    const nextDraft = { ...draft, [domain]: nextList };
    setDraft(nextDraft);
    onSaveDomainInterests(nextDraft);
  };

  const handleAddCustomTag = (
    e: React.FormEvent,
    domain: keyof Omit<DomainInterests, 'customNote'>
  ) => {
    e.preventDefault();
    const val = (customInputs[domain] || '').trim();
    if (!val) return;
    const list = draft[domain] || [];
    if (!list.includes(val)) {
      const nextDraft = { ...draft, [domain]: [...list, val] };
      setDraft(nextDraft);
      onSaveDomainInterests(nextDraft);
    }
    setCustomInputs((prev) => ({ ...prev, [domain]: '' }));
  };

  const handleCustomNoteChange = (val: string) => {
    const nextDraft = { ...draft, customNote: val };
    setDraft(nextDraft);
    onSaveDomainInterests(nextDraft);
  };

  const liveUpdatedPrompt = useMemo(
    () =>
      buildCustomLlmPrompt({
        cefrLevel,
        dateKey,
        weekKey,
        domainInterests: draft,
        avoidWords,
      }),
    [cefrLevel, dateKey, weekKey, draft, avoidWords]
  );

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(liveUpdatedPrompt);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = liveUpdatedPrompt;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2500);
  };

  const sections: {
    key: keyof Omit<DomainInterests, 'customNote'>;
    title: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      key: 'academy',
      title: 'Academy',
      icon: GraduationCap,
    },
    {
      key: 'news',
      title: 'News',
      icon: Newspaper,
    },
    {
      key: 'research',
      title: 'Research',
      icon: FlaskConical,
    },
    {
      key: 'books',
      title: 'Books',
      icon: BookOpen,
    },
  ];

  return (
    <div className="w-full space-y-5" data-testid="interests-view">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
            Interests
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Any change here immediately updates your Custom LLM Prompt across Academy, News, Research, and Books.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            data-testid="interests-copy-prompt-btn"
            onClick={handleCopyPrompt}
            className="px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition flex items-center gap-1.5 cursor-pointer"
          >
            {copiedPrompt ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-500" />
                <span>Copied Updated Prompt!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Updated Prompt</span>
              </>
            )}
          </button>

          <button
            type="button"
            data-testid="interests-apply-btn"
            onClick={() => onApplyInterestsAndSync(draft)}
            className="px-3.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500 transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save &amp; Open Manual LLM</span>
          </button>
        </div>
      </div>

      {/* 4 Domain Interest Cards */}
      <div className="grid md:grid-cols-2 gap-4">
        {sections.map(({ key, title, icon: Icon }) => {
          const activeList = draft[key] || [];
          const allOptions = Array.from(new Set([...PRESET_OPTIONS[key], ...activeList]));

          return (
            <section
              key={key}
              className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-5 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Icon className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                      {title}
                    </h2>
                  </div>
                  <span className="text-xs font-mono-tabular font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                    {activeList.length} selected
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {allOptions.map((tag) => {
                    const isSelected = activeList.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleTag(key, tag)}
                        aria-pressed={isSelected}
                        className={`px-2.5 py-1 rounded-lg border text-xs font-medium flex items-center gap-1 transition cursor-pointer ${
                          isSelected
                            ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 font-semibold'
                            : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900'
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3 text-emerald-500 shrink-0" />}
                        <span>{tag}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <form
                onSubmit={(e) => handleAddCustomTag(e, key)}
                className="pt-3 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center gap-2"
              >
                <input
                  id={`add-interest-${key}`}
                  type="text"
                  aria-label={`Add ${title}`}
                  value={customInputs[key] || ''}
                  onChange={(e) =>
                    setCustomInputs((prev) => ({ ...prev, [key]: e.target.value }))
                  }
                  placeholder={`Add custom ${title.toLowerCase()} topic...`}
                  className="flex-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-3 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-emerald-500"
                />
                <button
                  type="submit"
                  data-testid={`add-interest-btn-${key}`}
                  className="px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 text-xs font-semibold hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add
                </button>
              </form>
            </section>
          );
        })}
      </div>

      {/* Custom Note */}
      <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
              Custom Prompt Focus Note
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Automatically embedded into your Custom LLM Prompt.
            </p>
          </div>
          <button
            type="button"
            data-testid="interests-note-apply-btn"
            onClick={() => onApplyInterestsAndSync(draft)}
            className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500 transition cursor-pointer"
          >
            Apply &amp; Open Studio
          </button>
        </div>
        <textarea
          rows={2}
          aria-label="Custom Note"
          data-testid="interests-custom-note-input"
          value={draft.customNote}
          onChange={(e) => handleCustomNoteChange(e.target.value)}
          className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 p-3 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-emerald-500"
        />
      </section>

      {/* Live Custom LLM Prompt Preview (Reflects Updated Interests Immediately) */}
      <section
        data-testid="interests-live-prompt-preview"
        className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-5 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FileCode2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
              Live Custom LLM Prompt (Auto-Updated With Your Interests)
            </h2>
          </div>

          <button
            type="button"
            onClick={handleCopyPrompt}
            className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500 transition flex items-center gap-1.5 cursor-pointer"
          >
            {copiedPrompt ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Copied Prompt!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Prompt</span>
              </>
            )}
          </button>
        </div>

        <textarea
          readOnly
          aria-label="Live Updated Custom LLM Prompt"
          data-testid="interests-live-prompt-textarea"
          value={liveUpdatedPrompt}
          rows={7}
          className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0C0E] p-3 text-xs font-mono-tabular text-zinc-700 dark:text-zinc-300 leading-relaxed focus:outline-none"
        />
      </section>
    </div>
  );
}
