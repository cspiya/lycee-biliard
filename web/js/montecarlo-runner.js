import { runMonteCarlo } from './montecarlo.js';

export function startMonteCarlo(input, onUpdate) {
  let worker;
  let stopFallback;

  function fallback() {
    worker?.terminate();
    worker = undefined;
    stopFallback = runMonteCarlo(input, onUpdate);
  }

  try {
    worker = new Worker(new URL('./montecarlo.worker.js', import.meta.url), { type: 'module' });
    const activeWorker = worker;
    worker.onmessage = ({ data }) => {
      if (worker !== activeWorker) return;
      if (data.type !== 'progress') {
        worker.terminate();
        worker = undefined;
      }
      onUpdate(data);
    };
    worker.onerror = event => {
      if (worker !== activeWorker) return;
      event.preventDefault();
      fallback();
      onUpdate({ type: 'progress', completed: 0 });
    };
    worker.postMessage(input);
  } catch {
    fallback();
  }

  return () => {
    worker?.terminate();
    worker = undefined;
    stopFallback?.();
  };
}
