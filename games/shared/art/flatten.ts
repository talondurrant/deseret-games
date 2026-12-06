import { Children, cloneElement, isValidElement, type ReactNode } from "react";

/**
 * Expand the art's function components into plain SVG elements, for
 * renderers that only understand intrinsic elements (`next/og`'s inline SVG).
 * Safe because every part in `games/shared/art` is a pure function of its
 * props — no hooks, no context.
 */
export function flattenArt(node: ReactNode): ReactNode {
  if (Array.isArray(node)) return node.map(flattenArt);
  if (!isValidElement<{ children?: ReactNode }>(node)) return node;
  if (typeof node.type === "function") {
    const render = node.type as (props: unknown) => ReactNode;
    return flattenArt(render(node.props));
  }
  const { children } = node.props;
  if (children === undefined) return node;
  return cloneElement(node, undefined, ...Children.toArray(children).map(flattenArt));
}
