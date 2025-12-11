import React, { useState, useEffect } from 'react';

interface ColumnFormProps {
  onSave: (name: string) => void;
  onCancel: () => void;
  initialName?: string;
}

export const ColumnForm: React.FC<ColumnFormProps> = ({ onSave, onCancel, initialName = '' }) => {
  const [name, setName] = useState(initialName);

  useEffect(() => {
      setName(initialName);
  }, [initialName]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave(name);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label htmlFor="columnName" className="block text-sm font-medium text-gray-300 mb-1">Column Name</label>
        <input
          type="text"
          id="columnName"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g., Blocked"
          className="w-full bg-[#0D1117] border border-gray-600 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
          required
          autoFocus
        />
      </div>
      <div className="flex justify-end gap-3 pt-4">
        <button type="button" onClick={onCancel} className="px-4 py-2 text-sm font-medium text-gray-300 bg-gray-700 rounded-md hover:bg-gray-600">
          Cancel
        </button>
        <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700">
          {initialName ? 'Save Changes' : 'Create Column'}
        </button>
      </div>
    </form>
  );
};