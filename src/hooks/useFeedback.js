import { useCallback, useEffect, useRef, useState } from 'react';

const duration = { success: 1200, wrong: 800 };

export function useFeedback() {
  const [feedback, setFeedback] = useState(null);
  const timeout = useRef(null);

  useEffect(() => () => clearTimeout(timeout.current), []);

  const showFeedback = useCallback((type, onDone) => {
    clearTimeout(timeout.current);
    setFeedback(type);
    timeout.current = setTimeout(() => {
      setFeedback(null);
      onDone?.();
    }, duration[type]);
  }, []);

  return [feedback, showFeedback];
}
