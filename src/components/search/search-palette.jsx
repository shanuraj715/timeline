"use client";

import { useEffect, useState } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Command, CommandInput, CommandList, CommandEmpty, CommandGroup, CommandItem } from "@/components/ui/command";
import { Toggle } from "@/components/ui/toggle";
import { Loader2, Heart, Image as ImageIcon, Video as VideoIcon } from "lucide-react";
import { format } from "date-fns";
import { useSearch, useFacets } from "@/hooks/useSearch";
import { cn } from "@/lib/utils";

const EMPTY_FILTERS = { q: "", year: null, month: null, tags: [], people: [], location: "", favorite: false, type: null };

export function SearchPalette({ slug, open, onOpenChange, onSelectResult }) {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const { data: facets } = useFacets(slug, open);
  const { data: results, isFetching } = useSearch(slug, filters);

  useEffect(() => {
    if (!open) setFilters(EMPTY_FILTERS);
  }, [open]);

  function toggle(key, value) {
    setFilters((f) => ({ ...f, [key]: f[key] === value ? null : value }));
  }

  function toggleListItem(key, value) {
    setFilters((f) => ({
      ...f,
      [key]: f[key].includes(value) ? f[key].filter((v) => v !== value) : [...f[key], value],
    }));
  }

  const hasQuery = Boolean(
    filters.q || filters.year || filters.month || filters.tags.length || filters.people.length || filters.favorite || filters.type
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl gap-0 p-0 top-[12%] translate-y-0">
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="Search by title, description, tags, people…"
            value={filters.q}
            onValueChange={(q) => setFilters((f) => ({ ...f, q }))}
            autoFocus
          />

          <div className="flex flex-wrap items-center gap-1.5 border-b border-black/8 dark:border-white/10 px-4 py-2.5">
            <Toggle variant="label" size="sm" pressed={filters.favorite} onPressedChange={() => toggle("favorite", true)} className="h-7 text-xs">
              <Heart className="h-3.5 w-3.5" /> Favorites
            </Toggle>
            <Toggle variant="label" size="sm" pressed={filters.type === "image"} onPressedChange={() => toggle("type", "image")} className="h-7 text-xs">
              <ImageIcon className="h-3.5 w-3.5" /> Photos
            </Toggle>
            <Toggle variant="label" size="sm" pressed={filters.type === "video"} onPressedChange={() => toggle("type", "video")} className="h-7 text-xs">
              <VideoIcon className="h-3.5 w-3.5" /> Videos
            </Toggle>
            {facets?.years?.slice(0, 6).map((year) => (
              <Toggle
                key={year}
                variant="label"
                size="sm"
                pressed={filters.year === year}
                onPressedChange={() => toggle("year", year)}
                className="h-7 text-xs"
              >
                {year}
              </Toggle>
            ))}
          </div>

          <CommandList>
            {!hasQuery && (
              <>
                {facets?.tags?.length > 0 && (
                  <CommandGroup heading="Tags">
                    <div className="flex flex-wrap gap-1.5 px-2 pb-2">
                      {facets.tags.slice(0, 16).map((tag) => (
                        <Chip key={tag} active={filters.tags.includes(tag)} onClick={() => toggleListItem("tags", tag)}>
                          {tag}
                        </Chip>
                      ))}
                    </div>
                  </CommandGroup>
                )}
                {facets?.people?.length > 0 && (
                  <CommandGroup heading="People">
                    <div className="flex flex-wrap gap-1.5 px-2 pb-2">
                      {facets.people.slice(0, 16).map((person) => (
                        <Chip key={person} active={filters.people.includes(person)} onClick={() => toggleListItem("people", person)}>
                          {person}
                        </Chip>
                      ))}
                    </div>
                  </CommandGroup>
                )}
                {!facets?.tags?.length && !facets?.people?.length && (
                  <CommandEmpty>Start typing, or use the filters above.</CommandEmpty>
                )}
              </>
            )}

            {hasQuery && filters.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 px-2 pb-2 pt-1">
                {filters.tags.map((tag) => (
                  <Chip key={tag} active onClick={() => toggleListItem("tags", tag)}>
                    {tag} ×
                  </Chip>
                ))}
              </div>
            )}

            {hasQuery && isFetching && (
              <div className="flex items-center justify-center py-10">
                <Loader2 className="h-5 w-5 animate-spin text-(--color-ink-muted) dark:text-(--color-ink-muted-dark)" />
              </div>
            )}

            {hasQuery && !isFetching && results?.length === 0 && (
              <CommandEmpty>No memories match your search.</CommandEmpty>
            )}

            {hasQuery && results?.length > 0 && (
              <CommandGroup heading={`${results.length} result${results.length === 1 ? "" : "s"}`}>
                <div className="grid grid-cols-4 gap-2 px-2 sm:grid-cols-5">
                  {results.map((item) => (
                    <CommandItem
                      key={item.id}
                      value={item.id}
                      onSelect={() => onSelectResult(item)}
                      className="flex-col !items-stretch gap-1 !p-1"
                    >
                      <div className="relative aspect-square overflow-hidden rounded-lg bg-black/5 dark:bg-white/10">
                        {item.thumbnailUrl && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={item.thumbnailUrl} alt="" className="h-full w-full object-cover" />
                        )}
                        {item.favorite && (
                          <Heart className="absolute right-1 top-1 h-3 w-3 fill-white text-white drop-shadow" />
                        )}
                      </div>
                      <span className="truncate text-[10px] text-(--color-ink-muted) dark:text-(--color-ink-muted-dark)">
                        {format(new Date(item.captureDate), "MMM d, yyyy")}
                      </span>
                    </CommandItem>
                  ))}
                </div>
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  );
}

function Chip({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-full border px-2.5 py-1 text-xs transition-colors",
        active
          ? "border-(--color-accent) bg-(--color-accent-soft) text-(--color-accent) dark:bg-(--color-accent-soft-dark)"
          : "border-black/10 text-(--color-ink-muted) dark:text-(--color-ink-muted-dark) hover:bg-black/5 dark:border-white/15 dark:hover:bg-white/10"
      )}
    >
      {children}
    </button>
  );
}
