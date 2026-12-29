import { createContext, useContext, useEffect, useRef } from "react";

/** Lets a form run the pending commits of its typed fields (blur/submit edits) before it submits. */
export interface FormCommitRegistry {
  /** Registers `commit`; returns the unregister function. */
  register: (commit: FormCommit) => () => void;
  /** Runs every registered commit; `false` when any field is left invalid. */
  commitAll: () => boolean;
}

/** Commits a field's pending edit; returns `false` when the field is invalid afterwards (the form must not submit). */
export type FormCommit = () => boolean | void;

export function createFormCommitRegistry(): FormCommitRegistry {
  const commits = new Set<FormCommit>();
  return {
    register: (commit) => {
      commits.add(commit);
      return () => {
        commits.delete(commit);
      };
    },
    commitAll: () => [...commits].map((commit) => commit()).every((result) => result !== false),
  };
}

export const FormCommitContext = createContext<FormCommitRegistry | null>(null);

/** Registers a field's latest `commit` with the enclosing `FormModal`; does nothing outside one. */
export function useFormCommit(commit: FormCommit): void {
  const registry = useContext(FormCommitContext);
  const latest = useRef(commit);
  latest.current = commit;
  useEffect(() => registry?.register(() => latest.current()), [registry]);
}
