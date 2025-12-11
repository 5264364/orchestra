import React, { useState, useEffect } from 'react';
import { PageHeader } from './PageHeader.tsx';
import { ArchivingSettings, UserPreferences } from '../types.ts';
import { ProtectedComponent } from './ProtectedComponent.tsx';
import { useAuth } from '../contexts/AuthContext.tsx';
import { updateUser } from '../services/firebaseService.ts';
import { Icon } from './Icons.tsx';
import { useLanguage } from '../contexts/LanguageContext.tsx';

interface SettingsPageProps {
    settings: ArchivingSettings;
    onSettingsChange: (newSettings: ArchivingSettings) => void;
}

const SettingsSection: React.FC<{ title: string; description: string; children: React.ReactNode }> = ({ title, description, children }) => (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start border-b border-gray-800 pb-8 mb-8">
        <div className="md:col-span-1">
            <h3 className="text-lg font-bold text-white">{title}</h3>
            <p className="text-sm text-gray-400 mt-1">{description}</p>
        </div>
        <div className="md:col-span-2 bg-[#161B22] border border-gray-700/50 rounded-lg p-6 space-y-4">
            {children}
        </div>
    </div>
);

const Toggle: React.FC<{ label: string; enabled: boolean; onToggle: () => void }> = ({ label, enabled, onToggle }) => (
    <div className="flex items-center justify-between group cursor-pointer" onClick={onToggle}>
        <span className="text-sm font-medium text-gray-300 group-hover:text-white transition-colors">{label}</span>
        <button
            type="button"
            className={`relative inline-flex items-center h-6 rounded-full w-11 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 focus:ring-offset-[#161B22] ${enabled ? 'bg-blue-600' : 'bg-gray-700'}`}
        >
            <span
                className={`inline-block w-4 h-4 transform bg-white rounded-full transition-transform ${enabled ? 'translate-x-6' : 'translate-x-1'}`}
            />
        </button>
    </div>
);

export const SettingsPage: React.FC<SettingsPageProps> = ({ settings, onSettingsChange }) => {
    const { currentUser } = useAuth();
    const { t, language, setLanguage } = useLanguage();
    
    // Profile State
    const [fullName, setFullName] = useState('');
    const [isSavingProfile, setIsSavingProfile] = useState(false);
    const [profileMessage, setProfileMessage] = useState({ type: '', text: '' });

    // Preferences State
    const [prefs, setPrefs] = useState<UserPreferences>({
        emailNotifications: { assignments: true, mentions: true, updates: false },
        language: 'en',
        viewDensity: 'comfortable'
    });

    useEffect(() => {
        if (currentUser) {
            setFullName(currentUser.name);
            if (currentUser.preferences) {
                setPrefs(currentUser.preferences);
            }
        }
    }, [currentUser]);

    const handleUpdateProfile = async () => {
        if (!currentUser || !fullName.trim()) return;
        setIsSavingProfile(true);
        setProfileMessage({ type: '', text: '' });
        
        try {
            await updateUser(currentUser.id, { name: fullName });
            setProfileMessage({ type: 'success', text: 'Profile updated successfully!' });
        } catch (error) {
            setProfileMessage({ type: 'error', text: 'Failed to update profile.' });
        } finally {
            setIsSavingProfile(false);
        }
    };

    const handlePreferenceChange = async (newPrefs: UserPreferences) => {
        setPrefs(newPrefs);
        
        // Specifically update context if language changes
        if (newPrefs.language !== language && (newPrefs.language === 'en' || newPrefs.language === 'it')) {
            setLanguage(newPrefs.language as 'en' | 'it');
        }

        if (currentUser) {
            try {
                await updateUser(currentUser.id, { preferences: newPrefs });
            } catch (e) {
                console.error("Failed to save preferences", e);
            }
        }
    };

    const toggleNotification = (key: keyof UserPreferences['emailNotifications']) => {
        const newPrefs = {
            ...prefs,
            emailNotifications: {
                ...prefs.emailNotifications,
                [key]: !prefs.emailNotifications[key]
            }
        };
        handlePreferenceChange(newPrefs);
    };

    if (!currentUser) return null;

    return (
        <div className="flex-1 flex flex-col h-full bg-[#0D1117] overflow-y-auto">
            <PageHeader title={t('settings.title')} subtitle={t('settings.subtitle')} />
            <main className="flex-grow p-6">
                <SettingsSection title={t('settings.profile')} description={t('settings.profile_desc')}>
                    <div className="flex items-center gap-4 mb-4">
                        <img src={currentUser.avatar} alt={currentUser.name} className="w-16 h-16 rounded-full border-2 border-gray-700" />
                        <div>
                            <p className="text-sm text-gray-400">Profile Picture</p>
                            <p className="text-xs text-gray-500">Managed via your auth provider</p>
                        </div>
                    </div>
                    <div>
                        <label htmlFor="name" className="block text-sm font-medium mb-1 text-gray-400">{t('settings.full_name')}</label>
                        <input 
                            type="text" 
                            id="name" 
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            className="w-full bg-[#0D1117] border border-gray-600 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none text-white" 
                        />
                    </div>
                    <div>
                        <label htmlFor="email" className="block text-sm font-medium mb-1 text-gray-400">{t('settings.email')}</label>
                        <input 
                            type="email" 
                            id="email" 
                            value={currentUser.email || ''} 
                            disabled
                            className="w-full bg-[#0D1117]/50 border border-gray-700 rounded-md px-3 py-2 text-sm text-gray-500 cursor-not-allowed" 
                        />
                    </div>
                    <div className="flex items-center justify-between mt-4">
                        <span className={`text-sm ${profileMessage.type === 'success' ? 'text-green-400' : 'text-red-400'}`}>
                            {profileMessage.text}
                        </span>
                        <button 
                            onClick={handleUpdateProfile} 
                            disabled={isSavingProfile}
                            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 transition-colors flex items-center gap-2"
                        >
                            {isSavingProfile && <Icon name="clock" className="w-4 h-4 animate-spin"/>}
                            {isSavingProfile ? t('settings.saving') : t('settings.update_profile')}
                        </button>
                    </div>
                </SettingsSection>

                <SettingsSection title={t('settings.notifications')} description={t('settings.notifications_desc')}>
                    <Toggle 
                        label={t('settings.notify_assignment')}
                        enabled={prefs.emailNotifications.assignments} 
                        onToggle={() => toggleNotification('assignments')} 
                    />
                    <Toggle 
                        label={t('settings.notify_mention')}
                        enabled={prefs.emailNotifications.mentions} 
                        onToggle={() => toggleNotification('mentions')} 
                    />
                    <Toggle 
                        label={t('settings.notify_update')}
                        enabled={prefs.emailNotifications.updates} 
                        onToggle={() => toggleNotification('updates')} 
                    />
                </SettingsSection>
                
                <SettingsSection title={t('settings.appearance')} description={t('settings.appearance_desc')}>
                     <div>
                        <label htmlFor="density" className="block text-sm font-medium mb-2 text-gray-300">{t('settings.density')}</label>
                        <div className="flex items-center gap-4">
                            <label className="flex items-center gap-2 cursor-pointer">
                                <input 
                                    type="radio" 
                                    name="density" 
                                    checked={prefs.viewDensity === 'comfortable'}
                                    onChange={() => handlePreferenceChange({ ...prefs, viewDensity: 'comfortable' })}
                                    className="text-blue-600 focus:ring-blue-500 bg-gray-700 border-gray-600"
                                />
                                <span className="text-sm text-gray-300">{t('settings.comfortable')}</span>
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer">
                                <input 
                                    type="radio" 
                                    name="density" 
                                    checked={prefs.viewDensity === 'compact'}
                                    onChange={() => handlePreferenceChange({ ...prefs, viewDensity: 'compact' })}
                                    className="text-blue-600 focus:ring-blue-500 bg-gray-700 border-gray-600"
                                />
                                <span className="text-sm text-gray-300">{t('settings.compact')}</span>
                            </label>
                        </div>
                     </div>
                     <div>
                        <label htmlFor="language" className="block text-sm font-medium mb-1 text-gray-400">{t('settings.language')}</label>
                        <select 
                            id="language" 
                            value={prefs.language}
                            onChange={(e) => handlePreferenceChange({ ...prefs, language: e.target.value })}
                            className="w-full bg-[#0D1117] border border-gray-600 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none text-white"
                        >
                            <option value="en">English</option>
                            <option value="it">Italiano</option>
                        </select>
                    </div>
                </SettingsSection>

                <ProtectedComponent allowedRoles={['manager']}>
                    <SettingsSection title={t('settings.admin_archiving')} description={t('settings.admin_archiving_desc')}>
                        <Toggle 
                            label={t('settings.enable_archiving')}
                            enabled={settings.enabled} 
                            onToggle={() => onSettingsChange({ ...settings, enabled: !settings.enabled })} 
                        />
                        <div className={`mt-4 transition-opacity ${!settings.enabled ? 'opacity-50 pointer-events-none' : ''}`}>
                            <label htmlFor="archiveDays" className="block text-sm font-medium mb-1 text-gray-400">{t('settings.archive_days')}</label>
                            <div className="flex items-center gap-2">
                                <input 
                                    type="number" 
                                    id="archiveDays" 
                                    value={settings.archiveAfterDays}
                                    onChange={(e) => onSettingsChange({ ...settings, archiveAfterDays: parseInt(e.target.value, 10) || 0 })}
                                    min="1"
                                    className="w-24 bg-[#0D1117] border border-gray-600 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none text-white" 
                                />
                                <span className="text-sm text-gray-300">{t('settings.days')}</span>
                            </div>
                        </div>
                    </SettingsSection>
                </ProtectedComponent>
            </main>
        </div>
    );
};
