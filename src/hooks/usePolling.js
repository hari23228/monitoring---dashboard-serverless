import { useEffect, useRef, useCallback } from 'react';

/**
 * Custom hook for polling data at regular intervals
 * @param {Function} callback - Function to call on each interval
 * @param {number} delay - Delay in milliseconds (default: 10000)
 * @param {boolean} immediate - Whether to call immediately on mount
 */
const usePolling = (callback, delay = 10000, immediate = true) => {
  const savedCallback = useRef();
  const intervalId = useRef();

  // Remember the latest callback
  useEffect(() => {
    savedCallback.current = callback;
  }, [callback]);

  // Set up the interval
  useEffect(() => {
    const tick = () => {
      if (savedCallback.current) {
        savedCallback.current();
      }
    };

    if (immediate) {
      tick();
    }

    if (delay !== null) {
      intervalId.current = setInterval(tick, delay);
      return () => clearInterval(intervalId.current);
    }
  }, [delay, immediate]);

  // Manual refresh function
  const refresh = useCallback(() => {
    if (savedCallback.current) {
      savedCallback.current();
    }
  }, []);

  return { refresh };
};

export default usePolling;
