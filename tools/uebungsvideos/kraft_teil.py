# Kraftübungen: gemeinsame Grundlage (Geräte, Kurzhantel, Stand mit festen Füßen) und erste Gerüste der Übungen.
# Wird von uebungen.py nach den vorhandenen Übungen eingebunden. Alle Namen tragen das Präfix kr_ bzw. KR_.
# Fachvorgaben: Relentless/claude/fachvorgaben-kraft-videos.md (Trainingswissenschaftler, 19.11.2026).
# Weltkoordinaten wie überall: Person schaut nach −Y, links der Person = +X, Matte Oberkante z = 0.

# ---------------- Geräte als Quader ----------------
# Die Quader gelten schon beim Stellen der Haltung (Fußflächen, Auflage, ground()); als Körper gebaut werden sie erst nach
# dem Stellen aller Bilder (kr_bauen), aber vor dem Festlegen der Strichstärke, damit ihre Kontur volle Stärke hat.
KR_GERAET = {}      # Übung → Liste der Quader
def kr_quader(name, x0, x1, y0, y1, z0, z1, art='kasten'):
    """art: kasten (Kasten, Stufe), polster (Bankauflage), gestell (Bankbeine), wand. Kasten und Polster tragen (Füße, Rücken)."""
    return dict(name=name, art=art, b=(x0, x1, y0, y1, z0, z1), traegt=art in ('kasten', 'polster'))
def kr_kasten(x, y, h, bx=.5, by=.4, name='kasten'):
    """Kasten oder Stufe mit Mitte (x, y) und Höhe h (Stufe 0,15–0,20 m, Step-up-Kasten 0,40–0,45 m)"""
    return [kr_quader(name, x - bx / 2, x + bx / 2, y - by / 2, y + by / 2, 0, h)]
def kr_bank(x, y, h=.42, laenge=1.1, breite=.3, quer=False, name='bank'):
    """Hantelbank: 6 cm Polster mit Oberkante h (0,40–0,45 m) auf zwei Beingestellen mit Fußbalken; Mitte (x, y).
    quer=False: lange Seite entlang Y (Bulgarian Split Squat), quer=True: entlang X (Hip Thrust)."""
    def q(n_, cl, hl, hq, z0, z1, art):          # Mitte entlang der Bank, halbe Länge, halbe Breite
        if quer: return kr_quader(n_, x + cl - hl, x + cl + hl, y - hq, y + hq, z0, z1, art)
        return kr_quader(n_, x - hq, x + hq, y + cl - hl, y + cl + hl, z0, z1, art)
    out = [q(name, 0, laenge / 2, breite / 2, h - .06, h, 'polster')]
    for s in (-1, 1):
        c = s * (laenge / 2 - .14)
        out += [q(name + '_bein', c, .025, breite / 2 - .05, .03, h - .06, 'gestell'), q(name + '_fuss', c, .035, breite / 2 + .03, 0, .03, 'gestell')]
    return out
def kr_wand(y, x0=-10.0, x1=10.0, h=4.0, dicke=.1, name='wand'):
    """Wand mit der Wandfläche bei y (die Person steht auf der +Y-Seite): 20 m breit und 4 m hoch, also über den Bildrand hinaus,
    ohne sichtbare Oberkante. Sie zählt nicht zum Bildausschnitt und bekommt keine Matte."""
    return [kr_quader(name, x0, x1, y - dicke, y, 0, h, 'wand')]
def kr_flaeche(x, y):
    """Höhe der tragenden Fläche unter (x, y): Oberseite eines Kastens oder Bankpolsters, sonst die Matte (0)"""
    return max([0.0] + [g['b'][5] for g in KR_GERAET.get(EX, ()) if g['traegt'] and g['b'][0] <= x <= g['b'][1] and g['b'][2] <= y <= g['b'][3]])
KR_FARBE = {'kasten': ('#b4c3cb', '#93a6b0'), 'polster': ('#3e5263', '#2a3a48'), 'gestell': ('#8796a3', '#5b6f80'), 'wand': ('#dfe9ec', '#c3d2d8'),
            'lehne': ('#3e5263', '#2a3a48'), 'zarge': ('#c9d6dc', '#a7bac3'), 'wand_x': ('#dfe9ec', '#c3d2d8')}     # lehne: Stuhllehne (wie Polster, trägt nicht); zarge: Türzarge; wand_x: Wand mit der Fläche quer zu X (Seitenwand)
KR_WANDARTEN = ('wand', 'wand_x', 'zarge')     # zählen nicht zum Bildausschnitt (Wände ragen über den Bildrand, die Zarge über den Kopf); ausgeblendet hinter der Kamera werden nur wand und wand_x (kr_wand_sicht)
def kr_bauen():
    """Geräte der Übung als Körper anlegen (Toon-Material wie Pfosten und Matte, Kontur über die Freestyle-Silhouette).
    Gibt die Eckpunkte zurück (für Bildausschnitt und Matte)."""
    ecken = []; KR_OBJ.clear()
    for g in KR_GERAET.get(EX, ()):
        x0, x1, y0, y1, z0, z1 = g['b']; ob = bpy.data.objects.new(g['name'], bpy.data.meshes.new(g['name'])); sc.collection.objects.link(ob)
        g_ = bmesh.new(); bmesh.ops.create_cube(g_, size=1); bmesh.ops.scale(g_, vec=(x1 - x0, y1 - y0, z1 - z0), verts=g_.verts[:]); g_.to_mesh(ob.data); g_.free()
        ob.location = ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
        if g['art'] in ('polster', 'kasten', 'lehne'):     # leicht gerundete Kanten (Polster weicher)
            bv = ob.modifiers.new('kante', 'BEVEL'); bv.width = .014 if g['art'] in ('polster', 'lehne') else .006; bv.segments = 3 if g['art'] in ('polster', 'lehne') else 1
        m_ = bpy.data.materials.get('kr_' + g['art']) or toon('kr_' + g['art'], srgb(KR_FARBE[g['art']][0]), srgb(KR_FARBE[g['art']][1]))
        setmat(ob, m_); KR_OBJ.append((g, ob))
        if g['art'] not in KR_WANDARTEN: ecken += [Vector((x, y, z)) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]
    if globals().get('cfg', {}).get('wand_ebene'): kr_wand_ebene()
    return ecken
def kr_wand_ebene():
    """Wände (wand, wand_x) in einer eigenen Ebene rendern (nur mit cfg['wand_ebene']): Steht eine Wand hinter der Figur, findet
    Freestyle dort keine Außenkontur (die Linie „gegen den Hintergrund“ fehlt), der Umriss reißt an Brust und Nacken auf.
    Die Figur wird daher ohne Wände gezeichnet (Hauptebene, Außenkontur gegen leeren Hintergrund), die Wände samt ihrer Kontur in der
    Ebene kr_wand (Figur verdeckt sie dort); der Compositor legt die Hauptebene darüber, darunter die Hintergrundfarbe."""
    ws = [ob for g, ob in KR_OBJ if g['art'] in ('wand', 'wand_x')]
    if not ws: return
    col = bpy.data.collections.new('kr_wand'); sc.collection.children.link(col)
    for ob in ws:
        for c in list(ob.users_collection): c.objects.unlink(ob)
        col.objects.link(ob)
    vl0 = sc.view_layers[0]; vl0.layer_collection.children['kr_wand'].exclude = True
    vl1 = sc.view_layers.new('kr_wand'); vl1.use_freestyle = True; fs = vl1.freestyle_settings
    for l_ in list(fs.linesets): fs.linesets.remove(l_)
    lw = fs.linesets.new('wand'); lw.linestyle = vl0.freestyle_settings.linesets['aussen'].linestyle
    lw.select_by_visibility = True; lw.select_by_edge_types = True; lw.select_silhouette = True; lw.select_border = True; lw.select_crease = False; lw.select_external_contour = True
    lw.select_by_collection = True; lw.collection = col; lw.collection_negation = 'INCLUSIVE'
    sc.render.film_transparent = True
    ng = bpy.data.node_groups.new('kr_wand_comp', 'CompositorNodeTree'); ng.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor')
    r0 = ng.nodes.new('CompositorNodeRLayers'); r0.layer = vl0.name; r1 = ng.nodes.new('CompositorNodeRLayers'); r1.layer = vl1.name
    bg = ng.nodes.new('CompositorNodeRGB'); bg.outputs['Color'].default_value = (*srgb('#eaf3f5'), 1)
    a1 = ng.nodes.new('CompositorNodeAlphaOver'); a2 = ng.nodes.new('CompositorNodeAlphaOver'); out = ng.nodes.new('NodeGroupOutput')
    ng.links.new(bg.outputs['Color'], a1.inputs['Background']); ng.links.new(r1.outputs['Image'], a1.inputs['Foreground'])
    ng.links.new(a1.outputs['Image'], a2.inputs['Background']); ng.links.new(r0.outputs['Image'], a2.inputs['Foreground']); ng.links.new(a2.outputs['Image'], out.inputs[0])
    sc.compositing_node_group = ng; sc.render.use_compositing = True
KR_OBJ = []
def kr_wand_sicht(kamera):
    """Wand ausblenden, wenn die Kamera hinter ihr steht (weitere Blickrichtungen im Prüfpaket), sonst verdeckt sie die Figur"""
    for g, ob in KR_OBJ:
        if g['art'] == 'wand':      # Person steht bei y ≈ 0: Wand ausblenden, wenn Kamera und Person auf verschiedenen Seiten der Wand stehen
            ym = g.get('ym', (g['b'][2] + g['b'][3]) / 2); ob.hide_render = (kamera.matrix_world.translation.y - ym) * (0.0 - ym) < 0     # ym: Bezugsebene (Türrahmen: Mitte der Wand, für alle Teile gleich)
        elif g['art'] == 'wand_x':             # Seitenwand: dasselbe quer zu X (Person bei x ≈ 0)
            xm = (g['b'][0] + g['b'][1]) / 2; ob.hide_render = (kamera.matrix_world.translation.x - xm) * (0.0 - xm) < 0

# ---------------- Kurzhantel ----------------
KR_HANTEL = dict(griff=.13, r=.058, dicke=.045, eck=6)    # Griff zwischen den Scheiben, Scheibenradius, -dicke, Ecken (6 = sechseckig)
def kr_kurzhantel(name='hantel', **k):
    """Kurzhantel entlang der lokalen Z-Achse, Mitte im Ursprung: Griff und zwei sechseckige Scheiben, dunkelgrau"""
    p = dict(KR_HANTEL); p.update(k)
    ob = bpy.data.objects.new(name, bpy.data.meshes.new(name)); sc.collection.objects.link(ob); g_ = bmesh.new()
    bmesh.ops.create_cone(g_, cap_ends=True, segments=16, radius1=.016, radius2=.016, depth=p['griff'] + p['dicke'])
    for s in (-1, 1):
        bmesh.ops.create_cone(g_, cap_ends=True, segments=p['eck'], radius1=p['r'], radius2=p['r'], depth=p['dicke'], matrix=Matrix.Translation((0, 0, s * (p['griff'] + p['dicke']) / 2)))
    g_.to_mesh(ob.data); g_.free()
    setmat(ob, bpy.data.materials.get('kr_hantel') or toon('kr_hantel', srgb('#4a5560'), srgb('#2c353e'))); ob['kr'] = p
    return ob
def kr_handachsen(side):
    """Fingerrichtung d, Querachse der Hand ac (Kleinfinger → Zeigefinger) und Handrücken ru (Weltrichtungen)"""
    h, m = wpos(side + 'Hand'), wpos(side + 'HandMiddle1'); d = (m - h).normalized()
    ac = wpos(side + 'HandIndex1') - wpos(side + 'HandPinky1'); ac = (ac - d * ac.dot(d)).normalized()
    return d, ac, ac.cross(d) * (1 if side == 'Left' else -1)
KR_GRIFFRICHTUNG = {}
def kr_griff(side, curl=55):
    """Hand schließt sich um einen Griff, Finger beugen sicher zur Handfläche. grip() beugt mit derselben Drehung für beide
    Seiten; bei gespiegelten Knochenachsen beugt das eine Hand nach hinten. Die Richtung wird je Seite einmal gemessen."""
    if side not in KR_GRIFFRICHTUNG:
        grip(side, 30); d, ac, ru = kr_handachsen(side)
        KR_GRIFFRICHTUNG[side] = -1 if (wpos(side + 'HandMiddle3', True) - wpos(side + 'HandMiddle1')).dot(ru) > 0 else 1
        print('KR Griffrichtung', side, KR_GRIFFRICHTUNG[side])
    grip(side, curl * KR_GRIFFRICHTUNG[side])
def kr_sd_hantel(p, Mi, pt):
    """vorzeichenbehafteter Abstand (m) eines Weltpunkts zur Hantel (Griff und Scheiben als Zylinder, wie in mess_teil.py)"""
    L = Mi @ Vector(pt); rq = math.hypot(L.x, L.y)
    def zyl(R, zc, hh):
        qx, qy = rq - R, abs(L.z - zc) - hh; return min(max(qx, qy), 0) + math.hypot(max(qx, 0), max(qy, 0))
    d = zyl(.016, 0, (p['griff'] + p['dicke']) / 2)
    for sg in (-1, 1): d = min(d, zyl(p['r'] * .93, sg * (p['griff'] + p['dicke']) / 2, p['dicke'] / 2))
    return d
KR_FINGER_R = (.012, .0115, .0105, .0095)      # halbe Fingerdicke an Grund-, Mittel-, Endgelenk und Spitze (mit Haut, gemessen am Netz)
def _kr_finger_abstand(side, f, p, Mi):
    pk = [wpos(f'{side}Hand{f}{i}') for i in (2, 3)] + [wpos(f'{side}Hand{f}3', True)]
    return min(kr_sd_hantel(p, Mi, q) - r for q, r in zip(pk, KR_FINGER_R[1:]))
def kr_finger_anlegen(side, M, p, cache, daumen_zeige=False):
    """Finger schrittweise beugen, bis sie die Hantel berühren (keine pauschale Beugung, keine Krallen), Daumen ebenso an den Griff
    legen. M: Weltmatrix der Hantel, p: ihre Maße. Das Ergebnis (Winkel je Finger) wird in cache gemerkt und danach nur gesetzt."""
    kr_ruhe()
    if side not in KR_GRIFFRICHTUNG: kr_griff(side, 0)
    sg = KR_GRIFFRICHTUNG[side]; Mi = M.inverted()
    def setz(f, c):
        if not isinstance(c, (tuple, list)): c = (c, c * .9, c * .7)
        for i in (1, 2, 3):
            pb = B(f'{side}Hand{f}{i}'); pb.rotation_mode = 'XYZ'; pb.rotation_euler = (0, 0, math.radians(sg * c[i - 1])); pb.rotation_mode = 'QUATERNION'
        bpy.context.view_layer.update()
    def daumen(a):
        for i in (1, 2):
            pb = B(f'{side}HandThumb{i}'); pb.rotation_mode = 'XYZ'; pb.rotation_euler = (math.radians(a if i == 1 else a * .6), 0, 0); pb.rotation_mode = 'QUATERNION'
        bpy.context.view_layer.update()
    key_ = side
    if key_ not in cache:
        res = {}
        # Gelenk für Gelenk: Grundglied beugen, bis es anliegt, dann Mittelglied, dann Endglied (die Finger umschließen den Griff)
        for f in ('Index', 'Middle', 'Ring', 'Pinky'):
            c = [0, 0, 0]
            for j_, (mx, pk, rr) in enumerate(((90, lambda: [(wpos(f'{side}Hand{f}2'), KR_FINGER_R[1])], 0),
                                               (100, lambda: [(wpos(f'{side}Hand{f}3'), KR_FINGER_R[2])], 0),
                                               (80, lambda: [(wpos(f'{side}Hand{f}3', True), KR_FINGER_R[3])], 0))):
                for a_ in range(0, mx + 1, 5):
                    c[j_] = a_; setz(f, c)
                    d_ = min(kr_sd_hantel(p, Mi, q) - r for q, r in pk())
                    ganz = _kr_finger_abstand(side, f, p, Mi)
                    if ganz < -.003: c[j_] = max(0, a_ - 5); break
                    if d_ < .002: break
                else: c[j_] = min(c[j_], 45)       # dieses Glied erreicht die Hantel nicht: nur leicht gebeugt
            res[f] = tuple(c); setz(f, c)
        # Daumen: Drehung um seine Querachse, bei der Daumenglied und -spitze am nächsten am Griff liegen, ohne einzudringen
        best = None
        for a in range(-90, 61, 5):
            daumen(a); pk = [wpos(f'{side}HandThumb3'), wpos(f'{side}HandThumb3', True)]
            d_ = min(kr_sd_hantel(p, Mi, q) - r for q, r in zip(pk, (.0085, .007)))
            sc_ = abs(d_) + (10 * -d_ if d_ < -.003 else 0)
            if daumen_zeige: sc_ = (wpos(f'{side}HandThumb3', True) - wpos(f'{side}HandIndex2')).length + (10 * -d_ if d_ < -.003 else 0)   # Daumen liegt am Zeigefinger an (kein abstehender Haken)
            if best is None or sc_ < best[0]: best = (sc_, a, d_)
        res['Thumb'] = best[1]; cache[key_] = res
        print('KR Finger', side, {k: v for k, v in res.items()}, 'Daumenabstand', round(best[2], 3))
    for f in ('Index', 'Middle', 'Ring', 'Pinky'): setz(f, cache[key_][f])
    daumen(cache[key_]['Thumb'])
def kr_hantel_hand_matrix(side):
    """Weltmatrix einer Kurzhantel fest in der Hand (gleiche Lage wie kr_hantel_an_hand)"""
    d, ac, ru = kr_handachsen(side); c = (wpos(side + 'HandIndex1') + wpos(side + 'HandPinky1')) / 2 + d * .015 - ru * .046   # Griff mittig quer durch die Hand, tief in der Handfläche (Kraftgriff)
    M = Matrix((d, ac.cross(d), ac)).transposed().to_4x4(); M.translation = c; return M
def kr_hantel_an_hand(ob, side, fr=1):
    """Kurzhantel fest in eine Hand (Knochen-Elternteil mixamorig:<side>Hand, folgt der Hand in jedem Bild):
    Griff quer durch die geschlossene Hand. Die Hand muss im Bild fr schon geschlossen sein (cfg['griff'])."""
    sc.frame_set(fr); bpy.context.view_layer.update(); M = kr_hantel_hand_matrix(side)
    ob.parent = rig; ob.parent_type = 'BONE'; ob.parent_bone = 'mixamorig:' + side + 'Hand'; bpy.context.view_layer.update()
    ob.matrix_world = M; bpy.context.view_layer.update()
def kr_hantel_frei(ob, lage):
    """Kurzhantel je Bild an lage() → (Mitte, Achsrichtung) setzen und als Schlüsselbild speichern (z. B. zwischen beiden Händen)"""
    ob.rotation_mode = 'QUATERNION'
    for fr in range(1, cfg['keys'][-1][0] + 1):
        sc.frame_set(fr); c, a = lage(); ob.location = c; ob.rotation_quaternion = Vector(a).normalized().to_track_quat('Z', 'Y')
        ob.keyframe_insert('location', frame=fr); ob.keyframe_insert('rotation_quaternion', frame=fr)

# ---------------- Stand mit festen Füßen ----------------
KR_RUHE = {}
def _kr_seite(sx): return lambda co, ob: co.x * sx > 0
def kr_ruhe():
    """Lage der Füße in der Ruhehaltung (aufrecht, Füße flach): Fußgelenk, Ballen auf Sohlenhöhe, Knochenlagen, Beinlängen"""
    if KR_RUHE: return
    l0, r0 = rig.location.copy(), rig.rotation_euler.copy(); rig.location = (0, 0, 0); rig.rotation_euler = (0, 0, 0); reset()
    for side, sx in (('Left', 1), ('Right', -1)):
        s0 = lowpts(_kr_seite(sx), [shoes]); b = wpos(side + 'ToeBase')
        KR_RUHE[side] = dict(a=wpos(side + 'Foot'), b=Vector((b.x, b.y, s0)), Mf=rig.matrix_world @ B(side + 'Foot').matrix, Mt=rig.matrix_world @ B(side + 'ToeBase').matrix,
                             l1=(wpos(side + 'Leg') - wpos(side + 'UpLeg')).length, l2=(wpos(side + 'Foot') - wpos(side + 'Leg')).length, h=wpos(side + 'UpLeg'))
    KR_RUHE['hips'] = wpos('Hips'); KR_RUHE['schulter'] = wpos('LeftArm'); r = KR_RUHE['Left']
    KR_RUHE['blick0'] = kr_blickwinkel()[0]      # Linie Ohr → Auge beim Blick geradeaus (Ruhehaltung)
    KR_RUHE['dir'] = {n: (rig.matrix_world.to_3x3() @ (rig.data.bones['mixamorig:' + n].matrix_local.to_3x3() @ Vector((0, 1, 0)))).normalized() for n in ('Spine', 'Spine1', 'Spine2', 'Neck', 'Head')}
    print('KR_RUHE Oberschenkel', round(r['l1'], 3), 'Unterschenkel', round(r['l2'], 3), 'Fußgelenk über Sohle', round(r['a'].z - r['b'].z, 3), 'Ballen vor Fußgelenk', round(r['a'].y - r['b'].y, 3),
          'Hüftgelenk', [round(c, 3) for c in r['h']], 'Becken', [round(c, 3) for c in KR_RUHE['hips']])
    rig.location = l0; rig.rotation_euler = r0; bpy.context.view_layer.update()
def kr_fuss(side, x, y, z=None, aussen=0.0, ferse=0.0, bezug='ballen'):
    """Lage eines aufgesetzten Fußes: (x, y) Ballen (bezug='ballen') bzw. Fußgelenk ('knoechel') im Grundriss, z Höhe der Fläche
    (Standard: Matte oder Gerät darunter), aussen Fußspitze nach außen (Grad), ferse Ferse um den Ballen gehoben (Grad, < 0 gesenkt).
    Die Sohle liegt wie in der Ruhehaltung flach; die Zehen bleiben auch bei gehobener Ferse flach auf der Fläche."""
    kr_ruhe(); r = KR_RUHE[side]; sx = 1 if side == 'Left' else -1; Rz = Matrix.Rotation(math.radians(sx * aussen), 4, 'Z')
    if bezug == 'knoechel': d = Rz.to_3x3() @ (r['a'] - r['b']); x, y = x - d.x, y - d.y
    if z is None: z = kr_flaeche(x, y)
    F = Vector((x, y, z)); Tz = Matrix.Translation(F) @ Rz @ Matrix.Translation(-r['b'])
    T = Tz @ Matrix.Translation(r['b']) @ Matrix.Rotation(math.radians(ferse), 4, 'X') @ Matrix.Translation(-r['b'])
    return dict(side=side, T=T, Tz=Tz, A=T @ r['a'], F=F, vor=Rz.to_3x3() @ Vector((0, -1, 0)))
def kr_bein(fu, pole=None):
    """Bein zum festen Fuß lösen: Ober- und Unterschenkel per IK zum Fußgelenk, Kniescheibe zeigt nach pole (Standard: Fußrichtung,
    also Knie über den Fußspitzen); Fuß und Zehen liegen danach genau wie in fu (aus kr_fuss) vorgegeben."""
    side = fu['side']; r = KR_RUHE[side]; pole = Vector(pole) if pole is not None else fu['vor'] + Vector((0, 0, .05))
    ik2(side + 'UpLeg', side + 'Leg', fu['A'], pole)
    t = (wpos(side + 'Leg') - wpos(side + 'UpLeg')).normalized(); roll_to(side + 'UpLeg', pole - t * pole.dot(t))
    aim(side + 'Leg', fu['A'] - wpos(side + 'Leg'))
    s = (fu['A'] - wpos(side + 'Leg')).normalized(); roll_to(side + 'Leg', pole - s * pole.dot(s))
    Mi = rig.matrix_world.inverted(); B(side + 'Foot').matrix = Mi @ fu['T'] @ r['Mf']; bpy.context.view_layer.update()
    Mt = fu['Tz'] @ r['Mt']; Mt.translation = wpos(side + 'ToeBase'); B(side + 'ToeBase').matrix = Mi @ Mt; bpy.context.view_layer.update()
    fehl = (wpos(side + 'Foot') - fu['A']).length
    if fehl > .01: print('PRUEF Bein', side, 'erreicht das Fußgelenk nicht, es fehlen', round(fehl, 3), 'm')
    return fehl
def kr_beinlaenge(side, knie):
    """Abstand Hüftgelenk–Fußgelenk bei knie Grad Kniebeugung"""
    kr_ruhe(); r = KR_RUHE[side]; return math.sqrt(r['l1'] ** 2 + r['l2'] ** 2 + 2 * r['l1'] * r['l2'] * math.cos(math.radians(knie)))
def kr_becken_ueber(A, H_seite, side):
    """Lage des Beckens (Kopf des Hüftknochens), wenn das Hüftgelenk der Seite bei H_seite liegt (Ruheabstand, ohne Beckenkippung)"""
    kr_ruhe(); return H_seite + (KR_RUHE['hips'] - KR_RUHE[side]['h'])
def kr_wirbel(R, namen=('Spine', 'Spine1', 'Spine2'), beug=0.0):
    """Wirbelsäule wie in der Ruhehaltung (neutral, natürliche Krümmung), als Ganzes um R gedreht (Weltdrehung, 3x3);
    beug: zusätzliche Beugung nach vorn (Grad, je Knochen gleich verteilt)"""
    kr_ruhe(); k = 0.0
    for n in namen:
        k += beug / len(namen); aim(n, R @ Matrix.Rotation(math.radians(k), 3, 'X') @ KR_RUHE['dir'][n])
def kr_kopf(blick=0.0, hals=.5, ziel=None, plus=0.0):
    """Gemeinsame Kopf- und Nackenhaltung für alle Kraftübungen: Hals und Kopf beugen bzw. strecken sich in der Körpermittelebene,
    bis der Blick den Höhenwinkel blick hat (Grad, 0 = waagerecht geradeaus, − nach unten; gemessen an der Linie Ohr → Auge
    gegenüber der Ruhehaltung). ziel: Weltpunkt, auf den der Blick fällt (z. B. Boden vor den Händen), ersetzt blick.
    hals: Anteil der Bewegung im Hals, der Rest im Kopfgelenk. Am Ende jeder Haltung aufrufen."""
    kr_ruhe()
    if any(a_ == 'kopfaus=1' for a_ in args): return None     # Prüfhilfe: Kopf wie in der Ruhehaltung
    ax = _ach('Spine2', (1, 0, 0)); g = None
    for _ in range(6):
        g, A = kr_blickwinkel(); g -= KR_RUHE['blick0']
        if ziel is not None: v = Vector(ziel) - A; blick = math.degrees(math.atan2(v.z, -v.y)) + plus
        if abs(g - blick) < .8: break
        d = (g - blick); twist('Neck', d * hals, ax); twist('Head', d * (1 - hals), ax)      # + um die Querachse = Blick senkt sich
    return g
def kr_rumpf(H, rumpf=0.0, kipp=None, kopf=None):
    """Stand: Becken (Kopf des Hüftknochens) an Weltpunkt H, Rumpf rumpf Grad nach vorn geneigt (gerader, neutraler Rücken),
    Becken kippt mit (Standard: halbe Rumpfneigung). Hals und Kopf folgen dem Rumpf wie in der Ruhehaltung; ausgerichtet
    werden sie am Ende der Haltung mit kr_kopf(). Vorher reset()."""
    rig.rotation_euler = (0, 0, 0); rig.location = (0, 0, 0); bpy.context.view_layer.update()
    rig.location = Vector(H) - wpos('Hips'); bpy.context.view_layer.update()
    k = rumpf * .5 if kipp is None else kipp
    if k: twist('Hips', k, (1, 0, 0))
    kr_wirbel(Matrix.Rotation(math.radians(rumpf), 3, 'X'))     # neutral wie in der Ruhehaltung, um rumpf Grad nach vorn geneigt
def kr_arme_haengen(sides=('Left', 'Right')):
    for side in sides:
        sx = 1 if side == 'Left' else -1; aim(side + 'Arm', V(sx * .1, .02, -1)); aim(side + 'ForeArm', V(sx * .06, -.04, -1)); aim(side + 'Hand', V(sx * .04, -.02, -1))
def kr_handruecken(side, ziel, w=1.0):
    """Hand um ihre Längsachse rollen, bis der Handrücken in Richtung ziel zeigt (wie flat(), aber beliebige Richtung)"""
    d, ac, zc = kr_handachsen(side); zc = zc - d * zc.dot(d); zt = Vector(ziel); zt = zt - d * zt.dot(d)
    if zc.length < 1e-5 or zt.length < 1e-4: return
    zc.normalize(); zt.normalize(); twist(side + 'Hand', math.degrees(math.atan2(d.dot(zc.cross(zt)), zc.dot(zt))) * w, d)

# ---------------- Gerüste der Übungen (Haltung nur grob, noch nicht fachlich ausgearbeitet) ----------------
KR_KEYS = ((1, 0), (12, 0), (60, 1), (84, 1), (132, 0), (144, 0))     # 2 s ab, 1 s halten, 2 s auf (24 Bilder/s)
KR_KEYS_HALTEN = ((1, 0), (10, 0), (58, 1), (130, 1), (154, 0), (162, 0))   # Plank/Seitstütz: 2 s heben, 3 s halten
KR_NAMEN_AB = {'start': 0, 'oben': 0, 'mitte': .5, 'tief': 1, 'unten': 1, 'ende': 1}     # Bewegung nach unten (Kniebeuge, Split Squat)
KR_NAMEN_AUF = {'start': 0, 'unten': 0, 'mitte': .5, 'oben': 1, 'ende': 1}             # Bewegung nach oben (Hip Thrust, Wadenheben, Plank)
def kr_mitte(A, B_): return (A + B_) / 2

# Goblet Squat: eine Kurzhantel senkrecht vor dem Brustbein; Handflächen nach oben unter der oberen Scheibe, Finger um deren
# Rand, Ellbogen unten
P['squat'] = {'fx': .16, 'aussen': 15.0, 'rumpf': 30.0, 'schien': 33.0}
def squat(ph):
    q = P['squat']; t = max(0, min(1, ph)); reset(); kr_ruhe()
    fu = {s: kr_fuss(s, sx * q['fx'], 0, 0, q['aussen']) for s, sx in (('Left', 1), ('Right', -1))}
    r = KR_RUHE['Left']; A = fu['Left']['A']
    # oben: Hüftgelenk über dem Fußgelenk, Knie 5° gebeugt; unten: Schienbein q['schien'] vor, Oberschenkel waagerecht
    d0 = kr_beinlaenge('Left', 5); H0 = Vector((r['h'].x, A.y + .02, A.z + math.sqrt(max(0, d0 ** 2 - (A.x - r['h'].x) ** 2 - .02 ** 2))))
    s_ = math.radians(q['schien']); K = A + fu['Left']['vor'] * (r['l2'] * math.sin(s_)) + Vector((0, 0, r['l2'] * math.cos(s_)))
    H1 = Vector((r['h'].x, K.y + math.sqrt(max(0, r['l1'] ** 2 - (K.x - r['h'].x) ** 2)), K.z))
    kr_rumpf(kr_becken_ueber(A, H0.lerp(H1, t), 'Left'), q['rumpf'] * t)
    for s in ('Left', 'Right'): kr_bein(fu[s])
    # Hantel: Mitte vor dem Brustbein. Die Handballen liegen unter dem seitlichen Rand der oberen Scheibe, die Handflächen umfassen
    # sie von unten und seitlich, die Finger zeigen nach oben bzw. außen um den Scheibenrand (kein Tablett-Griff); Ellbogen unten
    a = math.radians(q['rumpf'] * t); u = V(0, -math.sin(a), math.cos(a)); vo = V(0, -math.cos(a), -math.sin(a)); h_ = KR_HANTEL_GOBLET
    C = wpos('Spine2', True) - u * .17 + vo * (.13 + h_['r'])
    for side, sx in (('Left', 1), ('Right', -1)):
        d = V(sx * .2, -.15, 1); Pc = C + Vector((sx * (h_['r'] * .93 + .026), 0, h_['griff'] / 2 - .004)); W = Pc - d * .045
        ik2(side + 'Arm', side + 'ForeArm', W, (sx * .35, -.2, -1)); aim(side + 'Hand', d); kr_handruecken(side, (sx, .1, -.35))
    q['hoff'] = (kr_mitte(wpos('LeftHand'), wpos('RightHand')) - C).copy(); q['C'] = C.copy()      # Hantelmitte relativ zu den Handgelenken
    kr_kopf(-8 * t)      # Kopf neutral: im Stand geradeaus, unten leicht nach vorn unten (nicht auf die Hantel), Hals frei
KR_HANTEL_GOBLET = dict(KR_HANTEL, r=.07, dicke=.05)
def _kr_squat_griff():
    for s_ in ('Left', 'Right'): kr_finger_anlegen(s_, Matrix.Translation(P['squat']['C']), KR_HANTEL_GOBLET, P['squat'].setdefault('finger', {}))
EXS['squat'] = dict(pose=squat, kopf_linie=True, keys=KR_KEYS, perframe=True, wurzel=True, tight=True, cam=V(.9, -1, .25), zone=None, blatt=(1, 36, 60), bilder=KR_NAMEN_AB,
                    griff_kontakt=_kr_squat_griff, hanteln=('goblet',), grenzen={'Sprunggelenk hochgezogen': 36})   # Kamera 42° schräg von vorn: Tiefe, Oberschenkel und Knie über den Fußspitzen zu sehen

# Bulgarian Split Squat: hinterer Fußrücken auf der Bank (42 cm), vorderes Bein links, je eine Kurzhantel seitlich.
# Die Lage von Becken und Bankkante wird aus den Zielwinkeln berechnet (kr_bss_geometrie).
P['bss'] = {'h': .42, 'fx': .1, 'rx': -.1, 'schien1': 15.0, 'streck1': 20.0, 'knie_z': .13, 'knie0': 12.0, 'rumpf0': 8.0, 'rumpf1': 15.0, 'rz': .07, 'arm_x': .37, 'arm_y': .12}
def kr_bss_geometrie():
    """Unten: vorderes Schienbein schien1° vor, hinteres Hüftgelenk streck1° gestreckt, hinteres Kniegelenk knie_z über der Matte
    (Haut etwa 5–8 cm), Becken waagerecht. Daraus folgen Beckenlage unten, Fußgelenk hinten und die Bankkante."""
    q = P['bss']; kr_ruhe(); r = KR_RUHE['Left']; l1, l2 = r['l1'], r['l2']
    fu = kr_fuss('Left', q['fx'], 0, 0, 5); A = fu['A']; s_ = math.radians(q['schien1']); b_ = math.radians(q['streck1'])
    K = A + fu['vor'] * (l2 * math.sin(s_)) + Vector((0, 0, l2 * math.cos(s_)))
    hz = q['knie_z'] + l1 * math.cos(b_); hy = K.y + math.sqrt(max(0, l1 ** 2 - (hz - K.z) ** 2 - (K.x - r['h'].x) ** 2))
    KR_ = Vector((q['rx'], hy + l1 * math.sin(b_), q['knie_z'])); az = q['h'] + q['rz']
    ay = KR_.y + math.sqrt(max(0, l2 ** 2 - (az - KR_.z) ** 2)); q['kante'] = ay + .02; q['RA_y'] = ay
    q['H1'] = Vector((r['h'].x, hy, hz)); d0 = kr_beinlaenge('Left', q['knie0']); h0y = hy - .03
    q['H0'] = Vector((r['h'].x, h0y, A.z + math.sqrt(max(0, d0 ** 2 - (h0y - A.y) ** 2 - (A.x - r['h'].x) ** 2))))
    kn = 180 - math.degrees(math.acos(max(-1, min(1, ((Vector((q['rx'], hy, hz)) - KR_).normalized()).dot((Vector((q['rx'], ay, az)) - KR_).normalized())))))
    KR_GERAET['bss'] = kr_bank(q['rx'], q['kante'] + .55, q['h'], laenge=1.1, breite=.3)
    print('KR bss Bankkante', round(q['kante'], 3), 'vordere Ferse bis Kante', round(q['kante'] - (fu['F'].y + .2), 3), 'hinteres Knie gebeugt', round(kn), '° Hüftgelenk unten', [round(c, 3) for c in q['H1']])
def _kr_bss_hinten(q):
    """hinteres Bein: Fußgelenk über der Bankkante, Fuß gestreckt nach hinten, Fußrücken liegt auf dem Polster"""
    RA = Vector((q['rx'], q['RA_y'], q['h'] + q['rz']))
    ik2('RightUpLeg', 'RightLeg', RA, (0, -.25, -1)); aim('RightFoot', V(0, 1, -.3)); aim('RightToeBase', V(0, 1, .05))
def bss(ph):
    q = P['bss']; t = max(0, min(1, ph))
    if 'kante' not in q: kr_bss_geometrie()
    if not q.get('rz_ok'):
        # einmal messen, oben und unten: Der Fußrücken liegt auf, Unterschenkel und Hosensaum stecken nie im Polster
        q['rz_ok'] = True; rz_ = []
        for tt in (0, 1):
            bss(tt)
            for _ in range(8):
                g_ = kr_luecke('bank')
                if abs(g_) < .003: break
                q['rz'] -= g_; _kr_bss_hinten(q)
            rz_.append(q['rz'])
        q['rz0'], q['rz1'] = rz_; print('KR bss Fußgelenk über Bank oben/unten', [round(x, 3) for x in rz_])
    reset(); kr_ruhe()
    fu = kr_fuss('Left', q['fx'], 0, 0, 5)
    kr_rumpf(kr_becken_ueber(fu['A'], q['H0'].lerp(q['H1'], t), 'Left'), q['rumpf0'] + (q['rumpf1'] - q['rumpf0']) * t)
    if 'rz1' in q: q['rz'] = q['rz0'] + (q['rz1'] - q['rz0']) * t     # Fuß rollt beim Absenken etwas auf dem Polster
    kr_bein(fu); _kr_bss_hinten(q)
    for _ in range(4):     # hinterer Fußrücken liegt in jedem Bild auf dem Polster (0 bis 5 mm)
        g_ = kr_luecke('bank', ['RightFoot', 'RightToeBase'])
        if 0 <= g_ <= .005: break
        q['rz'] -= g_ - .003; _kr_bss_hinten(q)
    # Arme hängen leicht abgespreizt und etwas hinter der Körpermitte: Die Hanteln bleiben in der Tiefe neben bzw. leicht hinter dem
    # vorderen Oberschenkel, mindestens eine Handbreit entfernt
    for side, sx in (('Left', 1), ('Right', -1)):
        aim(side + 'Arm', V(sx * q['arm_x'], q['arm_y'], -1)); aim(side + 'ForeArm', V(sx * q['arm_x'] * .8, q['arm_y'] * .5, -1)); aim(side + 'Hand', V(sx * q['arm_x'] * .5, q['arm_y'] * .3, -1))
    # In der Seitenansicht liegt die hintere Hantel genau hinter der vorderen: rechte Hand auf gleiche Höhe und Tiefe wie die linke
    WL = wpos('LeftHand'); cx = (wpos('LeftArm').x + wpos('RightArm').x) / 2
    ik2('RightArm', 'RightForeArm', Vector((2 * cx - WL.x, WL.y, WL.z)), (-.3, -.3, -1)); aim('RightHand', V(-q['arm_x'] * .5, q['arm_y'] * .3, -1))
    kr_kopf(-10)     # Blick leicht nach vorn unten, Kopf in Verlängerung des leicht geneigten Rumpfs
EXS['bss'] = dict(pose=bss, kopf_linie=True, keys=KR_KEYS, perframe=True, wurzel=True, cam=V(1, 0, .02), zone=None, blatt=(1, 36, 60), bilder=KR_NAMEN_AB,
                  griff_kontakt=lambda: [kr_finger_anlegen(s_, kr_hantel_hand_matrix(s_), KR_HANTEL, P['bss'].setdefault('finger', {})) for s_ in ('Left', 'Right')],
                  hanteln=('hand_l', 'hand_r'), auflage=('bank',), hantel_abstand=.08)

# Wadenheben beidbeinig auf der Stufe (18 cm): Ballen an der Kante, Fersen frei, linke Hand gleitet flach an der Wand in etwa Schulterhöhe
# (Wand 44 cm vor der Stufenkante, damit der Ellbogen etwa 30° gebeugt ist: weiter weg reicht der Arm bei aufrechtem Rumpf nur gestreckt), ohne Hantel; Rumpf und Kopf neutral wie in der Ruhehaltung
P['calf'] = {'h': .18, 'kante': 0.0, 'fx': .1, 'ferse0': -18.0, 'ferse1': 35.0, 'knie': 5.0, 'wand': .44, 'ellbogen': 25.0, 'hoch': .08}
KR_GERAET['calf'] = kr_kasten(0, P['calf']['kante'] - .15, P['calf']['h'], bx=.7, by=.3, name='stufe') + kr_wand(P['calf']['kante'] - P['calf']['wand'], dicke=.3)   # 30 cm dick: in der Seitenansicht als Wandfläche zu sehen
def calf(ph):
    q = P['calf']; t = max(0, min(1, ph)); reset(); kr_ruhe()
    fe = q['ferse0'] + (q['ferse1'] - q['ferse0']) * t
    fu = {s: kr_fuss(s, sx * q['fx'], q['kante'] - .006, q['h'] + q.setdefault('dz', {}).get(round(fe), 0.0), 4, fe) for s, sx in (('Left', 1), ('Right', -1))}   # Ballen auf der Stufenkante
    r = KR_RUHE['Left']; A = fu['Left']['A']; d = kr_beinlaenge('Left', q['knie'])
    H = Vector((r['h'].x, A.y, A.z + math.sqrt(max(0, d ** 2 - (A.x - r['h'].x) ** 2))))
    kr_rumpf(kr_becken_ueber(A, H, 'Left'), 0, 0, 0)
    for s in ('Left', 'Right'): kr_bein(fu[s])
    # rechter Arm hängt eng am Körper: In der Seitenansicht liegt er ganz hinter Rumpf und Becken
    aim('RightArm', V(-.06, .01, -1)); aim('RightForeArm', V(-.02, -.02, -1)); aim('RightHand', V(0, -.02, -1))
    # Hand gleitet mit dem Körper an der Wand: Handgelenk in Schulterhöhe, mindestens 6 cm seitlich, Ellbogen über die ganze Bewegung
    # q['ellbogen'] Grad gebeugt. Steht der Körper weiter von der Wand weg, neigt sich die Hand zur Wand (Fingerkuppen und
    # Handfläche liegen leicht an); steht er näher, gleitet die Hand etwas über Schulterhöhe
    S = wpos('LeftArm'); l1 = (wpos('LeftArm', True) - S).length; l2 = (wpos('LeftForeArm', True) - wpos('LeftForeArm')).length
    rr = math.sqrt(l1 ** 2 + l2 ** 2 + 2 * l1 * l2 * math.cos(math.radians(q['ellbogen']))); wf = q['kante'] - q['wand']
    W = Vector((S.x + .06, max(wf + .03, S.y - math.sqrt(max(0, rr ** 2 - .06 ** 2))), S.z))
    # nah an der Wand: Die Hand gleitet bis q['hoch'] über Schulterhöhe und den Rest seitlich nach außen, der Ellbogen bleibt gleich
    dz_ = min(q['hoch'], math.sqrt(max(0, rr ** 2 - .06 ** 2 - (S.y - W.y) ** 2))); W.z += dz_
    W.x = S.x + math.sqrt(max(.06 ** 2, rr ** 2 - (S.y - W.y) ** 2 - dz_ ** 2))
    ik2('LeftArm', 'LeftForeArm', W, (.6, .2, -.8)); kr_kopf(0)     # Kopf geradeaus
    k_ = round(fe); g_ = kr_luecke('stufe', ['LeftFoot', 'LeftToeBase', 'RightFoot', 'RightToeBase'])
    if not (.003 <= g_ <= .006) and q.setdefault('dz_n', {}).get(k_, 0) < 4:     # Sohle liegt auf der Stufe (roh 4–8 mm, geglättet etwa 0–5 mm), je Fersenwinkel eingemessen
        q['dz_n'][k_] = q['dz_n'].get(k_, 0) + 1; q['dz'][k_] = q['dz'].get(k_, 0.0) + .0045 - g_; return calf(ph)
    hl = (wpos('LeftHandMiddle3', True) - wpos('LeftHand')).length; ne = math.asin(max(0, min(.9, (W.y - wf - .03) / hl)))
    aim('LeftHand', Vector((.05, -math.sin(ne) - .1 * math.cos(ne), math.cos(ne)))); kr_handruecken('Left', (0, 1, 0))
EXS['calf'] = dict(pose=calf, kopf_linie=True, keys=KR_KEYS, perframe=True, wurzel=True, cam=V(1, 0, 0), zone=None, blatt=(1, 36, 60), bilder=KR_NAMEN_AUF, auflage=('stufe',))

# Hip Thrust: Bank quer (40 cm), unterer Schulterblattrand auf der Kante, Kurzhantel quer in der Hüftbeuge (Hände greifen die
# Scheiben von außen), Nacken gebeugt, Blick zu den Knien. Oben liegen Schulter, Hüfte und Knie auf einer Linie, Schienbein senkrecht.
P['thrust'] = {'h': .40, 'kante': 0.0, 'huefte0': 98.0, 'roll': .04, 'fx': .13, 'blick0': 20.0, 'blick1': 55.0, 'kipp': 8.0, 'hv': .08, 'bw1': .6, 'bw2': .3}   # huefte0: Hüftbeugung unten (Grad, mit gesetzten Beinen gesucht); bw1/bw2: Anteil der Beckenneigung an Lende und Brustkorb (oberer Rücken liegt flacher auf der Bank; ganz flach = Hohlkreuz, ganz mitgekippt = Sitzen)
KR_GERAET['thrust'] = kr_bank(0, P['thrust']['kante'] + .16, P['thrust']['h'], laenge=1.1, breite=.32, quer=True)
def _kr_thrust_rumpf(al, ref=None, kipp=0.0):
    """Rückenlage, Kopf nach +Y; Becken al Grad über der Waagerechten (zum Kopf ansteigend). Lende und Brustkorb folgen nur
    anteilig (bw1, bw2) von der Neigung ref (oben, Brustkorb auf der Bank) aus: unten sinkt das Becken, der Brustkorb bleibt
    an der Bank liegen (wie bei der Bridge, sonst kippt der Rumpf als starres Stück zum Sitzen). Nacken leicht gebeugt
    (Kinn zur Brust) gegen den Brustkorb. Gibt Richtung u und Vorderseite n des Beckens zurück."""
    q = P['thrust']; ref = al if ref is None else ref
    rig.rotation_euler = (math.radians(-90 + al - kipp), 0, 0); a = math.radians(al)     # kipp: Becken aufgerichtet (Schambein zu den Rippen), oben gegen Hohlkreuz und hängendes Gesäß
    for n_, f_ in (('Spine', 1.0), ('Spine1', q['bw1']), ('Spine2', q['bw2'])):
        kr_wirbel(Matrix.Rotation(math.radians(-90 + ref + (al - ref) * f_), 3, 'X'), (n_,))
    R2 = Matrix.Rotation(math.radians(-90 + ref + (al - ref) * q['bw2']), 3, 'X')
    aim('Neck', R2 @ KR_RUHE['dir']['Neck']); aim('Head', R2 @ KR_RUHE['dir']['Head'])    # Kopf: Blickrichtung am Ende von thrust() (kr_kopf)
    u = V(0, math.cos(a), math.sin(a)); n = V(0, -math.sin(a), math.cos(a))
    return u, n
def _kr_thrust_ruecken(L):
    """Punkt auf der Wirbelsäule L m über dem Becken (entlang der Knochen gemessen) und Punkt auf der Rückenfläche darunter"""
    q = P['thrust']; ks = ('Hips', 'Spine', 'Spine1', 'Spine2', 'Neck')
    for i_ in range(len(ks) - 1, -1, -1):
        if q['kd'][ks[i_]] <= L or i_ == 0: break
    b_ = ks[i_]; nx = ks[min(i_ + 1, len(ks) - 1)]
    S = wpos(b_) + (wpos(nx) - wpos(b_)).normalized() * (L - q['kd'][b_])
    return S, S - _ach(b_ if b_ != 'Hips' else 'Spine', (0, -1, 0)) * q['d']
def kr_thrust_hantel():
    """Mitte der Hantel in der Hüftbeuge (aus Lage und Drehung des Beckens) und ihre Achse (quer)"""
    q = P['thrust']; n = _ach('Hips', (0, -1, 0)); u = _ach('Hips', (0, 0, 1)); hv, hn = kr_thrust_lage()
    return wpos('Hips') + n * (q['dh'] + KR_HANTEL['r'] + hn) - u * hv, Vector((1, 0, 0))
def _kr_thrust_phi():
    """Hüftbeugung (Grad): Oberschenkel gegen die Verlängerung des Beckens nach unten (0 = gestreckt)"""
    return math.degrees((wpos('LeftLeg') - wpos('LeftUpLeg')).angle(-_ach('Hips', (0, 0, 1))))
def kr_thrust_lage():
    """Lage der Hantel im Rahmen des Beckens (hv entlang des Rumpfs, hn über der Haut) aus dem aktuellen Hüftwinkel"""
    q = P['thrust']
    if 'tab_r' not in q: return q['hv'], q.get('hn', 0.0)
    r_ = min(1.0, max(0.0, _kr_thrust_phi() / q['phi0']))
    return q['hv1'] + (q['hv0'] - q['hv1']) * r_, float(np.interp(r_, q['tab_r'], q['tab_hn']))
def _kr_thrust_hn_suchen():
    """kleinster Abstand hn, bei dem die Hantel (bei q['hv']) 3 mm frei über Haut und Hose liegt (nur beim Einmessen)"""
    q = P['thrust']; lo, hi = -.06, .30
    for _ in range(14):
        q['hn'] = (lo + hi) / 2
        if kr_hantel_netzabstand(kr_thrust_hantel_matrix().inverted(), gr=KR_THRUST_HAUT) >= .003: hi = q['hn']
        else: lo = q['hn']
    q['hn'] = hi; return hi
KR_THRUST_HAUT = ('Spine', 'Hips', 'LeftUpLeg', 'RightUpLeg', 'LeftLeg', 'RightLeg')   # Haut unter der Hantel: Unterbauch, Becken und Beine (mit Hose)
def thrust(ph):
    q = P['thrust']; t = max(0, min(1, ph)); reset(); kr_ruhe()
    if 'Lb' not in q:
        # einmal messen: Abstand Becken → unterer Schulterblattrand (etwa 17 cm unter dem Schultergelenk) und Rückendicke
        rig.location = (0, 0, 0); _kr_thrust_rumpf(0); hz = wpos('Hips').z
        q['kd'] = {n_: (wpos(n_) - wpos('Hips')).length for n_ in ('Hips', 'Spine', 'Spine1', 'Spine2', 'Neck')}   # Abstände entlang der geraden Wirbelsäule
        q['Lb'] = KR_RUHE['schulter'].z - .17 - KR_RUHE['hips'].z; q['d'] = hz - lowg(['Spine1', 'Spine2'], .5); q['db'] = hz - lowg(['Hips'], .5); q['dh'] = kr_hoechst(['Hips']) - hz
        q['C'] = Vector((0, q['kante'] + .01, q['h'])); reset()
    def oberkoerper(al, w=1.0):
        # w: 1 = oben (unterer Schulterblattrand auf der Kante), 0 = unten: der Rücken rollt über die Kante, die Auflage wandert
        # q['roll'] weiter zu den Schultern; die Hantel rückt etwas zum Bauch, weil die Oberschenkel in die Hüftbeuge kommen
        reset(); rig.location = (0, 0, 0); u, n = _kr_thrust_rumpf(al, q.get('al1'), q['kipp'] * w); bpy.context.view_layer.update(); Lb_ = q['Lb'] + q['roll'] * (1 - w)
        rig.location = q['C'] - _kr_thrust_ruecken(Lb_)[1] + rig.location; bpy.context.view_layer.update()   # Rückenfläche (d hinter der Wirbelsäule) an der Bankkante
        _kr_thrust_arme(u, n)
        for _ in range(8):     # Rücken liegt genau auf der Bank auf (die Beine stehen hier noch in Ruhelage, vor der Bank)
            g_ = kr_luecke('bank', ['Spine', 'Spine1', 'Spine2', 'LeftShoulder', 'RightShoulder', 'Neck'], True)   # nur der Rücken; die Bank gilt als massiv, der Rücken liegt an ihrer Kante
            if abs(g_) < .002 or abs(g_) > .3: break
            rig.location -= n * g_; bpy.context.view_layer.update()     # senkrecht zum Rumpf an die Bank: der Rücken legt sich an die Kante, statt an ihr hinabzurutschen
        return u, n
    if 'al1' not in q:
        # oben: Oberschenkel in Verlängerung des Rumpfs (Hüfte gestreckt), Schienbein senkrecht → Rumpfwinkel al1 und Fußlage
        r = KR_RUHE['Left']; ah = r['a'].z - r['b'].z
        def f_(al):
            u, n = oberkoerper(al); hj = wpos('LeftUpLeg'); return hj.z - u.z * r['l1'] - r['l2'] - ah, hj, u
        lo, hi = -30.0, 15.0
        for _ in range(20):
            mi = (lo + hi) / 2
            if f_(mi)[0] > 0: lo = mi
            else: hi = mi
        _, hj, u = f_(lo); q['al1'] = lo; q['fy'] = (hj - u * r['l1']).y
        # unten: Rumpf so weit geneigt, bis die Hüfte (Beine auf den Füßen gesetzt) q['huefte0'] Grad gebeugt ist
        lo, hi = 0.0, 75.0
        for _ in range(16):
            mi = (lo + hi) / 2; oberkoerper(mi, 0.0)
            for side, sx in (('Left', 1), ('Right', -1)): kr_bein(kr_fuss(side, sx * q['fx'], q['fy'], 0, 5, 0, 'knoechel'), (0, -.3, 1))
            if _kr_thrust_phi() < q['huefte0']: lo = mi
            else: hi = mi
        q['al0'] = lo; print('KR thrust unten: Becken', round(lo, 1), '° Hüftwinkel', round(_kr_thrust_phi(), 1), 'Knie', round(_kr_knie('Left'), 1))
        print('KR thrust Rücken', round(q['Lb'], 3), round(q['d'], 3), 'Gesäß', round(q['db'], 3), 'Rumpfwinkel unten', round(q['al0'], 1), 'oben', round(q['al1'], 1), 'Fußgelenk y', round(q['fy'], 3))
    u, n = oberkoerper(q['al0'] + (q['al1'] - q['al0']) * t, t)
    for side, sx in (('Left', 1), ('Right', -1)): kr_bein(kr_fuss(side, sx * q['fx'], q['fy'], 0, 5, 0, 'knoechel'), (0, -.3, 1))
    kr_kopf(q['blick0'] + (q['blick1'] - q['blick0']) * t)     # Blick unten nach vorn über die Knie, oben schräg nach oben (Kinn leicht zur Brust); nie zur Decke
    _kr_thrust_arme(u, n)
    if 'tab_r' not in q and not q.get('kal'):
        # einmal: Lage der Hantel aus dem Hüftwinkel. Unten (Hüfte gebeugt) schließen die Oberschenkel die Hüftbeuge bis etwa
        # 15 cm über dem Becken; die Hantel liegt dort in der Falte zwischen Unterbauch und Oberschenkel (hv0). Oben (Hüfte
        # gestreckt) liegt sie quer auf dem Becken (hv1 = 0). Dazwischen gleitet sie mit dem Hüftwinkel. Der Abstand zur Haut (hn)
        # wird an fünf Stufen der Bewegung gemessen (3 mm frei) und dazwischen nach dem Hüftwinkel verteilt; je Bild wird
        # nichts gesucht, die Hände folgen der Hantel per IK.
        q['kal'] = True; q['hn'] = 0.0; q['hv'] = 0.0
        thrust(0.0); q['phi0'] = _kr_thrust_phi(); hv0 = None
        for hv in [round(-.20 + .005 * i, 3) for i in range(13)]:
            q['hv'] = hv; h_ = _kr_thrust_hn_suchen(); print('KR thrust unten hv', hv, 'hn', round(h_, 3))
            if h_ <= .005: hv0 = hv          # liegt noch auf dem Unterbauch, nicht auf dem Oberschenkel
        q['hv0'] = hv0 if hv0 is not None else -.15; q['hv1'] = 0.0; rs, hs = [], []
        for tt in (1.0, .75, .5, .25, 0.0):
            thrust(tt); r_ = min(1.0, max(0.0, _kr_thrust_phi() / q['phi0'])); q['hv'] = q['hv1'] + (q['hv0'] - q['hv1']) * r_
            h_ = _kr_thrust_hn_suchen(); rs.append(r_); hs.append(h_)
            print('KR thrust Stufe', tt, 'Hüftwinkel', round(_kr_thrust_phi(), 1), 'r', round(r_, 3), 'hv', round(q['hv'], 3), 'hn', round(h_, 3))
        o_ = sorted(range(len(rs)), key=lambda i: rs[i]); q['tab_r'] = [rs[i] for i in o_]; q['tab_hn'] = [hs[i] for i in o_]
        q['kal'] = False; thrust(ph); return
    if not q.get('kal') and P['thrust'].get('check'):
        print('KR thrust Bild t', round(t, 3), 'Hüftwinkel', round(_kr_thrust_phi(), 1), 'Hantel–Haut', round(kr_hantel_netzabstand(kr_thrust_hantel_matrix().inverted(), gr=KR_THRUST_HAUT) * 100, 2), 'cm')
    q['t'] = t
def _kr_thrust_arme(u, n):
    """Hände liegen von oben auf den Hantelscheiben (Handfläche zur Scheibe, Finger zu den Knien, leicht um die Scheibe
    gelegt), Ellbogen gebeugt neben dem Rumpf: die Hantel wird auf dem Becken gehalten, nicht in die Luft gegriffen"""
    uh = _ach('Hips', (0, 0, 1)); nh = _ach('Hips', (0, -1, 0))
    for side, sx in (('Left', 1), ('Right', -1)):
        ik2(side + 'Arm', side + 'ForeArm', _kr_thrust_ziel(side), (sx * .6, .1, -1))     # Ellbogen nach außen-unten, nicht nach oben
        fd = (wpos(side + 'Hand') - wpos(side + 'ForeArm')).normalized(); hd = (-uh - nh * .3 - Vector((sx * .12, 0, 0))).normalized()
        aim(side + 'Hand', fd * .2 + hd * .8); kr_handruecken(side, nh)     # Hand zwischen Unterarm- und Beckenrichtung: Handgelenk nur mäßig gebeugt
def _kr_thrust_griffmatrix():
    """Lage der Hantel aus den Handgelenken, wie sie später gebaut wird"""
    D = kr_mitte(wpos('LeftHand'), wpos('RightHand')) - _ach('Hips', (0, 0, 1)) * .04; M = Vector((1, 0, 0)).to_track_quat('Z', 'Y').to_matrix().to_4x4(); M.translation = D; return M
def kr_thrust_hantel_matrix():
    D, ax_ = kr_thrust_hantel(); M = ax_.to_track_quat('Z', 'Y').to_matrix().to_4x4(); M.translation = D; return M
def kr_mw_thrust():
    q = P['thrust']; S_ = _kr_thrust_ruecken(q['Lb'])[1]    # Rückenpunkt am unteren Schulterblattrand
    k_ = kopf_kontur('huefte'); vo_ = _ach('Spine2', (0, -1, 0))
    s2_ = wpos('Neck') - wpos('Spine2')
    return [f'Hüfte {_kr_thrust_phi():.0f}° gegen die Beckenachse (Betrag: unten Beugung, oben Streckung durch das aufgerichtete Becken), Knie {_kr_knie("Left"):.0f}° gebeugt, Brustkorb (Spine2) {math.degrees(math.atan2(s2_.z, s2_.y)):.0f}° gegen die Waagerechte',
            f'Gesäß {lowg(["Hips"], .5) * 100:.1f} cm über der Matte', f'unterer Schulterblattrand {(S_.y - q["kante"]) * 100:+.1f} cm hinter der Bankkante, {(S_.z - q["h"]) * 100:+.1f} cm über ihrer Oberkante',
            f'Schienbein {kr_mw_schien("Left"):.0f}° gegen die Senkrechte', f'Kopfmitte {k_.dot(vo_) * 100:+.1f} cm vor (+) der Linie Hüfte–Schulter (Kinn zur Brust)',
            f'Rücken–Bank: {kr_luecke("bank", ["Spine", "Spine1", "Spine2", "LeftShoulder", "RightShoulder"], True) * 100:.1f} cm',
            f'Hantel–Oberschenkel {kr_hantel_netzabstand(kr_thrust_hantel_matrix().inverted()) * 100:+.1f} cm, Hantel–Haut {kr_hantel_netzabstand(kr_thrust_hantel_matrix().inverted(), gr=KR_THRUST_HAUT) * 100:+.1f} cm (− = eingedrungen)'] + [
            f'Reichweite {s_}: Schulter–Griffziel {(_kr_thrust_ziel(s_) - wpos(s_ + "Arm")).length * 100:.1f} cm, Armlänge {_kr_armlaenge(s_) * 100:.1f} cm, Hand {(_kr_thrust_ziel(s_) - wpos(s_ + "Hand")).length * 100:.1f} cm neben dem Ziel' for s_ in ('Left', 'Right')]
def _kr_knie(s_):
    """Kniebeugung (Grad, 0 = gestreckt)"""
    return math.degrees((wpos(s_ + 'Leg') - wpos(s_ + 'UpLeg')).angle(wpos(s_ + 'Foot') - wpos(s_ + 'Leg')))
def _kr_armlaenge(s_): return (wpos(s_ + 'Arm', True) - wpos(s_ + 'Arm')).length + (wpos(s_ + 'ForeArm', True) - wpos(s_ + 'ForeArm')).length
def _kr_thrust_ziel(s_):
    """Handgelenk über der Scheibe der Seite s_: knapp über ihrer Oberkante, etwas zum Bauch versetzt (die Hand reicht darüber)"""
    D, ax_ = kr_thrust_hantel(); sx = 1 if s_ == 'Left' else -1
    return D + ax_ * sx * (KR_HANTEL['griff'] / 2 + KR_HANTEL['dicke'] * .6) + _ach('Hips', (0, -1, 0)) * (KR_HANTEL['r'] + .028) + _ach('Hips', (0, 0, 1)) * .045
EXS['thrust'] = dict(pose=thrust, keys=KR_KEYS, perframe=True, wurzel=True, cam=V(1, 0, .02), zone=None, blatt=(1, 36, 60), bilder=KR_NAMEN_AUF, kopf_linie=True,
                     griff_kontakt=lambda: [kr_griff(s_, 38) for s_ in ('Left', 'Right')],   # Finger liegen locker gebeugt über der Scheibe (kein gestreckter Zeigefinger)
                     hanteln=('huefte',), auflage=('bank',), hantel_abstand=-1, messwerte=kr_mw_thrust)

# Plank (Unterarmstütz): Start Bauchlage auf den Unterarmen, dann Körper heben (Linie Ohr–Knöchel), Kopf in Verlängerung des
# Rumpfs (Blick auf den Boden vor den Händen)
P['plank'] = {'kopf_plus': float(next((a.split('=')[1] for a in args if a.startswith('kopfplus=')), 35))}   # 35°: im Bild liegt der Hinterkopf dann in Linie mit dem oberen Rücken (20° sah weiter hängend aus)
def _kr_plank(a, b, p):
    """Bauchlage, Kopf nach −Y: Rumpf a Grad über der Waagerechten, Beine b Grad (zum Fuß abfallend), Becken p Grad"""
    reset(); rig.rotation_euler = (math.radians(90 - p), 0, 0); rig.location = (0, 0, 0); bpy.context.view_layer.update()
    rb = math.radians(b); lg = Vector((0, math.cos(rb), -math.sin(rb)))
    kr_wirbel(Matrix.Rotation(math.radians(90 - a), 3, 'X'), ('Spine', 'Spine1', 'Spine2', 'Neck', 'Head'))
    for side, sx in (('Left', 1), ('Right', -1)):
        aim(side + 'UpLeg', lg + Vector((sx * .02, 0, 0))); aim(side + 'Leg', lg + Vector((sx * .01, 0, 0))); aim(side + 'Foot', V(0, .3, -1)); aim(side + 'ToeBase', V(0, -1, -.15))
        aim(side + 'Arm', V(sx * .02, 0, -1)); aim(side + 'ForeArm', V(0, -1, -.08)); aim(side + 'Hand', V(0, -1, .02)); flat(side + 'Hand', -1)   # Unterarm liegt vom Ellbogen bis zum Handgelenk auf
    if P['plank'].get('kopf', True):      # Blick auf den Boden 10 cm vor den Händen: weiter vorn läge das Ohr über der Rumpflinie
        # Kopf 20° über dem Blick 10 cm vor die Hände (Prüfer Runde 4): Ohr auf der Linie Schulter–Hüfte–Knöchel, Blick zum Boden
        hm = (wpos('LeftHand') + wpos('RightHand')) / 2; kr_kopf(ziel=(0, hm.y - .10, hm.z - .02), plus=P['plank'].get('kopf_plus', 20))     # Matte etwa 2 cm unter dem Handgelenk
    relax_hands(); kr_haende_flach()      # Hände wie im fertigen Bild, bevor auf die Matte gesetzt wird (sonst trägt der Daumen)
    ground()
_KR_ARM = ['LeftArm', 'LeftForeArm', 'RightArm', 'RightForeArm']      # Ellbogen und Unterarme (Auflage der Stütze)
def plank(ph):
    q = P['plank']; t = max(0, min(1, ph))
    if 'a1' not in q:
        # Start: Becken und Oberschenkel liegen, Unterarme auf der Matte; Ende: Unterarme und Fußspitzen tragen, Körper gerade.
        # Beine (b0) und Rumpf (a0) im Wechsel einstellen, bis Becken/Oberschenkel, Unterarme und Fußspitzen gleich hoch aufliegen
        _hb = lambda: lowg(['Hips', 'LeftUpLeg', 'RightUpLeg'], .5); q['b0'], a_ = 0.0, 20.0
        for _r in range(3):
            lo, hi = -15.0, 30.0
            for _ in range(12):
                mi = (lo + hi) / 2; _kr_plank(a_, mi, 0)
                if lowpts(lambda co, ob: True, [shoes]) > .003: lo = mi
                else: hi = mi
            q['b0'] = lo; lo, hi = 0.0, 45.0
            for _ in range(12):
                mi = (lo + hi) / 2; _kr_plank(mi, q['b0'], 0)
                if lowg(_KR_ARM, .3) > _hb(): hi = mi
                else: lo = mi
            a_ = lo
        lo = a_
        q['a0'] = lo; lo, hi = -5.0, 30.0
        for _ in range(12):
            mi = (lo + hi) / 2; _kr_plank(mi, mi, mi)
            if lowg(['LeftForeArm', 'RightForeArm'], .5) > lowpts(lambda co, ob: True, [shoes]): hi = mi
            else: lo = mi
        q['a1'] = lo; lo, hi = q['a1'] - 5, q['a1'] + 5     # Ende: Beine minimal nachneigen, bis die Fußspitzen wie die Unterarme aufliegen
        for _ in range(12):
            mi = (lo + hi) / 2; _kr_plank(q['a1'], mi, q['a1'])
            if lowpts(lambda co, ob: True, [shoes]) < .003: hi = mi
            else: lo = mi
        q['b1'] = lo; print('KR plank Rumpf Start', round(q['a0'], 1), 'Beine Start', round(q['b0'], 1), 'Ende', round(q['a1'], 1), 'Beine Ende', round(q['b1'], 1))
    _kr_plank(q['a0'] + (q['a1'] - q['a0']) * t, q['b0'] + (q['b1'] - q['b0']) * t, q['a1'] * t)
def kr_haende_flach(sides=('Left', 'Right')):
    """Finger gestreckt und geschlossen (Hand liegt flach auf), Daumen wie in der Ruhehaltung"""
    for side in sides:
        for f in ('Index', 'Middle', 'Ring', 'Pinky'):
            for i in (1, 2, 3): pb = B(f'{side}Hand{f}{i}'); pb.rotation_mode = 'QUATERNION'; pb.rotation_quaternion = (1, 0, 0, 0)
    bpy.context.view_layer.update()
EXS['plank'] = dict(griff_kontakt=kr_haende_flach, pose=plank, kopf_linie=True, keys=KR_KEYS_HALTEN, perframe=True, wurzel=True, cam=V(1, -.15, .3), zone=None, blatt=(1, 34, 58), bilder=KR_NAMEN_AUF)

def kr_hanteln_anlegen():
    """Kurzhanteln der Übung anlegen (nach dem Stellen aller Bilder): goblet (senkrecht zwischen den Händen vor der Brust),
    huefte (quer in der Hüftbeuge), hand_l / hand_r (fest in einer Hand)"""
    for art in cfg.get('hanteln', ()):
        if art in ('hand_l', 'hand_r'):
            sd = 'Left' if art == 'hand_l' else 'Right'; ob = kr_kurzhantel('hantel_' + art); kr_hantel_an_hand(ob, sd); KR_HANTELN.append((ob, (sd,)))
        elif art == 'goblet':
            ob = kr_kurzhantel('hantel_goblet', **{k: v for k, v in KR_HANTEL_GOBLET.items() if k in ('r', 'dicke')})
            kr_hantel_frei(ob, lambda: (kr_mitte(wpos('LeftHand'), wpos('RightHand')) - P['squat']['hoff'], (0, 0, 1))); KR_HANTELN.append((ob, ('Left', 'Right')))
        elif art == 'huefte':      # fest im Rahmen des Beckens, quer über der Hüftbeuge (die Hände folgen ihr)
            ob = kr_kurzhantel('hantel_huefte'); kr_hantel_frei(ob, lambda: (kr_thrust_hantel_matrix().translation.copy(), Vector((1, 0, 0)))); KR_HANTELN.append((ob, ('Left', 'Right')))
KR_HANTELN = []     # (Hantel, greifende Hände) für die Messungen in mess_teil.py

# ======================= Weitere Kraftübungen (Gerüste): rdl, slrdl, stepup, bridge, sidep =======================
from mathutils import Euler
def kr_sohle_glatt(sx):
    """tiefster Punkt (z) des Schuhs der Seite sx (+1 links, −1 rechts, nach Welt-x) mit Glättung wie beim Rendern"""
    ms_ = [m for m in shoes.modifiers if m.type == 'SUBSURF']
    for m in ms_: m.show_viewport = True
    bpy.context.view_layer.update(); e = shoes.evaluated_get(bpy.context.evaluated_depsgraph_get()); n = len(e.data.vertices)
    a_ = np.empty(n * 3, dtype=np.float32); e.data.vertices.foreach_get('co', a_); M = np.array(shoes.matrix_world, dtype=np.float64)
    P_ = a_.reshape(n, 3).astype(np.float64) @ M[:3, :3].T + M[:3, 3]; P_ = P_[P_[:, 0] * sx > 0]
    for m in ms_: m.show_viewport = False
    bpy.context.view_layer.update(); return float(P_[:, 2].min())
def kr_schuh_ueber(sx, b, rand=.005):
    """Abstand (m) des Schuhs der Seite sx (geglättet wie im Bild) über der Deckfläche eines Quaders b = (x0, x1, y0, y1, z0, z1):
    tiefster Schuhpunkt über der Grundfläche (plus Rand) minus Kastenhöhe; negativ = Schuh steckt im Kasten, 9 = nicht darüber"""
    ms_ = [m for m in shoes.modifiers if m.type == 'SUBSURF']
    for m in ms_: m.show_viewport = True
    bpy.context.view_layer.update(); e = shoes.evaluated_get(bpy.context.evaluated_depsgraph_get()); n = len(e.data.vertices)
    a_ = np.empty(n * 3, dtype=np.float32); e.data.vertices.foreach_get('co', a_); M = np.array(shoes.matrix_world, dtype=np.float64)
    P_ = a_.reshape(n, 3).astype(np.float64) @ M[:3, :3].T + M[:3, 3]; P_ = P_[P_[:, 0] * sx > 0]
    for m in ms_: m.show_viewport = False
    bpy.context.view_layer.update()
    P_ = P_[(P_[:, 0] > b[0] - rand) & (P_[:, 0] < b[1] + rand) & (P_[:, 1] > b[2] - rand) & (P_[:, 1] < b[3] + rand) & (P_[:, 2] > b[5] - .06)]   # nur Punkte nahe der Deckfläche: ein Fuß am Boden neben dem Kasten zählt nicht
    return float(P_[:, 2].min() - b[5]) if len(P_) else 9.0
def kr_huefte_setzen(H, side='Left'):
    """nach kr_rumpf: Skelett so verschieben, dass das Hüftgelenk der Seite genau bei H liegt (die Beckenkippung verschiebt es)"""
    rig.location += Vector(H) - wpos(side + 'UpLeg'); bpy.context.view_layer.update()
def kr_huefte_aus_bein(fu, knie, schien):
    """Lage des Hüftgelenks über einem festen Fuß: Schienbein schien Grad nach vorn, Knie knie Grad gebeugt, Oberschenkel nach
    hinten geneigt (Körpermittelebene). Liefert das Hüftgelenk der Fußseite."""
    r = KR_RUHE[fu['side']]; s_ = math.radians(schien); th = math.radians(knie - schien); v = Vector((0, fu['vor'].y, 0)).normalized()
    K = fu['A'] + v * (r['l2'] * math.sin(s_)) + Vector((0, 0, r['l2'] * math.cos(s_)))
    H = K - v * (r['l1'] * math.sin(th)) + Vector((0, 0, r['l1'] * math.cos(th))); H.x = r['h'].x; return H
_KR_BEINACHSEN = (('UpLeg', 'Leg', .125, .075), ('Leg', 'Foot', .065, .05))     # Halbmesser mit Hose (am Netz nachgemessen: Hantel stak sonst 1,6 cm im Oberschenkel)
def kr_arm_senkrecht(side, vor=0.0, frei=.012, hantel=True, seitlich=False, neutral=False, max_frei=None, netz=False):
    """Arm hängt senkrecht aus der Schulter (fast gestreckt), Handrücken nach vorn (Obergriff). Mit Hantel rückt die Hand so weit
    nach vorn, dass die Hantel frei vor den Beinen hängt (Abstand frei, etwa anliegend)."""
    sx = 1 if side == 'Left' else -1; S = wpos(side + 'Arm'); L = (wpos(side + 'Arm', True) - S).length + (wpos(side + 'ForeArm', True) - wpos(side + 'ForeArm')).length
    aus = 0.0 if neutral else .03     # seitlich: Hand rückt nach außen statt nach vorn (Hanteln neben den Beinen, z. B. Step-up)
    for it_ in range(14):
        ik2(side + 'Arm', side + 'ForeArm', S + Vector((sx * aus, -vor, -L * .985)), (sx * .4, 1, 0))
        aim(side + 'Hand', V(sx * .02, -.04, -1)); kr_handruecken(side, (sx, 0, 0) if neutral else (0, -1, 0))   # neutral: Handflächen zum Körper, Hantel längs
        if not hantel: return
        Mi = kr_hantel_hand_matrix(side).inverted(); d = 9
        if netz: d = kr_hantel_netzabstand(Mi)
        for sd in (() if netz else ('Left', 'Right')):
            for a_, b_, r0, r1 in _KR_BEINACHSEN:
                A_, B_ = wpos(sd + a_), wpos(sd + b_)
                for k in range(6): u_ = k / 5; d = min(d, kr_sd_hantel(KR_HANTEL, Mi, A_.lerp(B_, u_)) - (r0 + (r1 - r0) * u_))
        if max_frei is not None and d > max_frei + .003 and not seitlich and it_ < 10: vor -= (d - max_frei) * .7; continue   # Hantel höchstens max_frei vor dem Bein (Arm dafür minimal schräg)
        if d >= frei - .003: return
        if seitlich: aus += frei - d + .002
        else: vor += frei - d + .002
def kr_hantel_netzabstand(Mi, p=None, gr=('LeftUpLeg', 'RightUpLeg', 'LeftLeg', 'RightLeg')):
    """kleinster Abstand (m) der Hantel (Kehrmatrix Mi) zu Ober- und Unterschenkeln (gr) am Netz mit Hose (wie die Messung)"""
    p = p or KR_HANTEL; M = np.array(Mi, dtype=np.float64)
    P_ = [_kr_punkte(list(gr))]
    if shirt:
        gi = frozenset(shirt.vertex_groups['mixamorig:' + g].index for g in gr if 'mixamorig:' + g in shirt.vertex_groups)
        P_.append(_welt(shirt)[_maske(shirt, ('lowg', gi, .5), lambda v: any(g.group in gi and g.weight > .5 for g in v.groups))])
    P_ = np.concatenate(P_); L = P_ @ M[:3, :3].T + M[:3, 3]; rq = np.hypot(L[:, 0], L[:, 1]); z = L[:, 2]
    def zyl(R, zc, hh):
        qx = rq - R; qy = np.abs(z - zc) - hh; return np.minimum(np.maximum(qx, qy), 0) + np.hypot(np.maximum(qx, 0), np.maximum(qy, 0))
    d = zyl(.016, 0.0, (p['griff'] + p['dicke']) / 2)
    for sg in (-1, 1): d = np.minimum(d, zyl(p['r'] * .93, sg * (p['griff'] + p['dicke']) / 2, p['dicke'] / 2))
    return float(d.min())
def kr_griff_hanteln(sides, cache):
    for s_ in sides: kr_finger_anlegen(s_, kr_hantel_hand_matrix(s_), KR_HANTEL, cache)

# Rumänisches Kreuzheben: zwei Kurzhanteln, Arme senkrecht an den Oberschenkeln, Füße hüftbreit; Hüfte schiebt nach hinten (Kniewinkel
# als Vorgabe für die Geometrie; gemessen gegen die Ruhehaltung sind es etwa 6° weniger),
# Knie 12° → 18°, Schienbein fast senkrecht, Rumpf bis 70° vor, Rücken neutral (Becken kippt mit)
P['rdl'] = {'fx': .1, 'aussen': 5.0, 'knie0': 18.0, 'knie1': 24.0, 'schien': -4.0, 'rumpf0': 6.0, 'rumpf1': 70.0, 'kipp': .85, 'kopf': .75}
def rdl(ph):
    q = P['rdl']; t = max(0, min(1, ph)); reset(); kr_ruhe()
    fu = {s: kr_fuss(s, sx * q['fx'], 0, .003, q['aussen']) for s, sx in (('Left', 1), ('Right', -1))}     # Sohle 3 mm über der Matte
    k = q['knie0'] + (q['knie1'] - q['knie0']) * t; r_ = q['rumpf0'] + (q['rumpf1'] - q['rumpf0']) * t
    sch = q['knie0'] * .5 * (1 - t) + q['schien'] * t      # Start: Schienbein und Oberschenkel je um die halbe Kniebeugung geneigt (Hüfte über dem Fußgelenk)
    H = kr_huefte_aus_bein(fu['Left'], k, sch); kr_rumpf(kr_becken_ueber(fu['Left']['A'], H, 'Left'), r_, kipp=r_ * q['kipp']); kr_huefte_setzen(H)
    for s in ('Left', 'Right'): kr_bein(fu[s])
    for s in ('Left', 'Right'): kr_arm_senkrecht(s, frei=.004, max_frei=.03, netz=True)     # Hanteln liegen an den Oberschenkeln an
    kr_kopf(-r_ * q['kopf'])      # Kopf in Verlängerung des Rumpfs: Blick mit dem Rumpf schräg nach unten
EXS['rdl'] = dict(pose=rdl, kopf_linie=True, keys=KR_KEYS, perframe=True, wurzel=True, cam=V(1, 0, 0), zone=None, blatt=(1, 36, 60), bilder=KR_NAMEN_AB,
                  griff_kontakt=lambda: kr_griff_hanteln(('Left', 'Right'), P['rdl'].setdefault('finger', {})), hanteln=('hand_l', 'hand_r'), hantel_abstand=-1)   # Hanteln liegen an den Oberschenkeln an: nur Eindringen zählt

# Einbeiniges Kreuzheben: Standbein links, Hantel rechts; freies Bein gestreckt in Linie mit dem Rumpf, Fußspitze nach unten,
# Becken waagerecht; Kamera auf der Standbeinseite, 15° von oben
P['slrdl'] = {'fx': .09, 'knie0': 8.0, 'knie1': 25.0, 'schien': 3.0, 'rumpf0': 3.0, 'rumpf1': 80.0, 'kipp': .84, 'kopf': .75}
def slrdl(ph):
    q = P['slrdl']; t = max(0, min(1, ph)); reset(); kr_ruhe()
    fu = kr_fuss('Left', q['fx'], 0, 0, 3)
    k = q['knie0'] + (q['knie1'] - q['knie0']) * t; r_ = q['rumpf0'] + (q['rumpf1'] - q['rumpf0']) * t
    H = kr_huefte_aus_bein(fu, k, q['schien'] * t); kr_rumpf(kr_becken_ueber(fu['A'], H, 'Left'), r_, kipp=r_ * q['kipp']); kr_huefte_setzen(H)
    kr_bein(fu)
    # freies Bein: aus leicht hinter der Senkrechten in die Verlängerung des Rumpfs, gestreckt; Fuß im rechten Winkel, Spitze nach unten
    a = math.radians(r_); u = Vector((0, -math.sin(a), math.cos(a))); d = V(0, .015, -1).lerp(-u, sm(t)).normalized()
    f = Matrix.Rotation(math.radians(-80), 3, 'X') @ d
    # Start: rechter Fuß steht flach neben dem linken (3 mm über der Matte); er löst sich in den ersten 55 % der Bewegung und
    # geht über in das gestreckte freie Bein (Fußgelenk-Ziel gleitend, Kniescheibe nach vorn)
    w_ = sm(min(1.0, t / .55)); fr_ = kr_fuss('Right', -q['fx'], 0, .003, 3)
    if w_ <= 1e-4: kr_bein(fr_)
    else:
        HR = wpos('RightUpLeg'); L = (kr_beinlaenge('Right', 0)) * .998; A_ = fr_['A'].lerp(HR + d * L, w_)
        A_.z = max(A_.z, fr_['A'].z + .10 * math.sin(math.pi * min(1.0, w_ * 1.3)))     # Fußgelenk nie tiefer als im Stand, der Fuß hebt sich kurz ab
        wf_ = sm((w_ - .4) / .6)
        for _ in range(5):     # Fuß setzen; sinkt er (geglättet gemessen, wie im Bild) in die Matte, das Fußgelenk-Ziel anheben
            if w_ < .999: ik2('RightUpLeg', 'RightLeg', A_, (0, -1, .1))
            else: aim('RightUpLeg', d + Vector((-.02, 0, 0))); aim('RightLeg', d + Vector((-.01, 0, 0)))
            aim('RightFoot', V(0, -1, -.45).lerp(f, wf_)); aim('RightToeBase', V(0, -1, -.1).lerp(f, wf_))   # Fußspitze senkt sich erst, wenn der Fuß frei ist
            g_ = kr_sohle_glatt(-1)
            if g_ >= .002 or w_ >= .999: break
            A_ = A_ + Vector((0, 0, .005 - g_))
    kr_arm_senkrecht('Right'); kr_arm_senkrecht('Left', hantel=False)
    kr_kopf(-r_ * q['kopf'])
EXS['slrdl'] = dict(pose=slrdl, kopf_linie=True, keys=KR_KEYS, perframe=True, wurzel=True, cam=V(1, 0, .27), zone=None, blatt=(1, 36, 60), bilder=KR_NAMEN_AB,
                    griff_kontakt=lambda: (kr_griff_hanteln(('Right',), P['slrdl'].setdefault('finger', {})), kr_griff('Left', 16)), hanteln=('hand_r',), rumpf_bein=True, hantel_abstand=-1)

# Step-up auf einen Kasten (40 cm): linker Fuß ganz auf dem Kasten, rechter am Boden mit gehobener Ferse; über das vordere Bein
# hochdrücken, der hintere Fuß setzt neben dem vorderen auf; je eine Kurzhantel seitlich; Kamera etwa 30° schräg von vorn
P['stepup'] = {'h': .40, 'fx': .1, 'fx_h': .23, 'fx_e': .07, 'yb': -.44, 'knie0': 92.0, 'schien0': 14.0, 'rumpf0': 15.0, 'hinten': .97, 'sw_t': .4, 'sw_mitte': .55, 'sw_k': .05, 'sw_bogen': .17, 'sw_hub': 5.0}   # sw_*: Schwung des hinteren Fußes (Beginn im Ablauf, Anteil bis zum Hochpunkt, Hochpunkt anteilig Richtung Kasten, Fußgelenk dort über Kastenfuß-Höhe, zusätzliche Beinbeugung beim Vorschwingen in Grad); fx_h: hinterer Fuß 23 cm neben der Mitte, frei von der Kastenecke
KR_GERAET['stepup'] = kr_kasten(.06, -.36, P['stepup']['h'], bx=.48, by=.4)   # schmal unter dem linken Fuß: der hintere Fuß bleibt von schräg vorn sichtbar
def _kr_fuss_schieben(fu, d):
    """Fuß aus kr_fuss als Ganzes verschieben (Fußgelenk-Ziel und Lage von Fuß und Zehen gemeinsam, sonst trennt sich der Fuß vom Ziel)"""
    M = Matrix.Translation(d); fu['A'] = fu['A'] + d; fu['T'] = M @ fu['T']; fu['Tz'] = M @ fu['Tz']
def _kr_rechts_offset():
    return KR_RUHE['Right']['h'] - KR_RUHE['Left']['h']
def stepup(ph):
    q = P['stepup']; t = max(0, min(1, ph)); reset(); kr_ruhe()
    fl = kr_fuss('Left', q['fx'], q['yb'], None, 4)
    if 'H0' not in q:
        q['H0'] = kr_huefte_aus_bein(fl, q['knie0'], q['schien0']); r = KR_RUHE['Left']; d5 = kr_beinlaenge('Left', 5); A = fl['A']
        q['H1'] = Vector((r['h'].x, A.y + .02, A.z + math.sqrt(max(0, d5 ** 2 - (A.x - r['h'].x) ** 2 - .02 ** 2))))
        # hinterer Fuß am Boden: Ballen so weit hinten, dass das hintere Bein fast gestreckt ist (Ferse 30° gehoben)
        HR = q['H0'] + _kr_rechts_offset(); yb = HR.y + .3; L = kr_beinlaenge('Right', 8)
        for _ in range(6):
            fr = kr_fuss('Right', -q['fx_h'], yb, 0, 4, 30); dv = fr['A'] - HR; yb += math.sqrt(max(0, L ** 2 - dv.z ** 2 - dv.x ** 2)) - (fr['A'].y - HR.y)
        q['yr'] = yb; print('KR stepup Hüftgelenk Start', [round(c, 3) for c in q['H0']], 'Ende', [round(c, 3) for c in q['H1']], 'hinterer Ballen y', round(yb, 3))
    w = sm(t); H = q['H0'].lerp(q['H1'], w)
    kr_rumpf(kr_becken_ueber(fl['A'], H, 'Left'), q['rumpf0'] * (1 - w) + 2 * w); kr_huefte_setzen(H)
    kr_bein(fl)
    # hinterer Fuß: bleibt am Boden, solange das Bein reicht (sonst hebt er ab und folgt), ab sw_t schwingt er auf den Kasten
    HR = wpos('RightUpLeg'); Lm = kr_beinlaenge('Right', 2) * .995
    def am_boden(tt):
        fr = kr_fuss('Right', -q['fx_h'], q['yr'], .011, 4, 30 + 30 * sm(tt / q['sw_t'])); return fr      # Sohle etwa 3 mm über der Matte (die Ferse dreht um den Ballen): keine Schnittkante unter dem Schuh
    def boden(tt):     # Fuß am Boden (Ferse hebt sich um den Ballen); reicht das Bein nicht mehr, hebt der ganze Fuß senkrecht ab
        fr = am_boden(tt); dv = fr['A'] - HR
        if dv.length > Lm:
            h2 = Lm ** 2 - dv.x ** 2 - dv.y ** 2
            _kr_fuss_schieben(fr, (Vector((fr['A'].x, fr['A'].y, HR.z - math.sqrt(h2))) if h2 > 0 else HR + dv.normalized() * Lm) - fr['A'])
        for _ in range(5):     # Schuhspitze (geglättet wie im Bild) bleibt beim Abdrücken über der Matte: sonst ganzen Fuß stetig anheben
            kr_bein(fr, (0, -.4, .2)); g_ = kr_sohle_glatt(-1)
            if g_ >= .001: break
            _kr_fuss_schieben(fr, Vector((0, 0, .002 - g_)))
    def richtungen():
        return tuple((wpos(b_) - wpos(a_)).normalized() for a_, b_ in (('RightUpLeg', 'RightLeg'), ('RightLeg', 'RightFoot'), ('RightFoot', 'RightToeBase')))
    if t < q['sw_t']: boden(t)
    else:
        # Schwung in zwei Teilen: erst Hüfte und Knie stetig beugen (Winkel überblenden, kein Fußgelenk-Ziel: am fast gestreckten Bein
        # würde das Knie sonst nach vorn schnellen) bis zum Hochpunkt über Kastenhöhe hinter der Kante, dann Fuß auf die Deckfläche setzen
        u2 = (t - q['sw_t']) / (1 - q['sw_t']); fb = kr_fuss('Right', -q['fx_e'], q['yb'], None, 4)
        boden(q['sw_t']); d0 = richtungen(); A0 = wpos('RightFoot'); A1 = fb['A']
        Pk = A0.lerp(A1, q['sw_k']); Pk.z = A1.z + q['sw_bogen']
        fk = V(0, -.55, -.8)     # Fußspitze am Hochpunkt nach unten-vorn
        ik2('RightUpLeg', 'RightLeg', Pk, (0, -1, .1)); aim('RightFoot', fk); d1 = richtungen()
        if u2 >= .999: kr_bein(fb)
        elif u2 < q['sw_mitte']:
            w_ = sm(u2 / q['sw_mitte'])
            for i_, n_ in enumerate(('RightUpLeg', 'RightLeg', 'RightFoot')): aim(n_, d0[i_].slerp(d1[i_], w_))
        else:      # vom Hochpunkt zur Endlage auf dem Kasten ebenfalls über die Winkel: landet ohne Sprung genau in der Endhaltung
            kr_bein(fb); d2 = richtungen(); w_ = sm((u2 - q['sw_mitte']) / (1 - q['sw_mitte']))
            Rh = Matrix.Rotation(math.radians(-q['sw_hub'] * math.sin(math.pi * w_)), 3, 'X')    # Bein beim Vorschwingen etwas mehr gebeugt: Schuh über der Deckfläche
            for i_, n_ in enumerate(('RightUpLeg', 'RightLeg', 'RightFoot')): aim(n_, Rh @ d1[i_].slerp(d2[i_], w_))
        g_ = kr_schuh_ueber(-1, KR_GERAET['stepup'][0]['b']) if u2 < .999 else 9
        if g_ < -.002: print('PRUEF stepup Schwungfuß im Kasten', round(-g_, 3), 'm bei u2', round(u2, 3))
    for s in ('Left', 'Right'): kr_arm_senkrecht(s, frei=.005, seitlich=True, neutral=True)   # Arme locker am Rumpf, Hanteln senkrecht unter der Schulter
    kr_kopf(-8 * (1 - w))
EXS['stepup'] = dict(pose=stepup, kopf_linie=True, keys=KR_KEYS, perframe=True, wurzel=True, cam=V(-.27, -1, .3), zone=None, blatt=(1, 36, 60), bilder=KR_NAMEN_AUF,
                     griff_kontakt=lambda: kr_griff_hanteln(('Left', 'Right'), P['stepup'].setdefault('finger', {})), hanteln=('hand_l', 'hand_r'), auflage=('kasten',))

# Einbeinige Glute Bridge: Rückenlage, Standbein links (Ferse 25–30 cm vor dem Gesäß), rechtes Bein gestreckt in Verlängerung des
# Oberschenkels, Arme neben dem Körper; Kamera auf der Standbeinseite, leicht von oben
P['bridge'] = {'fx': .1, 'unten': .035, 'flach': 25.0, 'weiter': .04, 'kinn': 30.0, 'knie_r': 7.0, 'bw1': .5, 'bw2': .1}   # bw1/bw2: Anteil der Rumpfneigung an Spine1/Spine2   # weiter: Fuß 4 cm weiter vom Gesäß (Ferse–Gesäß), Schienbein oben dann etwa 4° schräg
def _kr_rueckenlage(al):
    """Rückenlage, Kopf nach +Y, Rumpf al Grad gegen die Waagerechte (negativ: Becken höher als die Schultern), Wirbelsäule, Hals
    und Kopf wie in der Ruhehaltung. Gibt Rumpfrichtung u (Becken → Schultern) zurück."""
    R = Matrix.Rotation(math.radians(-90 + al), 3, 'X'); rig.rotation_euler = (math.radians(-90 + al), 0, 0); bpy.context.view_layer.update()
    # Becken und Lendenwirbel heben sich mit al, der Brustkorb immer weniger: Schulterblätter, Hals und Kopf bleiben auf der Matte
    # (sonst hebt der ganze Oberkörper als starres Brett von der Schulterkante ab)
    for n_, f_ in (('Spine', 1.0), ('Spine1', P['bridge']['bw1']), ('Spine2', P['bridge']['bw2']), ('Neck', 0.0), ('Head', 0.0)):
        kr_wirbel(Matrix.Rotation(math.radians(-90 + al * f_), 3, 'X'), (n_,))
    a = math.radians(al); return Vector((0, math.cos(a), math.sin(a)))
def bridge(ph):
    q = P['bridge']; t = max(0, min(1, ph)); reset(); kr_ruhe()
    def oberkoerper(al):
        reset(); rig.location = (0, 0, 0); u = _kr_rueckenlage(al)
        ax_ = _ach('Spine2', (1, 0, 0)); twist('Neck', q['kinn'] * .5, ax_); twist('Head', q['kinn'] * .5, ax_)    # Kinn leicht zur Brust, Hinterkopf auf der Matte
        fl_ = 0.0     # Rumpf schräg (Becken oben): Hals beugt mit, damit Schulterblätter und Hinterkopf auf der Matte liegen (sonst trägt der Kopf, Schultern und Oberkörper heben ab)
        for _ in range(40):     # Hinterkopf liegt auf: nicht darunter, nicht mehr als 5 mm darüber (Kinn je nach Rumpfneigung mehr oder weniger zur Brust)
            d_ = lowg(['Head'], .5) - lowg(['Spine2', 'LeftShoulder', 'RightShoulder'], .5)
            if -.003 <= d_ <= .005: break
            st_ = 1.0 if d_ < -.003 else -1.0; twist('Neck', st_ * .5, ax_); twist('Head', st_ * .5, ax_); fl_ += st_
        q['hals_plus'] = fl_
        for side, sx in (('Left', 1), ('Right', -1)):      # Arme liegen neben dem Körper, Handflächen auf der Matte
            for az in (-.14, -.1, -.06, -.02, .02):
                aim(side + 'Arm', V(sx * .16, -1, az)); aim(side + 'ForeArm', V(sx * .08, -1, az * .5)); aim(side + 'Hand', V(sx * .04, -1, -.04)); flat(side + 'Hand', -1)
                if 'S' not in q or lowg([side + 'Arm', side + 'ForeArm'], .5) - lowg(['Spine2', 'LeftShoulder', 'RightShoulder'], .5) > -.005: break
        bpy.context.view_layer.update()
        g = min(lowg(['Spine2', 'LeftShoulder', 'RightShoulder', 'Neck', 'Head'], .5), lowg(['LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm'], .5))
        rig.location.z -= g; bpy.context.view_layer.update()
        S = (wpos('LeftArm') + wpos('RightArm')) / 2
        if 'S' not in q: q['S'] = S.y
        rig.location.y += q['S'] - S.y; bpy.context.view_layer.update(); return u
    if 'al1' not in q:
        r = KR_RUHE['Left']; ah = r['a'].z - r['b'].z; oberkoerper(0)
        def f_(al):
            u = oberkoerper(al); hj = wpos('LeftUpLeg'); return hj.z - u.z * r['l1'] - r['l2'] - ah, hj, u
        lo, hi = -60.0, 0.0
        for _ in range(18):
            mi = (lo + hi) / 2
            if f_(mi)[0] > 0: lo = mi
            else: hi = mi
        _, hj, u = f_(lo); q['al1'] = lo; q['fy'] = (hj - u * r['l1']).y
        lo, hi = q['al1'], 0.0
        for _ in range(14):
            mi = (lo + hi) / 2; oberkoerper(mi)
            if lowg(['Hips'], .5) > q['unten']: lo = mi
            else: hi = mi
        q['al0'] = lo
        print('KR bridge Rumpfwinkel Start', round(q['al0'], 1), 'Ende', round(q['al1'], 1), 'Fußgelenk y', round(q['fy'], 3))
    oberkoerper(q['al0'] + (q['al1'] - q['al0']) * t)
    kr_bein(kr_fuss('Left', q['fx'], q['fy'] - q['weiter'], 0, 5, 0, 'knoechel'), (0, -.3, 1))
    d = (wpos('LeftLeg') - wpos('LeftUpLeg')).normalized()
    d = Matrix.Rotation(math.radians(q['flach'] * (1 - t)), 3, 'X') @ d      # im Start liegt der Oberschenkel des freien Beins flacher (nicht senkrecht)
    aim('RightUpLeg', d + Vector((-.03, 0, 0)))
    aim('RightLeg', Matrix.Rotation(math.radians(-q['knie_r']), 3, _ach('RightUpLeg', (1, 0, 0))) @ (d + Vector((-.03, 0, 0))))   # Knie gerade (ohne die 7° Überstreckung der Ruhehaltung)
    pf = Vector((0, abs(d.z), abs(d.y))).normalized()      # senkrecht zum Bein, zur Vorderseite (oben): Fuß im rechten Winkel
    aim('RightFoot', pf * .9 + d * .35); aim('RightToeBase', pf * .9 + d * .35)
EXS['bridge'] = dict(pose=bridge, kopf_linie=True, keys=KR_KEYS, perframe=True, wurzel=True, cam=V(1, 0, .3), zone=None, blatt=(1, 36, 60), bilder=KR_NAMEN_AUF)

# Seitstütz: auf dem rechten Unterarm (Ellbogen unter der Schulter), Füße übereinander, linke Hand auf der Hüfte; Start mit Hüfte
# am Boden, dann Becken heben bis Kopf–Schulter–Hüfte–Knöchel eine Linie bilden; Kamera frontal auf Brust und Bauch
P['sidep'] = {}
_KR_SEITE = Euler((math.radians(-90), math.radians(-90), 0)).to_matrix()     # Seitenlage rechts, Kopf nach +Y, Vorderseite nach −X
def _kr_sidep(a, b, p):
    reset(); Rx = lambda e: Matrix.Rotation(math.radians(e), 3, 'X')
    rig.rotation_euler = (Rx(p) @ _KR_SEITE).to_euler('XYZ'); rig.location = (0, 0, 0); bpy.context.view_layer.update()
    R = Rx(a) @ _KR_SEITE; kr_wirbel(R, ('Spine', 'Spine1', 'Spine2', 'Neck', 'Head'))
    Rb = Rx(b) @ _KR_SEITE
    for side, sx in (('Left', 1), ('Right', -1)):      # Beine gestreckt, Füße übereinander (Knöchel 4–5 cm auseinander)
        aim(side + 'UpLeg', Rb @ Vector((-sx * .058, 0, -1))); aim(side + 'Leg', Rb @ Vector((-sx * .03, 0, -1))); aim(side + 'Foot', Rb @ Vector((sx * .05, -1, -.45)))
    aim('RightArm', V(0, 0, -1)); aim('RightForeArm', V(-.4, .92, -.08)); aim('RightHand', V(-.4, .92, .02)); flat('RightHand', -1)   # Unterarm quer flach auf der Matte: von vorn als Winkel aus Ober- und Unterarm lesbar
    u = R @ Vector((0, 0, 1)); lat = R @ Vector((1, 0, 0)); hin = R @ Vector((0, 1, 0))
    W = wpos('LeftUpLeg') + u * .1 + lat * .06 + hin * .02
    ik2('LeftArm', 'LeftForeArm', W, lat * 1 + hin * .35); aim('LeftHand', -u * 1 - hin * .3); kr_handruecken('Left', lat)
    # Kopf in Verlängerung der Körperlinie, gemessen über die Kontur: Mitte des Kopfes auf der Geraden Fuß–Schulter
    # (die Gelenkmitten zeigten den zur Matte hängenden Kopf nicht). Drehung in der Frontalebene um die Blickachse
    vo = R @ Vector((0, -1, 0)); lat = R @ Vector((1, 0, 0)); sg = 1.0
    if P['sidep'].get('kopf', True):
        for _ in range(6):
            e = kopf_kontur('huefte').dot(lat); L_ = (Vector(_kr_punkte(['Head'], .5).mean(axis=0)) - wpos('Neck')).length
            if abs(e) < .006: break
            w_ = math.degrees(math.atan2(e, L_)) * sg; twist('Neck', -w_ * .6, vo); twist('Head', -w_ * .4, vo)
            if abs(kopf_kontur('huefte').dot(lat)) > abs(e): sg = -sg; twist('Neck', w_ * .6, vo); twist('Head', w_ * .4, vo)
    relax_hands(); kr_haende_flach(('Right',))     # Hände wie im fertigen Bild, bevor auf die Matte gesetzt wird (der Daumen lag sonst 3 cm tiefer)
    ground()
_KR_ARMAUF = ['RightArm', 'RightForeArm']
def _kr_sidep_arm(): return lowg(_KR_ARMAUF, .3)        # Ellbogen und Unterarm (tiefster Punkt der Stütze)
def _kr_sidep_huefte(): return lowg(['Hips', 'RightUpLeg'], .5)
def _kr_sidep_fuss(): return lowpts(lambda co, ob: True, [shoes])
def sidep(ph):
    q = P['sidep']; t = max(0, min(1, ph))
    if 'a1' not in q:
        # Start: Hüftseite, Füße und Unterarm auf der Matte. Beine so weit abwärts (b), dass die Füße aufliegen, dann den Rumpf (a)
        # so weit heben, dass Ellbogen und Unterarm aufliegen. Ende: Körper gerade (a = b = Becken), Unterarm und Füße tragen.
        lo, hi = -5.0, 25.0
        for _ in range(12):
            mi = (lo + hi) / 2; _kr_sidep(20, mi, 0)
            if _kr_sidep_fuss() > _kr_sidep_huefte(): lo = mi
            else: hi = mi
        q['b0'] = lo; lo, hi = 0.0, 50.0
        for _ in range(12):
            mi = (lo + hi) / 2; _kr_sidep(mi, q['b0'], 0)
            if _kr_sidep_arm() > _kr_sidep_huefte(): hi = mi
            else: lo = mi
        q['a0'] = lo; lo, hi = -5.0, 40.0
        for _ in range(12):
            mi = (lo + hi) / 2; _kr_sidep(mi, mi, mi)
            if _kr_sidep_arm() > _kr_sidep_fuss(): hi = mi
            else: lo = mi
        q['a1'] = lo; print('KR sidep Beine Start', round(q['b0'], 1), 'Rumpf Start', round(q['a0'], 1), 'Ende', round(q['a1'], 1))
    _kr_sidep(q['a0'] + (q['a1'] - q['a0']) * t, q['b0'] + (q['a1'] - q['b0']) * t, q['a1'] * t)
EXS['sidep'] = dict(griff_kontakt=lambda: kr_haende_flach(('Right',)), pose=sidep, kopf_linie=True, keys=KR_KEYS_HALTEN, perframe=True, wurzel=True, cam=V(-1, -.25, .24), zone=None, blatt=(1, 34, 58), bilder=KR_NAMEN_AUF, matte_rand=.25)

# ---------------- Messwerte für die Prüfprotokolle (stehen als „Messwert – …“ in <id>_mess.txt) ----------------
def kr_mw_schien(side):
    """Schienbeinwinkel gegen die Senkrechte (Grad, + nach vorn, − nach hinten; Person schaut nach −Y)"""
    v = wpos(side + 'Leg') - wpos(side + 'Foot'); return math.degrees(math.atan2(-v.y, v.z))
def kr_mw_hantel_bein(ob):
    """kleinster Abstand der Hantel zu Ober- und Unterschenkeln (Netz mit Hose, m)"""
    P_ = np.concatenate([_kr_punkte([g]) for g in ('LeftUpLeg', 'RightUpLeg', 'LeftLeg', 'RightLeg')])
    if shirt:
        gi = frozenset(shirt.vertex_groups['mixamorig:' + g].index for g in ('LeftUpLeg', 'RightUpLeg', 'LeftLeg', 'RightLeg') if 'mixamorig:' + g in shirt.vertex_groups)
        P_ = np.concatenate([P_, _welt(shirt)[_maske(shirt, ('lowg', gi, .5), lambda v: any(g.group in gi and g.weight > .5 for g in v.groups))]])
    return float(_kr_hantel_sd(ob, P_).min())
def kr_mw_rdl():
    S = (wpos('LeftArm') + wpos('RightArm')) / 2; fm = (wpos('LeftFoot') + wpos('LeftToeBase')) / 2
    z = [f'Schulter {abs(S.y - fm.y) * 100:.0f} cm {"vor" if S.y < fm.y else "hinter"} der Fußmitte', f'Schienbein {kr_mw_schien("Left"):.0f}° (+ vorn)']
    for ob, sd in KR_HANTELN:
        z.append(f'{ob.name}: {kr_mw_hantel_bein(ob) * 100:.1f} cm vor dem Bein, Mitte {(ob.matrix_world.translation.z - wpos(sd[0] + "Leg").z) * 100:.0f} cm über dem Kniegelenk')
    return z
def kr_mw_bridge():
    hl = max(v[1] for v in _welt(shoes)[_maske(shoes, ('fl',), lambda v: v.co.x > 0)]); gs = float(_kr_punkte(['Hips'])[:, 1].min())
    return [f'Schienbein Standbein {kr_mw_schien("Left"):.0f}° gegen die Senkrechte', f'Ferse–Gesäß {(gs - hl) * 100:.0f} cm', f'Gesäß {lowg(["Hips"], .5) * 100:.1f} cm über der Matte',
            f'Schulterblätter {lowg(["Spine2", "LeftShoulder", "RightShoulder"], .5) * 100:.1f} cm, Hinterkopf {lowg(["Head"], .5) * 100:.1f} cm über der Matte (Hals zusätzlich {P["bridge"].get("hals_plus", 0):.0f}° gebeugt)']
def kr_gier(name):
    """Blickrichtung des Knochens im Grundriss (Grad; 0 = nach vorn −Y, + zur linken Körperseite)"""
    f = _ach(name, (0, -1, 0)); return math.degrees(math.atan2(f.x, -f.y))
def kr_mw_stepup():
    return [f'Schienbein vorn {kr_mw_schien("Left"):.0f}°', f'Kopf gegen Brustkorb (Spine2) gedreht {kr_gier("Head") - kr_gier("Spine2"):.1f}°, Brustkorb gegen Becken {kr_gier("Spine2") - kr_gier("Hips"):.1f}°'] + [f'{ob.name}: {kr_mw_hantel_bein(ob) * 100:.1f} cm vom Bein' for ob, sd in KR_HANTELN]
def kr_mw_sidep():
    vo = _ach('Spine2', (0, -1, 0)); t_ = ((wpos('LeftArm') + wpos('RightArm')) / 2 - (wpos('LeftUpLeg') + wpos('RightUpLeg')) / 2).normalized(); h_ = (wpos('Head', True) - wpos('Neck')).normalized()
    w_ = math.degrees(math.atan2(vo.dot(t_.cross(h_)), t_.dot(h_))); e = wpos('RightForeArm') - wpos('RightArm')
    k_ = kopf_kontur('huefte'); lat_ = _ach('Spine2', (1, 0, 0))
    kt = f'Auflage: Ellbogen/Unterarm {lowg(["RightArm", "RightForeArm"], .3) * 100:.1f} cm, Unterarm Mitte {lowg(["RightForeArm"], .5) * 100:.1f} cm, Hand {lowg(HAND("Right"), .3) * 100:.1f} cm, Hüftseite {lowg(["Hips", "RightUpLeg"], .5) * 100:.1f} cm, Füße {lowpts(lambda co, ob: True, [shoes]) * 100:.1f} cm über der Matte'
    return [kt, f'Kopf seitlich {w_:.0f}° gegen die Linie Hüfte–Schulter', f'Kopfmitte {abs(k_.dot(lat_)) * 100:.1f} cm {"unter" if k_.dot(lat_) < 0 else "über"} der Geraden Hüfte–Schulter (Kontur; im Endbild liegen Fuß, Hüfte und Schulter auf einer Geraden)', f'Ellbogen {math.hypot(e.x, e.y) * 100:.0f} cm neben der Senkrechten unter der Schulter']
def kr_mw_slrdl():
    return [f'Schienbein Standbein {kr_mw_schien("Left"):.0f}°']
for _k, _f in (('rdl', kr_mw_rdl), ('bridge', kr_mw_bridge), ('stepup', kr_mw_stepup), ('sidep', kr_mw_sidep), ('slrdl', kr_mw_slrdl)): EXS[_k]['messwerte'] = _f

# Bird Dog: Vierfüßlerstand (Hände unter den Schultern, Knie unter der Hüfte, Fußrücken auf der Matte, Rücken waagerecht, Blick
# zum Boden), dann Gegenarm und Gegenbein waagerecht strecken (Daumen oben, Ferse auf Hüfthöhe). Rumpf, Becken und Kopf bleiben
# unverändert, Stützhand und Stützknie bleiben am Boden. Schleife: rechter Arm + linkes Bein, zurück, linker Arm + rechtes Bein.
# ph: 0 = Vierfüßlerstand, +1 = rechter Arm und linkes Bein gestreckt, −1 = linker Arm und rechtes Bein gestreckt
P['birddog'] = {'root': -.45, 'st': 0.0, 'hz': .03, 'bein_ab': 0.0}
def birddog(ph):
    q = P['birddog']; a = max(-1.0, min(1.0, ph)); t = abs(a)
    arm_s, bein_s = ('Right', 'Left') if a >= 0 else ('Left', 'Right')
    reset(); rig.rotation_euler = (math.radians(90), 0, 0); rig.location = (0, 0, q['root']); bpy.context.view_layer.update()
    for n_ in ('Spine', 'Spine1', 'Spine2'): aim(n_, V(0, -1, q['st']))
    aim('Neck', V(0, -1, q['st'])); aim('Head', V(0, -1, q['st'] - .05))      # Kopf in Verlängerung, Blick zum Boden
    for side in ('Left', 'Right'):     # fu je Seite: Fuß so weit gestreckt, dass der Fußrücken auf der Matte liegt
        aim(side + 'UpLeg', V(0, 0, -1)); aim(side + 'Leg', V(0, 1, 0)); aim(side + 'Foot', V(0, 1, -.12 - q.get('fu' + side[0], 0.0)))
    if 'HL' not in q:   # Hände senkrecht unter den Schultern (hk je Seite: Hand so geneigt, dass sie aufliegt)
        for side in ('Left', 'Right'): S_ = wpos(side + 'Arm'); q['H' + side[0]] = Vector((S_.x, S_.y, q['hz']))
    for side, sx in (('Left', 1), ('Right', -1)):
        ik2(side + 'Arm', side + 'ForeArm', q['H' + side[0]], (sx, .25, .2)); aim(side + 'Hand', V(0, -1, -.05 - q.get('hk' + side[0], 0.0))); flat(side + 'Hand', -1)
    if t <= 0: return
    # Arm: im Bogen um die Schulter von senkrecht unten nach vorn waagerecht, dabei ganz gestreckt; Hand dreht auf (Daumen oben)
    sx = 1 if arm_s == 'Left' else -1; S_ = wpos(arm_s + 'Arm'); La = bd_armlaenge(arm_s)
    d0 = (q['H' + arm_s[0]] - S_).normalized(); d1 = V(0, -1, 0); ax_ = d0.cross(d1).normalized(); w0 = d0.angle(d1)
    d = Matrix.Rotation(w0 * t, 3, ax_) @ d0
    L0 = (q['H' + arm_s[0]] - S_).length     # Abstand Schulter–Hand im Stütz
    ik2(arm_s + 'Arm', arm_s + 'ForeArm', S_ + d * (L0 + (La * .9999 - L0) * sm((t - .3) / .4)), (sx, .25, .2))     # erst strecken, wenn die Hand frei ist
    fa = (wpos(arm_s + 'ForeArm', True) - wpos(arm_s + 'ForeArm')).normalized(); wh = sm((t - .3) / .45)     # Finger bleiben nach vorn, bis der Arm hoch genug ist (sonst stoßen sie in die Matte)
    aim(arm_s + 'Hand', V(0, -1, -.05 - q.get('hk' + arm_s[0], 0.0)).normalized().lerp(fa, wh)); flat(arm_s + 'Hand', -1, 1 - wh)
    if wh > 0: kr_handruecken(arm_s, (sx, 0, 0), wh)
    # Bein: Oberschenkel schwingt von senkrecht nach hinten waagerecht, das Knie streckt sich; der Fuß bleibt in Nullstellung
    # (Zehen zum Boden). bein_ab: Bein am Ende leicht abwärts, damit die Ferse nicht über Hüfthöhe steigt
    ab = math.radians(q['bein_ab']) * t; ph_ = math.radians(90) * t
    th = Matrix.Rotation(-ab, 3, 'X') @ V(0, math.sin(ph_), -math.cos(ph_)); sh = Matrix.Rotation(-ab, 3, 'X') @ V(0, 1, 0)
    b_ = bein_s[0]; aim(bein_s + 'UpLeg', th); aim(bein_s + 'Leg', sh)
    aim(bein_s + 'Foot', V(0, 1, -.12 - q.get('fu' + b_, 0.0)).normalized().lerp(V(0, .05, -1), sm((t - .4) / .5)))     # Zehen erst zum Boden drehen, wenn das Knie hoch genug ist
def bd_kalibrieren():
    """nach vf_kalibrieren (gemeinsame Höhe): je Seite Hand und Fußrücken auf die Matte (nach dem Entspannen der Hände in pose()),
    dann das gestreckte Bein so weit senken, dass die Ferse nicht über Hüftgelenkhöhe steigt"""
    q = P['birddog']
    # Knie: Das Netz ist links und rechts nicht gleich (links etwa 6 mm höher). Becken so weit senken, dass das höhere Knie
    # höchstens 4 mm über der Matte liegt; das andere sinkt dafür ebenso weit in die weiche Matte ein
    def st_anpassen():     # Rumpfneigung so, dass beide Stützarme fast gestreckt bis zur Hand reichen (Hände bleiben bei hz)
        for _ in range(12):
            pose(0); e = sum((wpos(s_ + 'Arm').z - q['hz']) - bd_armlaenge(s_) * BD_ARM for s_ in ('Left', 'Right')) / 2
            if abs(e) < .0007: break
            q['st'] -= e * 1.2
    for _k in range(3):
        if _k:
            pose(0); kl, kr_ = lowg(['LeftLeg'], .5), lowg(['RightLeg'], .5); dk = max(kl, kr_) - .0045; q['root'] -= dk; st_anpassen()
            print('BIRDDOG Knie links/rechts', round(kl * 100, 2), round(kr_ * 100, 2), 'cm → Becken', round(dk * 100, 2), 'cm tiefer, st', round(q['st'], 3))
            if abs(dk) < .0005: break
        for _ in range(10):
            pose(0); fe_ = []
            for side, sx in (('Left', 1), ('Right', -1)):
                gh = lowg(HAND(side), .3); gf = lowpts(_kr_seite(sx), [shoes]); fe_.append((round(gh, 3), round(gf, 3)))
                q['hk' + side[0]] = q.get('hk' + side[0], 0.0) + gh / .12; q['fu' + side[0]] = q.get('fu' + side[0], 0.0) + gf * 4
            print('BIRDDOG Auflage Hand/Fuß links, rechts', fe_, 'Handneigung', round(q.get('hkL', 0), 3), round(q.get('hkR', 0), 3))
            if all(abs(a_) < .002 and abs(b_) < .003 for a_, b_ in fe_): break
    for _ in range(6):
        pose(1); fe = bd_ferse('Left'); hz_ = (wpos('LeftUpLeg').z + wpos('RightUpLeg').z) / 2; L_ = (fe - wpos('LeftUpLeg')).length
        print('BIRDDOG Ferse über Hüftgelenk', round((fe.z - hz_) * 100, 1), 'cm, Bein abwärts', round(q['bein_ab'], 1), '°')
        if -.01 <= fe.z - hz_ <= 0: break
        q['bein_ab'] += math.degrees(math.asin(max(-.5, min(.5, (fe.z - hz_ + .005) / L_))))
BD_ARM = .9985     # Stützarm: Abstand Schulter–Handgelenk als Anteil der Armlänge (Ellbogen etwa 6° gebeugt)
def bd_hand_zu():
    """gehobene Hand: Finger locker zusammen und leicht gebeugt (je Glied etwa 8°), Daumen bleibt oben. Die Richtungen werden
    aus der Handfläche gesetzt (Handrücken aus kr_handachsen), damit linke und rechte Hand gleich aussehen"""
    for side, other in (('Left', 'Right'), ('Right', 'Left')):
        w = sm((wpos(side + 'Hand').z - wpos(other + 'Hand').z - .03) / .1)
        if w <= 0: continue
        d_, ac_, ru_ = kr_handachsen(side); pa = -ru_     # Handfläche
        for f, sp in (('Index', 4.0), ('Middle', 0.0), ('Ring', -4.0), ('Pinky', -8.0)):
            b_ = Matrix.Rotation(math.radians(sp), 3, ru_ if side == 'Left' else -ru_) @ d_
            ax_ = b_.cross(pa).normalized()
            for i in (1, 2, 3):
                cur = (wpos(f'{side}Hand{f}{i}', True) - wpos(f'{side}Hand{f}{i}')).normalized()
                ziel = Matrix.Rotation(math.radians(8 * i), 3, ax_) @ b_
                aim(f'{side}Hand{f}{i}', cur.lerp(ziel, w))
def bd_armlaenge(s_): return (wpos(s_ + 'Arm', True) - wpos(s_ + 'Arm')).length + (wpos(s_ + 'ForeArm', True) - wpos(s_ + 'ForeArm')).length
def bd_ferse(side):
    """Ferse: hinterster Punkt des Schuhs der Seite (entgegen der Fußrichtung), Weltlage"""
    fd = (wpos(side + 'ToeBase') - wpos(side + 'Foot')).normalized(); sx = 1 if side == 'Left' else -1
    P_ = _welt(shoes); P_ = P_[(P_[:, 0] * sx) > 0]; i = int(np.argmin(P_ @ np.array(fd)))
    return Vector(P_[i])
def kr_mw_birddog():
    arm_s, bein_s = ('Left', 'Right') if wpos('LeftHand').z > wpos('RightHand').z + .02 else ('Right', 'Left')     # gehobener Arm
    hl, hr = wpos('LeftUpLeg'), wpos('RightUpLeg'); sl, sr = wpos('LeftArm'), wpos('RightArm')
    oa = wpos(arm_s + 'ForeArm') - wpos(arm_s + 'Arm'); ua = wpos(arm_s + 'Hand') - wpos(arm_s + 'ForeArm')
    ob_ = wpos(bein_s + 'Leg') - wpos(bein_s + 'UpLeg'); ub = wpos(bein_s + 'Foot') - wpos(bein_s + 'Leg')
    ru = wpos('Spine2') - wpos('Hips'); fe = bd_ferse(bein_s); hz_ = (hl.z + hr.z) / 2
    d, ac, ruck = kr_handachsen(arm_s); da = math.degrees(math.asin(max(-1, min(1, -ruck.z))))   # Handrücken zur Seite = Daumen oben (0°)
    stz_h, stz_k = ('Left', 'Right') if arm_s == 'Right' else ('Right', 'Left')
    return [f'Becken quer {math.degrees(math.atan2(hl.z - hr.z, hl.x - hr.x)):+.1f}° (Hüftgelenke links/rechts), Schultern quer {math.degrees(math.atan2(sl.z - sr.z, sl.x - sr.x)):+.1f}°',
            f'Rumpf Hüfte–Brust {math.degrees(math.atan2(ru.z, -ru.y)):+.1f}° gegen die Waagerechte',
            f'Arm {arm_s}: Oberarm {math.degrees(math.atan2(oa.z, -oa.y)):+.0f}° gegen die Waagerechte, Ellbogen {_w(oa, ua):.0f}° gebeugt, Handrücken {da:+.0f}° gegen die Seite (0 = Daumen oben)',
            f'Bein {bein_s}: Oberschenkel {math.degrees(math.atan2(ob_.z, ob_.y)):+.0f}° gegen die Waagerechte, Knie {_w(ob_, ub):.0f}° gebeugt, Ferse {(fe.z - hz_) * 100:+.1f} cm gegen Hüftgelenkhöhe',
            f'Stützarme: Ellbogen links {_w(wpos("LeftForeArm") - wpos("LeftArm"), wpos("LeftHand") - wpos("LeftForeArm")):.0f}°, rechts {_w(wpos("RightForeArm") - wpos("RightArm"), wpos("RightHand") - wpos("RightForeArm")):.0f}° (gehobener Arm mitgezählt), Hand vor (+) der Schulter links {(wpos("LeftArm").y - wpos("LeftHand").y) * 100:+.1f} cm, rechts {(wpos("RightArm").y - wpos("RightHand").y) * 100:+.1f} cm',
            f'Auflage: Stützhand {stz_h} {lowg(HAND(stz_h), .3) * 100:.1f} cm, Stützknie {stz_k} {lowg([stz_k + "Leg"], .5) * 100:.1f} cm, Fußrücken {stz_k} {lowpts(_kr_seite(1 if stz_k == "Left" else -1), [shoes]) * 100:.1f} cm über der Matte']
EXS['birddog'] = dict(pose=birddog, keys=((1, 0), (13, 0), (61, 1), (109, 1), (157, 0), (169, 0), (217, -1), (265, -1), (313, 0), (325, 0)), perframe=True,
                      griff_kontakt=bd_hand_zu, cam=V(.77, .64, .31), cam_spiegel=163, zone=None, blatt=(1, 61, 217), bilder={'start': 0, 'ende': 1}, kopf_linie=True, messwerte=kr_mw_birddog)

# Katze-Kuh: Vierfüßlerstand wie beim Bird Dog (Hände unter den Schultern, Knie unter der Hüfte, Fußrücken auf der Matte). Katze:
# Becken nach hinten gekippt, Lende und Brustkorb rund nach oben, Kopf sinkt zwischen die Arme. Kuh: Becken nach vorn gekippt, Bauch
# sinkt, Brustbein nach vorn, Blick schräg nach vorn. Hände und Knie bleiben, die Arme bleiben gestreckt (Schulterhöhe wird über die
# Neigung des ganzen Rumpfs gehalten). ph: 0 = neutral, -1 = Katze (rund), +1 = Kuh (hohl)
P['catcow'] = {'root': -.45, 'st': 0.0, 'hz': .03, 'becken': 14.0, 'lw': 22.0, 'bw': 18.0, 'kopf_k': 30.0, 'kopf_h': 35.0, 'kuh': .55}
def _cc_d(w, z0):     # Richtung nach vorn (−y), um w Grad nach oben gedreht, ausgehend von der Neigung z0
    a = math.atan2(z0, 1) + math.radians(w); return V(0, -math.cos(a), math.sin(a))
def catcow(ph, _dst=None):
    q = P['catcow']; a = max(-1.0, min(1.0, ph)); k = -a if a < 0 else -a * q['kuh']     # k > 0: rund
    reset(); rig.rotation_euler = (math.radians(90), 0, 0); rig.location = (0, 0, q['root']); bpy.context.view_layer.update()
    h0 = (wpos('Hips', True) - wpos('Hips')).normalized(); aim('Hips', Matrix.Rotation(math.radians(-q['becken'] * k * (1 if k > 0 else .65)), 3, 'X') @ h0)     # Kuh: Becken etwas weniger (Hüftwinkel ≤100°)     # Becken kippen (Katze: Schambein nach vorn)
    st = q['st'] + (_dst or 0.0)
    aim('Spine', _cc_d(q['lw'] * k, st)); aim('Spine1', _cc_d(0.0, st)); aim('Spine2', _cc_d(-q['bw'] * k, st))     # Scheitel am Übergang Lende/Brust
    kk = q['kopf_k'] if k > 0 else q['kopf_h']
    aim('Neck', _cc_d(-q['bw'] * k - kk * k * .5, st)); aim('Head', _cc_d(-q['bw'] * k - kk * k - 3, st))     # HWS kk gegen den Brustkorb
    for side in ('Left', 'Right'):
        aim(side + 'UpLeg', V(0, 0, -1)); aim(side + 'Leg', V(0, 1, 0)); aim(side + 'Foot', V(0, 1, -.12 - q.get('fu' + side[0], 0.0)))
    bpy.context.view_layer.update()
    if 'K0' in q:     # Knie bleiben liegen: das Kippen des Beckens verschiebt die Hüftgelenke, der Körper folgt den Knien
        kn = (wpos('LeftLeg') + wpos('RightLeg')) / 2; rig.location = rig.location + (q['K0'] - kn); bpy.context.view_layer.update()
    if 'HL' not in q:
        for side in ('Left', 'Right'): S_ = wpos(side + 'Arm'); q['H' + side[0]] = Vector((S_.x, S_.y, q['hz']))
    if _dst is None and 'S0' in q and a != 0:      # Arme gestreckt wie im neutralen Stand: Rumpfneigung nachführen
        d_ = 0.0
        for _ in range(16):
            e = sum((wpos(s_ + 'Arm') - q['H' + s_[0]]).length for s_ in ('Left', 'Right')) / 2 - q['S0']
            if abs(e) < .0002: break
            d_ -= e * 1.5; catcow(ph, d_)
        if d_ == 0.0: _cc_arme(q)
        return
    _cc_arme(q)
def _cc_arme(q):
    for side, sx in (('Left', 1), ('Right', -1)):
        ik2(side + 'Arm', side + 'ForeArm', q['H' + side[0]], (sx, .25, .2)); aim(side + 'Hand', V(0, -1, -.05 - q.get('hk' + side[0], 0.0))); flat(side + 'Hand', -1)
def cc_kalibrieren():
    q = P['catcow']; vf_kalibrieren(q, 0, BD_ARM, .002); vf_feinschliff(q, 0)
    pose(0); q['K0'] = (wpos('LeftLeg') + wpos('RightLeg')) / 2; q['S0'] = sum((wpos(s_ + 'Arm') - q['H' + s_[0]]).length for s_ in ('Left', 'Right')) / 2
    print('CATCOW Arm neutral', round(q['S0'], 4))
def kr_mw_catcow():
    sp = [wpos(n_) for n_ in ('Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head')] + [wpos('Head', True)]
    w = [math.degrees(math.atan2(b.z - a_.z, a_.y - b.y)) for a_, b in zip(sp, sp[1:])]     # Knochen Hips, Spine, Spine1, Spine2, Neck, Head
    hz_ = (wpos('LeftUpLeg').z + wpos('RightUpLeg').z) / 2; sz = (wpos('LeftArm').z + wpos('RightArm').z) / 2
    return ['Segmente Hüfte→Kopf gegen die Waagerechte: ' + ', '.join(f'{x:+.0f}°' for x in w),
            f'Krümmung Lende–Brust {w[1] - w[3]:+.0f}° (Spine gegen Spine2, + = rund), Kopf (Head) gegen Brustkorb (Spine2) {w[5] - w[3]:+.0f}°',
            f'Schulter über der Hand {sum(wpos(s_ + "Hand").y - wpos(s_ + "Arm").y for s_ in ("Left", "Right")) * 50:+.1f} cm (+ = Schulter vor der Hand), Hüfte über dem Knie {sum(wpos(s_ + "Leg").y - wpos(s_ + "UpLeg").y for s_ in ("Left", "Right")) * 50:+.1f} cm (+ = Hüfte vor dem Knie), Hüftwinkel {180 - _w(wpos("Spine") - wpos("Hips"), wpos("LeftLeg") - wpos("LeftUpLeg")):.0f}°',
            f'Hüftgelenk {hz_ * 100:.1f} cm, Schulter {sz * 100:.1f} cm über der Matte',
            f'Stützarme: Ellbogen links {_w(wpos("LeftForeArm") - wpos("LeftArm"), wpos("LeftHand") - wpos("LeftForeArm")):.0f}°, rechts {_w(wpos("RightForeArm") - wpos("RightArm"), wpos("RightHand") - wpos("RightForeArm")):.0f}°',
            f'Auflage: Hände {lowg(HAND("Left") + HAND("Right"), .3) * 100:.1f} cm, Knie {lowg(["LeftLeg", "RightLeg"], .5) * 100:.1f} cm über der Matte']
EXS['catcow'] = dict(pose=catcow, keys=((1, -1), (24, -1), (96, 1), (120, 1), (192, -1)), perframe=True, wurzel=True,
                     cam=V(1, .15, .25), zone=None, blatt=(1, 60, 108), bilder={'start': -1, 'ende': 1}, kopf_linie=False, messwerte=kr_mw_catcow)

# Brustwirbelsäule öffnen im Vierfüßlerstand: linke Hand am Hinterkopf, Ellbogen zeigt zu Beginn zum Boden (Oberkörper zur
# Stützseite eingedreht), dann dreht der Oberkörper auf, der Ellbogen zeigt zur Decke, der Blick folgt. Becken, Knie und die
# rechte Stützhand bleiben, die Stützschulter bleibt über der Stützhand. ph: 0 = eingedreht (Ellbogen unten), 1 = aufgedreht
P['tspine'] = {'root': -.45, 'st': 0.0, 's1': 0.0, 'hz': .03, 'sgn': 1, 'zu': 12.0, 'auf': 44.0, 'kopf': 1.13, 'finger': 30, 'hebe': float(next((a.split('=')[1] for a in args if a.startswith('hebe=')), .7)), 'kopf_hoch': .12, 'hinten': .085}
def _ts_achsen():
    M_ = (rig.matrix_world @ B('Head').matrix).to_3x3()
    return M_, (M_ @ Vector((0, 1, 0))).normalized()
def tspine(ph):
    """rechte Hand am Hinterkopf (bewegt), linker Arm stützt"""
    q = P['tspine']; t = max(0.0, min(1.0, ph)); Y_ = (0, -1, 0)
    rot = (-q['zu'] + (q['zu'] + q['auf']) * t) * q['sgn']
    def build(cx, cz):
        reset(); rig.rotation_euler = (math.radians(90), 0, 0); rig.location = (0, 0, q['root']); bpy.context.view_layer.update()
        sz = q['st'] + cz
        for n_ in ('Spine', 'Spine1', 'Spine2'): aim(n_, V(cx, -1, sz))
        aim('Neck', V(cx, -1, sz + q['kopf_hoch'])); aim('Head', V(cx, -1, sz + q['kopf_hoch'] - .05))     # Kopf in Verlängerung (nicht hängend)
        for side in ('Left', 'Right'):
            aim(side + 'UpLeg', V(0, 0, -1)); aim(side + 'Leg', V(0, 1, 0)); aim(side + 'Foot', V(0, 1, -.12 - q.get('fu' + side[0], 0.0)))
        if 'HL' not in q:
            for side in ('Left', 'Right'): S_ = wpos(side + 'Arm'); q['H' + side[0]] = Vector((S_.x, S_.y - .01, q['hz'])); q['S' + side[0]] = S_.copy()
        # Drehachse: Linie Beckenmitte–Stützschulter (die Stützschulter bleibt dadurch fast an ihrem Platz, der Brustkorb dreht um sie)
        ax_ = Y_ if 'SL' not in q else tuple((q['SL'] - (wpos('LeftUpLeg') + wpos('RightUpLeg')) / 2).normalized())
        twist('Spine', .1 * rot, ax_); twist('Spine1', .35 * rot, ax_); twist('Spine2', .55 * rot, ax_)
        twist('Neck', q['kopf'] * .35 * rot, ax_); twist('Head', q['kopf'] * .35 * rot, ax_)
    build(0, 0)
    if 'SL' in q:     # Stützschulter (links) bleibt über der Stützhand: der Brustkorb hebt sich etwas (Anteil hebe), den Rest gleicht
        cx = cz = 0.0  # das Schulterblatt aus (Schlüsselbein hebt und schiebt vor, der Brustkorb dreht unter dem Schulterblatt)
        for _ in range(12):
            e_ = wpos('LeftArm') - q['SL']
            if abs(e_.x) < .001 and abs(e_.z * q['hebe']) < .001: break
            cx -= e_.x / .5; cz -= e_.z * q['hebe'] / .5; build(cx, cz)
        for _ in range(3):
            c0 = wpos('LeftShoulder'); aim('LeftShoulder', (q['SL'] - c0).normalized())
        for _ in range(6):      # was das Schulterblatt nicht auffängt, über die Rumpfneigung (Stützarm bleibt gestreckt)
            ez = wpos('LeftArm').z - q['SL'].z
            if abs(ez) < .0008: break
            cz -= ez / .5; build(cx, cz)
            for _ in range(3): c0 = wpos('LeftShoulder'); aim('LeftShoulder', (q['SL'] - c0).normalized())
    ik2('LeftArm', 'LeftForeArm', q['HL'], (1, .25, .2)); aim('LeftHand', V(0, -1, -.05 - q.get('hkL', 0.0))); flat('LeftHand', -1)
    if q.get('kal'):      # Kalibrieren der Grundhaltung: beide Arme stützen
        ik2('RightArm', 'RightForeArm', q['HR'], (-1, .25, .2)); aim('RightHand', V(0, -1, -.05 - q.get('hkR', 0.0))); flat('RightHand', -1); return
    # rechte Hand am Hinterkopf: Handgelenk hinter dem rechten Ohr, Finger locker über den Hinterkopf zur Mitte; der Ellbogen
    # liegt in der Ebene der Schultern (Pol entlang der Schulterachse nach rechts)
    M_, ya = _ts_achsen(); fa = (M_ @ q.get('gesicht', Vector((0, 0, 1)))).normalized(); fa = -(fa - ya * fa.dot(ya)).normalized()     # gemessen: so zeigt fa nach vorn (Gesicht)
    sa = (wpos('RightArm') - wpos('LeftArm')); sa = (sa - ya * sa.dot(ya)).normalized()     # zur rechten Kopfseite
    K = wpos('Head') + ya * (.08 + q.get('hand_h', 0.0))
    W_ = K - fa * q['hinten'] + sa * q.get('seit', .07)
    sl_ = (wpos('RightArm') - wpos('LeftArm')).normalized()
    pol = V(-.45, 0, -1).normalized().lerp(sl_ + ya * .05, sm(t / .6))     # Ellbogen zu Beginn zum Boden (nicht zur Stützhand), oben in der Schulterebene nach oben-außen
    ik2('RightArm', 'RightForeArm', W_, pol)
    aim('RightHand', (-sa * .8 + ya * .4 + fa * .15).normalized())
    kr_handruecken('Right', -fa)
def ts_kalibrieren():
    q = P['tspine']
    zu, auf = q['zu'], q['auf']; q['zu'] = q['auf'] = 0.0; pose(0); M_, ya = _ts_achsen(); q['zu'], q['auf'] = zu, auf
    g_ = V(0, 0, -1); g_ = (g_ - ya * g_.dot(ya)).normalized(); q['gesicht'] = (M_.inverted() @ g_).normalized()
    q['zu'] = 0.0; q['auf'] = 10.0; pose(1); z1 = wpos('RightArm').z; q['zu'], q['auf'] = zu, auf; q['sgn'] = 1
    q['zu'] = q['auf'] = 0.0; pose(1); z0 = wpos('RightArm').z; q['zu'], q['auf'] = zu, auf
    q['sgn'] = 1 if z1 > z0 else -1
    q['kal'] = True; q['zu'] = q['auf'] = 0.0; vf_kalibrieren(q, 0, BD_ARM, .002); vf_feinschliff(q, 0); q['zu'], q['auf'] = zu, auf; q['kal'] = False
    q.pop('HL', None); q.pop('SL', None); pose(0)
def _ts_eb_ebene():
    sl_ = (wpos('RightArm') - wpos('LeftArm')).normalized(); ax_ = (wpos('Spine2') - wpos('Hips')).normalized()
    n_ = sl_.cross(ax_).normalized(); d_ = (wpos('RightForeArm') - wpos('RightArm')).normalized()
    hv = (ax_ - sl_ * ax_.dot(sl_)).normalized()
    return math.degrees(math.atan2(d_.dot(hv), math.hypot(d_.dot(sl_), d_.dot(n_)))) if False else math.degrees(math.asin(max(-1, min(1, d_.dot(hv)))))
def kr_mw_tspine():
    sl, sr = wpos('LeftArm'), wpos('RightArm'); hl, hr = wpos('LeftUpLeg'), wpos('RightUpLeg'); el = wpos('RightForeArm')
    return [f'Schulterachse {math.degrees(math.atan2(sr.z - sl.z, abs(sr.x - sl.x))):+.0f}° gegen die Waagerechte (+ = rechts oben), Becken quer {math.degrees(math.atan2(hl.z - hr.z, hl.x - hr.x)):+.1f}°',
            f'Ellbogen rechts {(el.z - sr.z) * 100:+.1f} cm gegen die Schulter (+ = darüber), Handgelenk–Kopf {(wpos("RightHand") - wpos("Head")).length * 100:.1f} cm',
            f'Stützarm links: Ellbogen {_w(wpos("LeftForeArm") - sl, wpos("LeftHand") - wpos("LeftForeArm")):.0f}°, Schulter vor (+) der Hand {(wpos("LeftHand").y - sl.y) * 100:+.1f} cm',
            f'Rumpf Hüfte–Brust {math.degrees(math.atan2(wpos("Spine2").z - wpos("Hips").z, wpos("Hips").y - wpos("Spine2").y)):+.0f}° gegen die Waagerechte, Hüfte über den Knien seitlich {((hl.x + hr.x) - (wpos("LeftLeg").x + wpos("RightLeg").x)) * 50:+.1f} cm',
            f'Ellbogen rechts gegen die Schulterebene {_ts_eb_ebene():+.0f}° (+ = vor bzw. zum Kopf, − = nach hinten zur Hüfte)',
            f'Kopfdrehung gegen den Brustkorb {math.degrees((B("Spine2").matrix.to_quaternion().inverted() @ B("Head").matrix.to_quaternion()).to_euler("YXZ").y):+.0f}° (um die Längsachse)',
            f'Auflage: Stützhand {lowg(HAND("Left"), .3) * 100:.1f} cm, Knie {lowg(["LeftLeg", "RightLeg"], .5) * 100:.1f} cm über der Matte']
EXS['tspine'] = dict(griff=(('Right', 30),), pose=tspine, keys=((1, 0), (24, 0), (72, 1), (96, 1), (144, 0)), perframe=True, cam=V(-.75, -.55, .6), zone=None,
                     blatt=(1, 48, 84), bilder={'start': 0, 'ende': 1}, messwerte=kr_mw_tspine)

# Adduktoren-Rock-Back: Vierfüßlerstand, rechtes Bein seitlich gestreckt (Ferse auf Höhe des linken Knies, Fußsohle flach,
# Kniescheibe und Fußspitze nach vorn). Das Gesäß schiebt 15–20 cm nach hinten Richtung linker Ferse: Das linke Knie und das
# Schienbein bleiben liegen, der Oberschenkel kippt nach hinten (Knie höchstens 125°), Hände bleiben, Arme gestreckt, Rücken lang.
# ph: 0 = Start, 1 = hinten
P['addrock'] = {'root': -.45, 'st': 0.0, 'hz': .03, 'seit': .72, 'fz': .09, 'fneig': .35, 'rueck': 24.0}
def _ar_rechts_pts():
    P_ = _welt(shoes); return P_[P_[:, 0] < 0]
def _ar_fuss(q):
    """Fußgelenk des seitlich gestreckten Beins: auf Höhe fz, Ferse in Linie mit dem linken Knie, so weit seitlich, dass das Knie
    fast gestreckt ist (Abstand Hüfte–Fußgelenk 99,6 % der Beinlänge)"""
    H_ = wpos('RightUpLeg'); L_ = (wpos('RightUpLeg', True) - H_).length + (wpos('RightLeg', True) - wpos('RightLeg')).length
    dy = q['K'].y - .01 - H_.y; dz = q['fz'] - H_.z; dx = math.sqrt(max(.01, (L_ * q.get('lf', .999)) ** 2 - dy * dy - dz * dz))
    return Vector((H_.x - dx, H_.y + dy, q['fz']))
def addrock(ph, _st=None):
    q = P['addrock']; t = max(0.0, min(1.0, ph)); a = math.radians(q['rueck']) * t
    st = q['st'] if _st is None else _st
    reset(); rig.rotation_euler = (math.radians(90), 0, 0); rig.location = (0, 0, q['root']); bpy.context.view_layer.update()
    for n_ in ('Spine', 'Spine1', 'Spine2'): aim(n_, V(0, -1, st))
    aim('Neck', V(0, -1, st)); aim('Head', V(0, -1, st - .05))
    aim('LeftUpLeg', V(0, -math.sin(a), -math.cos(a))); aim('LeftLeg', V(0, 1, 0)); aim('LeftFoot', V(0, 1, -.12 - q.get('fuL', 0.0)))
    aim('RightUpLeg', V(0, 0, -1)); aim('RightLeg', V(0, 1, 0)); bpy.context.view_layer.update()
    if 'K' not in q: q['K'] = wpos('LeftLeg').copy()
    rig.location = rig.location + (q['K'] - wpos('LeftLeg')); bpy.context.view_layer.update()     # linkes Knie bleibt liegen
    if 'HL' not in q:
        for side in ('Left', 'Right'): S_ = wpos(side + 'Arm'); q['H' + side[0]] = Vector((S_.x, S_.y, q['hz']))
    if 'F' not in q: q['F'] = _ar_fuss(q)
    ik2('RightUpLeg', 'RightLeg', q['F'], (0, -1, 0)); aim('RightFoot', V(0, -1, -q['fneig']))
    for side, sx in (('Left', 1), ('Right', -1)):
        ik2(side + 'Arm', side + 'ForeArm', q['H' + side[0]], (sx, .25, .2)); aim(side + 'Hand', V(0, -1, -.05 - q.get('hk' + side[0], 0.0))); flat(side + 'Hand', -1)
    if _st is None and t > 0 and 'S0' in q:     # Arme bleiben gestreckt: Rumpfneigung so, dass der Abstand Schulter–Hand wie im Start bleibt
        s_ = st
        for _ in range(12):
            e = (wpos('RightArm') - q['HR']).length - q['S0']
            if abs(e) < .0006: break
            s_ -= e * 2.0; addrock(ph, s_)
def ar_kalibrieren():
    q = P['addrock']
    for _ in range(20):     # linkes Knie und Fußrücken auf der Matte, Hände auf der Matte, Arme fast gestreckt
        for k_ in ('K', 'HL', 'HR', 'F'): q.pop(k_, None)
        addrock(0); gl = min(lowg(['LeftLeg'], .5), lowpts(_kr_seite(1), [shoes])); gh = lowg(HAND('Left') + HAND('Right'))
        S_ = wpos('LeftArm'); La = bd_armlaenge('Left'); e_ = (S_ - wpos('LeftHand')).length - La * BD_ARM
        print('ADDROCK root', round(q['root'], 3), 'Knie', round(gl, 3), 'Hände', round(gh, 3), 'Arm', round(e_, 3), 'st', round(q['st'], 3))
        if abs(gl) < .003 and abs(gh) < .004 and abs(e_) < .003: break
        q['root'] -= gl; q['hz'] -= gh * .8; q['st'] -= e_ * 1.2
    vf_feinschliff(q, 0, weg=('HL', 'HR', 'K', 'F'))     # Hände und Finger auf der Matte, Arme bis auf 4° gestreckt
    q['lf'] = .999
    for _ in range(12):     # rechte Fußsohle flach auf der Matte: Neigung des Fußes und Höhe des Fußgelenks
        addrock(0); P_ = _ar_rechts_pts(); A_ = wpos('RightFoot'); vo = P_[P_[:, 1] < A_.y - .06]; hi = P_[P_[:, 1] > A_.y + .01]
        zv, zh = float(vo[:, 2].min()), float(hi[:, 2].min()); print('ADDROCK Sohle vorn', round(zv, 3), 'hinten', round(zh, 3), 'fneig', round(q['fneig'], 3), 'fz', round(q['fz'], 3))
        if abs(zv) < .002 and abs(zh) < .002: break
        q['fneig'] += (zv - zh) * 4; q['fz'] -= (zv + zh) / 2
        q.pop('F', None)
    addrock(0); q['S0'] = (wpos('RightArm') - q['HR']).length
    for _ in range(8):      # Bein so lang wählen, dass es in der Mitte der Bewegung gestreckt ist (Start und Ende höchstens wenige Grad)
        k0 = _ar_knie_r(0); k1 = _ar_knie_r(1); print('ADDROCK Knie rechts Start/Ende', round(k0, 1), round(k1, 1), 'lf', round(q.get('lf', .999), 4))
        if abs(k1 - k0) < 1.5 or k0 < .5: break
        q['lf'] = q.get('lf', .999) + .003; q.pop('F', None); addrock(0)
def _ar_knie_r(ph):
    addrock(ph); return _w(wpos('RightLeg') - wpos('RightUpLeg'), wpos('RightFoot') - wpos('RightLeg'))
def kr_mw_addrock():
    def w3(a_, b_, c_): return _w(b_ - a_, c_ - b_)
    hl, hr = wpos('LeftUpLeg'), wpos('RightUpLeg'); kl = wpos('LeftLeg'); fl = wpos('LeftFoot')
    rb = (wpos('RightFoot') - hr); P_ = _ar_rechts_pts(); A_ = wpos('RightFoot')
    sp = wpos('Spine2') - wpos('Hips')
    return [f'Knie links {w3(hl, kl, fl):.0f}°, Hüfte links {_w(wpos("Spine") - wpos("Hips"), kl - hl) :.0f}° (Rumpf–Oberschenkel, 0 = gestreckt: 180 − Wert)',
            f'Gesäß (Hüftgelenk links) {(hl.y - P["addrock"]["K"].y) * 100:+.1f} cm hinter dem linken Knie',
            f'Rechtes Bein: Knie {w3(hr, wpos("RightLeg"), A_):.0f}° gebeugt, fällt {math.degrees(math.atan2(-rb.z, math.hypot(rb.x, rb.y))):.0f}° ab, Ferse {(A_.y - kl.y) * 100:+.1f} cm hinter (+) dem linken Knie, seitlich {abs(A_.x - kl.x) * 100:.0f} cm',
            f'Rechte Sohle: vorn {float(P_[P_[:, 1] < A_.y - .06][:, 2].min()) * 100:.1f} cm, hinten {float(P_[P_[:, 1] > A_.y + .01][:, 2].min()) * 100:.1f} cm über der Matte',
            f'Rumpf Hüfte–Brust {math.degrees(math.atan2(sp.z, -sp.y)):+.0f}° gegen die Waagerechte, Becken quer {math.degrees(math.atan2(hl.z - hr.z, hl.x - hr.x)):+.1f}°',
            f'Stützarme: Ellbogen links {_w(wpos("LeftForeArm") - wpos("LeftArm"), wpos("LeftHand") - wpos("LeftForeArm")):.0f}°, rechts {_w(wpos("RightForeArm") - wpos("RightArm"), wpos("RightHand") - wpos("RightForeArm")):.0f}°, Schulterwinkel (Oberarm–Rumpf) {_w(wpos("Spine2") - wpos("Hips"), wpos("LeftForeArm") - wpos("LeftArm")):.0f}°',
            f'Auflage: Hände {lowg(HAND("Left") + HAND("Right"), .3) * 100:.1f} cm, Knie links {lowg(["LeftLeg"], .5) * 100:.1f} cm über der Matte']
EXS['addrock'] = dict(pose=addrock, keys=((1, 0), (12, 0), (60, 1), (96, 1), (144, 0)), perframe=True, wurzel=True, cam=V(-1, .8, .5), zone=None,
                      blatt=(1, 36, 78), bilder={'start': 0, 'ende': 1}, messwerte=kr_mw_addrock)

VF_ARM = .9997     # Stützarm Mobilität: Ellbogen etwa 4° (Fachvorgabe 0–5°)
def vf_feinschliff(q, ph, seiten=('Left', 'Right'), weg=('HL', 'HR'), f=VF_ARM, nach=None):
    """nach vf_kalibrieren: mit pose() (also nach dem Entspannen der Finger) je Stützhand die Handneigung (hk) so, dass Hand und
    Finger aufliegen, die gemeinsame Handhöhe (hz) und die Rumpfneigung (st) so, dass die Stützarme bis auf f der Armlänge gestreckt
    sind. nach: Funktion, die nach jedem Schritt weitere Größen nachführt"""
    for i in range(30):
        for k_ in weg: q.pop(k_, None)
        pose(ph)
        gh = {s_: lowg(HAND(s_), .3) for s_ in seiten}
        e = sum((wpos(s_ + 'Arm') - wpos(s_ + 'Hand')).length - bd_armlaenge(s_) * f for s_ in seiten) / len(seiten)
        print('VF_FEIN', i, 'Hände', {k: round(v, 4) for k, v in gh.items()}, 'Arm', round(e, 4), 'st', round(q['st'], 4), 'hz', round(q['hz'], 4))
        if all(abs(v) < .0015 for v in gh.values()) and abs(e) < .0006: break
        m_ = min(gh.values())
        for s_ in seiten: q['hk' + s_[0]] = q.get('hk' + s_[0], 0.0) + (gh[s_] - m_) / .12
        q['hz'] -= m_ * .8; q['st'] -= e * 1.2
        if nach: nach()

# ---------------- Welle 2 (ohne Geräte, Reise) ----------------
KR_HAND_L = .19     # Handgelenk bis Fingerspitze (Figur)
def kr_arme_kreuzen(vor=.11):
    """Arme vor der Brust gekreuzt: Hände flach auf der Vorderseite der Gegenschulter (Handfläche zum Körper, Finger geschlossen,
    Fingerspitzen innerhalb der Schulterkontur), linker Unterarm innen (vor 11 cm vor dem Brustbein), rechter 4,5 cm davor"""
    a_ = _ach('Spine2', (0, 0, 1)); f_ = _ach('Spine2', (0, -1, 0)); C = wpos('Spine2', True)
    for side, other, sx, v_ in (('Left', 'Right', 1, vor), ('Right', 'Left', -1, vor + .045)):
        So = wpos(other + 'Arm'); q_ = So - C; q_ = (q_ - f_ * q_.dot(f_)); ql = q_.length; q_.normalize()
        T = C + q_ * max(.0, ql - KR_HAND_L * .8) - a_ * .05 + f_ * v_     # Handgelenk eine Handlänge innen vor der Gegenschulter
        ik2(side + 'Arm', side + 'ForeArm', T, Vector((sx * .6, 0, 0)) - a_ + f_ * .3)
        hd = (q_ - a_ * .25 - f_ * .25).normalized()     # Hand liegt flach auf der Schultervorderseite, Finger leicht abwärts, nicht über die Kontur
        aim(side + 'Hand', hd); kr_handruecken(side, f_)

# Good Morning ohne Gewicht: wie das Kreuzheben, aber Arme vor der Brust gekreuzt; Knie 12° → 18°, Rumpf bis 65° vor
P['gmorn'] = {'fx': .1, 'aussen': 5.0, 'knie0': 12.0, 'knie1': 19.0, 'schien': -2.0, 'rumpf0': 3.0, 'rumpf1': 72.0, 'kipp': .85, 'kopf': .75}
def gmorn(ph):
    q = P['gmorn']; t = max(0, min(1, ph)); reset(); kr_ruhe()
    fu = {s: kr_fuss(s, sx * q['fx'], 0, .003, q['aussen']) for s, sx in (('Left', 1), ('Right', -1))}
    k = q['knie0'] + (q['knie1'] - q['knie0']) * t; r_ = q['rumpf0'] + (q['rumpf1'] - q['rumpf0']) * t
    sch = q['knie0'] * .5 * (1 - t) + q['schien'] * t
    H = kr_huefte_aus_bein(fu['Left'], k, sch); kr_rumpf(kr_becken_ueber(fu['Left']['A'], H, 'Left'), r_, kipp=r_ * q['kipp']); kr_huefte_setzen(H)
    for s in ('Left', 'Right'): kr_bein(fu[s])
    kr_arme_kreuzen()
    kr_kopf(-r_ * q['kopf'])
def kr_mw_stand():
    def wk(a_, b_, c_): return _w(b_ - a_, c_ - b_)
    hl, kl, al = wpos('LeftUpLeg'), wpos('LeftLeg'), wpos('LeftFoot'); sp = wpos('Spine2') - wpos('Hips')
    fe = min(wpos('LeftFoot').y, wpos('RightFoot').y)
    return [f'Knie links {wk(hl, kl, al):.0f}°, Hüftbeugung links {180 - _w(sp, kl - hl):.0f}° (0 = gestreckt), Schienbein {math.degrees(math.atan2(al.y - kl.y, kl.z - al.z)):+.0f}° (+ = Knie vor dem Fußgelenk)',
            f'Rumpf {math.degrees(math.atan2(-sp.y, sp.z)):.0f}° gegen die Senkrechte, Gesäß (Hüftgelenk) {(hl.y - al.y) * 100:+.1f} cm hinter dem Fußgelenk',
            f'Hände: links {(wpos("LeftHand") - wpos("RightArm")).length * 100:.0f} cm von der rechten Schulter, rechts {(wpos("RightHand") - wpos("LeftArm")).length * 100:.0f} cm von der linken']
EXS['gmorn'] = dict(griff=(('Left', 12), ('Right', 12)), pose=gmorn, kopf_linie=True, keys=KR_KEYS, perframe=True, wurzel=True, cam=V(1, 0, .1), zone=None, blatt=(1, 36, 60), bilder=KR_NAMEN_AB, messwerte=kr_mw_stand)

# Wandsitzen: Rücken an der Wand (hinter der Person, +y), Füße hüftbreit, Fersen etwa 50 cm vor der Wand. Becken gleitet an der Wand
# hinunter: Knie 25° → 90°, am Ende Oberschenkel waagerecht, Schienbein senkrecht; Arme vor der Brust gekreuzt
P['wallsit'] = {'fx': .1, 'wand': .62, 'c': .12, 'knie0': 17.5, 'knie1': 90.0}
KR_GERAET['wallsit'] = [kr_quader('wand', -10.0, 10.0, P['wallsit']['wand'], 4.0, -1.0, 4.0, 'wand')]     # Wand füllt in der Seitenansicht alles hinter dem Rücken; ihre Unterkante liegt unter dem Boden     # Wand hinter der Person (+y)
def wallsit(ph):
    q = P['wallsit']; t = max(0, min(1, ph)); reset(); kr_ruhe(); r = KR_RUHE['Left']
    fu = {s: kr_fuss(s, sx * q['fx'], 0, .003, 3) for s, sx in (('Left', 1), ('Right', -1))}
    dy = (q['wand'] - q['c'] - r['l1']) - fu['Left']['A'].y      # Fußgelenk unter dem Knie der Endhaltung
    for s in fu: _kr_fuss_schieben(fu[s], Vector((0, dy, 0)))
    A = fu['Left']['A']; hy = q['wand'] - q['c']; k = q['knie0'] + (q['knie1'] - q['knie0']) * t
    d = kr_beinlaenge('Left', k); hz = A.z + math.sqrt(max(.01, d * d - (hy - A.y) ** 2 - (r['h'].x - A.x) ** 2))
    H = Vector((r['h'].x, hy, hz)); kr_rumpf(kr_becken_ueber(A, H, 'Left'), q.get('rumpf', 0.0), kipp=0.0); kr_huefte_setzen(H)
    for s in ('Left', 'Right'): kr_bein(fu[s])
    kr_arme_kreuzen(); kr_kopf(0)
def ws_kalibrieren():
    """Becken so weit von der Wand, dass Kreuzbein und Schulterblätter an der Wand liegen (hinterster Körperpunkt 2 mm vor der Wand)"""
    q = P['wallsit']
    for tt in (1, 0, 1):
        for _ in range(10):
            pose(tt); yb = _ws_ruecken()
            e = yb - (q['wand'] - .002)
            print('WANDSITZ', tt, 'Rücken', round(e, 4), 'c', round(q['c'], 4))
            if abs(e) < .0015: break
            q['c'] += e
def _ws_ruecken():
    """hinterster Punkt von Körper und Kleidung zwischen Gesäß und Schulterhöhe (Weltkoordinate y)"""
    z0, z1 = wpos('LeftUpLeg').z - .12, wpos('LeftArm').z + .02; m = -9.0
    for ob in [o for o in (bm, shirt, globals().get('TRIKOT_OB')) if o is not None]:
        P_ = _welt(ob); P_ = P_[(P_[:, 2] > z0) & (P_[:, 2] < z1)]
        if len(P_): m = max(m, float(P_[:, 1].max()))
    return m
def _ws_hinterkopf():
    P_ = _welt(bm); z0 = wpos('Head').z; P_ = P_[P_[:, 2] > z0]
    if hair is not None: H_ = _welt(hair); P_ = np.vstack([P_, H_[H_[:, 2] > z0]])
    return float(P_[:, 1].max())
def kr_mw_wallsit():
    z = kr_mw_stand()
    return z + [f'Rücken {(P["wallsit"]["wand"] - _ws_ruecken()) * 100:.1f} cm vor der Wand, Ferse {(P["wallsit"]["wand"] - max(wpos("LeftFoot").y, wpos("RightFoot").y) - .06) * 100:.0f} cm (ca.) vor der Wand, Hinterkopf {(P["wallsit"]["wand"] - _ws_hinterkopf()) * 100:.1f} cm vor der Wand']
EXS['wallsit'] = dict(tight=True, matte_wand=True, griff=(('Left', 12), ('Right', 12)), pose=wallsit, kopf_linie=True, keys=((1, 0), (12, 0), (84, 1), (156, 1), (204, 0), (216, 0)), perframe=True, wurzel=True, cam=V(1, 0, .04), zone=None,
                      blatt=(1, 48, 120), bilder=KR_NAMEN_AB, messwerte=kr_mw_wallsit)

# Liegestütz: Körper gerade (Linie Ohr–Schulter–Hüfte–Knöchel), auf Händen und Fußspitzen. Start oben (Arme fast gestreckt,
# Schultern über den Händen), Ende unten (Brust 4 cm über der Matte, Ellbogen schräg nach hinten, etwa 40° zum Rumpf).
# Der Körper dreht als Ganzes um die Fußspitzen; die Hände bleiben stehen
P['pushup'] = {'breit': .25, 'hz': .03, 'ell_max': 122.0, 'brust': .08, 'pol': .9, 'vor0': .025, 'fuss1': .05, 'kopf_plus': 42.0, 'schub': .085, 'fern': .025}
def _pu_koerper(th):
    """gerader Körper th Grad über der Waagerechten, Fußspitzen bei T0 (falls bekannt)"""
    q = P['pushup']; reset(); rig.rotation_euler = (math.radians(90 - th), 0, 0); rig.location = (0, 0, 0); bpy.context.view_layer.update()
    kr_wirbel(Matrix.Rotation(math.radians(90 - th), 3, 'X'), ('Spine', 'Spine1', 'Spine2', 'Neck', 'Head'))
    rb = math.radians(th); lg = Vector((0, math.cos(rb), -math.sin(rb)))
    for side, sx in (('Left', 1), ('Right', -1)):
        aim(side + 'UpLeg', lg + Vector((sx * .02, 0, 0))); aim(side + 'Leg', lg + Vector((sx * .01, 0, 0))); aim(side + 'ToeBase', V(0, -1, -.15))
        aim(side + 'Foot', V(0, .3, -1).lerp(V(0, q['fuss1'], -1), q.get('_u', 0.0)))     # unten rollt der Körper über die Zehen nach vorn
    bpy.context.view_layer.update()
    if 'T0' in q:
        tz = (wpos('LeftToeBase', True) + wpos('RightToeBase', True)) / 2; rig.location = rig.location + (q['T0'] - tz); bpy.context.view_layer.update()
        g_ = lowpts(lambda co, ob: True, [shoes])
        if g_ < 0: rig.location.z -= g_; bpy.context.view_layer.update()     # beim Abrollen über die Zehen nie in die Matte
        rig.location.y -= q['schub'] * q.get('_u', 0.0); bpy.context.view_layer.update()     # beim Absenken schiebt der Körper über die Hände nach vorn
def pushup(ph):
    q = P['pushup']; t = max(0.0, min(1.0, ph)); th = q['th1'] + (q['th0'] - q['th1']) * t if 'th0' in q else q.get('th', 20.0)
    q['_u'] = t; _pu_koerper(th)
    if 'HL' in q:
        for side, sx in (('Left', 1), ('Right', -1)):
            ik2(side + 'Arm', side + 'ForeArm', q['H' + side[0]], Vector((sx * .55, q['pol'], .1)))      # Ellbogen schräg nach hinten-außen
            aim(side + 'Hand', V(0, -1, -.05 - q.get('hk' + side[0], 0.0))); flat(side + 'Hand', -1)
    hm = (wpos('LeftArm') + wpos('RightArm')) / 2
    kr_kopf(ziel=(0, hm.y - .25, 0), plus=q['kopf_plus'])
def pu_kalibrieren():
    q = P['pushup']; q['th'] = 20.0; _pu_koerper(20); ground(); bpy.context.view_layer.update()
    q['T0'] = (wpos('LeftToeBase', True) + wpos('RightToeBase', True)) / 2
    def arm_e(th):      # Schulterhöhe über der Hand minus gestreckte Armlänge (Hand senkrecht unter der Schulter)
        _pu_koerper(th); return sum(wpos(s_ + 'Arm').z - q['hz'] - bd_armlaenge(s_) * VF_ARM for s_ in ('Left', 'Right')) / 2
    lo, hi = 0.0, 40.0
    for _ in range(24):
        mi = (lo + hi) / 2
        if arm_e(mi) > 0: hi = mi
        else: lo = mi
    q['th1'] = lo; _pu_koerper(lo)
    for side, sx in (('Left', 1), ('Right', -1)):
        S_ = wpos(side + 'Arm'); q['H' + side[0]] = Vector((sx * q['breit'], S_.y + q['vor0'] + (q['fern'] if side == 'Right' else 0.0), q['hz']))     # Schulter 2–3 cm vor der Hand; abgewandte Hand etwas weiter hinten (in der Kamera frei vom Kinn)
    for _ in range(8):      # Hände flach (Neigung): Handfläche und Finger liegen auf
        q['th0'] = q['th1']; pose(0); gh = {s_: lowg(HAND(s_), .3) for s_ in ('Left', 'Right')}
        print('LIEGESTUETZ Hände', {k: round(v, 4) for k, v in gh.items()}, 'th1', round(q['th1'], 2))
        if all(abs(v) < .0015 for v in gh.values()): break
        for s_ in ('Left', 'Right'): q['hk' + s_[0]] = q.get('hk' + s_[0], 0.0) + gh[s_] / .12
    def ell():
        return sum(_w(wpos(s_ + 'ForeArm') - wpos(s_ + 'Arm'), wpos(s_ + 'Hand') - wpos(s_ + 'ForeArm')) for s_ in ('Left', 'Right')) / 2
    lo, hi = -5.0, q['th1']      # unten: so tief, bis der Ellbogen ell_max erreicht oder die Brust auf brust über der Matte ist
    for _ in range(22):
        mi = (lo + hi) / 2; q['th0'] = mi; pose(1)
        if ell() < q['ell_max'] and lowg(['Spine1', 'Spine2'], .5) > q['brust']: hi = mi
        else: lo = mi
    q['th0'] = (lo + hi) / 2; pose(1); print('LIEGESTUETZ oben', round(q['th1'], 2), 'unten', round(q['th0'], 2), 'Ellbogen', round(ell()), 'Brust', round(lowg(['Spine1', 'Spine2'], .5), 3))
def kr_mw_pushup():
    hip = (wpos('LeftUpLeg') + wpos('RightUpLeg')) / 2; sh = (wpos('LeftArm') + wpos('RightArm')) / 2
    an = (wpos('LeftFoot') + wpos('RightFoot')) / 2; lin = (sh - an).normalized(); dh = (hip - an) - lin * (hip - an).dot(lin)
    z = []
    for side in ('Left', 'Right'):
        oa = wpos(side + 'ForeArm') - wpos(side + 'Arm'); ua = wpos(side + 'Hand') - wpos(side + 'ForeArm'); ru = hip - sh
        z.append(f'{side}: Ellbogen {_w(oa, ua):.0f}°, Oberarm–Rumpf {_w(oa, ru):.0f}°, Unterarm {math.degrees(math.atan2(math.hypot(ua.x, ua.y), -ua.z)):.0f}° gegen die Senkrechte')
    return ['Arme ' + '; '.join(z),
            f'Hüfte {dh.length * 100 * (1 if dh.z > 0 else -1):+.1f} cm über (+) der Linie Knöchel–Schulter, Schulter {(wpos("LeftHand").y - wpos("LeftArm").y) * 100:+.1f} cm vor (+) der Hand',
            f'Brust {lowg(["Spine1", "Spine2"], .5) * 100:.1f} cm, Hände {lowg(HAND("Left") + HAND("Right"), .3) * 100:.1f} cm, Fußspitzen {lowpts(lambda co, ob: True, [shoes]) * 100:.1f} cm über der Matte',
            f'Handabstand {(wpos("LeftHand") - wpos("RightHand")).length * 100:.0f} cm, Schulterbreite (Gelenke) {(wpos("LeftArm") - wpos("RightArm")).length * 100:.0f} cm, Gesicht (Kopf) {lowg(["Head"], .5) * 100:.1f} cm über der Matte',
            f'Ellbogenspitze über (+) dem höchsten Rückenpunkt: links {(wpos("LeftForeArm").z - float(_welt(bm)[:, 2][(_welt(bm)[:, 1] > wpos("Spine2").y - .1) & (_welt(bm)[:, 1] < wpos("Spine2").y + .1)].max())) * 100:+.1f} cm (Gelenk, ohne Weichteil)']
EXS['pushup'] = dict(griff_kontakt=kr_haende_flach, pose=pushup, kopf_linie=True, keys=KR_KEYS, perframe=True, wurzel=True, cam=V(1, -.18, .30), zone=None,
                     blatt=(1, 36, 72), bilder=KR_NAMEN_AB, messwerte=kr_mw_pushup)

# Ausfallschritt rückwärts: Start aufrecht, Füße hüftbreit; das rechte Bein geht nach hinten und setzt auf dem Ballen auf (Füße
# bleiben hüftbreit), beide Knie etwa 90°, hinteres Knie 3–8 cm über der Matte, Rumpf etwa 5° vor, Arme hängen locker.
# Der linke Fuß bleibt flach stehen. Die Geometrie unten wird wie beim Split Squat aus den Zielwinkeln berechnet
P['revlunge'] = {'fx': .1, 'schien1': 10.0, 'knie1': 98.0, 'streck1': 12.0, 'knie0': 5.0, 'schien0': 2.0, 'rumpf0': 2.0, 'rumpf1': 6.0, 'az': .15, 'fneig': 9.0, 'u_fuss': .6, 'hub': .09}
def rl_geometrie():
    """unten: vorderes Knie knie1, Schienbein schien1 (Hüftgelenk aus dem festen linken Fuß), hinterer Oberschenkel streck1 hinter
    der Senkrechten; daraus hinteres Knie und Fußgelenk (Höhe az, Fuß steil auf dem Ballen)"""
    q = P['revlunge']; kr_ruhe(); r = KR_RUHE['Left']; l1, l2 = r['l1'], r['l2']
    fl = kr_fuss('Left', q['fx'], 0, .003, 3); H1 = kr_huefte_aus_bein(fl, q['knie1'], q['schien1']); b_ = math.radians(q['streck1'])
    HR = H1 + (KR_RUHE['Right']['h'] - r['h']); KR_ = HR + Vector((0, l1 * math.sin(b_), -l1 * math.cos(b_))); KR_.x = -q['fx']
    ay = KR_.y + math.sqrt(max(0, l2 ** 2 - (q['az'] - KR_.z) ** 2)); q['A1'] = Vector((-q['fx'], ay, q['az'])); q['H1'] = H1
    print('KR revlunge Hüftgelenk unten', [round(c, 3) for c in H1], 'hinteres Knie', round(KR_.z, 3), 'hinteres Fußgelenk', [round(c, 3) for c in q['A1']])
def revlunge(ph):
    q = P['revlunge']; t = max(0.0, min(1.0, ph))
    if 'H1' not in q: rl_geometrie()
    reset(); kr_ruhe()
    fl = kr_fuss('Left', q['fx'], 0, .003, 3); fr = kr_fuss('Right', -q['fx'], 0, .003, 3); w = sm(t)
    H = kr_huefte_aus_bein(fl, q['knie0'] + (q['knie1'] - q['knie0']) * w, q['schien0'] + (q['schien1'] - q['schien0']) * w)     # Schienbein wächst stetig bis schien1, nie darüber
    kr_rumpf(kr_becken_ueber(fl['A'], H, 'Left'), q['rumpf0'] + (q['rumpf1'] - q['rumpf0']) * w); kr_huefte_setzen(H)
    kr_bein(fl)
    # rechter Fuß: hebt ab, schwingt nach hinten (Fußgelenk im flachen Bogen) und setzt auf dem Ballen auf (Ferse oben)
    u = sm(min(1.0, t / q['u_fuss']))
    if u <= 1e-4: kr_bein(fr)
    else:
        A_ = fr['A'].lerp(q['A1'], u); A_.z += q['hub'] * math.sin(math.pi * u) * (1 - u * .3)
        H_ = wpos('RightUpLeg'); L_ = kr_beinlaenge('Right', 3)
        if (A_ - H_).length > L_: A_ = H_ + (A_ - H_).normalized() * L_      # Bein reicht noch nicht: Fuß landet erst, wenn das Becken tiefer ist
        uf = sm((u - .45) / .55)     # Fußspitze senkt sich erst kurz vor dem Aufsetzen
        def _rl_fuss(A__):
            ik2('RightUpLeg', 'RightLeg', A__, (0, -1, 0))
            aim('RightFoot', V(0, -1, -.45).lerp(V(0, -1, -q['fneig']), uf).normalized()); aim('RightToeBase', V(0, -1, -.1).lerp(V(0, -1, 0), uf))
        _rl_fuss(A_)
        if u < .999 and t < q['u_fuss']:
            for _ in range(6):      # im Schwung nie in die Matte
                g_ = kr_sohle_glatt(-1)
                if g_ >= .004: break
                A_ = A_ + Vector((0, 0, .006 - g_)); _rl_fuss(A_)
        if u > .999 or t >= q['u_fuss']:
            for _ in range(5):      # Ballen und Zehen auf der Matte
                g_ = kr_sohle_glatt(-1)
                if abs(g_ - .002) < .002: break
                q['A1'] = q['A1'] - Vector((0, 0, g_ - .002)); A_ = A_ - Vector((0, 0, g_ - .002)); ik2('RightUpLeg', 'RightLeg', A_, (0, -1, 0))
                aim('RightFoot', V(0, -1, -q['fneig'])); aim('RightToeBase', V(0, -1, 0))
    # Arme hängen im Stand locker seitlich; mit dem Absenken wandern die Hände nach hinten neben die Hüfte (frei vom vorderen Oberschenkel)
    for n_, a0, a1 in (('LeftArm', (.1, .02), (.18, .34)), ('LeftForeArm', (.06, -.02), (.14, .26)), ('LeftHand', (.04, -.01), (.1, .16)),
                       ('RightArm', (-.1, .02), (-.3, .38)), ('RightForeArm', (-.06, -.02), (-.22, .3)), ('RightHand', (-.04, -.01), (-.14, .2))):
        aim(n_, V(a0[0] + (a1[0] - a0[0]) * w, a0[1] + (a1[1] - a0[1]) * w, -1))
    kr_kopf(-8)
def kr_mw_revlunge():
    def wk(a_, b_, c_): return _w(b_ - a_, c_ - b_)
    hl, kl, al = wpos('LeftUpLeg'), wpos('LeftLeg'), wpos('LeftFoot'); hr, kr_, ar = wpos('RightUpLeg'), wpos('RightLeg'), wpos('RightFoot')
    sp = wpos('Spine2') - wpos('Hips')
    return [f'Vorn (links): Knie {wk(hl, kl, al):.0f}°, Hüfte {_w(sp, kl - hl):.0f}° zwischen Rumpf und Oberschenkel (180 = gestreckt), Schienbein {math.degrees(math.atan2(al.y - kl.y, kl.z - al.z)):+.0f}°',
            f'Hinten (rechts): Knie {wk(hr, kr_, ar):.0f}°, Oberschenkel {math.degrees(math.atan2(kr_.y - hr.y, hr.z - kr_.z)):+.0f}° hinter der Senkrechten, Knie (Haut) {lowg(["RightLeg"], .3) * 100:.1f} cm über der Matte',
            f'Rumpf {math.degrees(math.atan2(-sp.y, sp.z)):+.0f}° (vor +), Becken quer {math.degrees(math.atan2(hl.z - hr.z, hl.x - hr.x)):+.1f}°, Schrittlänge Fußgelenk vorn–hinten {(ar.y - al.y) * 100:.0f} cm, Spurbreite {abs(ar.x - al.x) * 100:.0f} cm',
            f'Sohle vorn {kr_sohle_glatt(1) * 100:.1f} cm, Schuh hinten {kr_sohle_glatt(-1) * 100:.1f} cm über der Matte',
            f'Schrittlänge vordere Ferse bis hinterer Ballen {_rl_schritt() * 100:.0f} cm, hinterer Fuß {math.degrees(math.atan2(wpos("RightFoot").z - wpos("RightToeBase").z, wpos("RightToeBase").y - wpos("RightFoot").y)) * -1:.0f}° gegen den Boden (Fußgelenk–Ballen)']
def _rl_schritt():
    P_ = _welt(shoes); L_ = P_[P_[:, 0] > 0]
    return wpos('RightToeBase').y - float(L_[:, 1].max())     # Ballen hinten (Zehengrundgelenk) minus Ferse vorn
EXS['revlunge'] = dict(griff=(('Left', 35), ('Right', 35)), pose=revlunge, kopf_linie=True, keys=KR_KEYS, perframe=True, wurzel=True, cam=V(1, -.3, .15), zone=None, blatt=(1, 36, 72), bilder=KR_NAMEN_AB, messwerte=kr_mw_revlunge)

# ---------------- Welle 3 (Rückenlage) ----------------
def kr_rl_oben(kinn=12.0):
    """Rückenlage flach, Kopf nach +Y: Rumpf, Hals und Kopf wie in der Ruhehaltung, Kinn leicht zur Brust, Hinterkopf und
    Schulterblätter auf der Matte; das Skelett wird so gesenkt, dass Rücken, Becken und Kopf aufliegen"""
    reset(); rig.location = (0, 0, 0); _kr_rueckenlage(0)
    ax_ = _ach('Spine2', (1, 0, 0)); twist('Neck', kinn * .5, ax_); twist('Head', kinn * .5, ax_)
    for _ in range(40):
        d_ = lowg(['Head'], .5) - lowg(['Spine2', 'LeftShoulder', 'RightShoulder'], .5)
        if -.003 <= d_ <= .005: break
        st_ = 1.0 if d_ < -.003 else -1.0; twist('Neck', st_ * .5, ax_); twist('Head', st_ * .5, ax_)
    bpy.context.view_layer.update()
    g = lowg(['Spine2', 'LeftShoulder', 'RightShoulder', 'Neck', 'Head', 'Hips', 'Spine'], .5); rig.location.z -= g + .003; bpy.context.view_layer.update()
def _rl_dir(w):
    """Richtung in der Körpermittelebene: w Grad von „fußwärts entlang der Matte“ (0) nach oben (90 = senkrecht)"""
    a = math.radians(w); return Vector((0, -math.cos(a), math.sin(a)))
def kr_rl_bein(side, huefte, knie, fuss=0.0, aussen=0.0):
    """Bein in Rückenlage: Oberschenkel huefte Grad angehoben, Knie knie Grad gebeugt, Fuß fuss Grad gestreckt (+) bzw. angezogen (−);
    aussen: Knie nach außen (Grad)"""
    sx = 1 if side == 'Left' else -1; th = _rl_dir(huefte); sh = _rl_dir(huefte - knie)
    if aussen: R = Matrix.Rotation(math.radians(-sx * aussen), 3, th.cross(V(1, 0, 0)).normalized() if abs(th.x) < .99 else V(0, 1, 0)); th = th; sh = R @ sh
    aim(side + 'UpLeg', th + Vector((sx * .02, 0, 0))); aim(side + 'Leg', sh + Vector((sx * .01, 0, 0)))
    f_ = Matrix.Rotation(math.radians(-90 + fuss), 3, 'X') @ sh; aim(side + 'Foot', f_); aim(side + 'ToeBase', f_)
def kr_rl_bein_liegt(side):
    """gestrecktes Bein liegt auf der Matte (Wade und Ferse tragen), Fußspitze zeigt nach oben"""
    w = 0.0
    for _ in range(14):
        kr_rl_bein(side, w, 0.0, 0.0); g_ = min(lowg([side + 'Leg'], .5), lowpts(_kr_seite(1 if side == 'Left' else -1), [shoes]))
        if abs(g_ - .002) < .0015: break
        w -= math.degrees(math.atan2(g_ - .002, .8))
    return w
def _rl_oberschenkel_punkt(side, f, hinten):
    """Punkt auf der Rückseite (Unterseite) des Oberschenkels bei Anteil f der Länge, hinten: Abstand von der Knochenachse"""
    H_ = wpos(side + 'UpLeg'); K_ = wpos(side + 'Leg'); d_ = (K_ - H_).normalized(); n_ = Vector((0, d_.z, d_.y)); n_ = n_.normalized() if n_.length > 1e-4 else Vector((0, 0, -1))     # Unterseite (Beugeseite) des Oberschenkels
    return H_.lerp(K_, f) + n_ * hinten

def kr_daumen_zu(sides=('Left', 'Right')):
    """Daumen schließt sich über Zeige- und Mittelfinger (Faust um einen Griff), nicht nach oben abgespreizt"""
    for side in sides:
        Z = wpos(side + 'HandIndex2').lerp(wpos(side + 'HandMiddle2'), .5)
        for i in (1, 2, 3):
            n_ = f'{side}HandThumb{i}'; aim(n_, (Z - wpos(n_)).normalized())

# Hamstring Floss: rechtes Bein, Oberschenkel senkrecht, Hände verschränkt hinter dem Oberschenkel knapp über der Kniekehle; das Knie
# streckt sich von 90° auf etwa 20° und beugt wieder; linkes Bein liegt gestreckt; Kopf auf der Matte
P['hamfloss'] = {'k0': 90.0, 'k1': 20.0, 'f': .70, 'hinten': .075, 'fuss': 8.0}     # Fuß locker, 8° gestreckt (Messwert −8)
def hamfloss(ph):
    q = P['hamfloss']; t = max(0.0, min(1.0, ph)); kr_ruhe(); kr_rl_oben()
    kr_rl_bein_liegt('Left'); kr_rl_bein('Right', 90.0, q['k0'] + (q['k1'] - q['k0']) * t, q['fuss'])
    T = _rl_oberschenkel_punkt('Right', q['f'], q['hinten'])
    for side, sx in (('Left', 1), ('Right', -1)):
        W = T + Vector((sx * .03, .01, 0)); ik2(side + 'Arm', side + 'ForeArm', W, (sx * 1, -.2, -.6))
        aim(side + 'Hand', Vector((-sx * 1, 0, 0)) + Vector((0, 0, .25))); kr_handruecken(side, (0, 1, 0))
def kr_mw_rl():
    def wk(a_, b_, c_): return _w(b_ - a_, c_ - b_)
    z = []
    for side in ('Left', 'Right'):
        H_, K_, A_ = wpos(side + 'UpLeg'), wpos(side + 'Leg'), wpos(side + 'Foot'); th = K_ - H_
        z.append(f'{side}: Hüfte {math.degrees(math.atan2(th.z, -th.y)):.0f}° angehoben, Knie {wk(H_, K_, A_):.0f}°, Sprunggelenk {_w(A_ - K_, wpos(side + "ToeBase") - A_) - 90:+.0f}° (+ = angezogen, − = gestreckt)')
    return ['Beine ' + '; '.join(z),
            f'Auflage: Kopf {lowg(["Head"], .5) * 100:.1f}, Schulterblätter {lowg(["Spine2", "LeftShoulder", "RightShoulder"], .5) * 100:.1f}, Becken {lowg(["Hips"], .5) * 100:.1f}, linke Wade {lowg(["LeftLeg"], .5) * 100:.1f} cm über der Matte',
            f'Hände: links {(wpos("LeftHand") - _rl_oberschenkel_punkt("Right", P.get(EX, {}).get("f", .78), .075)).length * 100:.0f} cm, rechts {(wpos("RightHand") - _rl_oberschenkel_punkt("Right", P.get(EX, {}).get("f", .78), .075)).length * 100:.0f} cm vom Griffpunkt']
EXS['hamfloss'] = dict(pose=hamfloss, griff=(('Left', 45), ('Right', 45)), griff_kontakt=kr_daumen_zu, keys=((1, 0), (10, 0), (58, 1), (64, 1), (112, 0), (120, 0)), perframe=True, wurzel=True,
                       cam=V(-1, .05, .3), zone=None, blatt=(1, 34, 61), bilder={'start': 0, 'ende': 1}, messwerte=kr_mw_rl)

# Beinrückseite mit Band: rechtes Bein fast gestreckt, Band um die Fußsohle (Mittelfuß), Enden in beiden Händen, Oberarme liegen auf
# der Matte, Ellbogen 60–90°; das Bein wird von etwa 45° auf 75° herangezogen (nicht senkrecht), linkes Bein liegt gestreckt
P['ham'] = {'h0': 45.0, 'h1': 75.0, 'k0': 3.0, 'k1': 6.0, 'fuss': -5.0, 'ell': 62.0, 'ell_z': .055}
def _ham_sohle():
    """Mitte der Fußsohle (Mittelfuß, zwischen Ferse und Ballen) des rechten Fußes und die Sohlennormale (von der Sohle weg)"""
    A_ = wpos('RightFoot'); B_ = wpos('RightToeBase'); P_ = _welt(shoes); P_ = P_[P_[:, 0] < 0]
    f_ = (B_ - A_).normalized(); sh = (A_ - wpos('RightLeg')).normalized(); n_ = sh - f_ * sh.dot(f_); n_.normalize()     # Sohle zeigt in Unterschenkelrichtung
    M_ = A_.lerp(B_, .55); d_ = np.array(P_ - np.array(M_)) @ np.array(n_); i = int(np.argmax(d_))
    G_ = P_[(np.abs((P_ - np.array(M_)) @ np.array(f_)) < .02)]; bq = Vector((1, 0, 0)) - f_ * f_.x; bq.normalize()     # Querschnitt des Schuhs am Mittelfuß
    w_ = (G_ - np.array(M_)) @ np.array(bq); q_ = P['ham']; q_['_bl'] = float(w_.min()); q_['_br'] = float(w_.max()); q_['_bq'] = bq
    return M_ + n_ * float(d_[i]) + bq * float((w_.min() + w_.max()) / 2), n_, f_
def ham(ph):
    q = P['ham']; t = max(0.0, min(1.0, ph)); kr_ruhe(); kr_rl_oben()
    kr_rl_bein_liegt('Left'); kr_rl_bein('Right', q['h0'] + (q['h1'] - q['h0']) * t, q['k0'] + (q['k1'] - q['k0']) * t, q['fuss'])
    S_, n_, f_ = _ham_sohle(); q['_S'] = S_
    for side, sx in (('Left', 1), ('Right', -1)):     # Oberarm liegt neben dem Rumpf auf, Ellbogen etwa 80°, Hände 16 cm auseinander
        Sh = wpos(side + 'Arm'); La = (wpos(side + 'Arm', True) - Sh).length; Lf = (wpos(side + 'ForeArm', True) - wpos(side + 'ForeArm')).length
        E = Sh + Vector((sx * .03, -math.sqrt(max(.01, La * La - (Sh.z - q['ell_z']) ** 2)), 0)); E.z = q['ell_z']
        W = E + Vector((sx * .08 - E.x, -Lf * math.cos(math.radians(q['ell'])), Lf * math.sin(math.radians(q['ell']))))
        W = E + (W - E).normalized() * Lf * .995
        ik2(side + 'Arm', side + 'ForeArm', W, (E - (Sh + W) / 2).normalized())
        aim(side + 'Hand', (S_ - W).normalized()); kr_handruecken(side, (sx, 0, 0))
def kr_mw_ham():
    z = kr_mw_rl()[:2]
    return z + [f'Ellbogen links {_w(wpos("LeftForeArm") - wpos("LeftArm"), wpos("LeftHand") - wpos("LeftForeArm")):.0f}°, rechts {_w(wpos("RightForeArm") - wpos("RightArm"), wpos("RightHand") - wpos("RightForeArm")):.0f}°, Oberarme (Ellbogen) {min(wpos("LeftForeArm").z, wpos("RightForeArm").z) * 100:.0f}–{max(wpos("LeftForeArm").z, wpos("RightForeArm").z) * 100:.0f} cm über der Matte (Gelenk)']
EXS['ham'] = dict(pose=ham, griff=(('Left', 95), ('Right', 95)), griff_kontakt=kr_daumen_zu, keys=((1, 0), (12, 0), (84, 1), (156, 1), (204, 0), (216, 0)), perframe=True, wurzel=True,
                  cam=V(-1, .05, .3), zone=None, blatt=(1, 48, 120), bilder={'start': 0, 'ende': 1}, messwerte=kr_mw_ham, band_fuss=True)

# Gesäß-Dehnung Figur 4: rechter Knöchel liegt auf dem linken Oberschenkel direkt über dem Knie, rechtes Knie fällt nach außen, rechter
# Fuß angezogen. Start: linker Fuß flach auf der Matte, Arme liegen neben dem Körper. Die Hände greifen hinter den linken Oberschenkel
# (rechter Arm durch die Lücke zwischen den Beinen) und ziehen das Bein heran: linke Hüfte 50° → 100°, linkes Knie bleibt etwa 95°.
P['fig4'] = {'rf_soll': 5.0, 'kinn': 20.0, 'kopf_dreh': float(next((a.split('=')[1] for a in args if a.startswith('kopfdreh=')), 35)), 'h0': 50.0, 'h1': 95.0, 'k': 95.0, 'f': .62, 'hinten': .075, 'auf': float(next((a.split('=')[1] for a in args if a.startswith('auf=')), .11)), 'ueber': float(next((a.split('=')[1] for a in args if a.startswith('ueber=')), .16)), 'seit': float(next((a.split('=')[1] for a in args if a.startswith('seit=')), .0)), 'pol': tuple(float(x) for x in next((a.split('=')[1] for a in args if a.startswith('pol=')), '-1,0,0').split(',')), 'rfuss': (.15, .2, 1.0)}
def _f4_knoechel():
    """Auflagepunkt des rechten Knöchels: Oberseite (Vorderseite) des linken Oberschenkels knapp über dem Knie"""
    H_ = wpos('LeftUpLeg'); K_ = wpos('LeftLeg'); d_ = (K_ - H_).normalized(); n_ = Vector((0, -1, 0)) - d_ * (-d_.y); n_ = n_ - d_ * n_.dot(d_); n_.normalize()
    return K_ - d_ * P['fig4']['ueber'] + n_ * P['fig4']['auf'] + Vector((P['fig4']['seit'] + P['fig4'].get('_seit_add', 0.0), 0, 0))
def fig4(ph):
    q = P['fig4']; t = max(0.0, min(1.0, ph)); kr_ruhe(); kr_rl_oben(q['kinn'])
    twist('Neck', q['kopf_dreh'] * .5, (0, 1, 0)); twist('Head', q['kopf_dreh'] * .5, (0, 1, 0))     # Kopf um die Körperlängsachse zur Kamera (rechts) gedreht: Profil statt leeres Gesichtsoval
    if 'h0k' not in q:     # linker Fuß steht im Start flach: Hüftwinkel so, dass die Sohle aufliegt
        lo, hi = 20.0, 80.0
        for _ in range(16):
            mi = (lo + hi) / 2; kr_rl_bein('Left', mi, q['k'], 0.0); aim('LeftFoot', V(.02, -1, -.02)); aim('LeftToeBase', V(.02, -1, 0))
            if kr_sohle_glatt(1) > .003: hi = mi     # Fuß schwebt: Oberschenkel flacher
            else: lo = mi
        q['h0k'] = (lo + hi) / 2; print('KR fig4 Hüfte Start', round(q['h0k'], 1)); kr_rl_oben(q['kinn'])
    w = sm(max(0.0, (t - .25) / .75)); h = q['h0k'] + (q['h1'] - q['h0k']) * w
    kr_rl_bein('Left', h, q['k'], -5.0)
    wf = sm(min(1.0, w * 3))      # Fuß löst sich von der Matte und geht in die Neutralstellung
    fd = (wpos('LeftFoot') - wpos('LeftLeg')).normalized(); fn = Matrix.Rotation(math.radians(-85), 3, 'X') @ fd
    aim('LeftFoot', V(.02, -1, -.02).lerp(fn, wf)); aim('LeftToeBase', V(.02, -1, 0).lerp(fn, wf))
    def rechts():
        pol = Vector(q['pol']); ik2('RightUpLeg', 'RightLeg', _f4_knoechel(), pol)
        tt = (wpos('RightLeg') - wpos('RightUpLeg')).normalized(); roll_to('RightUpLeg', pol - tt * pol.dot(tt))     # Kniescheibe zeigt nach außen-oben (wie kr_bein)
        Kt = _f4_knoechel(); aim('RightLeg', Kt - wpos('RightLeg'))
        ss = (Kt - wpos('RightLeg')).normalized(); up_ = Vector((0, 0, 1)); kv = up_ - ss * up_.dot(ss); kv.normalize(); roll_to('RightLeg', kv)     # Schienbeinvorderseite und Fußspitze zeigen zur Decke
        ax_ = ss.cross(kv).normalized(); best = None      # Fuß angezogen, Messwert +5° (Schutz fürs Knie): nur in der Nähe der Neutralstellung suchen (Zehen bleiben oben)
        for th_ in range(-30, 31, 2):
            fr2 = Matrix.Rotation(math.radians(th_), 3, ax_) @ kv; aim('RightFoot', fr2); aim('RightToeBase', fr2)
            A_ = wpos('RightFoot'); m_ = _w(A_ - wpos('RightLeg'), wpos('RightToeBase') - A_) - 90
            if best is None or abs(m_ - q['rf_soll']) < best[0]: best = (abs(m_ - q['rf_soll']), fr2)
        fr = best[1]
        aim('RightFoot', fr); aim('RightToeBase', fr)
    s0 = q['seit']; q['_seit_add'] = 0.0
    for _ in range(25):      # Schuh liegt nie im linken Bein: Auflagepunkt nur so weit nach außen wie nötig (mindestens 0,6 cm Luft)
        rechts(); cl_ = _f4_fuss_im_bein()
        if cl_ >= .006: break
        q['_seit_add'] += .01
    q['_cl_min'] = min(q.get('_cl_min', 9.0), cl_)     # kleinster Abstand Schuh–Bein über alle gestellten Bilder (für das Messprotokoll)
    g_ = lowg(['Hips'], .5) - .002; rig.location.z -= g_; bpy.context.view_layer.update()     # Kreuzbein liegt auf
    u = sm(min(1.0, t / .6))     # Hände: vom Liegen neben dem Körper zum Griff hinter dem linken Oberschenkel
    T = _rl_oberschenkel_punkt('Left', q['f'], q['hinten'])
    for side, sx in (('Left', 1), ('Right', -1)):
        Sh = wpos(side + 'Arm'); W0 = Sh + Vector((sx * .14, -.5, -.02)); W0.z = max(W0.z, .035)
        W1 = T + Vector((sx * .03, .01, 0)); Wm = T + Vector((sx * .13, .07, -.03))     # Weg seitlich am Oberschenkel vorbei nach hinten, nicht über die Oberseite
        W = W0 * (1 - u) ** 2 + Wm * 2 * u * (1 - u) + W1 * u * u
        ik2(side + 'Arm', side + 'ForeArm', W, (sx * 1, -.1, -.6))
        hd0 = V(sx * .04, -1, -.04); hd1 = Vector((-sx * 1, 0, .25)); aim(side + 'Hand', hd0.lerp(hd1, u).normalized())
        if u < .5: flat(side + 'Hand', -1, 1 - u * 2)
        else: kr_handruecken(side, (0, 1, 0), (u - .5) * 2)
def _f4_fuss_im_bein():
    """kleinster Abstand der rechten Schuhpunkte zur Oberfläche des linken Beins (Oberschenkel r 7,5 cm, Unterschenkel r 5,5 cm, als
    Kapseln um die Knochenachsen); negativ = Schuh steckt im Bein"""
    P_ = _welt(shoes); P_ = P_[P_[:, 0] < wpos('RightUpLeg').x + .5]; R_ = np.array(wpos('RightFoot'))
    L_ = np.array(wpos('LeftFoot')); P_ = P_[(np.linalg.norm(P_ - R_, axis=1) < .35) & (np.linalg.norm(P_ - R_, axis=1) < np.linalg.norm(P_ - L_, axis=1))]; m = 9.0     # nur der rechte Schuh
    for a_, b_, r_ in (('LeftUpLeg', 'LeftLeg', .075), ('LeftLeg', 'LeftFoot', .055)):
        A_ = np.array(wpos(a_)); B_ = np.array(wpos(b_)); v = B_ - A_; u = np.clip(((P_ - A_) @ v) / (v @ v), 0, 1)
        d = np.linalg.norm(P_ - (A_ + u[:, None] * v), axis=1) - r_; i = int(np.argmin(d))
        if float(d[i]) < m: m = float(d[i]); wo = (a_, tuple(round(float(x), 3) for x in (P_[i] - R_)), round(float(u[i]), 2))
    if m < 0 and any(a == 'fussdbg=1' for a in args): print('F4DBG', round(m, 3), wo, 'Fußrichtung', tuple(round(x, 2) for x in (wpos('RightToeBase') - wpos('RightFoot')).normalized()))
    return m
def kr_mw_fig4():
    z = kr_mw_rl()[:2]; kn = wpos('RightFoot'); sh = wpos('RightFoot') - wpos('RightLeg'); sl = wpos('RightArm') - wpos('LeftArm')
    return z + [f'Rechter Schuh zur Oberfläche des linken Beins: {_f4_fuss_im_bein() * 100:+.1f} cm (− = im Bein), kleinster Wert über den ganzen Ablauf {P["fig4"].get("_cl_min", 9) * 100:+.1f} cm', f'Rechter Knöchel {(kn - wpos("LeftLeg")).length * 100:.0f} cm vom linken Knie (Gelenk), rechtes Schienbein {_w(Vector((sh.x, sh.y, 0)), Vector((sl.x, sl.y, 0))):.0f}° gegen die Schulterlinie (Grundriss)',
                f'Rechtes Knie {(wpos("RightLeg").x - wpos("RightUpLeg").x) * 100:+.0f} cm seitlich (− = außen), Hände {(wpos("LeftHand") - _rl_oberschenkel_punkt("Left", P["fig4"]["f"], .075)).length * 100:.0f} / {(wpos("RightHand") - _rl_oberschenkel_punkt("Left", P["fig4"]["f"], .075)).length * 100:.0f} cm vom Griffpunkt']
EXS['fig4'] = dict(pose=fig4, griff=(('Left', 55), ('Right', 55)), griff_kontakt=kr_daumen_zu, keys=((1, 0), (12, 0), (84, 1), (156, 1), (204, 0), (216, 0)), perframe=True, wurzel=True,
                   cam=V(-.9, .35, .75), zone=None, blatt=(1, 48, 120), bilder={'start': 0, 'ende': 1}, messwerte=kr_mw_fig4)

# ======================= Welle 6 (Stand, Stuhl, Wand, Türrahmen): gemeinsame Geräte und Hilfen =======================
# Stuhl, Türrahmen und Seitenwand als Quader wie die übrigen Geräte; Hand flach an eine senkrechte Fläche. Die Übungen selbst
# stehen in welle6a_teil.py (calfwall, legswing) und welle6b_teil.py (doorpec, seatfig4), damit beide getrennt bearbeitet werden.
def kr_stuhl(x=0.0, y=0.0, h=.45, breite=.44, tiefe=.42, lehne=.40, sitz=.04, bein=.035, name='stuhl'):
    """Stuhl, die Person sitzt mit Blick nach −Y: (x, y) Mitte der Vorderkante der Sitzfläche, Sitzfläche nach +Y (Lehne hinten),
    Oberkante h (45 cm). Sitz sitz dick als Polster (trägt wie Bank und Kasten), vier Beine und die verlängerten hinteren
    Beine als Gestell, Lehnenbrett (art lehne: Farbe des Polsters, trägt nicht) von h + 18 cm bis h + lehne."""
    hb, i = breite / 2, .02
    out = [kr_quader(name, x - hb, x + hb, y, y + tiefe, h - sitz, h, 'polster')]
    for sx in (-1, 1):
        x0 = x + sx * (hb - i) - (bein if sx > 0 else 0); x1 = x0 + bein
        out += [kr_quader(name + '_bein_v', x0, x1, y + i, y + i + bein, 0, h - sitz, 'gestell'),
                kr_quader(name + '_bein_h', x0, x1, y + tiefe - i - bein, y + tiefe - i, 0, h + lehne, 'gestell')]     # hintere Beine gehen in die Lehne über
    out.append(kr_quader(name + '_lehne', x - hb + i, x + hb - i, y + tiefe - i - .028, y + tiefe - i, h + .18, h + lehne, 'lehne'))
    return out
def kr_tuerrahmen(y=-.06, x=0.0, breite=.88, tiefe=.14, hoehe=2.05, zarge=.07, vor=.015, name='tuer'):
    """Wand mit Türöffnung vor der Person: Die Person steht bei y ≈ 0 auf der +Y-Seite und geht nach −Y durch die Öffnung.
    Wandfläche (zur Person) bei y (< 0 lassen), Wand tiefe dick nach −Y, Öffnung breite (85–90 cm) um x, Sturz bei hoehe.
    Türzarge (art zarge): zarge breit, vor weit vor der Wandfläche (zur Person hin), rund um die Öffnung; der Unterarm liegt bei
    doorpec auf ihr bzw. auf der Wand daneben (Namen <name>_zarge_r / _l, <name>_wand_r / _l für die Messung).
    Sichtbarkeit: Die Wandstücke reichen wie kr_wand über den Bildrand hinaus, zählen nicht zum Bildausschnitt und werden
    ausgeblendet, wenn die Kamera auf der anderen Seite der Wand steht (kr_wand_sicht, Bezug Wandmitte): Von schräg vorn ist die
    Wand also weg, nur die Zarge bleibt stehen (sie verdeckt den Unterarm dann zum Teil). Die Matte läuft unter der Öffnung durch."""
    hb = breite / 2; ym = y - tiefe / 2
    out = [kr_quader(name + '_wand_l', x + hb, 10.0, y - tiefe, y, 0, 4.0, 'wand'), kr_quader(name + '_wand_r', -10.0, x - hb, y - tiefe, y, 0, 4.0, 'wand'),
           kr_quader(name + '_sturz', x - hb, x + hb, y - tiefe, y, hoehe, 4.0, 'wand')]
    if zarge:
        out += [kr_quader(name + '_zarge_l', x + hb, x + hb + zarge, y, y + vor, 0, hoehe + zarge, 'zarge'),
                kr_quader(name + '_zarge_r', x - hb - zarge, x - hb, y, y + vor, 0, hoehe + zarge, 'zarge'),
                kr_quader(name + '_zarge_o', x - hb, x + hb, y, y + vor, hoehe, hoehe + zarge, 'zarge')]
    for g in out: g['ym'] = ym; g['ohne_matte'] = True
    return out
def kr_wand_seite(x, y0=-10.0, y1=10.0, h=4.0, dicke=.1, name='wand'):
    """Seitenwand mit der Wandfläche bei x (Person bei x ≈ 0; x > 0: Wand links der Person, x < 0: rechts). Wie kr_wand über
    den Bildrand hinaus, zählt nicht zum Bildausschnitt; die Matte endet an der Wandfläche."""
    return [kr_quader(name, x, x + dicke, y0, y1, 0, h, 'wand_x') if x > 0 else kr_quader(name, x - dicke, x, y0, y1, 0, h, 'wand_x')]
def kr_geraet(name):
    """Quader name der aktuellen Übung (erster Treffer) oder None"""
    return next((g for g in KR_GERAET.get(EX, ()) if g['name'] == name), None)
def kr_flaeche_ebene(name, ref):
    """senkrechte Seitenfläche des Quaders name, die zum Weltpunkt ref zeigt: (Punkt auf der Fläche, Normale nach außen)"""
    x0, x1, y0, y1, z0, z1 = kr_geraet(name)['b']; r = Vector(ref); c = Vector(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2))
    kand = [(Vector((x0, c.y, c.z)), Vector((-1, 0, 0))), (Vector((x1, c.y, c.z)), Vector((1, 0, 0))), (Vector((c.x, y0, c.z)), Vector((0, -1, 0))), (Vector((c.x, y1, c.z)), Vector((0, 1, 0)))]
    return max(kand, key=lambda pn: (r - pn[0]).dot(pn[1]))
def _kr_ebene(flaeche, ref):
    if isinstance(flaeche, str): return kr_flaeche_ebene(flaeche, ref)
    return Vector(flaeche[0]), Vector(flaeche[1]).normalized()
def kr_hand_mitte(side):
    """Mitte der Handfläche (zwischen Handgelenk und Mittelfinger-Grundgelenk)"""
    return wpos(side + 'Hand').lerp(wpos(side + 'HandMiddle1'), .6)
def kr_hand_ebenenabstand(side, P0, n):
    """kleinster Abstand (m) von Handfläche und Fingern (ohne Daumen) zur Ebene (P0, n); < 0: Hand steckt in der Fläche"""
    d = np.array(kr_handachsen(side)[0]); H = np.array(wpos(side + 'Hand'))
    pk = np.concatenate([_kr_punkte([side + 'Hand'], .05), _kr_punkte([f'{side}Hand{f}{i}' for f in ('Index', 'Middle', 'Ring', 'Pinky') for i in (1, 2, 3)], .5)])
    pk = pk[(pk - H) @ d > .01]     # nur vor dem Handgelenk (keine Unterarmpunkte mit kleinem Handgewicht)
    return float(((pk - np.array(P0)) @ np.array(n)).min())
def kr_hand_an_flaeche(side, ziel, flaeche, finger=(0, 0, 1), pole=None, abstand=.002):
    """Hand flach an eine senkrechte Fläche legen, Handfläche zur Fläche: Mitte der Handfläche auf ziel (Weltpunkt, wird auf die
    Fläche gelegt), Finger in Richtung finger (in der Fläche, Standard nach oben), Ellbogen zeigt nach pole (Standard außen-unten).
    flaeche: Name eines Quaders der Übung (die Seite zur Schulter zählt) oder (Punkt, Normale). Daumen entspannt, Finger gestreckt
    (relax_hands, kr_haende_flach); relax_hands() in pose() beugt die Finger danach wieder: in EXS griff_kontakt=lambda: kr_haende_flach((side,))
    setzen (bei zwei Händen kr_haende_flach). relax_hands() wirkt auf beide Hände: Griffe der anderen Hand erst danach setzen.
    Arm, Handgelenk und Hand werden so lange nachgestellt, bis die Hand abstand (m) vor der Fläche liegt.
    Gibt (Abstand Hand–Fläche, Fehlstrecke des Handgelenks) zurück; reicht der Arm nicht, steht ein PRUEF-Hinweis im Protokoll."""
    sx = 1 if side == 'Left' else -1; pole = Vector(pole) if pole is not None else Vector((sx * .6, .2, -.8))
    P0, n = _kr_ebene(flaeche, wpos(side + 'Arm')); Z = Vector(ziel); Z = Z - n * (Z - P0).dot(n)
    f = Vector(finger); f = f - n * f.dot(n); f.normalize()
    relax_hands(); kr_haende_flach((side,)); T = Z + n * .03 - f * .07; g = 9.0     # Daumen wie im fertigen Bild (pose(): relax_hands, dann griff_kontakt), sonst trägt der Daumenballen
    for _ in range(12):
        ik2(side + 'Arm', side + 'ForeArm', T, pole); aim(side + 'Hand', f); kr_handruecken(side, n)
        g = kr_hand_ebenenabstand(side, P0, n); dC = Z - kr_hand_mitte(side); dC = dC - n * dC.dot(n)
        if abs(g - abstand) < .0015 and dC.length < .004: break
        T = T + dC - n * (g - abstand)
    fehl = (wpos(side + 'Hand') - T).length
    if fehl > .01: print('PRUEF Hand', side, 'erreicht die Fläche nicht, es fehlen', round(fehl, 3), 'm')
    elif abs(g - abstand) > .003: print('PRUEF Hand', side, 'liegt nicht flach an: Abstand', round(g, 3), 'm, Mitte', round(dC.length, 3), 'm daneben')
    return g, fehl
def kr_stand_grund(fx=.1, knie=3.0, y=0.0):
    """Platzhalter für die Gerüste: aufrechter Stand, Füße parallel (Ballen bei y, fx seitlich), Arme hängen, Blick geradeaus"""
    reset(); kr_ruhe(); r = KR_RUHE['Left']
    fu = {s: kr_fuss(s, sx * fx, y, 0) for s, sx in (('Left', 1), ('Right', -1))}; A = fu['Left']['A']; d = kr_beinlaenge('Left', knie)
    H = Vector((r['h'].x, A.y, A.z + math.sqrt(max(0, d ** 2 - (A.x - r['h'].x) ** 2))))
    kr_rumpf(kr_becken_ueber(A, H, 'Left'), 0, 0)
    for s in ('Left', 'Right'): kr_bein(fu[s])
    kr_arme_haengen(); kr_kopf(0)
    return fu

exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'welle6a_teil.py')).read())   # Welle 6a: calfwall, legswing
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'welle6b_teil.py')).read())   # Welle 6b: doorpec, seatfig4
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'welle7a_teil.py')).read())   # Welle 7a: sphinx, pigeon
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'welle7b_teil.py')).read())   # Welle 7b: hipflex, lungetw, wgs
