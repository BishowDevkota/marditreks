"use client";

import { useState } from "react";
import { Star, Send, CheckCircle2, AlertCircle } from "lucide-react";
import { AnimatePresence } from "framer-motion";
import * as m from "framer-motion/m";
import { EASE_OUT, SPRING_SNAPPY } from "@/components/motion/presets";

interface ReviewFormProps {
  trekId: string;
}

const RATING_LABELS = ["", "Poor", "Fair", "Good", "Very Good", "Excellent"];

export function ReviewForm({ trekId }: ReviewFormProps) {
  const [author, setAuthor] = useState("");
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [heading, setHeading] = useState("");
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (author.trim().length < 2) {
      setMessage({ type: "error", text: "Please enter your name" });
      return;
    }
    if (rating === 0) {
      setMessage({ type: "error", text: "Please select a rating" });
      return;
    }
    if (heading.trim().length < 3) {
      setMessage({ type: "error", text: "Review heading must be at least 3 characters" });
      return;
    }
    if (text.trim().length < 10) {
      setMessage({ type: "error", text: "Review must be at least 10 characters" });
      return;
    }

    setSubmitting(true);
    setMessage(null);

    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ trekId, author: author.trim(), rating, heading: heading.trim(), text: text.trim() }),
      });

      const data = await res.json();

      if (!res.ok) {
        setMessage({ type: "error", text: data.error || "Something went wrong" });
      } else {
        setMessage({ type: "success", text: "Review submitted! It will appear once approved by an admin." });
        setAuthor("");
        setRating(0);
        setHeading("");
        setText("");
      }
    } catch {
      setMessage({ type: "error", text: "Something went wrong. Please try again." });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-3xl border p-6 sm:p-8"
      style={{ backgroundColor: "var(--color-surface)", borderColor: "var(--color-border)" }}
    >
      <h3 className="text-lg font-semibold" style={{ color: "var(--color-foreground)" }}>
        Write a Review
      </h3>
      <p className="mt-1 text-sm" style={{ color: "var(--color-text-muted)" }}>
        Share your experience with this trek
      </p>

      {/* Name */}
      <div className="mt-6">
        <label htmlFor="review-author" className="text-sm font-medium" style={{ color: "var(--color-foreground)" }}>
          Your Name
        </label>
        <input
          id="review-author"
          type="text"
          value={author}
          onChange={(e) => setAuthor(e.target.value)}
          placeholder="Shown with your review"
          autoComplete="name"
          className="mt-2 block w-full rounded-2xl border px-4 py-3 text-sm focus:outline-none focus:ring-2"
          style={{
            borderColor: "var(--color-border)",
            backgroundColor: "var(--color-surface-alt)",
            color: "var(--color-foreground)",
          }}
          minLength={2}
          maxLength={80}
          required
        />
      </div>

      {/* Star Rating */}
      <div className="mt-5">
        <label className="text-sm font-medium" style={{ color: "var(--color-foreground)" }}>
          Your Rating
        </label>
        <div className="mt-2 flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((star) => {
            const lit = (hoverRating || rating) >= star;
            return (
              <m.button
                key={star}
                type="button"
                aria-label={`${star} star${star === 1 ? "" : "s"}`}
                onClick={() => setRating(star)}
                onMouseEnter={() => setHoverRating(star)}
                onMouseLeave={() => setHoverRating(0)}
                whileHover={{ scale: 1.2, rotate: -8 }}
                whileTap={{ scale: 0.85 }}
                // Picked stars pop in sequence, left to right.
                animate={rating >= star ? { scale: [1, 1.3, 1], transition: { duration: 0.35, delay: (star - 1) * 0.04 } } : { scale: 1 }}
                transition={SPRING_SNAPPY}
                className="p-0.5"
              >
                <Star
                  className="h-7 w-7 transition-colors duration-150"
                  style={{
                    fill: lit ? "var(--color-warning)" : "transparent",
                    color: lit ? "var(--color-warning)" : "var(--color-border)",
                  }}
                />
              </m.button>
            );
          })}
          <AnimatePresence mode="wait" initial={false}>
            {(hoverRating || rating) > 0 && (
              <m.span
                key={hoverRating || rating}
                className="ml-2 text-sm font-medium"
                style={{ color: "var(--color-text-muted)" }}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 6 }}
                transition={{ duration: 0.15 }}
              >
                {RATING_LABELS[hoverRating || rating]}
              </m.span>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Review Heading */}
      <div className="mt-5">
        <label htmlFor="review-heading" className="text-sm font-medium" style={{ color: "var(--color-foreground)" }}>
          Review Heading
        </label>
        <input
          id="review-heading"
          type="text"
          value={heading}
          onChange={(e) => setHeading(e.target.value)}
          placeholder="Sum up your experience"
          className="mt-2 block w-full rounded-2xl border px-4 py-3 text-sm focus:outline-none focus:ring-2"
          style={{
            borderColor: "var(--color-border)",
            backgroundColor: "var(--color-surface-alt)",
            color: "var(--color-foreground)",
          }}
          minLength={3}
          maxLength={120}
          required
        />
      </div>

      {/* Review Text */}
      <div className="mt-5">
        <label htmlFor="review-text" className="text-sm font-medium" style={{ color: "var(--color-foreground)" }}>
          Your Review
        </label>
        <textarea
          id="review-text"
          rows={4}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Share details about your experience..."
          className="mt-2 block w-full rounded-2xl border px-4 py-3 text-sm focus:outline-none focus:ring-2"
          style={{
            borderColor: "var(--color-border)",
            backgroundColor: "var(--color-surface-alt)",
            color: "var(--color-foreground)",
          }}
          maxLength={1000}
        />
        <p className="mt-1.5 text-xs" style={{ color: "var(--color-text-muted)" }}>
          {text.length}/1000 characters
        </p>
      </div>

      {/* Message */}
      <AnimatePresence initial={false}>
      {message && (
        <m.div
          key={message.text}
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, transition: { duration: 0.15 } }}
          transition={{ duration: 0.25, ease: EASE_OUT }}
        >
        <div
          className="mt-5 flex items-start gap-2 rounded-2xl px-4 py-3 text-sm"
          style={{
            backgroundColor: message.type === "success" ? "var(--color-success)" : "var(--color-error)",
            opacity: 0.12,
          }}
        >
          {/* colored background layer above is intentionally separate from the
              text/icon layer below so opacity only affects the tint, not the text */}
        </div>
        <div
          className="-mt-[calc(2.75rem+0.5rem)] flex items-start gap-2 rounded-2xl px-4 py-3 text-sm relative z-10"
          style={{ color: message.type === "success" ? "var(--color-success)" : "var(--color-error)" }}
        >
          {message.type === "success" ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <span>{message.text}</span>
        </div>
        </m.div>
      )}
      </AnimatePresence>

      {/* Submit */}
      <div className="mt-6">
        <m.button
          type="submit"
          disabled={submitting}
          whileHover={submitting ? undefined : { y: -2 }}
          whileTap={submitting ? undefined : { scale: 0.96 }}
          transition={SPRING_SNAPPY}
          className="group inline-flex items-center gap-1.5 rounded-full px-6 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          style={{ backgroundColor: "var(--color-primary)" }}
        >
          {submitting ? (
            "Submitting..."
          ) : (
            <>
              <Send className="h-4 w-4 transition-transform duration-300 group-hover:-rotate-12 group-hover:translate-x-0.5" />
              Submit Review
            </>
          )}
        </m.button>
      </div>
    </form>
  );
}
