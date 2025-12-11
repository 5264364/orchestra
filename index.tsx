import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App.tsx';
import { AuthProvider } from './contexts/AuthContext.tsx';
import { ToastProvider } from './contexts/ToastContext.tsx';
import { LanguageProvider } from './contexts/LanguageContext.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';

// Initialize mobile-drag-drop polyfill
try {
    // @ts-ignore
    if (typeof MobileDragDrop !== 'undefined') {
        // @ts-ignore
        MobileDragDrop.polyfill({
            dragImageTranslateOverride: (event: any, element: any, image: any, offset: any, x: any, y: any) => {
                if (!image) return;
                // Force drag image style to be visible on dark background
                image.style.backgroundColor = "#1F2937";
                image.style.color = "#E5E7EB";
                image.style.padding = "12px";
                image.style.borderRadius = "8px";
                image.style.border = "1px solid #374151";
                image.style.boxShadow = "0 10px 15px -3px rgba(0, 0, 0, 0.1)";
                image.style.width = "auto";
                image.style.height = "auto";
                image.style.zIndex = "9999";
            }
        });

        // Fix for scrolling while dragging on mobile
        document.addEventListener('touchmove', function (e) { }, { passive: false });
    }
} catch (e) {
    console.warn("Mobile Drag Drop polyfill failed to initialize:", e);
}

const rootElement = document.getElementById('root');
if (!rootElement) {
    throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
console.log("Mounting React App...");
root.render(
    <React.StrictMode>
        <ErrorBoundary>
            <AuthProvider>
                <LanguageProvider>
                    <ToastProvider>
                        <App />
                    </ToastProvider>
                </LanguageProvider>
            </AuthProvider>
        </ErrorBoundary>
    </React.StrictMode>
);