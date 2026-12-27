import { Bell, Check, Trash2, X } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { PrivacyLink } from "./Privacy";
import type { Feed, Opening } from "./boards";
import { type Criteria, type SavedSearch, searchKey, watchLimit } from "./model";
import { capture, describe } from "./savedSearches";

type Item = { search: SavedSearch; jobs: Opening[]; fresh: Set<string> };
type Props = {
  feed?: Feed;
  items: Item[];
  current: Criteria;
  results: Opening[];
  select: (search: SavedSearch, onlyNew: boolean) => void;
  close: () => void;
  change: (watches: SavedSearch[]) => string;
};

export function Watchlist({ feed, items, current, results, select, close, change }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [remove, setRemove] = useState<SavedSearch>();
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const watches = items.map((i) => i.search);
  const exists = watches.some((s) => searchKey(s.filters) === searchKey(current));
  useLayoutEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => node?.close();
  }, []);

  const cancelled = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (remove) dialog.current?.querySelector<HTMLButtonElement>(".watch-cancel")?.focus();
    else if (cancelled.current !== null) {
      dialog.current
        ?.querySelectorAll<HTMLButtonElement>(".watch-item .iconbtn")
        [cancelled.current]?.focus();
      cancelled.current = null;
    }
  }, [remove]);

  function apply(next: SavedSearch[], message: string) {
    const issue = change(next);
    setError(issue);
    setStatus(issue ? "" : message);
    setRemove(undefined);
    dialog.current?.querySelector<HTMLButtonElement>(".iconbtn")?.focus();
  }

  return (
    <dialog className="watch-dialog" aria-labelledby="watch-title" ref={dialog} onCancel={close}>
      <div className="hd">
        <h2 id="watch-title">
          <Bell /> Saved searches
        </h2>
        <button type="button" aria-label="Close" className="iconbtn" onClick={close}>
          <X />
        </button>
      </div>
      <div className="inside">
        <p className="watch-note" id="search-privacy">
          Saving a search keeps your terms, filters and matching job IDs in this browser to show
          new matches when you return. No email or push alerts. <PrivacyLink />
        </p>
        <div className="watch-current">
          <div>
            <small>Current search</small>
            <strong>{describe(current)}</strong>
          </div>
          <button
            className="btn"
            type="button"
            aria-describedby="search-privacy"
            disabled={!feed || exists || watches.length >= watchLimit}
            onClick={() =>
              feed &&
              apply([capture(current, feed, results), ...watches], "Search saved on this device.")
            }
          >
            {exists ? (
              <>
                <Check /> Saved
              </>
            ) : (
              "Save this search"
            )}
          </button>
        </div>
        {!feed && <p className="watch-note">Reload current listings to save or check matches.</p>}
        {!exists && watches.length >= watchLimit && (
          <p className="watch-note">
            Remove one of your {watchLimit} searches before saving another.
          </p>
        )}
        {error && (
          <p role="alert" className="err">
            {error}
          </p>
        )}
        <p role="status" className="watch-status">
          {status}
        </p>
        {items.map(({ search, fresh, jobs }) => (
          <div className="watch-item" key={searchKey(search.filters)}>
            <strong>{describe(search.filters)}</strong>
            {remove === search ? (
              <div className="watch-actions">
                <button
                  className="btn light watch-cancel"
                  type="button"
                  onClick={() => {
                    cancelled.current = watches.indexOf(search);
                    setRemove(undefined);
                  }}
                >
                  Cancel
                </button>
                <button
                  className="btn destructive"
                  type="button"
                  onClick={() =>
                    apply(
                      watches.filter((s) => s !== search),
                      "Search removed.",
                    )
                  }
                >
                  Remove search
                </button>
              </div>
            ) : (
              <div className="watch-actions">
                <button className="btn light" type="button" onClick={() => select(search, false)}>
                  {feed
                    ? `View ${jobs.length} ${jobs.length === 1 ? "role" : "roles"}`
                    : "Apply filters"}
                </button>
                {fresh.size > 0 && feed && (
                  <>
                    <button className="btn" type="button" onClick={() => select(search, true)}>
                      {fresh.size} new
                    </button>
                    <button
                      className="tlink"
                      type="button"
                      onClick={() =>
                        apply(
                          watches.map((s) =>
                            s === search ? capture(s.filters, feed, jobs, s) : s,
                          ),
                          "Matches marked as seen.",
                        )
                      }
                    >
                      Mark as seen
                    </button>
                  </>
                )}
                <button
                  type="button"
                  className="iconbtn"
                  title="Remove saved search"
                  aria-label={`Remove saved search ${describe(search.filters)}`}
                  onClick={() => {
                    setRemove(search);
                    setStatus("");
                    setError("");
                  }}
                >
                  <Trash2 />
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </dialog>
  );
}
