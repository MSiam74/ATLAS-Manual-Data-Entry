import React, { useState } from 'react';
import {
  FileText,
  ExternalLink,
  CheckCircle2,
  Bookmark,
  RefreshCw,
  Bell,
  Plus,
  History,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  type ResearchPaperItem,
  type UserProfile,
  type SavedItem,
} from '../lib/atlasEngine';

interface ResearchViewProps {
  currentWeekPapers: ResearchPaperItem[];
  previousResearchPapers: ResearchPaperItem[];
  profile: UserProfile;
  showBengali: boolean;
  isFetchingArxiv: boolean;
  onRotateWeeklyResearch: (queryTopic?: string, mode?: 'sync' | 'more') => void;
  onToggleRead: (paperId: string) => void;
  onUpdateProfile: (updates: Partial<UserProfile>) => void;
  onSaveItem: (item: Omit<SavedItem, 'id' | 'savedAt'>) => void;
  onNavigateInterests: () => void;
  savedTitles: Set<string>;
}

export function ResearchView({
  currentWeekPapers,
  previousResearchPapers,
  profile,
  showBengali,
  isFetchingArxiv,
  onRotateWeeklyResearch,
  onToggleRead,
  onUpdateProfile,
  onSaveItem,
  onNavigateInterests,
  savedTitles,
}: ResearchViewProps) {
  const [earlierResearchExpanded, setEarlierResearchExpanded] = useState<boolean>(false);
  const [reminderPickerOpen, setReminderPickerOpen] = useState<boolean>(false);

  const researchReminder = (profile.reminders || []).find((r) => r.id === 'research');
  const reminderTime = researchReminder?.time || '08:00';
  const reminderEnabled = Boolean(researchReminder?.enabled);

  const [draftTime, setDraftTime] = useState<string>(reminderTime);

  const handleSaveResearchReminder = () => {
    const existing = profile.reminders || [];
    const updated = existing.map((r) =>
      r.id === 'research' ? { ...r, time: draftTime, enabled: true } : r
    );
    onUpdateProfile({ reminders: updated });
    setReminderPickerOpen(false);
  };

  return (
    <div className="w-full space-y-6" data-testid="research-view">
      {/* Top Full-Width "Set Reminder" Button Bar */}
      <div className="space-y-2">
        <button
          type="button"
          data-testid="research-set-reminder-btn"
          onClick={() => setReminderPickerOpen((prev) => !prev)}
          className="w-full py-3 px-5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] hover:border-zinc-400 dark:hover:border-zinc-600 transition flex items-center justify-between text-xs font-semibold text-zinc-900 dark:text-zinc-100 cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-emerald-500" />
            <span>
              {reminderEnabled
                ? `Set Reminder · Active at ${reminderTime}`
                : 'Set Reminder'}
            </span>
          </span>
          <span className="font-mono-tabular text-emerald-700 dark:text-emerald-400">
            {reminderPickerOpen ? 'Close' : reminderTime}
          </span>
        </button>

        {reminderPickerOpen && (
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-3.5 flex items-center justify-between gap-3 text-xs">
            <span className="font-semibold text-zinc-700 dark:text-zinc-300">
              Time
            </span>
            <div className="flex items-center gap-2">
              <input
                type="time"
                aria-label="Research reminder time"
                value={draftTime}
                onChange={(e) => setDraftTime(e.target.value)}
                className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-1.5 font-mono-tabular font-semibold"
              />
              <button
                type="button"
                onClick={handleSaveResearchReminder}
                className="px-3.5 py-1.5 rounded-lg bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 font-semibold cursor-pointer"
              >
                Save
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Full-Width Page Title & Action Row */}
      <div className="space-y-3 pb-3 border-b border-zinc-200 dark:border-zinc-800">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
              Research
            </h1>
            <span className="text-xs font-mono-tabular font-semibold text-emerald-700 dark:text-emerald-400">
              ({currentWeekPapers.length} Active Papers)
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onNavigateInterests}
              className="px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
            >
              Interests
            </button>
            <button
              type="button"
              data-testid="research-sync-btn"
              disabled={isFetchingArxiv}
              onClick={() => onRotateWeeklyResearch(undefined, 'sync')}
              title="Refresh & replace active research papers (archives old papers to Earlier Generated Data)"
              className="px-3 py-1.5 rounded-lg bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 text-xs font-semibold hover:opacity-90 transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isFetchingArxiv ? 'animate-spin' : ''}`} />
              {isFetchingArxiv ? '...' : 'Sync'}
            </button>
          </div>
        </div>
      </div>

      {/* Collapsed Earlier Generated Research Papers Option */}
      {previousResearchPapers.length > 0 && (
        <div
          data-testid="research-earlier-container"
          className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 px-4 py-2.5 text-xs space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono-tabular font-semibold text-emerald-700 dark:text-emerald-300">
              Active Research Set ({currentWeekPapers.length} Papers)
            </span>
            <button
              type="button"
              data-testid="research-toggle-earlier-btn"
              aria-expanded={earlierResearchExpanded}
              onClick={() => setEarlierResearchExpanded((prev) => !prev)}
              className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
            >
              <History className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Earlier Generated Data ({previousResearchPapers.length} Papers)</span>
              {earlierResearchExpanded ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          {earlierResearchExpanded && (
            <div
              data-testid="research-earlier-data-panel"
              className="space-y-3 pt-1"
            >
              {previousResearchPapers.map((p) => (
                <div
                  key={p.id}
                  className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-4 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs text-zinc-500">
                    <span className="font-mono-tabular font-semibold text-emerald-700 dark:text-emerald-400">
                      ARCHIVE ({p.weekKey}) · {p.topic}
                    </span>
                    <a
                      href={p.pdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-emerald-600 dark:text-emerald-400 underline font-semibold"
                    >
                      PDF
                    </a>
                  </div>
                  <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                    {p.title}
                  </h3>
                  <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
                    {p.executiveSummary}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Active Papers List — Full-Width Titles */}
      <div className="space-y-6">
        {currentWeekPapers.map((paper, idx) => {
          const isSaved = savedTitles.has(paper.title);
          return (
            <article
              key={paper.id}
              className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-6 space-y-5"
            >
              {/* Full-Width Paper Title & Metadata Block */}
              <div className="w-full space-y-3 pb-4 border-b border-zinc-100 dark:border-zinc-800/80">
                <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                  <span className="font-mono-tabular font-semibold text-emerald-700 dark:text-emerald-400">
                    PAPER #{idx + 1} OF {currentWeekPapers.length} ({paper.weekKey})
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{paper.topic}</span>
                </div>

                {/* 100% Full-Width Paper Title */}
                <h2 className="w-full text-xl md:text-2xl font-bold text-zinc-900 dark:text-zinc-100 leading-snug">
                  {paper.title}
                </h2>

                <p className="w-full text-xs text-zinc-500 dark:text-zinc-400">
                  Authors: {paper.authors}
                </p>

                {/* Action Buttons Below Full-Width Title */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <a
                    href={paper.pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500 transition flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    PDF
                    <ExternalLink className="w-3 h-3" />
                  </a>

                  <a
                    href={paper.abstractUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition flex items-center gap-1.5 whitespace-nowrap"
                  >
                    arXiv
                    <ExternalLink className="w-3 h-3" />
                  </a>

                  <button
                    type="button"
                    onClick={() => onToggleRead(paper.id)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                      paper.isRead
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {paper.isRead ? 'Done' : '+40 pts'}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onSaveItem({
                        type: 'PAPER',
                        title: paper.title,
                        subtitle: `${paper.topic} · ${paper.weekKey}`,
                        tag: 'Research PDF',
                        content: `${paper.pdfUrl} — ${paper.executiveSummary}`,
                      })
                    }
                    aria-label={`Bookmark paper ${paper.title}`}
                    className={`p-1.5 rounded-lg border transition cursor-pointer ${
                      isSaved
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600'
                        : 'border-zinc-200 dark:border-zinc-800 text-zinc-500'
                    }`}
                  >
                    <Bookmark className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Summary */}
              <div className="space-y-1.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Summary
                </h3>
                <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                  {paper.executiveSummary}
                </p>
              </div>

              {/* Key Findings & Vocab */}
              <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800/80 grid md:grid-cols-12 gap-6">
                <div className="md:col-span-7 space-y-2">
                  <h4 className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                    Findings
                  </h4>
                  <ul className="space-y-1.5 text-xs text-zinc-700 dark:text-zinc-300 list-disc list-inside leading-relaxed">
                    {paper.keyFindings.map((kf, i) => (
                      <li key={i}>{kf}</li>
                    ))}
                  </ul>
                </div>

                <div className="md:col-span-5 space-y-2">
                  <h4 className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                    Vocab
                  </h4>
                  <ul className="divide-y divide-zinc-100 dark:divide-zinc-800/80 text-xs">
                    {paper.academicVocab.map((av) => (
                      <li key={av.word} className="py-1.5">
                        <span className="font-bold text-zinc-900 dark:text-zinc-100">
                          {av.word}:
                        </span>{' '}
                        {showBengali && (
                          <span className="text-amber-700 dark:text-amber-400 mr-1">
                            ({av.bengali})
                          </span>
                        )}
                        <span className="text-zinc-600 dark:text-zinc-400">{av.meaning}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Bottom of Research Section: "More" Button (Adds 2 more research papers without replacing) */}
      <div
        data-testid="research-bottom-more-bar"
        className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
      >
        <div className="space-y-0.5">
          <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
            Want to add more research papers to this week? ({currentWeekPapers.length} active papers)
          </p>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Generate 2 more frontier research papers and add them to your active weekly quota without replacing.
          </p>
        </div>
        <button
          type="button"
          data-testid="research-more-btn"
          disabled={isFetchingArxiv}
          onClick={() => onRotateWeeklyResearch(undefined, 'more')}
          className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500 transition cursor-pointer disabled:opacity-50 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{isFetchingArxiv ? 'Generating...' : 'More (+2 Papers)'}</span>
        </button>
      </div>
    </div>
  );
}
