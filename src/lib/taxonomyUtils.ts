import { TaxonomyNode } from "@/models/Taxonomy";

export function buildHierarchyPath(
  node: TaxonomyNode,
  allNodes: Record<string, TaxonomyNode>
): string {
  const path: string[] = [];
  let currentNode = node;

  while (currentNode) {
    path.unshift(currentNode.name);

    if (currentNode.parentId === 0) {
      break;
    }

    const parentNode = Object.values(allNodes).find(
      (n) => n.id === currentNode.parentId
    );
    if (!parentNode) {
      break;
    }
    currentNode = parentNode;
  }

  return path.join(" > ");
}

export function sortNodesHierarchically(nodes: TaxonomyNode[]): TaxonomyNode[] {
  const nodeMap = new Map<number, TaxonomyNode>();
  const children = new Map<number, TaxonomyNode[]>();

  nodes.forEach((node) => {
    nodeMap.set(node.id, node);
    if (!children.has(node.parentId)) {
      children.set(node.parentId, []);
    }
    children.get(node.parentId)!.push(node);
  });

  children.forEach((childArray) => {
    childArray.sort((a, b) => a.name.localeCompare(b.name));
  });

  function buildHierarchy(parentId: number): TaxonomyNode[] {
    const result: TaxonomyNode[] = [];
    const childNodes = children.get(parentId) || [];

    childNodes.forEach((child) => {
      result.push(child);
      result.push(...buildHierarchy(child.id));
    });

    return result;
  }

  const availableParentIds = Array.from(children.keys());

  if (availableParentIds.includes(0)) {
    return buildHierarchy(0);
  }

  const result: TaxonomyNode[] = [];
  const processedNodes = new Set<number>();

  availableParentIds.forEach((parentId) => {
    if (!processedNodes.has(parentId)) {
      const hierarchyFromThisParent = buildHierarchy(parentId);
      hierarchyFromThisParent.forEach((node) => processedNodes.add(node.id));
      result.push(...hierarchyFromThisParent);
    }
  });

  return result;
}
