"use client";

import { useEffect, useId, useRef, useState } from "react";
import { lookupNutritionByImage } from "@/lib/api-client";
import type { NutritionEstimate } from "@/lib/nutrition";
import type { Food } from "@/lib/types";
import ErrorNotice from "./ErrorNotice";
import NutritionResults from "./NutritionResults";
import Spinner from "./Spinner";

interface PhotoLookupFormProps {
  onAddFoods: (foods: Food[]) => void;
}

export default function PhotoLookupForm({ onAddFoods }: PhotoLookupFormProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [estimate, setEstimate] = useState<NutritionEstimate | null>(null);
  const [previewFailed, setPreviewFailed] = useState(false);

  // The preview is a local object URL, created when the file is picked. This
  // effect only cleans up: it revokes the previous URL when a new photo is
  // chosen and the last one when the tab unmounts, so blobs aren't held for
  // the life of the page.
  useEffect(() => {
    if (!previewUrl) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  function chooseFile(next: File | null) {
    setFile(next);
    setPreviewUrl(next ? URL.createObjectURL(next) : null);
    setEstimate(null);
    setError(null);
    setPreviewFailed(false);
  }

  async function runLookup(target: File | null = file) {
    if (!target) return;
    setIsLoading(true);
    setError(null);
    setEstimate(null);
    try {
      setEstimate(await lookupNutritionByImage(target));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setIsLoading(false);
    }
  }

  function reset() {
    chooseFile(null);
    // Clear the input's value too, so re-picking the same photo still fires
    // onChange.
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <div className="flex flex-col gap-3">
      <input
        id={inputId}
        ref={inputRef}
        type="file"
        // .heic/.heif are listed explicitly: Windows has no MIME mapping for
        // them, so `image/*` alone greys iPhone photos out in the file dialog.
        accept="image/*,.heic,.heif"
        disabled={isLoading}
        className="sr-only"
        onChange={(e) => chooseFile(e.target.files?.[0] ?? null)}
      />

      {!previewUrl ? (
        // A <label> tied to the input by id, NOT a button calling
        // inputRef.current.click(). The native label->input association opens
        // the file dialog with no JavaScript at all, so it still works when a
        // script-initiated .click() is blocked (embedded/sandboxed browser
        // frames) or when the ref happens not to be attached — both of which
        // fail silently and look identical to a dead button.
        // A dashed box with only text in it reads as an empty-state message,
        // not something to click — hence the icon and the button-styled call
        // to action inside it. The whole box stays clickable.
        <label
          htmlFor={inputId}
          className="flex cursor-pointer flex-col items-center gap-2.5 rounded-xl border-2 border-dashed border-line-strong bg-sunken px-4 py-9 text-center transition-colors hover:border-brand hover:bg-brand-tint has-[:focus-visible]:border-brand"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-7 w-7 text-ink-faint"
          >
            <path d="M3 16.5v1.75A2.75 2.75 0 0 0 5.75 21h12.5A2.75 2.75 0 0 0 21 18.25V16.5" />
            <path d="M12 3v13" />
            <path d="m7.5 7.5 4.5-4.5 4.5 4.5" />
          </svg>
          <span className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-brand-ink">
            Choose a photo
          </span>
          <span className="max-w-xs text-xs text-ink-soft">
            Or take one now. Gemini names every food it can see — JPG, PNG or
            HEIC, up to 10MB.
          </span>
        </label>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="overflow-hidden rounded-xl border border-line bg-sunken">
            {previewFailed ? (
              // Chrome/Firefox can't decode HEIC, so the <img> just renders
              // blank. Say so — the photo still uploads and analyses fine.
              <p className="px-3 py-8 text-center text-xs text-ink-soft">
                {file?.name ?? "Photo"} is ready. Your browser can&rsquo;t show
                this format, but Gemini can still read it.
              </p>
            ) : (
              <>
                {/* Local blob preview — next/image can't optimize an object URL. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewUrl}
                  alt="The meal photo you selected"
                  onError={() => setPreviewFailed(true)}
                  className="max-h-64 w-full object-contain"
                />
              </>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Also a label, for the same reason as the dropzone above. It
                looks disabled while a lookup is in flight; the input itself
                carries the real `disabled`, so clicks genuinely do nothing. */}
            <label
              htmlFor={inputId}
              aria-disabled={isLoading}
              className={
                isLoading
                  ? "cursor-not-allowed rounded-lg border border-line px-3 py-1.5 text-sm font-medium text-ink-soft opacity-40"
                  : "cursor-pointer rounded-lg border border-line px-3 py-1.5 text-sm font-medium text-ink-soft transition-colors hover:bg-sunken hover:text-ink"
              }
            >
              Use a different photo
            </label>
            {!estimate && (
              <button
                type="button"
                onClick={() => void runLookup()}
                disabled={isLoading}
                className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-brand-ink transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:bg-sunken disabled:text-ink-faint"
              >
                Identify food
              </button>
            )}
          </div>
        </div>
      )}

      {isLoading && (
        <p className="flex items-center gap-2 rounded-xl bg-sunken px-3.5 py-3 text-sm text-ink-soft">
          <Spinner />
          Looking at your photo…
        </p>
      )}

      {error && <ErrorNotice message={error} onRetry={() => void runLookup()} />}

      {estimate && (
        <NutritionResults
          estimate={estimate}
          onConfirm={(foods) => {
            onAddFoods(foods);
            reset();
          }}
          onDiscard={() => setEstimate(null)}
        />
      )}
    </div>
  );
}
