import type { screen } from '@testing-library/react-native';

type HostElement = ReturnType<typeof screen.getByTestId>;

type TreeNode = { type: unknown; props: Record<string, unknown>; parent: TreeNode | null };

export function hostAncestorTypes(element: HostElement): string[] {
  const ancestorTypes: string[] = [];
  for (let node = (element as unknown as TreeNode).parent; node !== null; node = node.parent) {
    if (typeof node.type === 'string') ancestorTypes.push(node.type);
  }
  return ancestorTypes;
}

export function findHostAncestorProps(
  element: HostElement,
  hostType: string,
): Record<string, unknown> | undefined {
  for (let node = (element as unknown as TreeNode).parent; node !== null; node = node.parent) {
    if (node.type === hostType) return node.props;
  }
  return undefined;
}
