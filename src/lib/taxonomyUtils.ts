import { type SortBy } from "@/components/SimpleTable";
import { Taxonomy, TaxonomyNode, TreeNode } from "@/models/Taxonomy";

export function flattenTreeToNodes(tree: TreeNode[]): {
  nodes: Record<string, TaxonomyNode>;
  orderedNodes: TaxonomyNode[];
} {
  const nodes: Record<string, TaxonomyNode> = {};
  const orderedNodes: TaxonomyNode[] = [];

  function processNode(node: TreeNode) {
    const taxonomyNode: TaxonomyNode = {
      id: node.id,
      name: node.name,
      parentId: node.parentId,
      type: node.type,
      ...(node.conversationId && { conversationId: node.conversationId }),
      ...(node.createdBy && { createdBy: node.createdBy }),
      ...(node.updatedAt && { updatedAt: node.updatedAt }),
    };

    nodes[node.id.toString()] = taxonomyNode;
    orderedNodes.push(taxonomyNode);

    if (node.children && node.children.length > 0) {
      node.children.forEach(processNode);
    }
  }

  tree.forEach(processNode);
  return { nodes, orderedNodes };
}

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

  const result = path.join(" > ");
  return result;
}

// Typed sorting function for taxonomies
export function sortTaxonomies(taxonomies: Taxonomy[], sortBy: SortBy): Taxonomy[] {
  return taxonomies.sort((a, b) => {
    const { key, direction } = sortBy;
    let aValue: string | number | undefined;
    let bValue: string | number | undefined;

    switch (key) {
      case 'name':
        aValue = a.name?.toLowerCase();
        bValue = b.name?.toLowerCase();
        break;
      case 'nodes':
        aValue = Object.keys(a.nodes || {}).length;
        bValue = Object.keys(b.nodes || {}).length;
        break;
      case 'createdBy.email':
        aValue = a.createdBy?.email?.toLowerCase();
        bValue = b.createdBy?.email?.toLowerCase();
        break;
      case 'createdAt':
        aValue = a.createdAt;
        bValue = b.createdAt;
        break;
      case 'updatedAt':
        aValue = a.updatedAt;
        bValue = b.updatedAt;
        break;
      default:
        return 0;
    }

    // Handle undefined values - put them at the end
    if (aValue === undefined && bValue === undefined) return 0;
    if (aValue === undefined) return 1;
    if (bValue === undefined) return -1;

    if (aValue < bValue) return direction === 'asc' ? -1 : 1;
    if (aValue > bValue) return direction === 'asc' ? 1 : -1;
    return 0;
  });
}
