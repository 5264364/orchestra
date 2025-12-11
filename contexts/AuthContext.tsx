import React, { createContext, useState, useContext, ReactNode, useEffect } from 'react';
import { Assignee, UserRole } from '../types.ts';
import { auth, db, googleProvider } from '../services/firebaseConfig.ts';
import {
    onAuthStateChanged,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    signOut as firebaseSignOut,
    signInWithPopup,
    User
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { checkIfUserCollectionIsEmpty, getInvite, deleteInvite } from '../services/firebaseService.ts';

interface AuthContextType {
    currentUser: Assignee | null;
    loading: boolean;
    signIn: (email: string, password: string) => Promise<void>;
    signUp: (email: string, password: string, name: string) => Promise<void>;
    signOut: () => Promise<void>;
    signInWithGoogle: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [currentUser, setCurrentUser] = useState<Assignee | null>(null);
    const [loading, setLoading] = useState(true);

    console.log("AuthProvider rendering, loading:", loading);

    useEffect(() => {
        console.log("AuthProvider useEffect starting");
        const unsubscribe = onAuthStateChanged(auth, async (user: User | null) => {
            console.log("onAuthStateChanged fired", user);
            if (user) {
                const userRef = doc(db, 'users', user.uid);
                try {
                    const userSnap = await getDoc(userRef);

                    if (userSnap.exists()) {
                        let userData = userSnap.data() as Assignee;

                        // Force promote specific email to manager if not already
                        if (user.email === 'itrajnime@gmail.com' && userData.role !== 'manager') {
                            await updateDoc(userRef, { role: 'manager' });
                            userData = { ...userData, role: 'manager' };
                        }

                        setCurrentUser(userData);
                    } else {
                        // This block handles cases like Google Sign-In where user is created in Auth but not in Firestore yet
                        await createNewUserDocument(user);
                    }
                } catch (error) {
                    console.error("Error fetching user data:", error);
                    // Fallback or handle error state if needed
                }
            } else {
                setCurrentUser(null);
            }
            setLoading(false);
        });

        // Timeout fallback in case Firebase hangs (e.g. missing config)
        const timeoutId = setTimeout(() => {
            setLoading(false);
            console.warn("Auth initialization timed out. Check Firebase configuration.");
        }, 5000);

        return () => {
            unsubscribe();
            clearTimeout(timeoutId);
        };
    }, []);

    const createNewUserDocument = async (user: User) => {
        const email = user.email || '';
        let role: UserRole = 'member';
        let teamId: string | undefined = undefined;

        // 1. Check for pending invite
        if (email) {
            const invite = await getInvite(email);
            if (invite) {
                role = invite.role as UserRole;
                teamId = invite.teamId;
                await deleteInvite(email); // Consume invite
            } else {
                // 2. Check for specific admin email override
                if (email === 'itrajnime@gmail.com') {
                    role = 'manager';
                } else {
                    // 3. Check if first user in system
                    const isEmpty = await checkIfUserCollectionIsEmpty();
                    if (isEmpty) {
                        role = 'manager';
                    }
                }
            }
        }

        const newUser: Assignee = {
            id: user.uid,
            name: user.displayName || email.split('@')[0] || 'User',
            email: email,
            avatar: user.photoURL || `https://ui-avatars.com/api/?name=${user.displayName || 'User'}&background=random`,
            role: role,
            skills: [],
            hourlyRate: 0,
            teamId: teamId
        };

        await setDoc(doc(db, 'users', user.uid), newUser);
        setCurrentUser(newUser);
    };

    const signIn = async (email: string, password: string) => {
        await signInWithEmailAndPassword(auth, email, password);
    };

    const signUp = async (email: string, password: string, name: string) => {
        const result = await createUserWithEmailAndPassword(auth, email, password);
        // We manually update profile to ensure displayName is available immediately if needed, 
        // though our createNewUserDocument uses the arg if available.
        // For consistent flow, we trigger the document creation logic manually if it wasn't caught by onAuthStateChanged fast enough, 
        // but typically onAuthStateChanged handles it. 
        // However, to pass the 'name' argument correctly which isn't in 'result.user' initially:

        const user = result.user;

        // Re-implement logic here to ensure 'name' is used
        let role: UserRole = 'member';
        let teamId: string | undefined = undefined;

        const invite = await getInvite(email);
        if (invite) {
            role = invite.role as UserRole;
            teamId = invite.teamId;
            await deleteInvite(email);
        } else if (email === 'itrajnime@gmail.com' || (await checkIfUserCollectionIsEmpty())) {
            role = 'manager';
        }

        const newUser: Assignee = {
            id: user.uid,
            name: name,
            email: email,
            avatar: `https://ui-avatars.com/api/?name=${name}&background=random`,
            role: role,
            skills: [],
            hourlyRate: 0,
            teamId: teamId
        };

        await setDoc(doc(db, 'users', user.uid), newUser);
        setCurrentUser(newUser);
    };

    const signInWithGoogle = async () => {
        await signInWithPopup(auth, googleProvider);
    };

    const signOut = async () => {
        await firebaseSignOut(auth);
    };

    return (
        <AuthContext.Provider value={{ currentUser, loading, signIn, signUp, signOut, signInWithGoogle }}>
            {!loading && children}
        </AuthContext.Provider>
    );
};

export const useAuth = (): AuthContextType => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};