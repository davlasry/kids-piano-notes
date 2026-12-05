export type NoteId = 'C' | 'D' | 'E' | 'F' | 'G' | 'A' | 'B'

export interface Note {
  id: NoteId
  solfege: string
  color: string
  midi: number
}

export const NOTES: Note[] = [
  { id: 'C', solfege: 'Do', color: '#FF5A5F', midi: 60 },
  { id: 'D', solfege: 'Re', color: '#FF9F1C', midi: 62 },
  { id: 'E', solfege: 'Mi', color: '#FFD23F', midi: 64 },
  { id: 'F', solfege: 'Fa', color: '#3DDC84', midi: 65 },
  { id: 'G', solfege: 'Sol', color: '#2EC4B6', midi: 67 },
  { id: 'A', solfege: 'La', color: '#4D96FF', midi: 69 },
  { id: 'B', solfege: 'Si', color: '#9B5DE5', midi: 71 },
]
