import React, { useState } from 'react';
import {
  Bookmark,
  Quote,
  Compass,
  CheckCircle2,
  BookOpen,
  RefreshCw,
  Plus,
  History,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import type { BookWisdomItem, SavedItem } from '../lib/atlasEngine';

interface BooksAndWisdomViewProps {
  dailyBook: BookWisdomItem;
  extraActiveBooks?: BookWisdomItem[];
  previousBooks?: BookWisdomItem[];
  isGenerating?: boolean;
  refreshCountdownLabel: string;
  onSyncBook: () => void;
  onMoreBook: () => void;
  onMarkBookRead: (bookId?: string, bookTitle?: string) => void;
  onSaveItem: (item: Omit<SavedItem, 'id' | 'savedAt'>) => void;
  onNavigateInterests: () => void;
  savedTitles: Set<string>;
}

export function BooksAndWisdomView({
  dailyBook,
  extraActiveBooks = [],
  previousBooks = [],
  isGenerating = false,
  onSyncBook,
  onMoreBook,
  onMarkBookRead,
  onSaveItem,
  onNavigateInterests,
  savedTitles,
}: BooksAndWisdomViewProps) {
  const [earlierBooksExpanded, setEarlierBooksExpanded] = useState<boolean>(false);

  const activeBooks = [dailyBook, ...extraActiveBooks];

  return (
    <div className="w-full space-y-5" data-testid="books-view">
      {/* Concise Header with Sync Button */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-zinc-200 dark:border-zinc-800">
        <div className="flex items-center gap-2.5">
          <BookOpen className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          <h1 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
            Books
          </h1>
          <span className="text-xs font-mono-tabular font-semibold text-emerald-700 dark:text-emerald-400">
            ({activeBooks.length} Active)
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onNavigateInterests}
            className="px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
          >
            Interests
          </button>
          <button
            type="button"
            data-testid="books-sync-btn"
            disabled={isGenerating}
            onClick={onSyncBook}
            title="Refresh & replace today's book (moves current book to Earlier Generated Data)"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
            <span>{isGenerating ? '...' : 'Sync'}</span>
          </button>
        </div>
      </div>

      {/* Collapsed Earlier Generated Books Option */}
      {previousBooks.length > 0 && (
        <div
          data-testid="books-previous-section"
          className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 px-4 py-2.5 text-xs space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono-tabular font-semibold text-emerald-700 dark:text-emerald-300">
              Active Book Synthesis ({activeBooks.length})
            </span>
            <button
              type="button"
              data-testid="books-toggle-earlier-btn"
              aria-expanded={earlierBooksExpanded}
              onClick={() => setEarlierBooksExpanded((prev) => !prev)}
              className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
            >
              <History className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Earlier Generated Data ({previousBooks.length} Books)</span>
              {earlierBooksExpanded ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          {earlierBooksExpanded && (
            <div
              data-testid="books-earlier-data-panel"
              className="space-y-3 pt-1"
            >
              {previousBooks.map((b) => (
                <div
                  key={b.id}
                  className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-3.5 flex items-start justify-between gap-3"
                >
                  <div className="space-y-1">
                    <p className="text-xs font-mono-tabular text-emerald-700 dark:text-emerald-400">
                      {b.dateKey} · {b.category}
                    </p>
                    <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                      {b.bookTitle} — {b.bookAuthor}
                    </h3>
                    <p className="text-xs italic text-zinc-600 dark:text-zinc-300">
                      &ldquo;{b.quote}&rdquo;
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onSaveItem({
                        type: 'BOOK',
                        title: b.bookTitle,
                        subtitle: `${b.bookAuthor} · ${b.category}`,
                        tag: 'Book Wisdom',
                        content: `"${b.quote}" — ${b.coreThesis}`,
                      })
                    }
                    className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-500 cursor-pointer shrink-0"
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Active Book Knowledge Cards */}
      <div className="space-y-5">
        {activeBooks.map((bookItem, idx) => {
          const isSaved = savedTitles.has(bookItem.bookTitle);
          return (
            <article
              key={`${bookItem.id}-${idx}`}
              className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-5 space-y-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 pb-4 border-b border-zinc-100 dark:border-zinc-800/80">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                    <span className="font-mono-tabular font-semibold text-emerald-700 dark:text-emerald-400">
                      {bookItem.dateKey}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{bookItem.category}</span>
                  </div>
                  <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
                    {bookItem.bookTitle}
                  </h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {bookItem.bookAuthor}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onMarkBookRead(bookItem.id, bookItem.bookTitle)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                      bookItem.isRead
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        : 'border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {bookItem.isRead ? 'Done' : '+20 pts'}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onSaveItem({
                        type: 'BOOK',
                        title: bookItem.bookTitle,
                        subtitle: `${bookItem.bookAuthor} · ${bookItem.category}`,
                        tag: 'Book Wisdom',
                        content: `"${bookItem.quote}" — ${bookItem.coreThesis} | Principle: ${bookItem.survivalAndMoneyPrinciple}`,
                      })
                    }
                    aria-label={`Bookmark ${bookItem.bookTitle}`}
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

              {/* Daily Quote Block */}
              <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200/80 dark:border-zinc-800 space-y-2">
                <div className="flex items-center gap-2 text-xs text-zinc-500">
                  <Quote className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Quote</span>
                </div>
                <blockquote className="font-serif-editorial italic text-base text-zinc-900 dark:text-zinc-100 leading-relaxed">
                  &ldquo;{bookItem.quote}&rdquo;
                </blockquote>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  — {bookItem.quoteAuthor}
                </p>
              </div>

              {/* Summary */}
              <div className="space-y-1">
                <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Summary
                </h3>
                <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                  {bookItem.coreThesis}
                </p>
              </div>

              {/* Models Grid */}
              <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800/80 grid md:grid-cols-2 gap-5">
                {bookItem.mentalModels.map((mm) => (
                  <div key={mm.title} className="space-y-1">
                    <h4 className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                      {mm.title}
                    </h4>
                    <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                      {mm.explanation}
                    </p>
                  </div>
                ))}
              </div>

              {/* Principle */}
              <div className="p-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5 space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                  <Compass className="w-3.5 h-3.5" />
                  <span>Principle</span>
                </div>
                <p className="text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
                  {bookItem.survivalAndMoneyPrinciple}
                </p>
              </div>
            </article>
          );
        })}
      </div>

      {/* Bottom of Books Section: "More" Button (Adds 1 more book synthesis to active set without replacing) */}
      <div
        data-testid="books-bottom-more-bar"
        className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
      >
        <div className="space-y-0.5">
          <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
            Want another book synthesis today? ({activeBooks.length} active books)
          </p>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Generate an additional book synthesis, mental models &amp; survival principle and add it to today&apos;s view.
          </p>
        </div>
        <button
          type="button"
          data-testid="books-more-btn"
          disabled={isGenerating}
          onClick={onMoreBook}
          className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500 transition cursor-pointer disabled:opacity-50 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{isGenerating ? 'Generating...' : 'More (+1 Book)'}</span>
        </button>
      </div>
    </div>
  );
}
