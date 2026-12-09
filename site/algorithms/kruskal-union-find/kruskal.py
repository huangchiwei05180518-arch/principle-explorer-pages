def kruskal(n, edges):
    """edges contains (weight, u, v); vertices are 0 through n - 1."""
    parent = list(range(n))
    size = [1] * n

    def find(u):
        while parent[u] != u:
            parent[u] = parent[parent[u]]
            u = parent[u]
        return u

    chosen = []
    for weight, u, v in sorted(edges):
        root_u, root_v = find(u), find(v)
        if root_u == root_v:
            continue
        if size[root_u] < size[root_v]:
            root_u, root_v = root_v, root_u
        parent[root_v] = root_u
        size[root_u] += size[root_v]
        chosen.append((weight, u, v))
    return chosen, sum(weight for weight, _, _ in chosen)
