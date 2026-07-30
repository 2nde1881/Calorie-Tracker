interface ErrorNoticeProps {
  message: string;
  onRetry?: () => void;
  onDismiss?: () => void;
}

export default function ErrorNotice({
  message,
  onRetry,
  onDismiss,
}: ErrorNoticeProps) {
  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-card border border-over/30 bg-over-tint px-4 py-3"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        className="mt-0.5 h-4 w-4 shrink-0 text-over"
      >
        <circle cx="10" cy="10" r="7.5" />
        <path d="M10 6.5v4.25M10 13.5v.01" />
      </svg>
      <p className="flex-1 text-sm text-over">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="shrink-0 rounded-lg border border-over/30 px-2.5 py-1 text-xs font-medium text-over transition-colors hover:bg-over/10"
        >
          Try again
        </button>
      )}
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss"
          className="shrink-0 rounded p-0.5 text-over/70 transition-colors hover:text-over"
        >
          <svg
            viewBox="0 0 16 16"
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
          >
            <path d="M4 4l8 8M12 4l-8 8" />
          </svg>
        </button>
      )}
    </div>
  );
}
