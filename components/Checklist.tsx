import React, { useState, useMemo } from 'react';
import { ChecklistItem } from '../types.ts';
import { Icon } from './Icons.tsx';

interface ChecklistProps {
  items: ChecklistItem[];
  onUpdate: (newItems: ChecklistItem[]) => void;
}

export const Checklist: React.FC<ChecklistProps> = ({ items, onUpdate }) => {
  const [newItemText, setNewItemText] = useState('');

  const completedCount = useMemo(() => items.filter(item => item.completed).length, [items]);
  const progress = items.length > 0 ? (completedCount / items.length) * 100 : 0;

  const handleToggleItem = (itemId: string) => {
    const newItems = items.map(item =>
      item.id === itemId ? { ...item, completed: !item.completed } : item
    );
    onUpdate(newItems);
  };

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemText.trim()) return;
    const newItem: ChecklistItem = {
      id: `checklist-item-${Date.now()}`,
      text: newItemText,
      completed: false,
    };
    onUpdate([...items, newItem]);
    setNewItemText('');
  };

  const handleDeleteItem = (itemId: string) => {
    const newItems = items.filter(item => item.id !== itemId);
    onUpdate(newItems);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold text-gray-200">Checklist</h3>
        <span className="text-sm text-gray-400">{completedCount} / {items.length}</span>
      </div>
      
      {/* Progress Bar */}
      <div className="w-full bg-gray-700 rounded-full h-2">
        <div 
          className="bg-blue-500 h-2 rounded-full transition-all duration-300"
          style={{ width: `${progress}%` }}
        ></div>
      </div>
      
      {/* Checklist Items */}
      <div className="space-y-2 max-h-48 overflow-y-auto pr-2">
        {items.map(item => (
          <div key={item.id} className="flex items-center gap-3 group">
            <input
              type="checkbox"
              id={item.id}
              checked={item.completed}
              onChange={() => handleToggleItem(item.id)}
              className="w-4 h-4 rounded bg-gray-700 border-gray-600 text-blue-600 focus:ring-2 focus:ring-blue-500 shrink-0"
            />
            <label 
              htmlFor={item.id}
              className={`flex-grow text-sm cursor-pointer ${item.completed ? 'line-through text-gray-500' : 'text-gray-300'}`}
            >
              {item.text}
            </label>
            <button 
              onClick={() => handleDeleteItem(item.id)} 
              className="text-gray-500 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <Icon name="x" className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      {/* Add New Item Form */}
      <form onSubmit={handleAddItem} className="flex items-center gap-2">
        <input
          type="text"
          value={newItemText}
          onChange={(e) => setNewItemText(e.target.value)}
          placeholder="Add an item"
          className="w-full bg-[#0D1117] border border-gray-600 rounded-md px-3 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
        />
        <button type="submit" className="px-3 py-1.5 text-sm font-medium text-white bg-gray-700 rounded-md hover:bg-gray-600">
          Add
        </button>
      </form>
    </div>
  );
};