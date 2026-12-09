from edge_disjoint_paths import paths_from_unit_flow
from edmonds_karp import edmonds_karp


def undirected_edge_disjoint_paths(vertices, edges, source, sink):
    """Return as many simple edge-disjoint paths as possible in an undirected simple graph."""
    vertices = set(vertices)
    capacities = {}
    reverse_middle = {}
    for u, v in edges:
        if u not in vertices or v not in vertices or u == v:
            raise ValueError("Use two distinct known vertices per edge.")
        if (u, v) in reverse_middle or (v, u) in reverse_middle:
            raise ValueError("List each undirected edge only once.")

        # Give the reverse direction a private vertex so the solver can keep
        # its residual arc separate from the forward original arc.
        middle = object()
        reverse_middle[u, v] = middle
        capacities[u, v] = 1
        capacities[v, middle] = 1
        capacities[middle, u] = 1

    _, expanded_flow, _ = edmonds_karp(
        [*vertices, *reverse_middle.values()], capacities, source, sink
    )

    flow = {}
    for (u, v), middle in reverse_middle.items():
        net = expanded_flow[u, v] - expanded_flow[v, middle]
        if net > 0:
            flow[u, v] = net
        elif net < 0:
            flow[v, u] = -net
    return paths_from_unit_flow(source, sink, flow)


if __name__ == "__main__":
    edges = [("S", "A"), ("A", "T"), ("S", "B"), ("B", "T"), ("A", "B")]
    for path in undirected_edge_disjoint_paths("SABT", edges, "S", "T"):
        print(" -> ".join(path))
