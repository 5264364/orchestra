import React, { createContext, useState, useContext, ReactNode, useEffect } from 'react';

type Language = 'en' | 'it';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const translations: Record<Language, Record<string, string>> = {
  en: {
    // Sidebar
    'nav.dashboard': 'Dashboard',
    'nav.my_work': 'My Work',
    'nav.board': 'Board',
    'nav.all_tasks': 'All Tasks',
    'nav.inbox': 'Inbox',
    'nav.projects': 'Projects',
    'nav.team': 'Team',
    'nav.chat': 'Chat',
    'nav.reports': 'Reports',
    'nav.settings': 'Settings',
    'nav.logout': 'Logout',

    // Header & Common
    'header.welcome': "Welcome back, here's your project overview.",
    'header.all_tasks_sub': 'View, group, and manage all tasks across projects.',
    'header.projects_sub': "Manage all your team's projects.",
    'header.team_sub': 'Manage your team members and roles.',
    'header.inbox_sub': 'Notifications about your tasks and projects.',
    'header.reports_sub': 'Executive overview of performance, budget, and productivity.',
    'header.my_work_sub': "Your personal command center to focus on what's important.",
    'common.new': 'New',
    'common.save': 'Save',
    'common.cancel': 'Cancel',
    'common.delete': 'Delete',
    'common.edit': 'Edit',
    'common.create': 'Create',
    'common.search': 'Search...',
    'common.grid_view': 'Grid View',
    'common.list_view': 'List View',
    'common.export_csv': 'Export CSV',
    'common.export_pdf': 'Export PDF',

    // Dashboard
    'dashboard.todo': 'To Do',
    'dashboard.in_progress': 'In Progress',
    'dashboard.in_review': 'In Review',
    'dashboard.done': 'Done',
    'dashboard.todays_focus': "Today's Focus",
    'dashboard.team_load': 'Team Load',
    'dashboard.bottlenecks': 'Potential Bottlenecks',
    'dashboard.tasks_for_review': 'Tasks for Review',
    'dashboard.quick_checklist': 'Quick Checklist',
    
    // Kanban
    'kanban.add_column': 'Add New Column',
    'kanban.filtered_msg': 'Showing tasks in specific columns from dashboard.',
    'kanban.clear_filter': 'Clear Column Filter',

    // Tasks Page
    'tasks.tab.assigned': 'Assigned to Me',
    'tasks.tab.created': 'Created by Me',
    'tasks.tab.private': 'Private',
    'tasks.tab.archived': 'Archived',
    'tasks.col.id': 'ID',
    'tasks.col.title': 'Title',
    'tasks.col.status': 'Status',
    'tasks.col.priority': 'Priority',
    'tasks.col.due_date': 'Due Date',
    'tasks.col.assignees': 'Assignees',
    'tasks.col.project': 'Project',
    'tasks.col.creator': 'Creator',
    'tasks.col.last_modified': 'Last Modified',
    'tasks.no_match': 'No tasks match your current filters.',
    'tasks.try_clearing': 'Try modifying your search or clearing the filters.',

    // Projects Page
    'projects.new_project': 'New Project',
    'projects.filter_all': 'All Projects',
    'projects.filter_mine': 'My Projects',
    'projects.search_placeholder': 'Search projects or tags...',
    'projects.sort_by': 'Sort By:',
    'projects.sort.recent': 'Last Updated',
    'projects.sort.deadline': 'Deadline (Urgency)',
    'projects.sort.budget': 'Highest Budget',
    'projects.view_roadmap': 'Roadmap View',
    'projects.status.on_track': 'On Track',
    'projects.status.at_risk': 'At Risk',
    'projects.status.off_track': 'Off Track',
    'projects.status.on_hold': 'On Hold',
    'projects.status.completed': 'Completed',
    'projects.create_new': 'Create New Project',
    'projects.start_template': 'Start from scratch or template',
    'projects.table.project': 'Project',
    'projects.table.status': 'Status',
    'projects.table.progress': 'Progress',
    'projects.table.timeline': 'Timeline',
    'projects.table.team': 'Team',
    'projects.table.tags': 'Tags',
    'projects.est_cost': 'Est. Cost',

    // Team Page
    'team.manage_teams': 'Manage Teams',
    'team.invite_member': 'Invite Member',
    'team.view_workload': 'Workload View',
    'team.filter_team': 'Filter by team:',
    'team.filter_skill': 'Filter by skill:',
    'team.all_teams': 'All Teams',
    'team.all_skills': 'All Skills',
    'team.active_tasks': 'active tasks',
    'team.col.member': 'Member',
    'team.col.active': 'Active Tasks',
    'team.col.in_progress': 'In Progress',
    'team.col.completed_7d': 'Completed (7d)',
    'team.col.workload': 'Workload',

    // My Work
    'mywork.overdue': 'Overdue',
    'mywork.due_today': 'Due Today',
    'mywork.due_week': 'Due This Week',
    'mywork.waiting_review': 'Waiting for Review',
    'mywork.recent': 'Recently Assigned',
    'mywork.all_caught_up': "You're all caught up!",
    'mywork.no_tasks': 'No tasks require your immediate attention.',

    // Inbox
    'inbox.active': 'Active',
    'inbox.archived': 'Archived',
    'inbox.mark_all_read': 'Mark all as read',
    'inbox.archive_read': 'Archive read',
    'inbox.empty_active': 'All caught up!',
    'inbox.empty_active_desc': 'Your inbox is empty.',
    'inbox.empty_archived': 'No archived notifications',
    'inbox.empty_archived_desc': 'Your archive is currently empty.',

    // Reports
    'reports.subtitle': 'Executive overview of performance, budget, and productivity.',
    'reports.velocity': 'Velocity (Avg/Week)',
    'reports.velocity_desc': 'Based on last 30 days activity',
    'reports.on_time': 'On-Time Delivery',
    'reports.on_time_desc': 'Tasks completed before due date',
    'reports.accuracy': 'Time Accuracy',
    'reports.accuracy_desc': 'Actual Hours / Estimated Hours',
    'reports.budget_burn': 'Budget Burn (Mo)',
    'reports.budget_burn_desc': 'Total cost accumulated this month',
    'reports.chart_activity': 'Activity Trend (Last 30 Days)',
    'reports.chart_financial': 'Financial Overview (Top Projects)',
    'reports.chart_workload': 'Workload Distribution (Estimated Hours)',

    // Settings
    'settings.title': 'Settings',
    'settings.subtitle': 'Manage your account and application preferences.',
    'settings.profile': 'Profile',
    'settings.profile_desc': 'Update your personal information visible to the team.',
    'settings.full_name': 'Full Name',
    'settings.email': 'Email Address',
    'settings.update_profile': 'Update Profile',
    'settings.saving': 'Saving...',
    'settings.notifications': 'Notifications',
    'settings.notifications_desc': 'Choose when you want to receive email alerts.',
    'settings.notify_assignment': "When I'm assigned a task",
    'settings.notify_mention': "When I'm mentioned in a comment",
    'settings.notify_update': "Daily digest of project updates",
    'settings.appearance': 'Appearance',
    'settings.appearance_desc': 'Customize how the application looks for you.',
    'settings.density': 'Default View Density',
    'settings.comfortable': 'Comfortable',
    'settings.compact': 'Compact',
    'settings.language': 'Language',
    'settings.admin_archiving': 'Task Archiving (Admin)',
    'settings.admin_archiving_desc': 'Global settings for automatically cleaning up old tasks.',
    'settings.enable_archiving': 'Enable auto-archiving',
    'settings.archive_days': 'Archive "Done" tasks after',
    'settings.days': 'days',
  },
  it: {
    // Sidebar
    'nav.dashboard': 'Dashboard',
    'nav.my_work': 'Il Mio Lavoro',
    'nav.board': 'Board',
    'nav.all_tasks': 'Tutti i Task',
    'nav.inbox': 'Posta',
    'nav.projects': 'Progetti',
    'nav.team': 'Team',
    'nav.chat': 'Chat',
    'nav.reports': 'Report',
    'nav.settings': 'Impostazioni',
    'nav.logout': 'Esci',

    // Header & Common
    'header.welcome': "Bentornato, ecco la panoramica dei tuoi progetti.",
    'header.all_tasks_sub': 'Visualizza, raggruppa e gestisci tutti i task.',
    'header.projects_sub': "Gestisci tutti i progetti del tuo team.",
    'header.team_sub': 'Gestisci i membri del team e i ruoli.',
    'header.inbox_sub': 'Notifiche sui tuoi task e progetti.',
    'header.reports_sub': 'Panoramica esecutiva su performance, budget e produttività.',
    'header.my_work_sub': "Il tuo centro di comando personale per concentrarti su ciò che conta.",
    'common.new': 'Nuovo',
    'common.save': 'Salva',
    'common.cancel': 'Annulla',
    'common.delete': 'Elimina',
    'common.edit': 'Modifica',
    'common.create': 'Crea',
    'common.search': 'Cerca...',
    'common.grid_view': 'Vista Griglia',
    'common.list_view': 'Vista Lista',
    'common.export_csv': 'Esporta CSV',
    'common.export_pdf': 'Esporta PDF',

    // Dashboard
    'dashboard.todo': 'Da Fare',
    'dashboard.in_progress': 'In Corso',
    'dashboard.in_review': 'In Revisione',
    'dashboard.done': 'Fatto',
    'dashboard.todays_focus': "Focus di Oggi",
    'dashboard.team_load': 'Carico Team',
    'dashboard.bottlenecks': 'Colli di Bottiglia',
    'dashboard.tasks_for_review': 'Task in Revisione',
    'dashboard.quick_checklist': 'Checklist Rapida',

    // Kanban
    'kanban.add_column': 'Aggiungi Colonna',
    'kanban.filtered_msg': 'Visualizzazione task filtrati dalla dashboard.',
    'kanban.clear_filter': 'Rimuovi filtro',

    // Tasks Page
    'tasks.tab.assigned': 'Assegnati a me',
    'tasks.tab.created': 'Creati da me',
    'tasks.tab.private': 'Privati',
    'tasks.tab.archived': 'Archiviati',
    'tasks.col.id': 'ID',
    'tasks.col.title': 'Titolo',
    'tasks.col.status': 'Stato',
    'tasks.col.priority': 'Priorità',
    'tasks.col.due_date': 'Scadenza',
    'tasks.col.assignees': 'Assegnatari',
    'tasks.col.project': 'Progetto',
    'tasks.col.creator': 'Creatore',
    'tasks.col.last_modified': 'Ultima Modifica',
    'tasks.no_match': 'Nessun task corrisponde ai filtri correnti.',
    'tasks.try_clearing': 'Prova a modificare la ricerca o a rimuovere i filtri.',

    // Projects Page
    'projects.new_project': 'Nuovo Progetto',
    'projects.filter_all': 'Tutti i Progetti',
    'projects.filter_mine': 'Miei Progetti',
    'projects.search_placeholder': 'Cerca progetti o tag...',
    'projects.sort_by': 'Ordina per:',
    'projects.sort.recent': 'Ultimo Aggiornamento',
    'projects.sort.deadline': 'Scadenza (Urgenza)',
    'projects.sort.budget': 'Budget Più Alto',
    'projects.view_roadmap': 'Vista Roadmap',
    'projects.status.on_track': 'In Linea',
    'projects.status.at_risk': 'A Rischio',
    'projects.status.off_track': 'Fuori Pista',
    'projects.status.on_hold': 'In Pausa',
    'projects.status.completed': 'Completato',
    'projects.create_new': 'Crea Nuovo Progetto',
    'projects.start_template': 'Inizia da zero o usa un template',
    'projects.table.project': 'Progetto',
    'projects.table.status': 'Stato',
    'projects.table.progress': 'Progresso',
    'projects.table.timeline': 'Tempistica',
    'projects.table.team': 'Team',
    'projects.table.tags': 'Tag',
    'projects.est_cost': 'Costo Est.',

    // Team Page
    'team.manage_teams': 'Gestisci Team',
    'team.invite_member': 'Invita Membro',
    'team.view_workload': 'Vista Carico',
    'team.filter_team': 'Filtra per team:',
    'team.filter_skill': 'Filtra per skill:',
    'team.all_teams': 'Tutti i Team',
    'team.all_skills': 'Tutte le Skill',
    'team.active_tasks': 'task attivi',
    'team.col.member': 'Membro',
    'team.col.active': 'Task Attivi',
    'team.col.in_progress': 'In Corso',
    'team.col.completed_7d': 'Completati (7gg)',
    'team.col.workload': 'Carico',

    // My Work
    'mywork.overdue': 'Scaduti',
    'mywork.due_today': 'In Scadenza Oggi',
    'mywork.due_week': 'In Scadenza Questa Settimana',
    'mywork.waiting_review': 'In Attesa di Revisione',
    'mywork.recent': 'Assegnati Recentemente',
    'mywork.all_caught_up': "È tutto fatto!",
    'mywork.no_tasks': 'Nessun task richiede la tua attenzione immediata.',

    // Inbox
    'inbox.active': 'Attivi',
    'inbox.archived': 'Archiviati',
    'inbox.mark_all_read': 'Segna tutti come letti',
    'inbox.archive_read': 'Archivia letti',
    'inbox.empty_active': 'Tutto letto!',
    'inbox.empty_active_desc': 'La tua posta è vuota.',
    'inbox.empty_archived': 'Nessuna notifica archiviata',
    'inbox.empty_archived_desc': 'Il tuo archivio è attualmente vuoto.',

    // Reports
    'reports.subtitle': 'Panoramica esecutiva su performance, budget e produttività.',
    'reports.velocity': 'Velocità (Media/Sett)',
    'reports.velocity_desc': 'Basato sugli ultimi 30 giorni',
    'reports.on_time': 'Consegna Puntuale',
    'reports.on_time_desc': 'Task completati entro la scadenza',
    'reports.accuracy': 'Accuratezza Tempo',
    'reports.accuracy_desc': 'Ore Effettive / Ore Stimate',
    'reports.budget_burn': 'Consumo Budget (Mese)',
    'reports.budget_burn_desc': 'Costo totale accumulato questo mese',
    'reports.chart_activity': 'Trend Attività (Ultimi 30 Giorni)',
    'reports.chart_financial': 'Panoramica Finanziaria (Top Progetti)',
    'reports.chart_workload': 'Distribuzione Carico (Ore Stimate)',

    // Settings
    'settings.title': 'Impostazioni',
    'settings.subtitle': 'Gestisci il tuo account e le preferenze dell\'applicazione.',
    'settings.profile': 'Profilo',
    'settings.profile_desc': 'Aggiorna le informazioni personali visibili al team.',
    'settings.full_name': 'Nome Completo',
    'settings.email': 'Indirizzo Email',
    'settings.update_profile': 'Aggiorna Profilo',
    'settings.saving': 'Salvataggio...',
    'settings.notifications': 'Notifiche',
    'settings.notifications_desc': 'Scegli quando ricevere avvisi via email.',
    'settings.notify_assignment': "Quando mi viene assegnato un task",
    'settings.notify_mention': "Quando vengo menzionato in un commento",
    'settings.notify_update': "Riepilogo giornaliero aggiornamenti",
    'settings.appearance': 'Aspetto',
    'settings.appearance_desc': 'Personalizza l\'aspetto dell\'applicazione.',
    'settings.density': 'Densità Vista Predefinita',
    'settings.comfortable': 'Confortevole',
    'settings.compact': 'Compatta',
    'settings.language': 'Lingua',
    'settings.admin_archiving': 'Archiviazione Task (Admin)',
    'settings.admin_archiving_desc': 'Impostazioni globali per pulire automaticamente i vecchi task.',
    'settings.enable_archiving': 'Abilita auto-archiviazione',
    'settings.archive_days': 'Archivia task "Fatti" dopo',
    'settings.days': 'giorni',
  }
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [language, setLanguage] = useState<Language>('en');

  // Load from local storage on init
  useEffect(() => {
    const savedLang = localStorage.getItem('appLanguage') as Language;
    if (savedLang && (savedLang === 'en' || savedLang === 'it')) {
      setLanguage(savedLang);
    }
  }, []);

  const handleSetLanguage = (lang: Language) => {
    setLanguage(lang);
    localStorage.setItem('appLanguage', lang);
  };

  const t = (key: string): string => {
    return translations[language][key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage: handleSetLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = (): LanguageContextType => {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};