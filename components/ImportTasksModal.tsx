import React, { useState } from 'react';
import { Task, Priority } from '../types.ts';
import { Icon } from './Icons.tsx';

interface ImportTasksModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (tasks: Partial<Task>[]) => void;
}

export const ImportTasksModal: React.FC<ImportTasksModalProps> = ({ isOpen, onClose, onImport }) => {
  const [csvContent, setCsvContent] = useState('');
  const [parsedTasks, setParsedTasks] = useState<Partial<Task>[]>([]);
  const [step, setStep] = useState<'upload' | 'preview'>('upload');

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (evt) => {
        if (evt.target?.result) {
          const content = evt.target.result as string;
          setCsvContent(content);
          parseCSV(content);
          setStep('preview');
        }
      };
      reader.readAsText(file);
    }
  };

  const parseCSV = (content: string) => {
    const lines = content.split(/\r?\n/).filter(line => line.trim() !== '');
    if (lines.length < 2) return;

    const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
    const tasks: Partial<Task>[] = [];

    for (let i = 1; i < lines.length; i++) {
        // Basic split, might break with commas in quotes, but good for MVP
        const values = lines[i].split(',').map(v => v.trim().replace(/^"(.*)"$/, '$1'));
        
        if (values.length === headers.length) {
            const task: any = {};
            headers.forEach((header, index) => {
                const value = values[index];
                if (header === 'title') task.title = value;
                else if (header === 'description') task.description = value;
                else if (header === 'priority') {
                    const p = value.toLowerCase();
                    if (['low', 'medium', 'high', 'urgent'].includes(p)) task.priority = p;
                    else task.priority = 'medium';
                }
                else if (header === 'status') {
                    // Mapping status logic would need column IDs, for now assume import goes to Inbox/ToDo
                }
            });
            
            if (task.title) {
                // Set defaults
                if (!task.priority) task.priority = 'medium';
                if (!task.description) task.description = '';
                tasks.push(task);
            }
        }
    }
    setParsedTasks(tasks);
  };

  const handleImport = () => {
    onImport(parsedTasks);
    onClose();
    setStep('upload');
    setCsvContent('');
    setParsedTasks([]);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0" onClick={onClose}></div>
      <div className="relative bg-[#161B22] border border-gray-700/50 rounded-lg shadow-2xl z-50 w-full max-w-2xl p-6">
        <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold">Import Tasks from CSV</h2>
            <button onClick={onClose}><Icon name="x" className="w-5 h-5 text-gray-400 hover:text-white"/></button>
        </div>

        {step === 'upload' ? (
            <div className="space-y-4">
                <p className="text-sm text-gray-400">
                    Upload a CSV file with headers: <code className="bg-gray-800 px-1 rounded">Title, Description, Priority</code>
                </p>
                <div className="border-2 border-dashed border-gray-700 rounded-lg p-10 text-center hover:bg-gray-800/30 transition-colors">
                    <input 
                        type="file" 
                        accept=".csv" 
                        onChange={handleFileUpload} 
                        className="hidden" 
                        id="csvInput"
                    />
                    <label htmlFor="csvInput" className="cursor-pointer flex flex-col items-center gap-2">
                        <Icon name="upload" className="w-10 h-10 text-blue-500" />
                        <span className="text-blue-400 font-medium">Click to upload CSV</span>
                    </label>
                </div>
                <div className="text-xs text-gray-500 mt-2">
                    Example:<br/>
                    Title, Description, Priority<br/>
                    Fix Login Bug, Users cannot login on mobile, Urgent<br/>
                    Update Homepage, Change hero image, Low
                </div>
            </div>
        ) : (
            <div className="space-y-4">
                <p className="text-sm text-gray-300">Found {parsedTasks.length} tasks to import.</p>
                <div className="max-h-60 overflow-y-auto border border-gray-700 rounded-lg">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-gray-800 text-gray-400 sticky top-0">
                            <tr>
                                <th className="p-2">Title</th>
                                <th className="p-2">Priority</th>
                                <th className="p-2">Description</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-700">
                            {parsedTasks.slice(0, 10).map((t, i) => (
                                <tr key={i}>
                                    <td className="p-2 font-medium">{t.title}</td>
                                    <td className="p-2 capitalize">{t.priority}</td>
                                    <td className="p-2 text-gray-500 truncate max-w-xs">{t.description}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {parsedTasks.length > 10 && <div className="p-2 text-center text-xs text-gray-500">...and {parsedTasks.length - 10} more</div>}
                </div>
                <div className="flex justify-end gap-3 pt-2">
                    <button onClick={() => setStep('upload')} className="px-4 py-2 text-sm bg-gray-700 rounded-md hover:bg-gray-600">Back</button>
                    <button onClick={handleImport} className="px-4 py-2 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700">Import {parsedTasks.length} Tasks</button>
                </div>
            </div>
        )}
      </div>
    </div>
  );
};