import dagre from 'dagre';
import { Node, Edge, Position } from 'reactflow';
import { FamilyMember } from '@shared/schema';

// Width and Height of the custom node
const NODE_WIDTH = 250;
const NODE_HEIGHT = 100;

export const getLayoutedElements = (nodes: Node[], edges: Edge[]) => {
  const dagreGraph = new dagre.graphlib.Graph();
  dagreGraph.setDefaultEdgeLabel(() => ({}));

  dagreGraph.setGraph({ rankdir: 'TB', nodesep: 50, ranksep: 80 });

  nodes.forEach((node) => {
    dagreGraph.setNode(node.id, { width: NODE_WIDTH, height: NODE_HEIGHT });
  });

  edges.forEach((edge) => {
    dagreGraph.setEdge(edge.source, edge.target);
  });

  dagre.layout(dagreGraph);

  const layoutedNodes = nodes.map((node) => {
    const nodeWithPosition = dagreGraph.node(node.id);
    return {
      ...node,
      targetPosition: Position.Top,
      sourcePosition: Position.Bottom,
      position: {
        x: nodeWithPosition.x - NODE_WIDTH / 2,
        y: nodeWithPosition.y - NODE_HEIGHT / 2,
      },
    };
  });

  return { nodes: layoutedNodes, edges };
};

export const transformMembersToGraph = (members: FamilyMember[]) => {
  const initialNodes: Node[] = [];
  const initialEdges: Edge[] = [];

  members.forEach((member) => {
    // Add Node
    initialNodes.push({
      id: member.id.toString(),
      type: 'familyMember', // Custom node type
      data: { ...member },
      position: { x: 0, y: 0 }, // Position will be calculated by dagre
    });

    // Add Edges (Relationships)
    if (member.fatherId) {
      initialEdges.push({
        id: `e${member.fatherId}-${member.id}`,
        source: member.fatherId.toString(),
        target: member.id.toString(),
        type: 'smoothstep',
        animated: false,
        label: 'Father',
        style: { stroke: 'hsl(var(--muted-foreground))' },
      });
    }

    if (member.motherId) {
      initialEdges.push({
        id: `e${member.motherId}-${member.id}`,
        source: member.motherId.toString(),
        target: member.id.toString(),
        type: 'smoothstep',
        animated: false,
        label: 'Mother',
        style: { stroke: 'hsl(var(--muted-foreground))' },
      });
    }

    // Spouse connections could be added here, but hierarchical layout is tricky with spouses on same rank.
    // For now, we visualize parent-child relationships primarily.
    if (member.spouseId) {
        // Optional: Add a special edge for spouse if needed, or rely on visual grouping
        // For simple DAG layout, we often omit spouse cycles or treat them visually
        initialEdges.push({
            id: `spouse-${member.id}-${member.spouseId}`,
            source: member.id.toString(),
            target: member.spouseId.toString(),
            type: 'straight',
            style: { stroke: 'hsl(var(--accent))', strokeDasharray: '5,5' },
            label: 'Spouse',
            data: { isSpouse: true }
        });
    }
  });
  
  // Filter duplicate spouse edges (A->B and B->A)
  const uniqueEdges = initialEdges.filter((edge, index, self) => {
      if (edge.data?.isSpouse) {
          // Check if reverse exists earlier
          const reverseExists = self.slice(0, index).some(e => 
              e.data?.isSpouse && e.source === edge.target && e.target === edge.source
          );
          return !reverseExists;
      }
      return true;
  });

  return { initialNodes, initialEdges: uniqueEdges };
};
