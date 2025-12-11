import React, { useState, useEffect } from 'react';
import { Icon } from './Icons.tsx';

interface NoteItem {
  id: string;
  text: string;
  completed: boolean;
}

export const QuickNotes: React.FC = () => {
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [newNoteText, setNewNoteText] = useState('');

  useEffect(() => {
    try {
      const savedNotes = localStorage.getItem('quickNotesList');
      if (savedNotes) {
        setNotes(JSON.parse(savedNotes));
      }
    } catch (error) {
      console.error("Failed to parse quick notes from localStorage", error);
      setNotes([]);
    }
  }, []);

  const saveNotes = (newNotes: NoteItem[]) => {
    setNotes(newNotes);
    localStorage.setItem('quickNotesList', JSON.stringify(newNotes));
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNoteText.trim()) return;
    const newNote: NoteItem = {
      id: `note-${Date.now()}`,
      text: newNoteText,
      completed: false,
    };
    saveNotes([...notes, newNote]);
    setNewNoteText('');
  };

  const handleToggleNote = (noteId: string) => {
    const newNotes = notes.map(note =>
      note.id === noteId ? { ...note, completed: !note.completed } : note
    );
    saveNotes(newNotes);
  };
  
  const handleDeleteNote = (noteId: string) => {
    const newNotes = notes.filter(note => note.id !== noteId);
    saveNotes(newNotes);
  };

  return (
    <div className="bg-[#161B22] border border-gray-800 rounded-lg p-5 flex flex-col h-full">
      <h3 className="text-lg font-semibold text-white mb-3">Quick Checklist</h3>
      <div className="flex-grow space-y-2 overflow-y-auto pr-2 min-h-[150px] max-h-[200px]">
        {notes.map(note => (
            <div key={note.id} className="flex items-center gap-3 group">
                <input
                  type="checkbox"
                  id={note.id}
                  checked={note.completed}
                  onChange={() => handleToggleNote(note.id)}
                  className="w-4 h-4 rounded bg-gray-700 border-gray-600 text-blue-600 focus:ring-blue-500 shrink-0 cursor-pointer"
                />
                <label 
                  htmlFor={note.id}
                  className={`flex-grow text-sm cursor-pointer ${note.completed ? 'line-through text-gray-500' : 'text-gray-300'}`}
                >
                  {note.text}
                </label>
                <button 
                  onClick={() => handleDeleteNote(note.id)} 
                  className="text-gray-500 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <Icon name="x" className="w-4 h-4" />
                </button>
            </div>
        ))}
        {notes.length === 0 && <p className="text-sm text-gray-500 text-center pt-8">Add a note to your list.</p>}
      </div>
      <form onSubmit={handleAddNote} className="flex items-center gap-2 mt-3 flex-shrink-0">
        <input
          type="text"
          value={newNoteText}
          onChange={(e) => setNewNoteText(e.target.value)}
          placeholder="Add a to-do..."
          className="w-full bg-[#0D1117] border border-gray-600 rounded-md px-3 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
        />
        <button type="submit" className="px-3 py-1.5 text-sm font-medium text-white bg-gray-700 rounded-md hover:bg-gray-600 shrink-0">
          Add
        </button>
      </form>
    </div>
  );
};