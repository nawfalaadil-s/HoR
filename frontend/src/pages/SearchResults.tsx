/**
 * Search Results Page
 * @route /search
 * Searches across creations, members, and sanctuary content with URL query sync.
 */

import { useState, useEffect } from "react";
import { useSearch } from "@/hooks";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import { AnonymousAvatar } from "@/components/AnonymousAvatar";
import type { SearchResult } from "@/types";

export default function SearchResults() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get("q") || "";
  const [query, setQuery] = useState(initialQuery);
  const { data, isLoading, isError, refetch } = useSearch(query);
  const navigate = useNavigate();

  useEffect(() => {
    const paramQ = searchParams.get("q") || "";
    if (paramQ !== query) {
      setQuery(paramQ);
    }
  }, [searchParams]);

  const handleQueryChange = (value: string) => {
    setQuery(value);
    if (value.trim()) {
      setSearchParams({ q: value }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };

  const handleClick = (r: SearchResult) => {
    if (r.result_type === "profile") navigate(`/profile/${r.id}`);
    else navigate(`/post/${r.id}`);
  };

  const trimmed = query.trim();

  return (
    <div className="max-w-3xl mx-auto py-5 md:py-7 space-y-5">
      <header className="border-b border-border/60 pb-4 space-y-1">
        <p className="text-xs font-medium text-secondary">Directory</p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-foreground">Search</h1>
        <p className="text-sm text-muted-foreground">Find people, creations, and discussions across House of Ravana.</p>
      </header>
      <div className="relative">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          value={query}
          onChange={(e) => handleQueryChange(e.target.value)}
          placeholder="Search posts and people…"
          autoFocus
          aria-label="Search query"
          className="input-field pl-10"
        />
      </div>
      {isLoading && <div className="text-muted-foreground text-sm text-center py-8">Searching…</div>}
      {isError && (
        <div className="text-center py-8 space-y-2">
          <p className="text-sm text-cosmic-terracotta">Search failed. Please try again.</p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="text-xs text-cosmic-gold hover:underline"
          >
            Retry
          </button>
        </div>
      )}
      {!isLoading && !isError && trimmed.length === 1 && (
        <div className="text-center py-8 text-muted-foreground text-sm">
          Type at least 2 characters to search.
        </div>
      )}
      {!isLoading && !isError && trimmed.length > 1 && !data?.length && (
        <div className="text-center py-12 text-muted-foreground text-sm">No results for "{query}"</div>
      )}
      <div className="space-y-2">
        {data?.map((r) => (
          <button
            key={r.id}
            onClick={() => handleClick(r)}
            className="w-full text-left post-card p-4 hover:border-primary/30 transition-colors"
          >
            <div className="flex items-center gap-3">
              <AnonymousAvatar username={r.subtitle || r.title} avatarUrl={r.avatar_url} size={32} />
              <div>
                <p className="text-sm font-medium">{r.title}</p>
                <p className="text-xs text-muted-foreground">
                  {r.result_type === "profile" ? `@${r.subtitle}` : `by @${r.subtitle}`}
                </p>
              </div>
              <span
                className={`ml-auto text-xs px-2 py-0.5 rounded-full ${
                  r.result_type === "profile" ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
                }`}
              >
                {r.result_type}
              </span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
