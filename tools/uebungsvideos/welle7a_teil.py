# Welle 7a (Bauchlage, Taube): sphinx, pigeon. Eingebunden am Ende von kraft_teil.py; Präfix w7a_.
# Fachvorgaben: Relentless/claude/fachvorgaben-mobilitaet-videos.md, „Allgemein“ und „Welle 4“.

def w7a_args(name):
    """Prüfhilfe: Werte von P[name] überschreiben, z. B. w7a=rumpf0:7,blick:.5 (gilt für alle Übungen dieser Datei)"""
    for a_ in args:
        if a_.startswith('w7a='):
            for kv in a_[4:].split(','):
                k_, v_ = kv.split(':')
                if k_ in P[name]: P[name][k_] = float(v_)

# ---------------- sphinx: Sphinx (Bauchlage auf den Unterarmen, Kopf nach −Y; Kamera seitlich von links, leicht von oben) ----------------
# Start (Ergänzung des Trainingswissenschaftlers): Rumpf (Hüftgelenke–Schultergelenke) rumpf0 Grad zur Matte, Brust knapp über der
# Matte, Becken und Schambein liegen, Beine gestreckt hüftbreit, Fußrücken auf der Matte; Unterarme liegen parallel, Handflächen
# unten; Kopf in Verlängerung, Stirn frei über der Matte. Ende: Oberarme senkrecht (Ellbogen unter den Schultern), daraus ergibt sich
# der Rumpfwinkel; Becken bleibt liegen. Beim Hochkommen gleiten die Unterarme mit dem Ellbogen zum Körper zurück: Der Ellbogen
# liegt in jedem Bild genau so weit vor der Schulter, wie der Oberarm bei aufliegendem Unterarm reicht (stetig, ohne Ruck).
# Wirbelsäule: Streckung verteilt (Lendenwirbel sp0, Brustwirbel sp1/sp2 Anteile), damit der Bauch liegen bleibt.
# Kopf: Winkel kopf_linie (Ohr gegen die Rumpflinie) von kw0 (Start, Stirn stirn über der Matte) gleichmäßig nach kw1 (Ende,
# Blick blick vor die Fingerspitzen, höchstens bis zur Grenze kw_min).
P['sphinx'] = {'rumpf0': 6.0, 'sp0': 1.1, 'sp1': 1.0, 'sp2': .9, 'ux': .0, 'fa': .03, 'hd': .0, 'stirn': .03, 'blick': .50, 'hals0': .2, 'hals1': .5, 'kw': 9.5, 'tief0': 0.0, 'tief1': -15.0, 'bx': .02, 'fu': .1, 'ze': .05, 'p0': 0.0, 'p1': 0.0}
w7a_args('sphinx')
_W7A_BECKEN = ['Hips', 'LeftUpLeg', 'RightUpLeg']
_W7A_UA = ['LeftForeArm', 'RightForeArm'] + HAND('Left') + HAND('Right')
def w7a_rumpfwinkel(von='huefte'):
    """Rumpf: Linie Mitte der Hüftgelenke (von='huefte') bzw. Beckenmitte (von='becken', Kopf des Hüftknochens) → Mitte der
    Schultergelenke gegen die Matte (Grad)"""
    H_ = (wpos('LeftUpLeg') + wpos('RightUpLeg')) / 2 if von == 'huefte' else wpos('Hips')
    d = (wpos('LeftArm') + wpos('RightArm')) / 2 - H_; return math.degrees(math.atan2(d.z, math.hypot(d.x, d.y)))
def _w7a_lage(a, b, p=0.0, tief=0.0):
    """Bauchlage ohne Arme und Kopfausrichtung: Rumpf a (Streckung, Grad), Beine b Grad zum Fuß abfallend, Becken p Grad
    nach vorn gekippt (+ = Beckenoberrand zur Matte, wie bei der Streckung der Lendenwirbelsäule)"""
    q = P['sphinx']; reset(); kr_ruhe(); rig.rotation_euler = (math.radians(90 + p), 0, 0); rig.location = (0, 0, 0); bpy.context.view_layer.update()
    for n_, f_ in (('Spine', q['sp0']), ('Spine1', q['sp1']), ('Spine2', q['sp2']), ('Neck', q['sp2']), ('Head', q['sp2'])):
        aim(n_, Matrix.Rotation(math.radians(90 - a * f_), 3, 'X') @ KR_RUHE['dir'][n_])
    if tief:    # Schultern tief (tief < 0): Schlüsselbein in der Körperebene Richtung Becken
        f_ = _ach('Spine2', (0, -1, 0)); f_.x = 0; f_.normalize()      # Achse genau in der Körpermittelebene: beide Seiten gleich
        for s_, sx in (('Left', 1), ('Right', -1)): twist(s_ + 'Shoulder', sx * tief, f_)
    rb = math.radians(b); lg = Vector((0, math.cos(rb), -math.sin(rb)))
    for side, sx in (('Left', 1), ('Right', -1)):
        aim(side + 'UpLeg', lg + Vector((sx * q['bx'], 0, 0))); aim(side + 'Leg', lg + Vector((sx * q['bx'] * .5, 0, 0)))
        aim(side + 'Foot', lg + Vector((0, 0, -q['fu']))); aim(side + 'ToeBase', lg + Vector((0, 0, q['ze'])))     # Fußrücken zur Matte
def _w7a_arme(ez):
    """Oberarm vom Schultergelenk zum Ellbogen in Höhe ez (Unterarm liegt dann auf), Unterarme parallel nach vorn, Hände flach.
    Die Ellbogen bleiben seitlich, wo sie im Start lagen (q['_ex']): Die Unterarme gleiten nur gerade zum Körper zurück."""
    q = P['sphinx']
    for side, sx in (('Left', 1), ('Right', -1)):
        S = wpos(side + 'Arm'); L = (wpos(side + 'Arm', True) - S).length; dz = min(L, max(0.0, S.z - ez))
        dx = (sx * q['_ex'] - S.x) if '_ex' in q else sx * q['ux']; h = math.sqrt(max(0.0, L * L - dz * dz - dx * dx))
        aim(side + 'Arm', Vector((dx, -h, -dz))); aim(side + 'ForeArm', V(0, -1, -q['fa'])); aim(side + 'Hand', V(0, -1, q['hd'])); flat(side + 'Hand', -1)
def w7a_kopf(g, hals=.5):
    """Hals und Kopf gegen die Haltung aus _w7a_lage (Kopf folgt dem Brustkorb) in der Körpermittelebene drehen: g Grad
    insgesamt (+ = Blick senkt sich, Kinn zur Brust), Anteil hals im Hals, der Rest im Kopfgelenk"""
    ax = _ach('Spine2', (1, 0, 0)); twist('Neck', g * hals, ax); twist('Head', g * (1 - hals), ax)
def w7a_haende():
    kr_haende_flach()
    for s_ in ('Left', 'Right'): w6a_finger_zu(s_)      # Finger geschlossen (aus welle6a_teil.py)
def _w7a_stirn():
    """tiefster Kopfpunkt über der Matte und kleinster Abstand Kopf–Hände (m)"""
    from mathutils.kdtree import KDTree
    Hk = _kr_punkte(['Head'], .5); Hd = np.concatenate([_kr_punkte(HAND(s_), .3) for s_ in ('Left', 'Right')])
    kd = KDTree(len(Hd))
    for i_, p_ in enumerate(Hd): kd.insert(Vector(p_), i_)
    kd.balance(); return float(Hk[:, 2].min()), min(kd.find(Vector(p_))[2] for p_ in Hk[::3])
def w7a_blick():
    """Blickpunkt auf der Matte (Linie Ohr → Auge) vor den Fingerspitzen (m, + = davor); 9 = Blick geht nicht zur Matte"""
    eg = bm.vertex_groups.get('ears'); mk = _maske(bm, ('ohr',), lambda v: any(g.group == eg.index and g.weight > .5 for g in v.groups))
    O = Vector(_welt(bm)[mk].mean(axis=0)); A = Vector(_welt(eyes).mean(axis=0)); f = A - O
    if f.z > -1e-4: return 9.0
    G = A + f * (-A.z / f.z); fs = min(wpos(s_ + 'HandMiddle3', True).y for s_ in ('Left', 'Right'))
    return fs - G.y
def _w7a_pose(t, hk=None):  # hk: Kopfdrehung g (Standard: gleichmäßig von _g0 nach _g1)
    """Haltung zum Anteil t (0 Start, 1 Ende); hk: Nicken im Kopfgelenk (Standard: gleichmäßig von hk0 nach hk1)"""
    q = P['sphinx']; p = q['p0'] + (q['p1'] - q['p0']) * t; hb = q['_hb0'] + (q['_hb1'] - q['_hb0']) * t
    _w7a_lage(q['a0'] + (q['a1'] - q['a0']) * t, q['_b'], p, q['tief0'] + (q['tief1'] - q['tief0']) * t); _w7a_arme(hb + q['_eo'])
    w7a_kopf(q['_g0'] + (q['_g1'] - q['_g0']) * t if hk is None else hk, q['hals0'] + (q['hals1'] - q['hals0']) * t)
    relax_hands(); w7a_haende(); ground()
def w7a_kalib():
    q = P['sphinx']
    if '_g1' in q: return
    # Beine: so weit abfallend, dass Knie bzw. Fußrücken wie das Becken aufliegen; dann den Fuß strecken, bis der Fußrücken aufliegt
    _ft = lambda: lowpts(lambda co, ob: True, [shoes])
    lo, hi = -10.0, 20.0
    for _ in range(12):
        mi = (lo + hi) / 2; _w7a_lage(0, mi)
        if min(_ft(), lowg(['LeftLeg', 'RightLeg'], .5)) > lowg(_W7A_BECKEN, .5) + .002: lo = mi
        else: hi = mi
    q['_b'] = lo; lo, hi = -.3, 1.0
    for _ in range(10):
        q['fu'] = mi = (lo + hi) / 2; _w7a_lage(0, q['_b'])
        if _ft() > lowg(_W7A_BECKEN, .5) + .002: lo = mi
        else: hi = mi
    q['fu'] = hi
    def hb(p_): _w7a_lage(0, q['_b'], p_); return lowg(_W7A_BECKEN, .5)
    q['_hb0'], q['_hb1'] = hb(q['p0']), hb(q['p1'])
    # Unterarm: Ellbogengelenk so hoch über der Beckenauflage, dass Unterarm und Hand ebenso tief liegen
    q['_eo'] = .05
    for _ in range(3):
        _w7a_lage(10, q['_b'], q['p0'], q['tief0']); _w7a_arme(q['_hb0'] + q['_eo']); relax_hands(); kr_haende_flach()
        q['_eo'] += q['_hb0'] - lowg(_W7A_UA, .3)
    # Rumpf: Start auf rumpf0 Grad, Ende mit senkrechtem Oberarm
    lo, hi = -10.0, 30.0
    for _ in range(14):
        mi = (lo + hi) / 2; _w7a_lage(mi, q['_b'], q['p0'], q['tief0'])
        if w7a_rumpfwinkel() < q['rumpf0']: lo = mi
        else: hi = mi
    q['a0'] = (lo + hi) / 2; _w7a_lage(q['a0'], q['_b'], q['p0'], q['tief0']); q['_ex'] = wpos('LeftArm').x + q['ux']; lo, hi = q['a0'], 80.0
    for _ in range(14):
        mi = (lo + hi) / 2; _w7a_lage(mi, q['_b'], q['p1'], q['tief1']); S = (wpos('LeftArm') + wpos('RightArm')) / 2; L = (wpos('LeftArm', True) - wpos('LeftArm')).length
        if min(wpos(s_ + 'Arm').z - math.sqrt(max(0.0, (wpos(s_ + 'Arm', True) - wpos(s_ + 'Arm')).length ** 2 - (abs(wpos(s_ + 'Arm').x) - q['_ex']) ** 2)) for s_ in ('Left', 'Right')) - q['_hb1'] - q['_eo'] < 0: lo = mi
        else: hi = mi
    q['a1'] = lo; _w7a_lage(lo, q['_b'], q['p1'], q['tief1']); S_ = (wpos('LeftArm') + wpos('RightArm')) / 2; H_ = (wpos('LeftUpLeg') + wpos('RightUpLeg')) / 2
    print('W7A Ende Rumpf', round(w7a_rumpfwinkel(), 1), 'Beckenmitte', round(w7a_rumpfwinkel('becken'), 1), 'Hips über Hüftgelenk', round(wpos('Hips').z - H_.z, 3), 'vor', round(H_.y - wpos('Hips').y, 3), 'Schulter z', round(S_.z - q['_hb1'], 3), 'Hüftgelenk z', round(H_.z - q['_hb1'], 3), 'Sehne', round((S_ - H_).length, 3))
    q['_g0'] = q['_g1'] = 0.0
    # Kopf Start: Stirn q['stirn'] über der Matte; Grenze: Ohr höchstens kw Grad unter der Rumpflinie
    lo, hi = -40.0, 60.0
    for _ in range(10):
        mi = (lo + hi) / 2; _w7a_pose(0, mi)
        if _w7a_stirn()[0] > q['stirn'] and kopf_linie() < q['kw']: lo = mi
        else: hi = mi
    q['_g0'] = lo
    # Kopf Ende: Blick q['blick'] vor die Fingerspitzen; Grenze: Ohr höchstens kw Grad über der Rumpflinie
    lo, hi = -60.0, 40.0
    for _ in range(10):
        mi = (lo + hi) / 2; _w7a_pose(1, mi)
        if w7a_blick() < q['blick'] and kopf_linie() > -q['kw']: hi = mi
        else: lo = mi
    q['_g1'] = (lo + hi) / 2
    print('W7A sphinx Beine', round(q['_b'], 1), 'Fuß', round(q['fu'], 2), 'Ellbogen über Auflage', round(q['_eo'], 3), 'Rumpf a0', round(q['a0'], 1), 'a1', round(q['a1'], 1), 'Kopf', round(q['_g0'], 1), round(q['_g1'], 1))
def sphinx(ph):
    w7a_kalib(); _w7a_pose(max(0, min(1, ph)))
def w7a_mw_sphinx():
    z = []; o_ = []; e_ = []
    for s_ in ('Left', 'Right'):
        S, E = wpos(s_ + 'Arm'), wpos(s_ + 'ForeArm'); d = E - S
        o_.append(math.degrees(math.atan2(-d.z, -d.y))); e_.append((S.y - E.y) * 100)
    fl = (wpos('LeftHand') - wpos('LeftForeArm')); fr = (wpos('RightHand') - wpos('RightForeArm'))
    pa = math.degrees(math.atan2(fl.x, -fl.y) - math.atan2(fr.x, -fr.y))
    st, sh = _w7a_stirn(); eg = bm.vertex_groups.get('ears'); mk = _maske(bm, ('ohr',), lambda v: any(g.group == eg.index and g.weight > .5 for g in v.groups))
    O = Vector(_welt(bm)[mk].mean(axis=0)); so = (O - (wpos('LeftArm') + wpos('RightArm')) / 2).length; bl = w7a_blick()
    z.append(f'Rumpf {w7a_rumpfwinkel():.1f}° (Hüftgelenke–Schultergelenke), {w7a_rumpfwinkel("becken"):.1f}° (Beckenmitte–Schultergelenke) zur Matte (Soll Start 5–8°, Ende 25–30°)')
    z.append(f'Oberarm seitlich links {math.degrees(math.atan2(abs((wpos("LeftForeArm") - wpos("LeftArm")).x), abs((wpos("LeftForeArm") - wpos("LeftArm")).z))):.0f}° gegen die Senkrechte (Ende)')
    z.append(f'Oberarm zur Matte links {o_[0]:.1f}°, rechts {o_[1]:.1f}° (Seitenansicht, über 90° = Ellbogen hinter der Schulter; Soll Start 20–30°, Ende 90° ±5°); Ellbogen {e_[0]:.1f}/{e_[1]:.1f} cm vor dem Schultergelenk (Soll Start 15–20 cm, Ende etwa 0)')
    z.append(f'Unterarme gegeneinander {pa:+.1f}° (parallel = 0), Abstand der Ellbogen {abs(wpos("LeftForeArm").x - wpos("RightForeArm").x) * 100:.0f} cm, der Handgelenke {abs(wpos("LeftHand").x - wpos("RightHand").x) * 100:.0f} cm')
    z.append(f'Auflage: Becken {lowg(["Hips"], .5) * 100:.1f} cm, Oberschenkel {lowg(["LeftUpLeg", "RightUpLeg"], .5) * 100:.1f} cm, Knie/Unterschenkel {lowg(["LeftLeg", "RightLeg"], .5) * 100:.1f} cm, Fußrücken (Schuh) {lowpts(lambda co, ob: True, [shoes]) * 100:.1f} cm, Unterarme {lowg(["LeftForeArm", "RightForeArm"], .5) * 100:.1f} cm, Hände {lowg(HAND("Left") + HAND("Right"), .3) * 100:.1f} cm über der Matte; Becken (Hüftknochen) bei y {wpos("Hips").y * 100:.1f} cm')
    z.append(f'Brust (Spine2) {lowg(["Spine2"], .5) * 100:.1f} cm, Bauch (Spine1) {lowg(["Spine1"], .5) * 100:.1f} cm über der Matte (Soll Start Brust 3–5 cm)')
    z.append(f'Kopf: tiefster Punkt (Stirn/Gesicht) {st * 100:.1f} cm über der Matte, {sh * 100:.1f} cm von den Händen (Soll Start 2–4 cm frei); Kopflinie {kopf_linie():+.1f}° (Ohr gegen Rumpflinie, + gesenkt); Blick {"nicht zur Matte" if bl >= 9 else f"{bl * 100:.0f} cm vor den Fingerspitzen"} (Soll Ende 40–60 cm)')
    z.append(f'Schultern: Ohr {so * 100:.1f} cm vom Schultergelenk (größer = Schultern tiefer)')
    return z
EXS['sphinx'] = dict(griff_kontakt=w7a_haende, pose=sphinx, kopf_linie=True, keys=((1, 0), (10, 0), (82, 1), (154, 1), (202, 0), (210, 0)), perframe=True, wurzel=True,
                     cam=V(1, -.1, .24), zone=None, blatt=(1, 46, 82), bilder={'start': 0, 'mitte': .5, 'ende': 1}, messwerte=w7a_mw_sphinx)

# ---------------- pigeon: Taube (rechtes Bein vorn; Kamera schräg vorn-seitlich von rechts, von oben) ----------------
# Fachvorgabe: Welle 4 → pigeon mit „Neufassung“ (Ende mit Händen statt Unterarmen auf der Matte, Rumpf 45–50°).
# Person schaut nach −Y, rechts = −X. Becken (Kopf des Hüftknochens) bei (0, 0, hz), um kipp Grad nach vorn und quer Grad zur
# rechten Seite gekippt (das hintere Bein liegt lang auf der Matte, die Lendenwirbelsäule richtet den Rumpf auf); Rumpf
# (Wirbelsäule) gleichmäßig von r0 (Start) nach r1 Grad (Ende) nach vorn, gemessen Hüftgelenke–Schultergelenke gegen die Senkrechte.
# Vorderes Bein (rechts): Oberschenkel psi Grad aus der Blickrichtung nach rechts außen, Knie auf der Matte, Schienbein gam Grad zur
# Vorderkante der Matte nach links hinten (zur linken Hüfte), Außenseite von Knie und Knöchel liegt auf, Fuß angezogen.
# Hinteres Bein (links): gestreckt gerade nach hinten, Oberschenkel und Fußrücken liegen auf, der Fußrücken flach.
# Arme: Start gestreckt, Hände neben dem vorderen Bein; zum Ende gleiten die Hände nach vorn (Arme fast gestreckt, hf1).
# Eingemessen wird einmal (w7a_pg_kalib): Was aufliegen soll, liegt vor dem Absetzen (ground) genau auf z = 0.
P['pigeon'] = {'kipp': 56.5, 'quer': -4.0, 'r0': 14.0, 'r1': 48.0, 'psi': 16.0, 'gam': 21.0, 'beug0': 20.0, 'beug1': 18.0, 'hz': .10, 'zk': .055, 'za': .045, 'bx': .0, 'fu': .35, 'ze': .05,
               'hx': .07, 'hxl': .22, 'lw0': .3, 'lw1': .1, 'lw2': .0, 'blick0': .50, 'blick1': .40, 'hf': 1.0, 'hf1': .97, 'kw': 9.5, 'kw0': 9.5}
w7a_args('pigeon')
def w7a_pg_vorn():
    """rechtes Bein: Knie und Knöchel auf der Matte (Gelenkmitten in Höhe zk bzw. za), Schienbein schräg zur linken Hüfte"""
    q = P['pigeon']; r = KR_RUHE['Right']; H = wpos('RightUpLeg'); ps, ga = math.radians(q['psi']), math.radians(q['gam'])
    h1 = math.sqrt(max(0.0, r['l1'] ** 2 - (H.z - q['zk']) ** 2)); K = H + Vector((-math.sin(ps) * h1, -math.cos(ps) * h1, q['zk'] - H.z))
    h2 = math.sqrt(max(0.0, r['l2'] ** 2 - (q['zk'] - q['za']) ** 2)); A = K + Vector((math.cos(ga) * h2, math.sin(ga) * h2, q['za'] - q['zk']))
    pole = (K - H).normalized() - (A - K).normalized()      # Kniescheibe zeigt nach außen der Beugung (vorn-rechts)
    ik2('RightUpLeg', 'RightLeg', A, pole)
    t_ = (wpos('RightLeg') - wpos('RightUpLeg')).normalized(); roll_to('RightUpLeg', pole - t_ * pole.dot(t_))
    aim('RightLeg', A - wpos('RightLeg')); s_ = (A - wpos('RightLeg')).normalized(); roll_to('RightLeg', pole - s_ * pole.dot(s_))
    fd = pole - s_ * pole.dot(s_); fd.normalize(); fd = (fd + Vector((0, 0, -.25))).normalized()     # Fuß angezogen: Fußspitze in Richtung der Kniescheibe
    aim('RightFoot', fd); aim('RightToeBase', fd)
    return K, A
def w7a_pg_hinten(b):
    """linkes Bein gestreckt gerade nach hinten, b Grad zum Fuß abfallend, Fuß gestreckt (fu), Fußrücken zur Matte"""
    q = P['pigeon']; rb = math.radians(b); lg = Vector((q['bx'], math.cos(rb), -math.sin(rb)))
    aim('LeftUpLeg', lg); aim('LeftLeg', lg); aim('LeftFoot', lg + Vector((0, 0, -q['fu']))); aim('LeftToeBase', lg + Vector((0, 0, q['ze'])))
def _w7a_pg_lage(r, b, beug=0.0):
    """Becken, Rumpf und Beine (ohne Arme und Kopfausrichtung): Rumpf r (Drehung der Wirbelsäule nach vorn), hinteres Bein b,
    beug: Rundung der Wirbelsäule (Grad, auf die Wirbel verteilt; gegen das Hohlkreuz im Ende)"""
    q = P['pigeon']; reset(); kr_ruhe(); rig.rotation_euler = (0, 0, 0); rig.location = (0, 0, 0); bpy.context.view_layer.update()
    rig.location = Vector((0, 0, q['hz'])) - wpos('Hips'); bpy.context.view_layer.update()
    twist('Hips', q['kipp'], (1, 0, 0)); twist('Hips', q['quer'], (0, 1, 0))      # nach vorn, dann rechte Seite tiefer
    # Wirbelsäule: Streckung gegen das nach vorn gekippte Becken auf Lende (Spine) und untere Brustwirbel (Spine1) verteilt,
    # sonst knickt alles am Hosenbund und der Bauch wölbt sich vor; beug rundet zusätzlich gleichmäßig
    K_ = q['kipp']; kr_ruhe(); k_ = 0.0
    for n_, w_ in (('Spine', q['lw0']), ('Spine1', q['lw1']), ('Spine2', q['lw2'])):
        k_ += beug / 3; aim(n_, Matrix.Rotation(math.radians(r + w_ * (K_ - r) + k_), 3, 'X') @ KR_RUHE['dir'][n_])
    w7a_pg_hinten(b); return w7a_pg_vorn()
def w7a_pg_gesaess():
    """tiefster Punkt (z) von Becken und rechtem Oberschenkel bis 15 cm um das rechte Hüftgelenk (rechtes Gesäß)"""
    P_ = np.concatenate([_kr_punkte(['Hips'], .5), _kr_punkte(['RightUpLeg'], .5)]); H_ = np.array(wpos('RightUpLeg'))
    m = (np.linalg.norm(P_ - H_, axis=1) < .15) & (P_[:, 0] < H_[0] + .03); return float(P_[m, 2].min()) if m.any() else 9.0
def w7a_pg_rumpf():
    """Rumpf: Linie Mitte der Hüftgelenke → Mitte der Schultergelenke gegen die Senkrechte (Grad, nach vorn +)"""
    d = (wpos('LeftArm') + wpos('RightArm')) / 2 - (wpos('LeftUpLeg') + wpos('RightUpLeg')) / 2; return math.degrees(math.atan2(-d.y, d.z))
def w7a_pg_fuss_l():
    """linker Schuh: tiefster Punkt am Sprunggelenk (bis 7 cm um das Fußgelenk) und an den Zehen (bis 7 cm um die Zehenspitze)"""
    P_ = _welt(shoes); P_ = P_[P_[:, 0] > 0]; A_ = np.array(wpos('LeftFoot')); T_ = np.array(wpos('LeftToeBase', True))
    a_ = np.linalg.norm(P_ - A_, axis=1) < .07; t_ = np.linalg.norm(P_ - T_, axis=1) < .07
    return float(P_[a_, 2].min()) if a_.any() else 9.0, float(P_[t_, 2].min()) if t_.any() else 9.0
def w7a_pg_bein_l():
    return lowg(['LeftUpLeg', 'LeftLeg'], .5)
def _w7a_pg_arme(t):
    """Start: Arme gestreckt, Hände neben dem vorderen Bein; Ende: Hände weiter vorn, Ellbogen locker gebeugt (nach hinten-außen)"""
    q = P['pigeon']; u = sm(t)
    for side, sx in (('Left', 1), ('Right', -1)):
        W = q['_w0'][side].lerp(q['_w1'][side], u)
        ik2(side + 'Arm', side + 'ForeArm', W, Vector((sx * .6, 1, .2)))
        aim(side + 'Hand', V(sx * .03, -1, -.03)); flat(side + 'Hand', -1)
def _w7a_pg_ziele(f):
    """Handgelenk auf der Matte (Höhe wz), seitlich hx (rechts) bzw. hxl (links) neben der Schulter, Abstand zur Schulter f × Armlänge"""
    q = P['pigeon']; out = {}
    for side, sx in (('Left', 1), ('Right', -1)):
        S = wpos(side + 'Arm'); L1 = (wpos(side + 'Arm', True) - S).length; L2 = (wpos(side + 'ForeArm', True) - wpos(side + 'ForeArm')).length
        R = f * (L1 + L2); dx = sx * q['hxl' if side == 'Left' else 'hx']; dz = S.z - q['wz']; h = math.sqrt(max(0.0, R * R - dx * dx - dz * dz)); out[side] = Vector((S.x + dx, S.y - h, q['wz']))      # links weiter außen: neben dem rechten Fuß, nicht darauf
    return out
def w7a_pg_kopfdreh():
    """Drehung des Kopfes gegen den Brustkorb um dessen Längsachse (Grad, + = nach links), wie 'Kopf gedreht' in gelenke()"""
    cu, cf, hf = _ach('Spine2', (0, 0, 1)), _ach('Spine2', (0, -1, 0)), _ach('Head', (0, -1, 0))
    a_ = hf - cu * hf.dot(cu); b_ = cf - cu * cf.dot(cu); return math.degrees(math.atan2(cu.dot(b_.cross(a_)), a_.dot(b_)))
def w7a_pg_kopf(g):
    """Kopf: zuerst die Drehung gegen den Brustkorb aufheben, dann Hals und Kopf (je zur Hälfte) um g Grad nicken (+ = Blick tiefer)"""
    for _ in range(3):
        d = w7a_pg_kopfdreh()
        if abs(d) < .5: break
        ax = _ach('Spine2', (0, 0, 1)); twist('Neck', -d * .5, ax); twist('Head', -d * .5, ax)
    ax = _ach('Spine2', (1, 0, 0)); twist('Neck', g * .5, ax); twist('Head', g * .5, ax)
def _w7a_pg_pose(t, g=None):
    q = P['pigeon']; _w7a_pg_lage(q['_r0'] + (q['_r1'] - q['_r0']) * t, q['_b'], q['beug0'] + (q['beug1'] - q['beug0']) * t)
    _w7a_pg_arme(t); w7a_pg_kopf(q['_g0'] + (q['_g1'] - q['_g0']) * t if g is None else g); relax_hands(); w7a_haende(); ground()
def w7a_pg_kalib():
    q = P['pigeon']
    if '_r1' in q: return
    q['_r0'] = q['r0']; q['_b'] = 5.0; ft_r = lambda: lowpts(lambda co, ob: co.x < 0, [shoes])
    for _ in range(3):
        # hinteres Bein: Knie und Schienbein so tief wie der Oberschenkel (Bein liegt der Länge nach auf)
        lo, hi = -10.0, 25.0
        for _ in range(11):
            mi = (lo + hi) / 2; _w7a_pg_lage(q['_r0'], mi)
            if lowg(['LeftLeg'], .5) > lowg(['LeftUpLeg'], .5) + .002: lo = mi
            else: hi = mi
        q['_b'] = (lo + hi) / 2
        # Fuß gestreckt, bis der Fußrücken so tief liegt wie das Knie (flach: Zehen und Sprunggelenk möglichst gleich tief;
        # der Schuh liegt am Sprunggelenk wegen der Schienbeinkante etwas höher)
        lo, hi = -.8, 1.5
        for _ in range(10):
            q['fu'] = mi = (lo + hi) / 2; _w7a_pg_lage(q['_r0'], q['_b'])
            if min(w7a_pg_fuss_l()) > lowg(['LeftLeg'], .5) + .001: lo = mi
            else: hi = mi
        q['fu'] = hi
        # Becken so tief, dass das linke Bein auf z = 0 liegt (nicht einsinkt); rechts Knie und Knöchel auf z = 0
        _w7a_pg_lage(q['_r0'], q['_b']); q['hz'] -= min(w7a_pg_bein_l(), min(w7a_pg_fuss_l()))
        for _ in range(3):
            _w7a_pg_lage(q['_r0'], q['_b']); q['zk'] -= lowg(['RightLeg'], .5); q['za'] -= ft_r()
    # Rumpf Start: r0 Grad gegen die Senkrechte (gemessen), Ende: r1 Grad
    for k_, z_, bg_ in (('_r0', q['r0'], q['beug0']), ('_r1', q['r1'], q['beug1'])):
        lo, hi = -40.0, 100.0
        for _ in range(13):
            mi = (lo + hi) / 2; _w7a_pg_lage(mi, q['_b'], bg_)
            if w7a_pg_rumpf() < z_: lo = mi
            else: hi = mi
        q[k_] = (lo + hi) / 2
    # Hände: Unterseite auf z = 0
    q['wz'] = .03
    for _ in range(3):
        _w7a_pg_lage(q['_r0'], q['_b'], q['beug0']); q['_w0'] = _w7a_pg_ziele(q['hf']); q['_w1'] = q['_w0']; _w7a_pg_arme(0); relax_hands(); w7a_haende()
        q['wz'] -= lowg(HAND('Left') + HAND('Right'), .3)
    _w7a_pg_lage(q['_r0'], q['_b'], q['beug0']); q['_w0'] = _w7a_pg_ziele(q['hf']); _w7a_pg_lage(q['_r1'], q['_b'], q['beug1']); q['_w1'] = _w7a_pg_ziele(q['hf1'])
    # Kopf: Blick blick0 bzw. blick1 vor die Fingerspitzen (Grenzen: Ohr höchstens kw unter der Rumpflinie, Kopf höchstens 58° gegen den Brustkorb geneigt), dazwischen gleichmäßig
    q['_g0'] = q['_g1'] = 0.0
    for k_, t_, bz_, kw_ in (('_g0', 0.0, q['blick0'], q['kw0']), ('_g1', 1.0, q['blick1'], q['kw'])):
        lo, hi = -60.0, 110.0
        for _ in range(11):
            mi = (lo + hi) / 2; _w7a_pg_pose(t_, mi)
            if w7a_blick() > bz_ and kopf_linie() < kw_ and gelenke()['Kopf geneigt'] < 58: lo = mi      # Start: höchstens kw0 (Kopf sonst sichtbar gesenkt)      # Blick zu weit vorn: Kopf tiefer (Ohr höchstens kw unter der Rumpflinie)
            else: hi = mi
        q[k_] = (lo + hi) / 2
    _w7a_pg_lage(q['_r0'], q['_b'])
    print('W7A pigeon Kopf', round(q['_g0'], 1), round(q['_g1'], 1), 'Becken', round(q['hz'], 3), 'Gesäß', round(w7a_pg_gesaess(), 3), 'Knie', round(q['zk'], 3), 'Knöchel', round(q['za'], 3), 'Bein hinten', round(q['_b'], 1), 'Fuß', round(q['fu'], 2), 'Rumpf', round(q['_r0'], 1), round(q['_r1'], 1), 'Hand', round(q['wz'], 3))
def pigeon(ph):
    w7a_pg_kalib(); _w7a_pg_pose(max(0, min(1, ph)))
def w7a_pg_brust_bein():
    """kleinster Abstand Rumpf (Spine1, Spine2) – rechtes Bein (Ober- und Unterschenkel), Netz des Körpers (m)"""
    from mathutils.kdtree import KDTree
    Bn = np.concatenate([_kr_punkte(['RightUpLeg'], .5), _kr_punkte(['RightLeg'], .5)]); Rp = np.concatenate([_kr_punkte(['Spine1'], .5), _kr_punkte(['Spine2'], .5)])
    kd = KDTree(len(Bn))
    for i_, p_ in enumerate(Bn): kd.insert(Vector(p_), i_)
    kd.balance(); return min(kd.find(Vector(p_))[2] for p_ in Rp[::2])
def w7a_pg_ruecken():
    """Brustkorb gegen Becken in der Körpermittelebene (Grad, + = gebeugt/rund, − = gestreckt/Hohlkreuz), gegen die Ruhehaltung"""
    def w_(pu, cu): x_ = _ach('Hips', (1, 0, 0)); return math.degrees(math.atan2(pu.cross(cu).dot(x_), pu.dot(cu)))
    return w_(_ach('Hips', (0, 0, 1)), _ach('Spine2', (0, 0, 1)))
def w7a_mw_pigeon():
    g_ = gelenke(); K, A = wpos('RightLeg'), wpos('RightFoot'); s_ = A - K; hl, hr = wpos('LeftUpLeg'), wpos('RightUpLeg')
    hb = g_.get('Hüfte Beugung rechts', -g_.get('Hüfte Streckung rechts', 0)); hs = -g_.get('Hüfte Streckung links', -g_.get('Hüfte Beugung links', 0))
    fh, fv = w7a_pg_fuss_l()
    return [f'Vorderes Bein: Knie {g_["Knie Beugung rechts"]:.0f}° (Soll 110–120), Schienbein {math.degrees(math.atan2(abs(s_.y), abs(s_.x))):.0f}° zur Vorderkante (Soll 20–30), Knöchel {(A.x - hl.x) * 100:+.0f} cm seitlich der linken Hüfte (+ = außen, Soll bis etwa 15) und {(hl.y - A.y) * 100:.0f} cm davor (Soll ≤25), Hüfte {hb:.0f}° gebeugt (Soll ≤140; Gelenkhinweis ab 135° fachlich erlaubt bis 140°)',
            f'Hinteres Bein: Hüfte {hs:+.0f}° (Soll −20 bis −30), Knie {g_["Knie Beugung links"]:.0f}° (Soll 0), seitlich {math.degrees(math.atan2((wpos("LeftFoot") - hl).x, (wpos("LeftFoot") - hl).y)):+.0f}° (gerade nach hinten = 0), Fußrücken hinten {fh * 100:.1f} cm / vorn {fv * 100:.1f} cm über der Matte (flach), Sprunggelenk {_ruhe("LeftLeg", "LeftFoot", "LeftToeBase") - _w(wpos("LeftLeg") - wpos("LeftFoot"), wpos("LeftToeBase") - wpos("LeftFoot")):+.0f}° (− = gestreckt)',
            f'Becken: quer {math.degrees(math.atan2(hl.z - hr.z, hl.x - hr.x)):+.1f}° (+ = rechts tiefer, Soll ≤5), gedreht {math.degrees(math.atan2(hl.y - hr.y, hl.x - hr.x)):+.1f}° (Soll ≤10), rechtes Gesäß {w7a_pg_gesaess() * 100:.1f} cm über der Matte (Soll ≤3)',
            f'Rumpf {w7a_pg_rumpf():.0f}° nach vorn (Hüftgelenke–Schultergelenke, Soll Start 0–15, Ende 45–50), Brustkorb gegen Becken {w7a_pg_ruecken():+.0f}° (+ rund, − Hohlkreuz), Kopflinie {kopf_linie():+.1f}°, Kopf gegen Brustkorb gedreht {w7a_pg_kopfdreh():+.1f}° (Soll ≤10), Blick {w7a_blick() * 100:.0f} cm vor den Fingerspitzen (Soll 30–50), Brustkorb gegen Becken gedreht {gelenke()["Rumpf gedreht"]:.1f}°, Brust–rechtes Bein {w7a_pg_brust_bein() * 100:.1f} cm (Soll Ende ≥5)',
            f'Arme: Ellbogen links {g_["Ellbogen Beugung links"]:.0f}°, rechts {g_["Ellbogen Beugung rechts"]:.0f}° (Soll Start gestreckt, Ende ≤30), Hände {(kr_hand_mitte("Left").y - hl.y) * 100:+.0f}/{(kr_hand_mitte("Right").y - hr.y) * 100:+.0f} cm vor (−) der Hüfte',
            f'Auflage: Knie rechts {lowg(["RightLeg"], .5) * 100:.1f} cm, Fuß rechts {lowpts(lambda co, ob: co.x < 0, [shoes]) * 100:.1f} cm, Bein links {w7a_pg_bein_l() * 100:.1f} cm, Fuß links {lowpts(lambda co, ob: co.x > 0, [shoes]) * 100:.1f} cm, Hände {lowg(HAND("Left"), .3) * 100:.1f}/{lowg(HAND("Right"), .3) * 100:.1f} cm über der Matte']
EXS['pigeon'] = dict(griff_kontakt=w7a_haende, pose=pigeon, kopf_linie=True, grenzen={'Hüfte Beugung': 140}, keys=((1, 0), (10, 0), (82, 1), (154, 1), (226, 0), (234, 0)), perframe=True, wurzel=True,
                     cam=V(-.707, -.707, .40), zone=None, blatt=(1, 46, 82), bilder={'start': 0, 'mitte': .5, 'ende': 1}, messwerte=w7a_mw_pigeon)
