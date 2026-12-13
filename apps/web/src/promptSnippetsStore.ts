// oxlint-disable t3code/no-untranslated-copy -- Default snippets are the user's own prompts, not UI copy to translate.
import * as Schema from "effect/Schema";
import { create } from "zustand";

import { createMemoryStorage, type StateStorage } from "./lib/storage";
import { randomUUID } from "./lib/utils";

const PROMPT_SNIPPETS_STORAGE_KEY = "t3code-fork:prompt-snippets:v1";

const PromptSnippet = Schema.Struct({
  id: Schema.String,
  title: Schema.String,
  text: Schema.String,
});
export type PromptSnippet = typeof PromptSnippet.Type;

const decodePromptSnippets = Schema.decodeUnknownSync(Schema.Array(PromptSnippet));

// Accessing localStorage itself can throw SecurityError before get/set.
function resolveSnippetStorage(): StateStorage {
  try {
    if (typeof localStorage !== "undefined") return localStorage;
  } catch {}
  return createMemoryStorage();
}

const snippetStorage = resolveSnippetStorage();

// Seeded only while nothing is saved; once the list is edited, even to empty, these stay gone.
const DEFAULT_SNIPPETS: ReadonlyArray<PromptSnippet> = [
  {
    id: "default-review-branch",
    title: "Branch'i incele ve özetle",
    text: "Güncel branch'teki değişiklikleri inceleyip bana basit bir şekilde özetler misin?",
  },
  {
    id: "default-deliver-preview",
    title: "$deliver + preview tag",
    text: "$deliver ile işini ve PR'ını açar mısın? Preview tag'ini de ekle.",
  },
  {
    id: "default-localhost",
    title: "Localhost'ta başlat",
    text: "Localhost'ta başlatır mısın? Adresi bana ver.",
  },
  {
    id: "default-explain-simply",
    title: "Basitçe anlat",
    text: "Bunu daha basit anlatır mısın? Gerekirse $show-me ile göster.",
  },
  {
    id: "default-main-orchestrator",
    title: "Main orchestrator",
    text: "Main orchestrator olarak çalış. İşi opencode go agent'larına böl, sen sadece input ve output'u review et.",
  },
];

function readSnippets(): ReadonlyArray<PromptSnippet> {
  try {
    const raw = snippetStorage.getItem(PROMPT_SNIPPETS_STORAGE_KEY);
    if (raw === null) return DEFAULT_SNIPPETS;
    return typeof raw === "string" ? decodePromptSnippets(JSON.parse(raw)) : [];
  } catch (error) {
    console.error("[PROMPT-SNIPPETS] Could not read saved snippets.", error);
    return [];
  }
}

function writeSnippets(snippets: ReadonlyArray<PromptSnippet>): void {
  try {
    snippetStorage.setItem(PROMPT_SNIPPETS_STORAGE_KEY, JSON.stringify(snippets));
  } catch (error) {
    console.error("[PROMPT-SNIPPETS] Could not save snippets.", error);
  }
}

interface PromptSnippetsState {
  readonly snippets: ReadonlyArray<PromptSnippet>;
  /** Updates the snippet with this id, or adds a new one when id is absent. */
  readonly saveSnippet: (input: { id?: string; title: string; text: string }) => void;
  readonly removeSnippet: (id: string) => void;
}

export const usePromptSnippetsStore = create<PromptSnippetsState>()((set, get) => ({
  snippets: readSnippets(),
  saveSnippet: ({ id, title, text }) => {
    const current = get().snippets;
    const next =
      id !== undefined && current.some((snippet) => snippet.id === id)
        ? current.map((snippet) => (snippet.id === id ? { id, title, text } : snippet))
        : [...current, { id: randomUUID(), title, text }];
    writeSnippets(next);
    set({ snippets: next });
  },
  removeSnippet: (id) => {
    const next = get().snippets.filter((snippet) => snippet.id !== id);
    writeSnippets(next);
    set({ snippets: next });
  },
}));

// Thread pop-out windows share localStorage; keep their menus in step with edits made elsewhere.
if (typeof window !== "undefined") {
  window.addEventListener("storage", (event) => {
    if (event.key === PROMPT_SNIPPETS_STORAGE_KEY) {
      usePromptSnippetsStore.setState({ snippets: readSnippets() });
    }
  });
}
