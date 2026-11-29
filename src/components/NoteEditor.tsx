import { useState } from 'react'
import { NOTE_MAX_LENGTH, useSaveRecipeNote } from '../data/notes'
import { Button } from './ui'

/** Personal note per recipe, e.g. «nächstes Mal weniger Chili». Empty text deletes the note. */
export function NoteEditor({
  recipeId,
  initialNote,
  label = 'Deine Notiz',
}: {
  recipeId: string
  initialNote: string
  label?: string
}) {
  const save = useSaveRecipeNote()
  const [text, setText] = useState(initialNote)
  const [savedText, setSavedText] = useState(initialNote)
  const dirty = text.trim() !== savedText.trim()
  const id = `note-${recipeId}`

  async function handleSave() {
    await save.mutateAsync({ recipeId, note: text })
    setSavedText(text)
  }

  return (
    <div className="flex flex-col gap-3">
      <label htmlFor={id} className="font-bold">
        {label}
      </label>
      <textarea
        id={id}
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={NOTE_MAX_LENGTH}
        rows={3}
        placeholder="z.B. nächstes Mal weniger Chili, Reis 2 Min länger"
        className="min-h-24 rounded-2xl bg-card p-4 text-base ring-1 ring-line outline-none focus:ring-2 focus:ring-ink"
      />
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm text-ink-muted" aria-live="polite">
          {save.isError ? 'Nicht gespeichert, versuche es nochmals.' : !dirty && savedText ? 'Gespeichert' : ''}
        </span>
        <Button variant="secondary" onClick={() => void handleSave()} disabled={!dirty || save.isPending}>
          {save.isPending ? 'Speichert …' : 'Notiz speichern'}
        </Button>
      </div>
    </div>
  )
}
