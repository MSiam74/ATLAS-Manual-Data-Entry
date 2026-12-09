import React, { useState } from 'react';
import {
  Bookmark,
  BookOpenCheck,
  CheckCircle2,
  Newspaper,
  RefreshCw,
  Search,
  Plus,
  History,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import type {
  NewsArticle,
  OneLineBrief,
  SavedItem,
  VocabItem,
  GrammarRule,
} from '../lib/atlasEngine';

interface NewsViewProps {
  articles: NewsArticle[];
  earlierArticles?: NewsArticle[];
  oneLineBriefs: OneLineBrief[];
  interests: string[];
  currentVocab: VocabItem[];
  currentGrammar: GrammarRule[];
  showBengali: boolean;
  isSyncingNews?: boolean;
  refreshCountdownLabel: string;
  onSyncVocabToNews: () => void;
  onSearchUpdatedNews: (query: string) => void;
  onMoreNews: () => void;
  onMarkArticleRead: (articleId: string) => void;
  onNavigateInterests: () => void;
  onSaveItem: (item: Omit<SavedItem, 'id' | 'savedAt'>) => void;
  savedTitles: Set<string>;
}

function renderHighlightedProse(content: string) {
  const parts = content.split(/(\*\*.*?\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      const inner = part.slice(2, -2);
      return (
        <mark
          key={idx}
          className="bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 font-semibold px-1 rounded-xs"
        >
          {inner}
        </mark>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function NewsView({
  articles,
  earlierArticles = [],
  oneLineBriefs,
  currentVocab,
  showBengali,
  isSyncingNews = false,
  onSyncVocabToNews,
  onSearchUpdatedNews,
  onMoreNews,
  onMarkArticleRead,
  onNavigateInterests,
  onSaveItem,
  savedTitles,
}: NewsViewProps) {
  const [selectedTopicFilter, setSelectedTopicFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [earlierNewsExpanded, setEarlierNewsExpanded] = useState<boolean>(false);

  const filteredArticles =
    selectedTopicFilter === 'ALL'
      ? articles
      : articles.filter(
          (a) => a.topic.toLowerCase() === selectedTopicFilter.toLowerCase()
        );

  const handleSearchSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const domInput = e.currentTarget.querySelector(
      '[data-testid="news-search-input"]'
    ) as HTMLInputElement | null;
    const effectiveQuery = (domInput?.value ?? searchQuery).trim();
    setSelectedTopicFilter('ALL');
    onSearchUpdatedNews(effectiveQuery);
  };

  return (
    <div className="w-full space-y-5" data-testid="news-view">
      {/* Header with Sync Vocab & Topic Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-zinc-200 dark:border-zinc-800">
        <div className="flex items-center gap-2.5">
          <Newspaper className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          <h1 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
            News
          </h1>
          <span className="text-xs font-mono-tabular text-emerald-700 dark:text-emerald-400 font-semibold">
            ({currentVocab.length} Active Vocab Linked)
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedTopicFilter('ALL')}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
              selectedTopicFilter === 'ALL'
                ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400'
            }`}
          >
            All ({articles.length})
          </button>
          {Array.from(new Set(articles.map((a) => a.topic))).map((topic) => (
            <button
              key={topic}
              type="button"
              onClick={() => setSelectedTopicFilter(topic)}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                selectedTopicFilter === topic
                  ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                  : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400'
              }`}
            >
              {topic}
            </button>
          ))}
          <button
            type="button"
            onClick={onNavigateInterests}
            className="px-2.5 py-1 rounded-lg border border-zinc-300 dark:border-zinc-700 text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
          >
            Interests
          </button>
          <button
            type="button"
            data-testid="news-sync-vocab-btn"
            disabled={isSyncingNews}
            onClick={onSyncVocabToNews}
            title="Import current Academy vocabulary & apply to news"
            className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500 transition cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncingNews ? 'animate-spin' : ''}`} />
            <span>{isSyncingNews ? 'Syncing...' : 'Sync'}</span>
          </button>
        </div>
      </div>

      {/* Search Updated News Bar + Active Vocab Chips */}
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-4 space-y-3">
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              data-testid="news-search-input"
              aria-label="Search updated news topic"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search updated news topic (e.g. Quantum Chips, Global Trade, Robotics) & weave current vocab..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-emerald-500"
            />
          </div>
          <button
            type="submit"
            data-testid="news-search-btn"
            disabled={isSyncingNews}
            className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 text-xs font-semibold hover:opacity-90 transition cursor-pointer disabled:opacity-50 shrink-0"
          >
            <Search className="w-3.5 h-3.5" />
            <span>{isSyncingNews ? 'Searching...' : 'Search Updated News'}</span>
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="text-zinc-500 dark:text-zinc-400 font-semibold">
            Current Academy Vocab Applied:
          </span>
          {currentVocab.map((v, vIdx) => (
            <span
              key={`${v.word}-${vIdx}`}
              className="px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/25 text-emerald-800 dark:text-emerald-300 font-mono-tabular font-semibold"
            >
              {v.word} ({v.cefrTag})
            </span>
          ))}
        </div>
      </div>

      {/* Collapsed Earlier Generated News Option (when Sync or Search replaced earlier news) */}
      {earlierArticles.length > 0 && (
        <div
          data-testid="news-earlier-container"
          className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 px-4 py-2.5 text-xs space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono-tabular font-semibold text-emerald-700 dark:text-emerald-300">
              Active News Digest ({articles.length} Articles)
            </span>
            <button
              type="button"
              data-testid="news-toggle-earlier-btn"
              aria-expanded={earlierNewsExpanded}
              onClick={() => setEarlierNewsExpanded((prev) => !prev)}
              className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
            >
              <History className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Earlier Generated Data ({earlierArticles.length} Articles)</span>
              {earlierNewsExpanded ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          {earlierNewsExpanded && (
            <div
              data-testid="news-earlier-data-panel"
              className="space-y-3 pt-1"
            >
              {earlierArticles.map((art, artIdx) => (
                <div
                  key={`${art.id}-earlier-${artIdx}`}
                  className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-4 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs text-zinc-500">
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                      {art.topic} · {art.source}
                    </span>
                    <span className="font-mono-tabular">{art.publishedAt}</span>
                  </div>
                  <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                    {art.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-zinc-700 dark:text-zinc-300 font-serif-editorial">
                    {renderHighlightedProse(art.content)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Main Articles List with Bottom Vocabulary & Grammar Review */}
      <div className="space-y-5">
        {filteredArticles.map((article, artIdx) => {
          const isSaved = savedTitles.has(article.title);
          return (
            <article
              key={`${article.id}-${artIdx}`}
              className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-5 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                      {article.topic}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{article.source}</span>
                    <span aria-hidden="true">·</span>
                    <span>{article.readTime}</span>
                  </div>
                  <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
                    {article.title}
                  </h2>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onMarkArticleRead(article.id)}
                    className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                      article.isRead
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        : 'border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {article.isRead ? 'Done' : '+15 pts'}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onSaveItem({
                        type: 'ARTICLE',
                        title: article.title,
                        subtitle: `${article.topic} · ${article.source}`,
                        tag: 'Rewritten News',
                        content: article.content,
                      })
                    }
                    aria-label={`Bookmark article ${article.title}`}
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

              {/* Rewritten Article Body */}
              <p className="text-sm leading-relaxed text-zinc-800 dark:text-zinc-200 font-serif-editorial">
                {renderHighlightedProse(article.content)}
              </p>

              {/* Bottom of Article: Vocab & Grammar Review */}
              <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-zinc-900 dark:text-zinc-100">
                  <BookOpenCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Review</span>
                </div>

                <div className="grid md:grid-cols-2 gap-4 text-xs">
                  <div className="space-y-1.5">
                    <p className="font-semibold text-zinc-500 dark:text-zinc-400">
                      Vocab ({article.vocabUsed.length})
                    </p>
                    <ul className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                      {article.vocabUsed.map((vu) => (
                        <li key={vu.word} className="py-2 space-y-0.5">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-zinc-900 dark:text-zinc-100">
                              {vu.word}
                            </span>
                            <span className="font-mono-tabular text-emerald-700 dark:text-emerald-400 font-semibold">
                              {vu.cefrTag}
                            </span>
                          </div>
                          {showBengali && (
                            <p className="text-amber-700 dark:text-amber-400">
                              {vu.bengaliMeaning}
                            </p>
                          )}
                          <p className="text-zinc-500 dark:text-zinc-400">
                            {vu.contextNote}
                          </p>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-1.5">
                    <p className="font-semibold text-zinc-500 dark:text-zinc-400">
                      Grammar ({article.grammarUsed.length})
                    </p>
                    <ul className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                      {article.grammarUsed.map((gu, i) => (
                        <li key={i} className="py-2 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-zinc-900 dark:text-zinc-100">
                              {gu.ruleTitle}
                            </span>
                            <span className="font-mono-tabular text-emerald-700 dark:text-emerald-400 font-semibold shrink-0">
                              {gu.levelTag}
                            </span>
                          </div>
                          <p className="italic text-zinc-600 dark:text-zinc-300">
                            &ldquo;{gu.sentenceUsed}&rdquo;
                          </p>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Outside-Topic & Bangladesh One-Line Briefs */}
      <section
        aria-label="One-Line Briefs"
        className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-5 space-y-3"
      >
        <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
          Briefs
        </h2>

        <ul className="divide-y divide-zinc-100 dark:divide-zinc-800/80 text-xs">
          {oneLineBriefs.map((brief) => (
            <li
              key={brief.id}
              className="py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
            >
              <div className="flex items-baseline gap-2.5">
                <span className="font-mono-tabular font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                  {brief.regionOrCategory}
                </span>
                <span className="text-zinc-800 dark:text-zinc-200">{brief.headline}</span>
              </div>
              <span className="font-mono-tabular text-zinc-400 shrink-0">
                {brief.timestamp}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* Bottom of News Section: "More" Button (Adds more vocabulary-integrated news articles without replacing) */}
      <div
        data-testid="news-bottom-more-bar"
        className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
      >
        <div className="space-y-0.5">
          <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
            Want more vocabulary-integrated news articles? ({articles.length} active articles)
          </p>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Generate additional news articles applying your active Academy vocabulary and add them to today&apos;s feed.
          </p>
        </div>
        <button
          type="button"
          data-testid="news-more-btn"
          disabled={isSyncingNews}
          onClick={onMoreNews}
          className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500 transition cursor-pointer disabled:opacity-50 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{isSyncingNews ? 'Generating...' : 'More (+News)'}</span>
        </button>
      </div>
    </div>
  );
}
