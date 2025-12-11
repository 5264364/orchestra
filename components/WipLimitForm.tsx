import React, { useState } from 'react';

interface WipLimitFormProps {
  currentLimit?: number;
  onSave: (limit: number | null) => void;
  onCancel: () => void;
}

export const WipLimitForm: React.FC<WipLimitFormProps> = ({ currentLimit, onSave, onCancel }) => {
  const [limit, setLimit] = useState(currentLimit ? String(currentLimit) : '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numLimit = limit.trim() === '' ? null : parseInt(limit, 10);
    if (numLimit === null || (!isNaN(numLimit) && numLimit >= 0)) {
        onSave(numLimit);
    }
  };

  const handleClear = () => {
    onSave(null);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label htmlFor="wipLimit" className="block text-sm font-medium text-gray-300 mb-1">Work-In-Progress Limit</label>
        <input
          type="number"
          id="wipLimit"
          min="0"
          value={limit}
          onChange={(e) => setLimit(e.target.value)}
          placeholder="e.g., 5"
          className="w-full bg-[#0D1117] border border-gray-600 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
          autoFocus
        />
        <p className="text-xs text-gray-500 mt-2">Set a maximum number of tasks for this column. Leave blank or set to 0 to disable.</p>
      </div>
      <div className="flex justify-between items-center pt-4">
         <button type="button" onClick={handleClear} className="px-4 py-2 text-sm font-medium text-red-400 bg-transparent rounded-md hover:bg-red-900/50">
          Clear Limit
        </button>
        <div className="flex gap-3">
            <button type="button" onClick={onCancel} className="px-4 py-2 text-sm font-medium text-gray-300 bg-gray-700 rounded-md hover:bg-gray-600">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700">
              Save Limit
            </button>
        </div>
      </div>
    </form>
  );
};