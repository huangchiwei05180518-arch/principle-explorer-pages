from collections import deque


def edmonds_karp(vertices, capacities, source, sink):
    """Return the maximum flow value, original-edge flows, and the source side of a minimum cut."""
    neighbors = {node: [] for node in vertices}
    if source == sink or source not in neighbors or sink not in neighbors:
        raise ValueError("Source and sink must be two distinct vertices.")

    residual = {}
    for (u, v), capacity in capacities.items():
        if u not in neighbors or v not in neighbors or u == v or (v, u) in capacities:
            raise ValueError("Use known vertices, distinct endpoints and only one original direction per pair.")
        if type(capacity) is not int or capacity < 0:
            raise ValueError("Capacities must be nonnegative integers.")
        residual[u, v] = capacity
        residual[v, u] = 0
        neighbors[u].append(v)
        neighbors[v].append(u)

    total = 0
    while True:
        parent = {source: source}
        queue = deque([source])
        while queue and sink not in parent:
            u = queue.popleft()
            for v in neighbors[u]:
                if v not in parent and residual[u, v] > 0:
                    parent[v] = u
                    queue.append(v)

        if sink not in parent:
            flows = {edge: capacity - residual[edge] for edge, capacity in capacities.items()}
            return total, flows, set(parent)

        path = []
        v = sink
        while v != source:
            u = parent[v]
            path.append((u, v))
            v = u

        amount = min(residual[edge] for edge in path)
        for u, v in path:
            residual[u, v] -= amount
            residual[v, u] += amount
        total += amount


if __name__ == "__main__":
    capacities = {("S", "A"): 1, ("S", "B"): 1, ("A", "B"): 1, ("A", "T"): 1, ("B", "T"): 1}
    value, flows, source_side = edmonds_karp("SABT", capacities, "S", "T")
    print(value)
    print(flows)
    print(sorted(source_side))
