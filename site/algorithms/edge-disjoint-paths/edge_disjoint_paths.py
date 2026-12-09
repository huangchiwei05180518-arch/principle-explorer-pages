from collections import deque

from edmonds_karp import edmonds_karp


def paths_from_unit_flow(source, sink, flows):
    """Extract disjoint simple paths from a feasible 0–1 flow on original edges."""
    if source == sink or any(f not in (0, 1) for f in flows.values()):
        raise ValueError("Use distinct terminals and a feasible unit flow.")

    outgoing = {}
    remaining = set()
    for (u, v), amount in flows.items():
        if amount:
            outgoing.setdefault(u, []).append(v)
            remaining.add((u, v))

    value = sum(int(u == source) - int(v == source) for u, v in remaining)
    if value < 0:
        raise ValueError("The source must have nonnegative net outgoing flow.")

    paths = []
    for _ in range(value):
        parent = {source: None}
        frontier = deque([source])
        while frontier and sink not in parent:
            u = frontier.popleft()
            for v in outgoing.get(u, ()):
                if (u, v) in remaining and v not in parent:
                    parent[v] = u
                    frontier.append(v)

        if sink not in parent:
            raise ValueError("The provided edge values do not describe a feasible flow.")

        path = [sink]
        while path[-1] != source:
            v = path[-1]
            u = parent[v]
            remaining.remove((u, v))
            path.append(u)
        paths.append(path[::-1])
    return paths


if __name__ == "__main__":
    edges = [("S", "A"), ("A", "C"), ("C", "T"), ("S", "B"), ("B", "C"), ("C", "D"), ("D", "T")]
    capacities = {edge: 1 for edge in edges}
    _, flows, _ = edmonds_karp("SABCDT", capacities, "S", "T")
    for path in paths_from_unit_flow("S", "T", flows):
        print(" -> ".join(path))
