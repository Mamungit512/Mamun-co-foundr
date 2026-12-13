// Lets only the newest request act on the screen. Start a request with
// begin(), and when it finishes act only if isCurrent(id) is still true. Any
// later begin() or cancel() makes older requests stale, so a slow answer for
// something the user has already moved away from is dropped.
export function createRequestGate() {
  let current = 0;
  return {
    begin: () => ++current,
    cancel: () => {
      current += 1;
    },
    isCurrent: (id: number) => id === current,
  };
}
