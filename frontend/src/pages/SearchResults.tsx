/**
 * Search Results Page
 * @route /search
 * Searches across creations, members, and sanctuary content with URL query sync.
 */

import { useState, useEffect } from "react";
import { useReduceMotion } from "framer-motion";
import { useReduceMotion } from "@/hooks/useReduceMotion";
import { useSearch } from "@/hooks";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import { AnonymousAvatar } from "@/components/AnonymousAvatar";
import { PageContainer, PageHeader } from "@/components/ui/primitives";
import type { SearchResult } from "@/types";

export default function SearchResults() {
  const navigate = useNavigate();
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") || "";
  const [query, setQuery] = useState(initialQuery);
  const reduceMotion = useReduceMotion();
  const durationClass = reduceMotion ? "duration-0" : "duration-300";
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
    <PageContainer size="narrow">
      <PageHeader
        eyebrow="Directory"
        title="Search"
        subtitle="Find people, creations, and discussions across House of Ravana."
      />
      <div className="relative">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-cosmic-text/60" />
        <input
          value={query}
          onChange={(e) => handleQueryChange(e.target.value)}
          placeholder="Search posts and people…"
          autoFocus
          aria-label="Search query"
          className={`input-field pl-10 bg-cosmic-terracotta/20 border border-cosmic-terracotta/30 rounded-full text-cosmic-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cosmic-gold/30 transition-${durationClass} placeholder-cosmic-text/40`}
        />
      </div>
      {isLoading && <div className="text-cosmic-text/60 text-sm text-center py-8">${durationClass === "duration-0" ? "Searching..." : "Searching…"}</div>}
      {isError && (
        <div className="text-center py-8 space-y-2">
          <p className="text-sm text-cosmic-terracotta">Search failed. Please try again.</p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="text-xs text-cosmic-gold hover:underline transition-${durationClass}"
          >
            Retry
          </button>
        </div>
      )}
      {!isLoading && !isError && trimmed.length === 1 && (
        <div className="text-center py-8 text-cosmic-text/60 text-sm">
          Type at least 2 characters to search.
        </div>
      )}
      {!isLoading && !isError && trimmed.length > 1 && !data?.length && (
        <div className="text-center py-12 text-cosmic-text/60">
          No results for "{query}"
        </div>
      )}
      <div className="space-y-2">
        {data?.map((r) => (
          <button
            key={r.id}
            onClick={() => handleClick(r)}
            className={`w-full text-left post-card p-4 hover:border-cosmic-gold/30 hover:scale-${reduceMotion ? "100" : "102"} transition-${durationClass} outline-none focus-visible:ring-2 focus-visible:ring-cosmic-gold/30 focus-visible:ring-offset-2`}
          >
            <div className="flex items-center gap-3">
              <AnonymousAvatar
                username={r.subtitle || r.title}
                avatarUrl={r.avatar_url}
                size={32}
                className="focus-visible:ring-2 focus-visible:ring-cosmic-gold/30 focus-visible:ring-offset-2"
              />
              <div>
                <p className="text-sm font-medium">{r.title}</p>
                <p className="text-xs text-cosmic-text/60">
                  {r.result_type === "profile" ? `@${r.subtitle}` : `by @${r.subtitle}`}
                </p>
              </div>
              <span
                className={`ml-auto text-xs px-2 py-0.5 rounded-full ${
                  r.result_type === "profile" ? "bg-cosmic-gold/10 text-cosmic-gold" : "bg-cosmic-terracotta/10 text-cosmic-terracotta"}
                }`}
              >
                {r.result_type}
              </span>
            </div>
          </button>
        ))}
      </div>
    </PageContainer>
  );
}