/**
 * LegacyBook - Displays a beautiful legacy book for a member.
 * Part of the Legacy System that generates beautiful books for every member.
 */

import React from "react";
import type { LegacyBook as LegacyBookType, LegacyHighlight } from "@/types";
import { getLegacyBook, generateLegacyBook } from "@/lib/memoryApi";
import "./LegacyBook.css";

interface LegacyBookProps {
  userId: string;
  bookId?: string;
  bookType?: "monthly" | "annual" | "milestone" | "special";
  onGenerate?: (book: LegacyBookType) => void;
}

export function LegacyBook({ userId, bookId, bookType = "monthly", onGenerate }: LegacyBookProps) {
  const [book, setBook] = React.useState<LegacyBookType | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [generating, setGenerating] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (bookId) {
      loadBook(bookId);
    } else {
      setLoading(false);
    }
  }, [bookId]);

  async function loadBook(id: string) {
    try {
      setLoading(true);
      setError(null);
      const result = await getLegacyBook(id);
      setBook(result.legacy_book as LegacyBookType);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load legacy book");
    } finally {
      setLoading(false);
    }
  }

  async function handleGenerate() {
    try {
      setGenerating(true);
      setError(null);
      const result = await generateLegacyBook({
        user_id: userId,
        book_type: bookType,
      });
      setBook(result.legacy_book as LegacyBookType);
      onGenerate?.(result.legacy_book as LegacyBookType);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate legacy book");
    } finally {
      setGenerating(false);
    }
  }

  function formatDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  }

  function getHighlightIcon(type: LegacyBookType["highlights"][number]["type"]): string {
    switch (type) {
      case "memory":
        return "💭";
      case "impact":
        return "✨";
      case "milestone":
        return "🏆";
      default:
        return "📖";
    }
  }

  if (loading) {
    return (
      <div className="legacy-book">
        <div className="loading-state">Loading your legacy book...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="legacy-book">
        <div className="error-state">{error}</div>
      </div>
    );
  }

  if (!book) {
    return (
      <div className="legacy-book">
        <div className="no-book-state">
          <div className="book-icon">📚</div>
          <h3>Your Legacy Awaits</h3>
          <p>
            Generate a beautiful book that captures your journey, memories, and impact
            in the House of Ravana.
          </p>
          <button
            className="generate-btn"
            onClick={handleGenerate}
            disabled={generating}
          >
            {generating ? "Generating..." : `Generate ${bookType.charAt(0).toUpperCase() + bookType.slice(1)} Legacy Book`}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="legacy-book">
      <div className="book-container">
        <div className="book-cover">
          <div className="book-spine"></div>
          <div className="book-front">
            <div className="book-ornament">❦</div>
            <h1 className="book-title">{book.title}</h1>
            <p className="book-period">
              {formatDate(book.period_start)} — {formatDate(book.period_end)}
            </p>
            <div className="book-ornament">❦</div>
          </div>
        </div>

        <div className="book-content">
          <div className="book-summary">
            <h2>Summary</h2>
            <p>{book.summary}</p>
          </div>

          {book.highlights.length > 0 && (
            <div className="book-highlights">
              <h2>Highlights</h2>
              <div className="highlights-list">
                {book.highlights.map((highlight, index) => (
                  <div key={index} className="highlight-item">
                    <div className="highlight-icon">
                      {getHighlightIcon(highlight.type)}
                    </div>
                    <div className="highlight-content">
                      <h4>{highlight.title}</h4>
                      {highlight.description && (
                        <p>{highlight.description}</p>
                      )}
                      {highlight.category && (
                        <span className="highlight-category">
                          {highlight.category.replace(/_/g, " ")}
                        </span>
                      )}
                      <span className="highlight-date">
                        {formatDate(highlight.date)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {book.impact_metrics && Object.keys(book.impact_metrics).length > 0 && (
            <div className="book-impact">
              <h2>Your Impact</h2>
              <div className="impact-grid">
                {Object.entries(book.impact_metrics).map(([key, value]) => (
                  <div key={key} className="impact-item">
                    <span className="impact-value">{value as number}</span>
                    <span className="impact-label">
                      {key.replace(/_/g, " ")}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="book-footer">
          <p>Generated with ❤️ by House of Ravana</p>
        </div>
      </div>
    </div>
  );
}