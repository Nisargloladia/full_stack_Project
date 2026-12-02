import { createContext, useContext, useState, useCallback } from 'react';

const NotifyContext = createContext(null);
export const useNotify = () => useContext(NotifyContext);

export function NotifyProvider({ children }) {
  const [items, setItems] = useState([]);
  const push = useCallback((type, message) => {
    const id = Date.now() + Math.random();
    setItems((l) => [...l, { id, type, message }]);
    setTimeout(() => setItems((l) => l.filter((i) => i.id !== id)), 4500);
  }, []);
  const api = { success: (m) => push('success', m), error: (m) => push('danger', m) };

  return (
    <NotifyContext.Provider value={api}>
      {children}
      <div className="toast-stack" aria-live="polite">
        {items.map((i) => (
          <div key={i.id} className={`alert alert-${i.type} shadow-sm mb-2 py-2`} role="alert">{i.message}</div>
        ))}
      </div>
    </NotifyContext.Provider>
  );
}
