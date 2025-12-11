import React, { useEffect, useState } from 'react';
import { Icon } from './Icons.tsx';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastProps {
  id: string;
  message: string;
  type: ToastType;
  onClose: (id: string) => void;
}

const toastStyles = {
  success: 'border-l-4 border-green-500 bg-[#1F2937] text-green-100 shadow-green-900/20',
  error: 'border-l-4 border-red-500 bg-[#1F2937] text-red-100 shadow-red-900/20',
  info: 'border-l-4 border-blue-500 bg-[#1F2937] text-blue-100 shadow-blue-900/20',
};

const toastIcons = {
  success: 'check-badge',
  error: 'x',
  info: 'bell',
};

export const Toast: React.FC<ToastProps> = ({ id, message, type, onClose }) => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // Trigger animation
    requestAnimationFrame(() => setIsVisible(true));
    
    const timer = setTimeout(() => {
        setIsVisible(false);
        setTimeout(() => onClose(id), 300); // Wait for exit animation
    }, 5000);

    return () => clearTimeout(timer);
  }, [id, onClose]);

  return (
    <div className={`
        flex items-center gap-3 p-4 rounded-md shadow-lg min-w-[300px] max-w-md pointer-events-auto transition-all duration-300 transform border border-gray-700
        ${toastStyles[type]} 
        ${isVisible ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0'}
    `}>
      <div className="flex-shrink-0">
         <Icon name={toastIcons[type] as any} className={`w-5 h-5 ${type === 'success' ? 'text-green-400' : type === 'error' ? 'text-red-400' : 'text-blue-400'}`} />
      </div>
      <p className="text-sm font-medium flex-grow">{message}</p>
      <button onClick={() => { setIsVisible(false); setTimeout(() => onClose(id), 300); }} className="text-gray-400 hover:text-white transition-colors">
        <Icon name="x" className="w-4 h-4" />
      </button>
    </div>
  );
};