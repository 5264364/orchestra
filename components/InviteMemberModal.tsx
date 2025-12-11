import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext.tsx';
import { Team, UserRole } from '../types.ts';

interface InviteMemberModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSendInvite: (email: string, role: UserRole, teamId?: string) => void;
  teams: Team[];
}

export const InviteMemberModal: React.FC<InviteMemberModalProps> = ({ isOpen, onClose, onSendInvite, teams }) => {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('member');
  const [teamId, setTeamId] = useState<string>('');
  const { currentUser } = useAuth();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (email.trim()) {
      onSendInvite(email, role, teamId || undefined);
      onClose();
    }
  };

  if (!isOpen) return null;
  
  if (currentUser?.role !== 'manager' && currentUser?.role !== 'team-lead') {
      return null;
  }

  return (
    <div className="fixed inset-0 bg-black/70 z-30 flex items-center justify-center p-4">
      <div className="fixed inset-0" onClick={onClose}></div>
      <div className="relative bg-[#161B22] border border-gray-700/50 rounded-lg shadow-2xl z-40 w-full max-w-md p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <h2 className="text-xl font-bold mb-2">Invite Member</h2>
          <p className="text-sm text-gray-400 mb-2">
            Invite a new member to the project. You can set their initial role and team.
          </p>
          <div>
            <label htmlFor="inviteEmail" className="block text-sm font-medium text-gray-300 mb-1">Email Address</label>
            <input
              type="email"
              id="inviteEmail"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.com"
              className="w-full bg-[#0D1117] border border-gray-600 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
              required
              autoFocus
            />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
                <label htmlFor="inviteRole" className="block text-sm font-medium text-gray-300 mb-1">Role</label>
                 <select
                    id="inviteRole"
                    value={role}
                    onChange={e => setRole(e.target.value as UserRole)}
                    className="w-full bg-[#0D1117] border border-gray-600 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none capitalize"
                 >
                    <option value="member">Member</option>
                    <option value="team-lead">Team Lead</option>
                    {currentUser?.role === 'manager' && <option value="manager">Manager</option>}
                 </select>
            </div>
            <div>
                 <label htmlFor="inviteTeam" className="block text-sm font-medium text-gray-300 mb-1">Team</label>
                 <select
                    id="inviteTeam"
                    value={teamId}
                    onChange={e => setTeamId(e.target.value)}
                    className="w-full bg-[#0D1117] border border-gray-600 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                 >
                    <option value="">No Team</option>
                    {teams.map(team => <option key={team.id} value={team.id}>{team.name}</option>)}
                 </select>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={onClose} className="px-4 py-2 text-sm font-medium text-gray-300 bg-gray-700 rounded-md hover:bg-gray-600">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700">
              Send Invite
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};