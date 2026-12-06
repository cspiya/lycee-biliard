import { runMonteCarlo } from './montecarlo.js';

self.onmessage = ({ data }) => {
  runMonteCarlo(data, update => self.postMessage(update), 40);
};
