from edmonds_karp import edmonds_karp


def maximum_bipartite_matching(left, right, allowed):
    left_nodes = {label: ("left", label) for label in left}
    right_nodes = {label: ("right", label) for label in right}
    allowed_pairs = tuple(dict.fromkeys(allowed))
    source, sink = ("terminal", "source"), ("terminal", "sink")
    vertices = [source, *left_nodes.values(), *right_nodes.values(), sink]

    capacities = {(source, u): 1 for u in left_nodes.values()}
    capacities.update({(v, sink): 1 for v in right_nodes.values()})
    for a, b in allowed_pairs:
        if a not in left_nodes or b not in right_nodes:
            raise ValueError("Each allowed pair must use a known left and right vertex.")
        capacities[left_nodes[a], right_nodes[b]] = 1

    _, flows, _ = edmonds_karp(vertices, capacities, source, sink)
    return [(a, b) for a, b in allowed_pairs if flows[left_nodes[a], right_nodes[b]] == 1]


if __name__ == "__main__":
    example = maximum_bipartite_matching(("A", "B"), ("X", "Y"), [("A", "X"), ("A", "Y"), ("B", "X")])
    print(example)
