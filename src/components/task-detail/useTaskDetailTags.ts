"use client";

import { useCallback, useState } from "react";

export interface UseTaskDetailTagsArgs {
  tags: string[];
  setTags: (tags: string[]) => void;
  counts: Record<string, number>;
}

export interface TaskDetailTags {
  tagInput: string;
  showSuggestions: boolean;
  suggestions: string[];
  showTagPanel: boolean;
  updateTagSuggestions: (input: string) => void;
  selectSuggestion: (tag: string) => void;
  addTag: () => void;
  removeTag: (tag: string) => void;
  handleTagInputChange: (value: string) => void;
  handleTagInputFocus: () => void;
  toggleTagPanel: () => void;
  closeSuggestions: () => void;
}

/**
 * useTaskDetailTags — 標籤輸入、既有標籤建議與面板開關
 */
export function useTaskDetailTags({
  tags,
  setTags,
  counts,
}: UseTaskDetailTagsArgs): TaskDetailTags {
  const [tagInput, setTagInput] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showTagPanel, setShowTagPanel] = useState(false);

  const updateTagSuggestions = useCallback(
    (input: string) => {
      const trimmed = input.trim();
      if (!trimmed) {
        setSuggestions([]);
        setShowSuggestions(false);
        return;
      }
      const query = trimmed.startsWith("#")
        ? trimmed.slice(1).toLowerCase()
        : trimmed.toLowerCase();
      const allTags = Object.keys(counts)
        .filter((tag) => {
          if ((tags || []).includes(tag)) return false;
          const normalized = tag.startsWith("#") ? tag.slice(1) : tag;
          return normalized.toLowerCase().includes(query);
        })
        .sort((a, b) => (counts[b] || 0) - (counts[a] || 0));
      setSuggestions(allTags.slice(0, 5));
      setShowSuggestions(allTags.length > 0 || query.length > 0);
    },
    [tags, counts],
  );

  const selectSuggestion = useCallback(
    (tag: string) => {
      if (!(tags || []).includes(tag)) {
        setTags([...tags, tag]);
      }
      setTagInput("");
      setSuggestions([]);
      setShowSuggestions(false);
    },
    [tags, setTags],
  );

  const addTag = useCallback(() => {
    const t = tagInput.trim();
    if (t && !(tags || []).includes(t)) {
      setTags([...tags, t]);
      setTagInput("");
    }
  }, [tagInput, tags, setTags]);

  const removeTag = useCallback(
    (tag: string) => {
      setTags(tags.filter((t) => t !== tag));
    },
    [tags, setTags],
  );

  const handleTagInputChange = useCallback(
    (value: string) => {
      setTagInput(value);
      updateTagSuggestions(value);
    },
    [updateTagSuggestions],
  );

  const handleTagInputFocus = useCallback(() => {
    if (tagInput.trim()) updateTagSuggestions(tagInput);
  }, [tagInput, updateTagSuggestions]);

  const toggleTagPanel = useCallback(() => {
    setShowTagPanel((v) => !v);
  }, []);

  const closeSuggestions = useCallback(() => {
    setShowSuggestions(false);
  }, []);

  return {
    tagInput,
    showSuggestions,
    suggestions,
    showTagPanel,
    updateTagSuggestions,
    selectSuggestion,
    addTag,
    removeTag,
    handleTagInputChange,
    handleTagInputFocus,
    toggleTagPanel,
    closeSuggestions,
  };
}
