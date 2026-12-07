// Work that should finish after the response is sent (emails).
// A normal Node server just lets the promise run. Serverless entry points
// (api/index.js on Vercel) swap in the platform's waitUntil, so the function
// is not frozen before the work is done.

let runner = (promise) => {
  promise.catch(() => {});
};

export function setBackgroundRunner(fn) {
  runner = fn;
}

export function runInBackground(promise) {
  runner(promise);
}
