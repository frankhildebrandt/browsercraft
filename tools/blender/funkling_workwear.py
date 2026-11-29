"""Clothing masses for the split leather apron, waistcoat, rolled sleeves and boots."""
from hero_garments import lathe
from sculpt_forms import Blob, ellipsoid, rounded_box


def workwear():
    parts = [lathe('Weste', [(1.30, .178, .103, 0), (1.23, .202, .14, -.01),
                             (1.09, .179, .131, -.005), (.98, .182, .133, 0)]),
             lathe('Hose', [(.976, .18, .13, 0), (.90, .204, .145, .003), (.835, .209, .135, .006)]),
             lathe('Guertel', [(1.006, .189, .143, 0), (.963, .197, .146, 0)])]
    for side in (-1, 1):
        x = side * .119
        leg = Blob('Hose', .005)
        leg.ellipsoid((x, 0, .67), (.115, .117, .244))
        leg.capsule((x, 0, .77), (x, -.008, .44), .089)
        leg.capsule((x, 0, .46), (x, .005, .20), .075)
        leg.ellipsoid((x, .013, .333), (.09, .094, .116))
        parts.append(leg.mesh())
        boot = Blob('Stiefel', .005)
        boot.ellipsoid((x, .008, .154), (.092, .091, .14))
        boot.box((x, -.046, .066), (.095, .147, .06), rounding=.85)
        parts.extend([boot.mesh(), rounded_box((x, -.052, .018), (.098, .15, .018), .014, 'Stiefel')])
        sleeve = Blob('Leinen', .005)
        sleeve.capsule((side * .189, 0, 1.258), (side * .267, 0, 1.105), .078)
        sleeve.ellipsoid((side * .27, 0, 1.096), (.085, .086, .043))
        parts.append(sleeve.mesh())
        panel = rounded_box((side * .093, -.122, .837), (.091, .024, .135), .021, 'Schuerze')
        for vertex in panel.data.vertices:
            vertex.co.y += .060 * (vertex.co.x / .19) ** 2
            vertex.co.x *= 1 + .45 * (.97 - vertex.co.z)
        parts.append(panel)
        parts.append(rounded_box((side * .122, -.117, 1.051), (.046, .018, .035), .01, 'Weste'))
    for z in (1.24, 1.16, 1.08):
        parts.append(ellipsoid((0, -.148, z), (.016, .01, .016), 'Kupfer'))
    return parts
