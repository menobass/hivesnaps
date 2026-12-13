import { useEffect, useState } from 'react';
import { checkUploadLimit, type UploadKind } from '../services/uploadLimits';

interface UploadLimit {
  /** True until the quota has been read (at most a few seconds). */
  checking: boolean;
  /** Why nothing can be uploaded today, or null when it can. */
  message: string | null;
}

/** Reads `owner`'s 3Speak quota for `kind` while `enabled`. */
export function useUploadLimit(enabled: boolean, owner: string | null, kind: UploadKind): UploadLimit {
  const [limit, setLimit] = useState<UploadLimit>({ checking: enabled, message: null });

  useEffect(() => {
    if (!enabled) {
      setLimit({ checking: false, message: null });
      return;
    }
    setLimit({ checking: true, message: null });
    let current = true;
    checkUploadLimit(owner, kind)
      // An unknown quota never blocks: the server has the final say.
      .catch(() => null)
      .then(message => {
        if (current) setLimit({ checking: false, message });
      });
    return () => {
      current = false;
    };
  }, [enabled, owner, kind]);

  return limit;
}
