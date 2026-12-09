from heapq import heappop, heappush
from itertools import count
from math import inf


def dijkstra_heap(graph, source):
    """Use adjacency lists over known vertices and nonnegative edge weights."""
    best = {vertex: inf for vertex in graph}
    previous = {}
    serial = count()
    best[source] = 0
    pending = [(0, next(serial), source)]

    while pending:
        cost, _, vertex = heappop(pending)
        if cost != best[vertex]:
            continue
        for neighbor, weight in graph[vertex]:
            offered = cost + weight
            if offered < best[neighbor]:
                best[neighbor] = offered
                previous[neighbor] = vertex
                heappush(pending, (offered, next(serial), neighbor))
    return best, previous


def ticket_example(fee=0):
    return {
        "S": [("A", 9), ("B", 2), ("T", 12)],
        "A": [("C", fee), ("T", 6)],
        "B": [("A", 3), ("C", 4)],
        "C": [("T", 2)],
        "T": [],
        "X": [],
    }


if __name__ == "__main__":
    best, previous = dijkstra_heap(ticket_example(), "S")
    route = ["T"]
    while route[-1] != "S":
        route.append(previous[route[-1]])
    print(best["T"], " -> ".join(reversed(route)))
