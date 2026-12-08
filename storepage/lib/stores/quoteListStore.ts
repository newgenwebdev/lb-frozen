import { create } from "zustand";
import { persist } from "zustand/middleware";

// Quote list state - names of the product categories the visitor wants a quote for
interface QuoteListState {
  categories: string[];
}

// Quote list actions
interface QuoteListActions {
  toggle: (key: string) => void;
  add: (key: string) => void;
  remove: (key: string) => void;
  clear: () => void;
}

// Separate from the cart; persisted in localStorage as "quote-list"
export const useQuoteListStore = create<QuoteListState & QuoteListActions>()(
  persist(
    (set) => ({
      categories: [],

      toggle: (key) =>
        set((state) => ({
          categories: state.categories.includes(key)
            ? state.categories.filter((k) => k !== key)
            : [...state.categories, key],
        })),

      add: (key) =>
        set((state) =>
          state.categories.includes(key)
            ? state
            : { categories: [...state.categories, key] }
        ),

      remove: (key) =>
        set((state) => ({
          categories: state.categories.filter((k) => k !== key),
        })),

      clear: () => set({ categories: [] }),
    }),
    {
      name: "quote-list",
      // Rehydrated after mount (see QuoteForm) to avoid SSR hydration mismatches
      skipHydration: true,
    }
  )
);

export const useQuoteListCount = () =>
  useQuoteListStore((state) => state.categories.length);
