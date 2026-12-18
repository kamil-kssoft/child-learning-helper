import { useCallback, useEffect, useRef, useState } from 'react';

const duration = { success: 1200, wrong: 800 };

export function useFeedback(roundKey) {
  const [result, setResult] = useState(null);
  const timeout = useRef(null);
  const isCurrentRound = result && Object.is(result.roundKey, roundKey);

  if (result && !isCurrentRound) setResult(null);

  useEffect(() => () => clearTimeout(timeout.current), [roundKey]);

  const showFeedback = useCallback((type, onDone) => {
    clearTimeout(timeout.current);
    setResult({ roundKey, type });
    timeout.current = setTimeout(() => {
      setResult(null);
      onDone?.();
    }, duration[type]);
  }, [roundKey]);

  return [isCurrentRound ? result.type : null, showFeedback];
}
