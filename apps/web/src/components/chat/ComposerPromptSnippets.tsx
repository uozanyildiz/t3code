// oxlint-disable t3code/no-untranslated-copy -- Personal fork feature: English-only copy keeps the upstream GT catalogs untouched, so rebases stay conflict-free.
import { PencilIcon, PlusIcon, TextQuoteIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";

import { type PromptSnippet, usePromptSnippetsStore } from "../../promptSnippetsStore";
import { Button } from "../ui/button";
import {
  Dialog,
  DialogClose,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "../ui/dialog";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Menu, MenuItem, MenuPopup, MenuSeparator, MenuTrigger } from "../ui/menu";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";
import { Textarea } from "../ui/textarea";
import { composerFloatingLayerProps } from "./composerEventScope";

/** Footer menu that inserts a saved prompt snippet; its last item opens the snippet manager. */
export function ComposerPromptSnippets(props: { readonly onInsertText: (text: string) => void }) {
  const snippets = usePromptSnippetsStore((state) => state.snippets);
  const [managerOpen, setManagerOpen] = useState(false);
  return (
    <>
      <Menu>
        <SharedTooltipTrigger
          render={
            <MenuTrigger
              render={
                <Button type="button" variant="ghost" size="icon-sm" aria-label="Prompt snippets" />
              }
            />
          }
          label="Prompt snippets"
        >
          <TextQuoteIcon />
        </SharedTooltipTrigger>
        <MenuPopup align="start" className="max-w-80" {...composerFloatingLayerProps}>
          {snippets.map((snippet) => (
            <MenuItem key={snippet.id} onClick={() => props.onInsertText(snippet.text)}>
              <span className="truncate">{snippet.title}</span>
            </MenuItem>
          ))}
          {snippets.length > 0 ? <MenuSeparator /> : null}
          <MenuItem onClick={() => setManagerOpen(true)}>
            <PencilIcon />
            Manage snippets…
          </MenuItem>
        </MenuPopup>
      </Menu>
      <PromptSnippetsDialog open={managerOpen} onOpenChange={setManagerOpen} />
    </>
  );
}

type SnippetDraft = { readonly id?: string; readonly title: string; readonly text: string };

const EMPTY_DRAFT: SnippetDraft = { title: "", text: "" };

function PromptSnippetsDialog(props: {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogPopup className="max-w-xl" {...composerFloatingLayerProps}>
        <PromptSnippetsManager />
      </DialogPopup>
    </Dialog>
  );
}

// The popup unmounts when closed, so each open starts with an empty form.
function PromptSnippetsManager() {
  const snippets = usePromptSnippetsStore((state) => state.snippets);
  const saveSnippet = usePromptSnippetsStore((state) => state.saveSnippet);
  const removeSnippet = usePromptSnippetsStore((state) => state.removeSnippet);
  const [draft, setDraft] = useState<SnippetDraft>(EMPTY_DRAFT);
  const editing = draft.id !== undefined;
  const canSave = draft.title.trim().length > 0 && draft.text.trim().length > 0;

  const edit = (snippet: PromptSnippet) => setDraft(snippet);
  const remove = (snippet: PromptSnippet) => {
    removeSnippet(snippet.id);
    if (draft.id === snippet.id) setDraft(EMPTY_DRAFT);
  };

  return (
    <form
      className="flex min-h-0 flex-col"
      onSubmit={(event) => {
        event.preventDefault();
        // The dialog portals out of the DOM but stays inside the composer form in the React tree; without this the save would also send the message.
        event.stopPropagation();
        if (!canSave) return;
        saveSnippet({
          ...(draft.id !== undefined ? { id: draft.id } : {}),
          title: draft.title.trim(),
          text: draft.text,
        });
        setDraft(EMPTY_DRAFT);
      }}
    >
      <DialogHeader>
        <DialogTitle>Prompt snippets</DialogTitle>
      </DialogHeader>
      <DialogPanel>
        <div className="grid gap-4">
          {snippets.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No snippets yet. Add one below, then pick it from the composer menu.
            </p>
          ) : (
            <ul className="grid gap-1">
              {snippets.map((snippet) => (
                <li
                  key={snippet.id}
                  data-selected={draft.id === snippet.id ? "true" : undefined}
                  className="flex items-center gap-2 rounded-md px-2 py-1.5 data-selected:bg-accent"
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">{snippet.title}</div>
                    <div className="truncate text-xs text-muted-foreground">{snippet.text}</div>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Edit ${snippet.title}`}
                    onClick={() => edit(snippet)}
                  >
                    <PencilIcon />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Delete ${snippet.title}`}
                    onClick={() => remove(snippet)}
                  >
                    <Trash2Icon />
                  </Button>
                </li>
              ))}
            </ul>
          )}
          <div className="grid gap-1.5">
            <Label htmlFor="prompt-snippet-title">{editing ? "Edit snippet" : "New snippet"}</Label>
            <Input
              id="prompt-snippet-title"
              value={draft.title}
              onChange={(event) => setDraft({ ...draft, title: event.target.value })}
              placeholder="Title shown in the menu"
            />
            <Textarea
              value={draft.text}
              onChange={(event) => setDraft({ ...draft, text: event.target.value })}
              placeholder="Text inserted into the composer"
              rows={5}
            />
          </div>
        </div>
      </DialogPanel>
      <DialogFooter>
        {editing ? (
          <Button type="button" variant="outline" onClick={() => setDraft(EMPTY_DRAFT)}>
            Cancel edit
          </Button>
        ) : (
          <DialogClose render={<Button type="button" variant="outline" />}>Close</DialogClose>
        )}
        <Button type="submit" disabled={!canSave}>
          {editing ? (
            "Save changes"
          ) : (
            <>
              <PlusIcon />
              Add snippet
            </>
          )}
        </Button>
      </DialogFooter>
    </form>
  );
}
