import React, { useState, useEffect } from 'react';
// Fix: Add file extension to import path.
import { CustomView } from '../types.ts';

interface SaveViewModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (name: string, isUpdate: boolean) => void;
    existingView: CustomView | null;
}

export const SaveViewModal: React.FC<SaveViewModalProps> = ({ isOpen, onClose, onSave, existingView }) => {
    const [viewName, setViewName] = useState('');
    const [isUpdate, setIsUpdate] = useState(false);

    useEffect(() => {
        if (isOpen) {
            if (existingView) {
                setViewName(existingView.name);
                setIsUpdate(true);
            } else {
                setViewName('');
                setIsUpdate(false);
            }
        }
    }, [isOpen, existingView]);

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault();
        if (!viewName.trim()) return;
        onSave(viewName, isUpdate);
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/70 z-30 flex items-center justify-center p-4">
            <div className="fixed inset-0" onClick={onClose}></div>
            <div className="relative bg-[#161B22] border border-gray-700/50 rounded-lg shadow-2xl z-40 w-full max-w-sm p-6">
                <form onSubmit={handleSave}>
                    <h2 className="text-xl font-bold mb-4">Save View</h2>
                    <p className="text-sm text-gray-400 mb-4">Save your current filters, sorting, and grouping settings for quick access later.</p>
                    
                    {existingView && (
                        <div className="flex items-center gap-4 mb-4">
                            <button type="button" onClick={() => setIsUpdate(true)} className={`text-sm py-1 px-3 rounded-md ${isUpdate ? 'bg-blue-600 text-white' : 'bg-gray-700'}`}>Update "{existingView.name}"</button>
                            <button type="button" onClick={() => {setIsUpdate(false); setViewName('')}} className={`text-sm py-1 px-3 rounded-md ${!isUpdate ? 'bg-blue-600 text-white' : 'bg-gray-700'}`}>Save as New</button>
                        </div>
                    )}
                    
                    <div>
                        <label htmlFor="viewName" className="block text-sm font-medium text-gray-300 mb-1">View Name</label>
                        <input
                            type="text"
                            id="viewName"
                            value={viewName}
                            onChange={(e) => setViewName(e.target.value)}
                            placeholder="e.g., My Urgent Tasks"
                            className="w-full bg-[#0D1117] border border-gray-600 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                            required
                            autoFocus
                        />
                    </div>
                    <div className="flex justify-end gap-3 pt-6">
                        <button type="button" onClick={onClose} className="px-4 py-2 text-sm font-medium text-gray-300 bg-gray-700 rounded-md hover:bg-gray-600">
                            Cancel
                        </button>
                        <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700">
                           {isUpdate ? 'Save Changes' : 'Create View'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
