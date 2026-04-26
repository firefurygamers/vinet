import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Movie } from "../data/movies";

const FAV_KEY = "vinet-favorites";
const LIST_KEY = "vinet-mylist";
const HISTORY_KEY = "vinet-history";

export interface HistoryEntry {
  movieId: number;
  watchedAt: number; // timestamp
  progress: number; // 0..1
}

export interface ToastItem {
  id: number;
  msg: string;
  kind: "info" | "success" | "error";
}

interface UserDataContextValue {
  favorites: number[];
  myList: number[];
  history: HistoryEntry[];
  isFavorite: (id: number) => boolean;
  isInMyList: (id: number) => boolean;
  toggleFavorite: (movie: Movie) => void;
  toggleMyList: (movie: Movie) => void;
  addHistory: (movie: Movie, progress?: number) => void;
  removeHistory: (id: number) => void;
  clearHistory: () => void;
  removeFavorite: (id: number) => void;
  removeFromMyList: (id: number) => void;
  toast: (msg: string, kind?: "info" | "success" | "error") => void;
  toasts: ToastItem[];
}

const UserDataContext = createContext<UserDataContextValue | null>(null);

function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJSON<T>(key: string, value: T) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore
  }
}

export function UserDataProvider({ children }: { children: ReactNode }) {
  const [favorites, setFavorites] = useState<number[]>(() =>
    readJSON<number[]>(FAV_KEY, [])
  );
  const [myList, setMyList] = useState<number[]>(() =>
    readJSON<number[]>(LIST_KEY, [])
  );
  const [history, setHistory] = useState<HistoryEntry[]>(() =>
    readJSON<HistoryEntry[]>(HISTORY_KEY, [])
  );
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => writeJSON(FAV_KEY, favorites), [favorites]);
  useEffect(() => writeJSON(LIST_KEY, myList), [myList]);
  useEffect(() => writeJSON(HISTORY_KEY, history), [history]);

  const toast = useCallback(
    (msg: string, kind: "info" | "success" | "error" = "info") => {
      const id = Date.now() + Math.random();
      setToasts((prev) => [...prev, { id, msg, kind }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 2600);
    },
    []
  );

  const isFavorite = useCallback(
    (id: number) => favorites.includes(id),
    [favorites]
  );
  const isInMyList = useCallback((id: number) => myList.includes(id), [myList]);

  const toggleFavorite = useCallback(
    (movie: Movie) => {
      setFavorites((prev) => {
        if (prev.includes(movie.id)) {
          toast(`Dihapus dari Favorit: ${movie.title}`, "info");
          return prev.filter((x) => x !== movie.id);
        }
        toast(`❤ Ditambahkan ke Favorit: ${movie.title}`, "success");
        return [movie.id, ...prev];
      });
    },
    [toast]
  );

  const toggleMyList = useCallback(
    (movie: Movie) => {
      setMyList((prev) => {
        if (prev.includes(movie.id)) {
          toast(`Dihapus dari My List: ${movie.title}`, "info");
          return prev.filter((x) => x !== movie.id);
        }
        toast(`✓ Ditambahkan ke My List: ${movie.title}`, "success");
        return [movie.id, ...prev];
      });
    },
    [toast]
  );

  const addHistory = useCallback((movie: Movie, progress = 0.05) => {
    setHistory((prev) => {
      const filtered = prev.filter((h) => h.movieId !== movie.id);
      const entry: HistoryEntry = {
        movieId: movie.id,
        watchedAt: Date.now(),
        progress,
      };
      // keep latest 50
      return [entry, ...filtered].slice(0, 50);
    });
  }, []);

  const removeHistory = useCallback(
    (id: number) => setHistory((prev) => prev.filter((h) => h.movieId !== id)),
    []
  );
  const clearHistory = useCallback(() => {
    setHistory([]);
    toast("Riwayat tontonan dibersihkan", "info");
  }, [toast]);

  const removeFavorite = useCallback(
    (id: number) => setFavorites((prev) => prev.filter((x) => x !== id)),
    []
  );
  const removeFromMyList = useCallback(
    (id: number) => setMyList((prev) => prev.filter((x) => x !== id)),
    []
  );

  const value = useMemo<UserDataContextValue>(
    () => ({
      favorites,
      myList,
      history,
      isFavorite,
      isInMyList,
      toggleFavorite,
      toggleMyList,
      addHistory,
      removeHistory,
      clearHistory,
      removeFavorite,
      removeFromMyList,
      toast,
      toasts,
    }),
    [
      favorites,
      myList,
      history,
      isFavorite,
      isInMyList,
      toggleFavorite,
      toggleMyList,
      addHistory,
      removeHistory,
      clearHistory,
      removeFavorite,
      removeFromMyList,
      toast,
      toasts,
    ]
  );

  return (
    <UserDataContext.Provider value={value}>
      {children}
    </UserDataContext.Provider>
  );
}

export function useUserData() {
  const ctx = useContext(UserDataContext);
  if (!ctx) throw new Error("useUserData must be used inside UserDataProvider");
  return ctx;
}
