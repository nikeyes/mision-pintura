/** Shares one slow load between callers, but lets them try again if it fails. */
export function loadOnce(load) {
  let loading;
  return () => {
    loading ??= load().catch((error) => {
      loading = undefined;
      throw error;
    });
    return loading;
  };
}
