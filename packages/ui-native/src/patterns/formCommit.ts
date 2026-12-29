import { createContext, useContext, useEffect, useRef } from "react";

/** Lets a form run the pending commits of its typed fields (blur/submit edits) before it submits. */
export interface FormCommitRegistry {
  /** Registers `commit`; returns the unregister function. */
  register: (commit: () => void) => () => void;
  /** Runs every registered commit. */
  commitAll: () => void;
}

export function createFormCommitRegistry(): FormCommitRegistry {
  const commits = new Set<() => void>();
  return {
    register: (commit) => {
      commits.add(commit);
      return () => {
        commits.delete(commit);
      };
    },
    commitAll: () => commits.forEach((commit) => commit()),
  };
}

export const FormCommitContext = createContext<FormCommitRegistry | null>(null);

/** Registers a field's latest `commit` with the enclosing `FormModal`; does nothing outside one. */
export function useFormCommit(commit: () => void): void {
  const registry = useContext(FormCommitContext);
  const latest = useRef(commit);
  latest.current = commit;
  useEffect(() => registry?.register(() => latest.current()), [registry]);
}
