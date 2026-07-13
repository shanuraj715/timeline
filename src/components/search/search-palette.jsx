"use client";

import { useEffect, useState } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Command, CommandInput, CommandList, CommandEmpty, CommandGroup, CommandItem } from "@/components/ui/command";
import { Toggle } from "@/components/ui/toggle";
import { Loader2, Heart, Image as ImageIcon, Video as VideoIcon } from "lucide-react";
import { format } from "date-fns";
import { useSearch, useFacets } from "@/hooks/useSearch";
import { cn } from "@/lib/utils";
import styles from "@/components/search/search-palette.module.scss";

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
      <DialogContent className={styles.dialogContent}>
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="Search by title, description, tags, people…"
            value={filters.q}
            onValueChange={(q) => setFilters((f) => ({ ...f, q }))}
            autoFocus
          />

          <div className={styles.filterRow}>
            <Toggle variant="label" size="sm" pressed={filters.favorite} onPressedChange={() => toggle("favorite", true)} className={styles.filterToggle}>
              <Heart size={14} /> Favorites
            </Toggle>
            <Toggle variant="label" size="sm" pressed={filters.type === "image"} onPressedChange={() => toggle("type", "image")} className={styles.filterToggle}>
              <ImageIcon size={14} /> Photos
            </Toggle>
            <Toggle variant="label" size="sm" pressed={filters.type === "video"} onPressedChange={() => toggle("type", "video")} className={styles.filterToggle}>
              <VideoIcon size={14} /> Videos
            </Toggle>
            {facets?.years?.slice(0, 6).map((year) => (
              <Toggle
                key={year}
                variant="label"
                size="sm"
                pressed={filters.year === year}
                onPressedChange={() => toggle("year", year)}
                className={styles.filterToggle}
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
                    <div className={styles.facetList}>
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
                    <div className={styles.facetList}>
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
              <div className={styles.activeTagList}>
                {filters.tags.map((tag) => (
                  <Chip key={tag} active onClick={() => toggleListItem("tags", tag)}>
                    {tag} ×
                  </Chip>
                ))}
              </div>
            )}

            {hasQuery && isFetching && (
              <div className={styles.loadingRow}>
                <Loader2 size={20} className={styles.loadingIcon} />
              </div>
            )}

            {hasQuery && !isFetching && results?.length === 0 && (
              <CommandEmpty>No memories match your search.</CommandEmpty>
            )}

            {hasQuery && results?.length > 0 && (
              <CommandGroup heading={`${results.length} result${results.length === 1 ? "" : "s"}`}>
                <div className={styles.resultsGrid}>
                  {results.map((item) => (
                    <CommandItem
                      key={item.id}
                      value={item.id}
                      onSelect={() => onSelectResult(item)}
                      className={styles.resultItem}
                    >
                      <div className={styles.thumb}>
                        {item.thumbnailUrl && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={item.thumbnailUrl} alt="" className={styles.thumbImg} />
                        )}
                        {item.favorite && (
                          <Heart size={12} className={styles.favoriteBadge} />
                        )}
                      </div>
                      <span className={styles.resultDate}>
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
      className={cn(styles.chip, active ? styles.chipActive : styles.chipInactive)}
    >
      {children}
    </button>
  );
}
