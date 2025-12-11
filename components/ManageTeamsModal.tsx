import React, { useState, useEffect } from 'react';
import { Team } from '../types.ts';
import { Icon } from './Icons.tsx';

interface ManageTeamsModalProps {
  isOpen: boolean;
  onClose: () => void;
  teams: Team[];
  onAddTeam: (name: string) => void;
  onUpdateTeam: (teamId: string, updates: Partial<Team>) => void;
  onDeleteTeam: (teamId: string) => void;
}

export const ManageTeamsModal: React.FC<ManageTeamsModalProps> = ({ 
    isOpen, onClose, teams, onAddTeam, onUpdateTeam, onDeleteTeam 
}) => {
  const [newTeamName, setNewTeamName] = useState('');
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');

  const handleAdd = (e: React.FormEvent) => {
      e.preventDefault();
      if (!newTeamName.trim()) return;
      onAddTeam(newTeamName.trim());
      setNewTeamName('');
  };

  const startEdit = (team: Team) => {
      setEditingTeamId(team.id);
      setEditName(team.name);
  };

  const saveEdit = (teamId: string) => {
      if (editName.trim()) {
          onUpdateTeam(teamId, { name: editName.trim() });
      }
      setEditingTeamId(null);
      setEditName('');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0" onClick={onClose}></div>
      <div className="relative bg-[#161B22] border border-gray-700/50 rounded-lg shadow-2xl z-50 w-full max-w-md p-6">
        <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold">Manage Teams</h2>
            <button onClick={onClose}><Icon name="x" className="w-5 h-5 text-gray-400 hover:text-white" /></button>
        </div>

        <div className="space-y-3 mb-6 max-h-60 overflow-y-auto">
            {teams.map(team => (
                <div key={team.id} className="flex items-center justify-between p-2 bg-gray-800/50 rounded-md">
                    {editingTeamId === team.id ? (
                        <div className="flex items-center gap-2 flex-grow">
                            <input 
                                type="text" 
                                value={editName} 
                                onChange={e => setEditName(e.target.value)}
                                className="bg-[#0D1117] border border-gray-600 rounded px-2 py-1 text-sm flex-grow focus:outline-none focus:border-blue-500"
                                autoFocus
                                onKeyDown={e => e.key === 'Enter' && saveEdit(team.id)}
                            />
                            <button onClick={() => saveEdit(team.id)} className="text-green-400 hover:text-green-300"><Icon name="check-badge" className="w-5 h-5"/></button>
                            <button onClick={() => setEditingTeamId(null)} className="text-gray-400 hover:text-gray-300"><Icon name="x" className="w-5 h-5"/></button>
                        </div>
                    ) : (
                        <>
                            <span className="font-medium text-sm text-gray-200">{team.name}</span>
                            <div className="flex items-center gap-2">
                                <button onClick={() => startEdit(team)} className="p-1 text-gray-400 hover:text-blue-400">
                                    <Icon name="cog" className="w-4 h-4" />
                                </button>
                                <button onClick={() => onDeleteTeam(team.id)} className="p-1 text-gray-400 hover:text-red-400">
                                    <Icon name="trash" className="w-4 h-4" />
                                </button>
                            </div>
                        </>
                    )}
                </div>
            ))}
            {teams.length === 0 && <p className="text-sm text-gray-500 text-center">No teams defined.</p>}
        </div>

        <form onSubmit={handleAdd} className="border-t border-gray-700 pt-4">
            <label className="block text-xs font-medium text-gray-400 mb-2">Add New Team</label>
            <div className="flex gap-2">
                <input 
                    type="text" 
                    value={newTeamName} 
                    onChange={e => setNewTeamName(e.target.value)}
                    placeholder="e.g. Sales" 
                    className="flex-grow bg-[#0D1117] border border-gray-600 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
                <button type="submit" disabled={!newTeamName.trim()} className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm font-medium disabled:opacity-50">Add</button>
            </div>
        </form>
      </div>
    </div>
  );
};