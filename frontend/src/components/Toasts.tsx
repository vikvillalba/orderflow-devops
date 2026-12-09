import { Icon } from './Icon';

export interface Toast {
  id: number;
  tone: 'success' | 'error';
  text: string;
}

export function Toasts({ toasts, onDismiss }: { toasts: Toast[]; onDismiss: (id: number) => void }) {
  return (
    <div className="toasts" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast toast--${t.tone}`}>
          <Icon name={t.tone === 'success' ? 'check' : 'alert'} size={16} />
          <span className="toast__text">{t.text}</span>
          <button type="button" className="toast__close" onClick={() => onDismiss(t.id)} aria-label="Cerrar aviso">
            <Icon name="x" size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
