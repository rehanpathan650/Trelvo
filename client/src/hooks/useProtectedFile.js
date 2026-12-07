import { useEffect, useState } from 'react';
import { api, fileUrl } from '../lib/api';

// Uploaded files sit behind auth, so a plain <img src> won't work (well, it
// would with cookies, but this way we also get proper loading/error states
// and it keeps working if the API ever moves to another origin).
export function useProtectedFile(providerId, fileId) {
  const [state, setState] = useState({ url: null, loading: Boolean(fileId), error: null });

  useEffect(() => {
    if (!providerId || !fileId) {
      setState({ url: null, loading: false, error: null });
      return undefined;
    }

    const controller = new AbortController();
    let objectUrl = null;
    setState((s) => ({ ...s, loading: true, error: null }));

    api
      .get(fileUrl(providerId, fileId), { responseType: 'blob', signal: controller.signal })
      .then(({ data }) => {
        objectUrl = URL.createObjectURL(data);
        setState({ url: objectUrl, loading: false, error: null, type: data.type });
      })
      .catch((err) => {
        if (!controller.signal.aborted) setState({ url: null, loading: false, error: err });
      });

    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [providerId, fileId]);

  return state;
}
