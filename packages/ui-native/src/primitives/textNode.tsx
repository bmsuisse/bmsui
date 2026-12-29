import { Children, Fragment, cloneElement, isValidElement } from "react";
import type { ReactNode } from "react";
import { Text } from "./text";
import type { TextProps } from "./text";

/** Flattens fragments; `Children.toArray` keys are prefixed with the fragment's key so identity survives reordering. */
function flatten(children: ReactNode, out: ReactNode[], prefix = ""): void {
  for (const child of Children.toArray(children)) {
    if (isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment) {
      flatten(child.props.children, out, `${prefix}${child.key}/`);
    } else if (prefix && isValidElement(child)) {
      out.push(cloneElement(child, { key: `${prefix}${child.key}` }));
    } else out.push(child);
  }
}

/**
 * Wraps each run of strings and numbers in a themed `Text` (`Save {count}` is one run); any other node (icon,
 * custom element) is rendered as is. Raw text inside a `View` is invalid in React Native.
 */
export function TextNode({ children, ...props }: TextProps & { children?: ReactNode }) {
  const flat: ReactNode[] = [];
  flatten(children, flat);
  const nodes: ReactNode[] = [];
  let run = "";
  const flush = () => {
    if (run !== "") nodes.push(<Text key={`text-${nodes.length}`} {...props}>{run}</Text>);
    run = "";
  };
  for (const child of flat) {
    if (typeof child === "string" || typeof child === "number" || typeof child === "bigint") run += child;
    else {
      flush();
      nodes.push(child);
    }
  }
  flush();
  return <>{nodes}</>;
}
