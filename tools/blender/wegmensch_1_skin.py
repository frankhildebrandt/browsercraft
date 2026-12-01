"""Share the pull at the assembled sleeves across adjacent low-poly vertices of the same cloth."""
from collections import defaultdict

from wegmensch_binding import assign, bind_workwear, smooth


def smooth_yoke(body):
    vertices = body.data.vertices
    falloff = {}
    for vertex in vertices:
        x, _, z = vertex.co
        amount = smooth((z - 1.058) / .055) * smooth((1.327 - z) / .038)
        amount *= smooth((abs(x) - .087) / .038) * smooth((.337 - abs(x)) / .035)
        if amount > 0:
            falloff[vertex.index] = amount
    neighbours = {i: [] for i in falloff}
    for edge in body.data.edges:
        a, b = edge.vertices
        for i, j in ((a, b), (b, a)):
            if i in neighbours:
                distance = (vertices[i].co - vertices[j].co).length
                neighbours[i].append((j, 1 / max(.015, distance)))
    weights = [{body.vertex_groups[g.group].name: g.weight for g in v.groups} for v in vertices]
    for _ in range(6):
        previous = weights.copy()
        for i, nearby in neighbours.items():
            if not nearby:
                continue
            blend = defaultdict(float)
            mix = .75 * falloff[i]
            for name, value in previous[i].items():
                blend[name] += value * (1 - mix)
            total = sum(weight for _, weight in nearby)
            for j, weight in nearby:
                for name, value in previous[j].items():
                    blend[name] += value * weight * mix / total
            weights[i] = blend
    for i in falloff:
        assign(body, vertices[i], weights[i])


def bind_ferry_worker(body, high, spec, hand_scale):
    bind_workwear(body, high, spec, hand_scale=hand_scale, hand_join=.924 + .017 * hand_scale, trouser_seat=True)
    smooth_yoke(body)
