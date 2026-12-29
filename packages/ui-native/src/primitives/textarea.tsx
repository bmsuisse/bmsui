import { Input } from "./input";
import type { InputProps } from "./input";

export interface TextareaProps extends InputProps {
  /** Visible lines at rest. @default 4 */
  rows?: number;
}

/** Multi-line `Input`: grows with `rows`, text starts at the top. */
export function Textarea({ rows = 4, style, ...props }: TextareaProps) {
  return (
    <Input
      multiline
      textAlignVertical="top"
      {...props}
      style={[{ minHeight: rows * 22 + 16, paddingVertical: 8 }, style]}
    />
  );
}
