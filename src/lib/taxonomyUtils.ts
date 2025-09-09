import { TaxonomyNode, TreeNode } from "@/models/Taxonomy";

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
