import React, { useEffect } from 'react';

interface ModalFrameProps {
  labelledBy: string;
  maxWidthClass?: string;
  onClose: () => void;
  children: React.ReactNode;
}

/**
 * Accessible STAGEPASS modal wrapper supporting Escape key and backdrop dismissal.
 */
export const ModalFrame: React.FC<ModalFrameProps> = ({
  labelledBy,
  maxWidthClass = 'max-w-md',
  onClose,
  children,
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian-ink/40 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={labelledBy}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className={`w-full ${maxWidthClass} bg-light-surface-card border border-slate-border rounded-md box-office-card overflow-hidden`}
      >
        {children}
      </div>
    </div>
  );
};
