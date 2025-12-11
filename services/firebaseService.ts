import { Task, Column, Assignee, Project, Team, InboxItem, ChatMessage, ChatChannel, FileAttachment } from '../types.ts';
import { db, storage } from './firebaseConfig.ts';
import { 
    Timestamp, arrayUnion, arrayRemove, writeBatch, doc, getDoc, setDoc, deleteDoc, collection, getDocs, addDoc, query, where, onSnapshot, orderBy, Unsubscribe, limit, updateDoc, serverTimestamp, deleteField, getCountFromServer
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL, deleteObject } from "firebase/storage";

// Helper to convert Firestore Timestamps to ISO strings in nested objects
const convertTimestampsToISO = (obj: any): any => {
    if (obj instanceof Timestamp) {
        return obj.toDate().toISOString();
    }
    if (Array.isArray(obj)) {
        return obj.map(convertTimestampsToISO);
    }
    if (obj !== null && typeof obj === 'object') {
        const newObj: { [key: string]: any } = {};
        for (const key in obj) {
            newObj[key] = convertTimestampsToISO(obj[key]);
        }
        return newObj;
    }
    return obj;
};

// ====================================================================================
// Data Seeding for first run
// ====================================================================================

(async () => {
    try {
        const stateRef = doc(db, '_internal', 'state');
        const stateSnap = await getDoc(stateRef);
        if (stateSnap.exists() && stateSnap.data().boardSeeded) {
            return;
        }

        console.log("Board data not found, seeding initial data into Firestore...");
        
        const batch = writeBatch(db);

        // --- Mock Data for Seeding ---
        // Note: In production, users are created via Auth, but we seed columns/projects structure
        const initialColumns: { [key: string]: Column } = {
          'col-0': { id: 'col-0', title: 'Inbox', taskIds: [] },
          'col-1': { id: 'col-1', title: 'To Do', taskIds: [] },
          'col-2': { id: 'col-2', title: 'In Progress', taskIds: [] },
          'col-3': { id: 'col-3', title: 'In Review', taskIds: [] },
          'col-4': { id: 'col-4', title: 'Done', taskIds: [] },
        };
        const initialColumnOrder: string[] = ['col-0', 'col-1', 'col-2', 'col-3', 'col-4'];
        const initialTeams: Team[] = [
            { id: 'team-1', name: 'Engineering', memberIds: []},
            { id: 'team-2', name: 'Design', memberIds: []},
            { id: 'team-3', name: 'Marketing', memberIds: []},
        ];
        
        // Seed columns
        Object.values(initialColumns).forEach(column => {
            const columnRef = doc(db, 'columns', column.id);
            batch.set(columnRef, column);
        });
        // Seed teams
        initialTeams.forEach(team => {
            const teamRef = doc(db, 'teams', team.id);
            batch.set(teamRef, team);
        });

        // Seed board state
        const boardStateRef = doc(db, 'boardState', 'main');
        batch.set(boardStateRef, { columnOrder: initialColumnOrder });

        batch.set(stateRef, { boardSeeded: true });
        await batch.commit();
        console.log("Initial board data seeded successfully.");

    } catch (error) {
        console.error("Error during data seeding check:", (error as Error).message);
    }
})();


export const fetchBoardData = async (): Promise<{
  tasks: { [key: string]: Task };
  columns: { [key: string]: Column };
  assignees: { [key: string]: Assignee };
  columnOrder: string[];
}> => {
  const tasksCol = collection(db, 'tasks');
  const columnsCol = collection(db, 'columns');
  const usersCol = collection(db, 'users');
  const boardStateRef = doc(db, 'boardState', 'main');

  const [tasksSnap, columnsSnap, usersSnap, boardStateSnap] = await Promise.all([
    getDocs(tasksCol),
    getDocs(columnsCol),
    getDocs(usersCol),
    getDoc(boardStateRef)
  ]);

  const tasks = Object.fromEntries(tasksSnap.docs.map(doc => [doc.id, convertTimestampsToISO({ id: doc.id, ...doc.data() })]));
  const columns = Object.fromEntries(columnsSnap.docs.map(doc => [doc.id, { id: doc.id, ...doc.data() }]));
  const assignees = Object.fromEntries(usersSnap.docs.map(doc => [doc.id, { id: doc.id, ...doc.data() }]));
  const columnOrder = boardStateSnap.exists() ? boardStateSnap.data().columnOrder as string[] : [];
  
  return { tasks, columns, assignees, columnOrder };
};

export const fetchProjects = async (): Promise<Project[]> => {
    const projectsCol = collection(db, 'projects');
    const projectSnapshot = await getDocs(projectsCol);
    return projectSnapshot.docs.map(doc => (convertTimestampsToISO({ ...doc.data() }) as Project));
};

export const fetchTeams = async (): Promise<Team[]> => {
    const teamsCol = collection(db, 'teams');
    const teamsSnapshot = await getDocs(teamsCol);
    return teamsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Team));
};

export const addTeam = async (name: string): Promise<Team> => {
    const ref = doc(collection(db, 'teams'));
    const newTeam = { id: ref.id, name, memberIds: [] };
    await setDoc(ref, newTeam);
    return newTeam;
};

export const updateTeam = async (teamId: string, updates: Partial<Team>) => {
    const ref = doc(db, 'teams', teamId);
    await updateDoc(ref, updates);
};

export const deleteTeam = async (teamId: string) => {
    await deleteDoc(doc(db, 'teams', teamId));
};

export const fetchInboxItems = async (): Promise<InboxItem[]> => {
    const inboxCol = collection(db, 'inboxItems');
    const q = query(inboxCol, orderBy('timestamp', 'desc'), limit(50));
    const inboxSnapshot = await getDocs(q);
    return inboxSnapshot.docs.map(doc => (convertTimestampsToISO({ id: doc.id, ...doc.data() }) as InboxItem));
};

// ====================================================================================
// USER & ROLE MANAGEMENT
// ====================================================================================

export const checkIfUserCollectionIsEmpty = async (): Promise<boolean> => {
    const coll = collection(db, "users");
    const snapshot = await getCountFromServer(coll);
    return snapshot.data().count === 0;
};

export const createInvite = async (email: string, role: string, teamId?: string): Promise<void> => {
    // Normalize email
    const normalizedEmail = email.toLowerCase().trim();
    const inviteRef = doc(db, 'invites', normalizedEmail);
    await setDoc(inviteRef, {
        email: normalizedEmail,
        role,
        teamId: teamId || null,
        createdAt: serverTimestamp()
    });
};

export const getInvite = async (email: string): Promise<{ role: string, teamId?: string } | null> => {
    const normalizedEmail = email.toLowerCase().trim();
    const inviteRef = doc(db, 'invites', normalizedEmail);
    const snap = await getDoc(inviteRef);
    if (snap.exists()) {
        return snap.data() as { role: string, teamId?: string };
    }
    return null;
};

export const deleteInvite = async (email: string) => {
    const normalizedEmail = email.toLowerCase().trim();
    await deleteDoc(doc(db, 'invites', normalizedEmail));
};

export const updateUser = async (userId: string, updates: Partial<Assignee>) => {
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, updates);
};

// ====================================================================================
// WRITE OPERATIONS
// ====================================================================================

export const saveTask = async (taskData: Omit<Task, 'id' | 'createdAt' | 'lastModified'>, columnId: string): Promise<Task> => {
    const newTaskRef = doc(collection(db, 'tasks'));
    const newTask: Task = {
        ...taskData,
        id: newTaskRef.id,
        createdAt: new Date().toISOString(),
        lastModified: new Date().toISOString(),
    };

    const columnRef = doc(db, 'columns', columnId);
    
    const batch = writeBatch(db);
    batch.set(newTaskRef, {
        ...taskData,
        id: newTaskRef.id,
        createdAt: serverTimestamp(),
        lastModified: serverTimestamp(),
        dueDate: taskData.dueDate ? Timestamp.fromDate(new Date(taskData.dueDate)) : null
    });
    batch.update(columnRef, { taskIds: arrayUnion(newTaskRef.id) });
    
    if (taskData.projectId) {
        const projectRef = doc(db, 'projects', taskData.projectId);
        batch.update(projectRef, { taskIds: arrayUnion(newTaskRef.id) });
    }

    await batch.commit();
    return newTask;
};

export const batchSaveTasks = async (tasksData: Omit<Task, 'id' | 'createdAt' | 'lastModified'>[], columnId: string): Promise<Task[]> => {
    const batch = writeBatch(db);
    const columnRef = doc(db, 'columns', columnId);
    const newIds: string[] = [];
    const createdTasks: Task[] = [];

    tasksData.forEach(task => {
        const ref = doc(collection(db, 'tasks'));
        newIds.push(ref.id);
        const taskWithId: Task = {
            ...task,
            id: ref.id,
            createdAt: new Date().toISOString(), // Optimistic
            lastModified: new Date().toISOString()
        };
        createdTasks.push(taskWithId);

        batch.set(ref, { 
            ...task, 
            id: ref.id, 
            createdAt: serverTimestamp(), 
            lastModified: serverTimestamp(),
            dueDate: task.dueDate ? Timestamp.fromDate(new Date(task.dueDate)) : null
        });
    });

    batch.update(columnRef, { taskIds: arrayUnion(...newIds) });
    await batch.commit();
    return createdTasks;
};

export const updateTask = async (taskId: string, updates: Partial<Task>) => {
    const taskRef = doc(db, 'tasks', taskId);
    const firestoreUpdates = { ...updates, lastModified: serverTimestamp() };
    if (updates.dueDate) {
        firestoreUpdates.dueDate = Timestamp.fromDate(new Date(updates.dueDate));
    }
    await updateDoc(taskRef, firestoreUpdates);
};

export const updateTaskAndStatus = async (taskId: string, updates: Partial<Task>, newColumnId?: string, oldColumnId?: string) => {
    const batch = writeBatch(db);
    const taskRef = doc(db, 'tasks', taskId);
    
    const firestoreUpdates = { ...updates, lastModified: serverTimestamp() };
    if (updates.dueDate) {
        firestoreUpdates.dueDate = Timestamp.fromDate(new Date(updates.dueDate));
    }
    batch.update(taskRef, firestoreUpdates);
    
    if (newColumnId && oldColumnId && newColumnId !== oldColumnId) {
        const oldColRef = doc(db, 'columns', oldColumnId);
        const newColRef = doc(db, 'columns', newColumnId);
        batch.update(oldColRef, { taskIds: arrayRemove(taskId) });
        batch.update(newColRef, { taskIds: arrayUnion(taskId) });
    }
    
    await batch.commit();
};

export const reorderTasksInColumn = async (columnId: string, newTaskIds: string[]) => {
    const columnRef = doc(db, 'columns', columnId);
    await updateDoc(columnRef, { taskIds: newTaskIds });
};

export const moveTaskBetweenColumns = async (taskId: string, sourceColId: string, destColId: string, sourceTaskIds: string[], destTaskIds: string[]) => {
    const batch = writeBatch(db);
    const sourceColRef = doc(db, 'columns', sourceColId);
    const destColRef = doc(db, 'columns', destColId);
    
    batch.update(sourceColRef, { taskIds: sourceTaskIds });
    batch.update(destColRef, { taskIds: destTaskIds });
    
    await batch.commit();
};

export const saveColumn = async (name: string, currentOrder: string[]): Promise<Column> => {
    const newColRef = doc(collection(db, 'columns'));
    const newColumn: Column = { id: newColRef.id, title: name, taskIds: [] };
    
    const batch = writeBatch(db);
    batch.set(newColRef, newColumn);
    
    const boardStateRef = doc(db, 'boardState', 'main');
    batch.update(boardStateRef, { columnOrder: [...currentOrder, newColRef.id] });
    
    await batch.commit();
    return newColumn;
};

export const renameColumn = async (columnId: string, title: string) => {
    const columnRef = doc(db, 'columns', columnId);
    await updateDoc(columnRef, { title });
};

export const deleteColumnAndMoveTasks = async (columnId: string, inboxColumnId: string, tasksToMove: string[], newOrder: string[]) => {
    const batch = writeBatch(db);
    
    const columnToDeleteRef = doc(db, 'columns', columnId);
    const inboxColumnRef = doc(db, 'columns', inboxColumnId);
    const boardStateRef = doc(db, 'boardState', 'main');
    
    batch.update(inboxColumnRef, { taskIds: arrayUnion(...tasksToMove) });
    batch.delete(columnToDeleteRef);
    batch.update(boardStateRef, { columnOrder: newOrder });
    
    await batch.commit();
};

export const updateColumnOrder = async (newOrder: string[]) => {
    const boardStateRef = doc(db, 'boardState', 'main');
    await updateDoc(boardStateRef, { columnOrder: newOrder });
};

export const updateWipLimit = async (columnId: string, limit: number | null) => {
    const columnRef = doc(db, 'columns', columnId);
    await updateDoc(columnRef, { wipLimit: limit });
};


// ====================================================================================
// PROJECT FILE STORAGE
// ====================================================================================

export const uploadProjectFile = async (projectId: string, file: File, uploaderId: string): Promise<FileAttachment> => {
    const fileId = doc(collection(db, 'dummy')).id;
    const storagePath = `projects/${projectId}/${fileId}-${file.name}`;
    const storageRef = ref(storage, storagePath);

    await uploadBytes(storageRef, file);
    const downloadURL = await getDownloadURL(storageRef);

    return {
        id: fileId,
        name: file.name,
        url: downloadURL,
        storagePath: storagePath,
        uploaderId,
        timestamp: new Date().toISOString(),
        size: file.size,
        type: file.type,
    };
};

export const deleteProjectFile = async (storagePath: string): Promise<void> => {
    const storageRef = ref(storage, storagePath);
    await deleteObject(storageRef);
};

export const updateProjectInFirestore = async (projectId: string, updates: Partial<Project>): Promise<void> => {
    const projectRef = doc(db, "projects", projectId);
    const firestoreUpdates: { [key: string]: any } = { ...updates };

    // Convert string dates back to Timestamps for status updates
    if (updates.statusUpdates) {
        firestoreUpdates.statusUpdates = updates.statusUpdates.map(update => ({
            ...update,
            timestamp: Timestamp.fromDate(new Date(update.timestamp))
        }));
    }
    
    await updateDoc(projectRef, firestoreUpdates);
};

export const saveProjectToFirestore = async (project: Project): Promise<void> => {
    const projectRef = doc(db, "projects", project.id);
    await setDoc(projectRef, project);
}


// ====================================================================================
// CHAT DATA
// ====================================================================================

export const getDmConversationId = (userId1: string, userId2: string): string => {
    const sortedIds = [userId1, userId2].sort();
    return `dm_${sortedIds[0]}_${sortedIds[1]}`;
};

export const fetchChatChannels = async (): Promise<ChatChannel[]> => {
    const channelsCol = collection(db, 'channels');
    const channelSnapshot = await getDocs(channelsCol);
    const channelList = channelSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ChatChannel));
    return channelList;
};

export const fetchUsersForDM = async (): Promise<Assignee[]> => {
    const usersCol = collection(db, 'users');
    const usersSnapshot = await getDocs(usersCol);
    return usersSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Assignee));
};

export const fetchChatMessages = (
  conversationId: string,
  callback: (messages: ChatMessage[]) => void
): Unsubscribe => {
    const q = query(
        collection(db, 'messages'), 
        where('conversationId', '==', conversationId), 
        orderBy('timestamp', 'asc')
    );

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
        const messages = querySnapshot.docs.map(doc => (convertTimestampsToISO({ id: doc.id, ...doc.data() }) as ChatMessage));
        callback(messages);
    }, (error) => {
        console.error("Error fetching messages:", error.message);
    });

    return unsubscribe;
};

export const saveChatMessage = async (messageData: Omit<ChatMessage, 'id' | 'reactions' | 'timestamp'>): Promise<void> => {
    const fullMessageData = {
        ...messageData,
        timestamp: serverTimestamp(),
        reactions: {}
    };
    await addDoc(collection(db, 'messages'), fullMessageData);
};

export const updateMessageReactions = async (messageId: string, reactions: { [emoji: string]: string[] }): Promise<void> => {
    const messageRef = doc(db, 'messages', messageId);
    await updateDoc(messageRef, { reactions });
};

export const saveChatChannel = async (channelData: Omit<ChatChannel, 'id'>): Promise<ChatChannel> => {
    const docRef = await addDoc(collection(db, 'channels'), channelData);
    return {
        ...channelData,
        id: docRef.id,
    };
};

export const ensureProjectChannel = async (project: Project, creatorId: string): Promise<string> => {
    if (project.channelId) return project.channelId;

    const channelData = {
        name: `proj-${project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        description: `Channel for project: ${project.name}`,
        isPrivate: false,
        memberIds: project.memberIds.length > 0 ? project.memberIds : [creatorId]
    };
    
    const newChannel = await saveChatChannel(channelData);
    return newChannel.id;
};

// ====================================================================================
// Typing Indicator Functions
// ====================================================================================

export const updateTypingStatus = async (conversationId: string, userId: string, isTyping: boolean): Promise<void> => {
    const typingRef = doc(db, 'typingStatus', conversationId);
    try {
        if (isTyping) {
            await setDoc(typingRef, { [userId]: serverTimestamp() }, { merge: true });
        } else {
            await updateDoc(typingRef, { [userId]: deleteField() });
        }
    } catch (error) {
        console.warn("Could not update typing status:", (error as Error).message);
    }
};

export const listenForTypingStatus = (
    conversationId: string,
    currentUserId: string,
    callback: (typingUserIds: string[]) => void
): Unsubscribe => {
    const typingRef = doc(db, 'typingStatus', conversationId);
    
    const unsubscribe = onSnapshot(typingRef, (snapshot) => {
        const typingUserIds: string[] = [];
        if (snapshot.exists()) {
            const data = snapshot.data();
            const now = Date.now();
            
            for (const userId in data) {
                if (userId !== currentUserId) {
                    const timestamp = data[userId]?.toDate();
                    if (timestamp && (now - timestamp.getTime()) < 5000) { // 5-second threshold
                        typingUserIds.push(userId);
                    }
                }
            }
        }
        callback(typingUserIds);
    }, (error) => {
        console.error("Error listening for typing status:", error.message);
    });

    return unsubscribe;
};