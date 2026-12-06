# Welle 6a (Stand an der Wand): calfwall (Wade an der Wand), legswing (Beinpendel). Gerüst aus Schritt 1 (Grundlage):
# Haltungen nur grob bzw. als Platzhalter, noch nicht fachlich ausgearbeitet. Wird am Ende von kraft_teil.py eingebunden; wer an
# Welle 6a arbeitet, ändert nur diese Datei. Alle Namen mit Präfix w6a_ (gemeinsamer Namensraum mit allen Teilen).
# Fachvorgaben: Relentless/claude/fachvorgaben-mobilitaet-videos.md, „Allgemein“ und „Welle 6“.
# Hilfen aus kraft_teil.py: kr_wand / kr_wand_seite, kr_hand_an_flaeche, kr_stand_grund, kr_fuss / kr_bein / kr_rumpf / kr_kopf;
# Messung „Abstand zur senkrechten Fläche“ über cfg['flaechen'] (mess_teil.py).

# ---------------- calfwall: Wade an der Wand (rechter Fuß vorn, Kamera seitlich von rechts) ----------------
# Grobe Probe-Haltung: rechter Fuß flach, Fußspitze spitze vor der Wand; Schienbein von schien0 auf schien1 nach vorn, Knie von
# knie0 auf knie1; linker Fuß hinten (Ballen hinten hinter dem rechten Ballen, Ferse ferse_l gehoben); Hände an der Wand.
P['calfwall'] = {'fx': .1, 'spitze': .10, 'schien0': 5.0, 'schien1': 40.0, 'knie0': 15.0, 'knie1': 61.0, 'hinten': .31, 'ferse_l0': 0.0, 'ferse_l': 15.0, 'hand_z': 1.25, 'hand_x': .18, 'finger': -.35, 'pol_x': .06, 'rumpf1': -4.0}
def w6a_args(name):
    """Prüfhilfe: Werte von P[name] überschreiben, z. B. w6a=hand_z:1.3,hand_x:.18 (gilt für beide Übungen dieser Datei)"""
    for a_ in args:
        if a_.startswith('w6a='):
            for kv in a_[4:].split(','):
                k_, v_ = kv.split(':')
                if k_ in P[name]: P[name][k_] = float(v_)
w6a_args('calfwall')
KR_GERAET['calfwall'] = kr_wand(-.2, dicke=.3)     # Lage wird in w6a_wand() aus der Fußspitze gesetzt
def w6a_spitze():
    """Fußspitze (vorderster Schuhpunkt) des rechten Fußes vor dem Ballen in der Ruhehaltung (m, < 0 = vor dem Ballen)"""
    q = P['calfwall']
    if '_spitze' not in q:
        l0, r0 = rig.location.copy(), rig.rotation_euler.copy(); rig.location = (0, 0, 0); rig.rotation_euler = (0, 0, 0); reset(); kr_ruhe()
        P_ = _welt(shoes); R_ = P_[P_[:, 0] < 0]; q['_spitze'] = float(R_[:, 1].min()) - KR_RUHE['Right']['b'].y
        rig.location = l0; rig.rotation_euler = r0; bpy.context.view_layer.update(); print('W6A Fußspitze vor dem Ballen', round(-q['_spitze'], 3))
    return q['_spitze']
def w6a_wand():
    q = P['calfwall']; wy = w6a_spitze() - q['spitze']; g = KR_GERAET['calfwall'][0]; g['b'] = (-10.0, 10.0, wy - .3, wy, 0, 4.0); return wy
def w6a_finger_zu(side, rest=.05):
    """Finger in der Handebene zum Mittelfinger schließen (Spreizung auf den Anteil rest), Hand bleibt flach"""
    H_ = wpos(side + 'Hand'); n = (wpos(side + 'HandIndex1') - H_).cross(wpos(side + 'HandPinky1') - H_).normalized()
    dm = wpos(side + 'HandMiddle3', True) - wpos(side + 'HandMiddle1')
    for f in ('Index', 'Ring', 'Pinky'):
        df = wpos(f'{side}Hand{f}3', True) - wpos(f'{side}Hand{f}1'); ang = math.degrees(math.atan2(n.dot(df.cross(dm)), df.dot(dm)))
        twist(f'{side}Hand{f}1', ang * (1 - rest), n)
def w6a_haende():
    kr_haende_flach()
    for s_ in ('Left', 'Right'): w6a_finger_zu(s_)
def w6a_kalib():
    """Schienbein am Ende (q['_s1']) so einstellen, dass das Knie die Wand gerade berührt (Abstand +0,2 cm), Oberschenkel wie vorgegeben"""
    q = P['calfwall']; q['_s1'] = q['schien1']; l2 = KR_RUHE['Right']['l2'] if KR_RUHE else .43
    for _ in range(10):
        calfwall(1, kalib=False); d = w6a_knie_wand()
        if abs(d - .002) < .0008: break
        q['_s1'] += math.degrees((d - .002) / (KR_RUHE['Right']['l2'] * math.cos(math.radians(q['_s1']))))
    print('W6A calfwall Schienbein am Ende', round(q['_s1'], 2), 'Knie zur Wand', round(d * 100, 2), 'cm')
def w6a_knie_wand():
    """kleinster Abstand (m) von Körper und Hose im Kniebereich (30–80 cm hoch) zur Wand; < 0: steckt darin"""
    g = KR_GERAET['calfwall'][0]; m = 9.0
    for ob in (bm, shirt):
        if ob: P_ = _welt(ob); P_ = P_[(P_[:, 2] > .3) & (P_[:, 2] < .8)]; m = min(m, float(kr_quader_abstand(P_, g['b']).min()))
    return m
def calfwall(ph, kalib=True):
    q = P['calfwall']; t = max(0, min(1, ph))
    if kalib and '_s1' not in q: w6a_kalib()
    s1 = q.get('_s1', q['schien1']); th0 = q['knie0'] - q['schien0']; th1 = q['knie1'] - q['schien1']
    wy = w6a_wand(); reset(); kr_ruhe(); r = KR_RUHE['Right']
    fr_ = kr_fuss('Right', -q['fx'], 0, 0); fl_ = kr_fuss('Left', q['fx'], q['hinten'], 0, 0, q['ferse_l0'] + (q['ferse_l'] - q['ferse_l0']) * t)
    A = fr_['A']; s = math.radians(q['schien0'] + (s1 - q['schien0']) * t); th = math.radians(th0 + (th1 - th0) * t)
    K = A + Vector((0, -math.sin(s), math.cos(s))) * r['l2']       # Oberschenkel th hinter der Senkrechten
    H = K + Vector((0, math.sin(th), math.cos(th))) * r['l1']; H.x = r['h'].x
    kr_rumpf(kr_becken_ueber(A, H, 'Right'), q['rumpf1'] * t, 0); kr_huefte_setzen(H, 'Right')
    kr_bein(fr_, pole=(q['pol_x'], -1, .05)); kr_bein(fl_)
    fe_ = q['ferse_l0'] + (q['ferse_l'] - q['ferse_l0']) * t
    for _ in range(4):      # hinterer Fuß: Zehen auf der Matte (mit gehobener Ferse taucht die Schuhspitze sonst ein)
        g_ = kr_sohle_glatt(1)
        if abs(g_ - .001) < .0015: break
        fl_ = kr_fuss('Left', q['fx'], q['hinten'], fl_['F'].z + .001 - g_, 0, fe_); kr_bein(fl_)
    for side, sx in (('Left', 1), ('Right', -1)): kr_hand_an_flaeche(side, (sx * q['hand_x'], wy, q['hand_z']), 'wand', finger=(sx * q['finger'], 0, 1))
    kr_kopf(0)
def w6a_schuh_im_bein(side='Right'):
    """Schuhpunkte (Seite, bis 14 cm um das Fußgelenk) im Körper bzw. in der Hose: {'Körper': (Punkte innen, größte Tiefe m),
    'Hose': …}; innen/außen über die Flächennormale des nächsten Netzpunkts. Der Schaftrand steckt schon im Stand in der Hose
    (Grundwert, im Stand gemessen 200–215 Punkte): aussagekräftig ist der Körper bzw. der Vergleich Start–Ende."""
    from mathutils.bvhtree import BVHTree
    deps = bpy.context.evaluated_depsgraph_get(); sx = 1 if side == 'Left' else -1
    P_ = _welt(shoes); P_ = P_[P_[:, 0] * sx > 0]; A_ = np.array(wpos(side + 'Foot')); P_ = P_[np.linalg.norm(P_ - A_, axis=1) < .14]; out = {}
    for nm, ob in (('Körper', bm), ('Hose', shirt)):
        if not ob: continue
        e = ob.evaluated_get(deps); bvh = BVHTree.FromObject(e, deps); Mi = e.matrix_world.inverted(); M3 = e.matrix_world.to_3x3(); n_, tief = 0, 0.0
        for p in P_:
            pl = Mi @ Vector(p); loc, nor, _, dist = bvh.find_nearest(pl)
            if loc is None or dist is None or dist > .05: continue
            if (pl - loc).dot(nor) < 0: n_ += 1; tief = max(tief, (M3 @ (pl - loc)).length)
        out[nm] = (n_, tief)
    return out
def w6a_mw_calfwall():
    def wk(a_, b_, c_): return _w(b_ - a_, c_ - b_)
    H_, K_, A_, T_ = wpos('RightUpLeg'), wpos('RightLeg'), wpos('RightFoot'), wpos('RightToeBase'); si_ = w6a_schuh_im_bein('Right'); sp_ = wpos('Spine2') - wpos('Hips'); g_ = gelenke()
    return [f'Rechts: Knie {wk(H_, K_, A_):.0f}°, Schienbein {math.degrees(math.atan2(A_.y - K_.y, K_.z - A_.z)):+.0f}° (vor +), Sprunggelenk {_ruhe("RightLeg", "RightFoot", "RightToeBase") - _w(K_ - A_, T_ - A_):+.0f}° (+ = angezogen, gegen die Ruhehaltung)',
            f'Ferse rechts (Sohle) {kr_sohle_glatt(-1) * 100:.1f} cm über der Matte, Fußspitze {(_w6a_spitze_y() - w6a_wand()) * 100:.1f} cm vor der Wand',
            'Schuh rechts innen: ' + ', '.join(f'{k} {v[0]} Punkte bis {v[1] * 100:.1f} cm' for k, v in si_.items()),
            f'Links (hinten): Knie {wk(wpos("LeftUpLeg"), wpos("LeftLeg"), wpos("LeftFoot")):.0f}°, Sprunggelenk {_ruhe("LeftLeg", "LeftFoot", "LeftToeBase") - _w(wpos("LeftLeg") - wpos("LeftFoot"), wpos("LeftToeBase") - wpos("LeftFoot")):+.0f}°, Ferse (Sohle hinten) {w6a_ferse_hoehe(1) * 100:.1f} cm, Zehen {kr_sohle_glatt(1) * 100:.1f} cm über der Matte, Ballen {(wpos("LeftToeBase").y - wpos("RightToeBase").y) * 100:.0f} cm hinter dem rechten',
            f'Rumpf {math.degrees(math.atan2(-sp_.y, sp_.z)) - w6a_rumpf_ruhe():+.0f}° gegen den aufrechten Stand (vor +), Knie rechts {(K_.x - T_.x) * 100:+.1f} cm seitlich der Zehenmitte (+ = innen), Handgelenk links {g_["Handgelenk links"]:.0f}°, rechts {g_["Handgelenk rechts"]:.0f}°, Hände (Mitte) {(kr_hand_mitte("Left").z - wpos("LeftArm").z) * 100:+.0f} cm gegen die Schulterhöhe, Ellbogen {g_["Ellbogen Beugung links"]:.0f}°/{g_["Ellbogen Beugung rechts"]:.0f}°']
def w6a_rumpf_ruhe():
    """Neigung Hüfte → Brust (Spine2) in der Ruhehaltung (Grad, vor +): die natürliche Krümmung lässt die Linie etwa 11° nach hinten zeigen"""
    h = lambda n: rig.data.bones['mixamorig:' + n].head_local; d = h('Spine2') - h('Hips'); return math.degrees(math.atan2(-d.y, d.z))
def w6a_ferse_hoehe(sx):
    """Höhe (m) des hintersten Sohlenpunkts (Ferse) des Schuhs der Seite sx über der Matte"""
    P_ = _welt(shoes); P_ = P_[P_[:, 0] * sx > 0]; h_ = P_[P_[:, 1] > P_[:, 1].max() - .03]; return float(h_[:, 2].min())
def _w6a_spitze_y():
    P_ = _welt(shoes); return float(P_[P_[:, 0] < 0][:, 1].min())
EXS['calfwall'] = dict(wand_ebene=True, pose=calfwall, griff_kontakt=lambda: w6a_haende(), kopf_linie=True, keys=((1, 0), (6, 0), (54, 1), (66, 1), (114, 0), (120, 0)), perframe=True, wurzel=True,
                       cam=V(-1, 0, .05), zone=None, blatt=(1, 30, 54), bilder={'start': 0, 'mitte': .5, 'ende': 1}, messwerte=w6a_mw_calfwall,
                       flaechen=[('Hand links', HAND('Left'), 'wand', 'an', .05), ('Hand rechts', HAND('Right'), 'wand', 'an', .05),
                                 ('Knie rechts (mit Hose)', ['RightUpLeg', 'RightLeg'], 'wand', lambda fr: 'an' if ph_at(fr) > .99 else 'frei'),
                                 ('Kopf', ['Head'], 'wand', 'frei'), ('Brust', ['Spine1', 'Spine2'], 'wand', 'frei')])

# ---------------- legswing: Beinpendel (linke Hand an der Seitenwand, rechtes Bein schwingt; Kamera seitlich von rechts) ----------------
# ph: 0 = Bein unten (Mitte), +1 = vorn (Hüfte vorn Grad gebeugt), −1 = hinten (Hüfte hinten Grad gestreckt). Standbein links: Knie
# knie_st, Fuß flach; Becken und Rumpf bleiben aufrecht (kein Mitkippen, kein Hohlkreuz). Schwungbein: Knie unten k_unten (Fuß frei
# über der Matte), vorn k_vorn, hinten k_hinten; Fuß f_unten / f_vorn / f_hinten Grad angezogen (Schuhspitze frei). Linke Hand flach an der Wand (hand_vor vor der Schulter,
# Höhe hand_z), rechte Hand an der Hüfte (Oberschenkel bleibt von rechts sichtbar).
P['legswing'] = {'wand_x': .66, 'hand_z': 1.30, 'hand_vor': .24, 'finger_vor': .9, 'fx': .1, 'knie_st': 7.0, 'schien_st': 3.5, 'vorn': 60.0, 'hinten': 18.0,
                 'k_unten': 19.0, 'k_vorn': 8.0, 'k_hinten': 18.0, 'f_unten': 20.0, 'f_vorn': 3.0, 'f_hinten': 15.0, 'hh_x': .02, 'hh_z': 1.04}
w6a_args('legswing')
KR_GERAET['legswing'] = kr_wand_seite(P['legswing']['wand_x'], y0=-.5)     # Wand endet 50 cm vor der Person: Kante und Stirnseite zeigen, wo die Hand anliegt
def w6a_schwungbein(a, k, fuss):
    """rechtes Bein in der Körperebene durch das rechte Hüftgelenk: Oberschenkel a Grad vor der Senkrechten (− = hinten), Knie k Grad
    gebeugt, Fuß fuss Grad gegen die Ruhehaltung angezogen (dreht sonst starr mit dem Schienbein)"""
    r = KR_RUHE['Right']; H = wpos('RightUpLeg'); ar = math.radians(a); sr = math.radians(a - k)
    K = H + Vector((0, -math.sin(ar), -math.cos(ar))) * r['l1']; A = K + Vector((0, -math.sin(sr), -math.cos(sr))) * r['l2']
    ik2('RightUpLeg', 'RightLeg', A, Vector((0, -1, 0))); aim('RightLeg', A - wpos('RightLeg'))
    R = Matrix.Translation(wpos('RightFoot')) @ Matrix.Rotation(-sr - math.radians(fuss), 4, 'X') @ Matrix.Translation(-r['a'])
    Mi = rig.matrix_world.inverted(); B('RightFoot').matrix = Mi @ R @ r['Mf']; bpy.context.view_layer.update()
    Mt = R @ r['Mt']; Mt.translation = wpos('RightToeBase'); B('RightToeBase').matrix = Mi @ Mt; bpy.context.view_layer.update()
def legswing(ph):
    q = P['legswing']; reset(); kr_ruhe(); u = max(-1.0, min(1.0, ph))
    fl_ = kr_fuss('Left', q['fx'], 0, 0); H = kr_huefte_aus_bein(fl_, q['knie_st'], q['schien_st'])
    kr_rumpf(kr_becken_ueber(fl_['A'], H, 'Left'), 0, 0); kr_huefte_setzen(H, 'Left'); kr_bein(fl_)
    a = q['vorn'] * u if u >= 0 else q['hinten'] * u; k = q['k_unten'] + ((q['k_vorn'] if u >= 0 else q['k_hinten']) - q['k_unten']) * abs(u)
    w6a_schwungbein(a, k, q['f_unten'] + ((q['f_vorn'] if u >= 0 else q['f_hinten']) - q['f_unten']) * abs(u))
    S = wpos('LeftArm')
    kr_hand_an_flaeche('Left', (q['wand_x'], S.y - q['hand_vor'], q['hand_z']), 'wand', finger=(0, -q['finger_vor'], 1))
    # rechte Hand an der Hüfte: Handfläche an der Außenseite des Beckens über dem Hüftgelenk, Finger nach vorn-unten, Ellbogen nach außen-hinten
    Hr = wpos('RightUpLeg'); kr_hand_an_flaeche('Right', (Hr.x - q['hh_x'], Hr.y - .02, q['hh_z']), (w6a_becken_seite(q['hh_z']), Vector((-1, 0, 0))), finger=(0, -1, -.35), pole=(-.7, .7, -.1))
    kr_kopf(0)
def w6a_becken_seite(z):
    """äußerster Punkt (x, rechts) des Körpers in Höhe z (±3 cm) neben dem Becken: dort liegt die rechte Hand an"""
    P_ = _kr_punkte(['Hips', 'Spine', 'RightUpLeg'], .3); m = (np.abs(P_[:, 2] - z) < .03) & (np.abs(P_[:, 1] - wpos('Hips').y) < .06)
    return Vector((float(P_[m, 0].min()) if m.any() else wpos('RightUpLeg').x - .1, 0, z))
def w6a_mw_legswing():
    def wk(a_, b_, c_): return _w(b_ - a_, c_ - b_)
    g_ = gelenke(); sp_ = wpos('Spine2') - wpos('Hips'); Hr = wpos('RightUpLeg')
    hb = g_.get('Hüfte Beugung rechts', -g_.get('Hüfte Streckung rechts', 0)); P_ = _welt(shoes); R_ = P_[P_[:, 0] < 0]
    hx = _ach('Hips', (0, 0, 1)); kipp = math.degrees(math.atan2(-hx.y, hx.z)) - w6a_ruhe_kipp()
    return [f'Schwungbein (rechts): Hüfte {hb:+.0f}° (+ = gebeugt, vorn; − = gestreckt, hinten), Knie {wk(Hr, wpos("RightLeg"), wpos("RightFoot")):.0f}°, Sprunggelenk {_ruhe("RightLeg", "RightFoot", "RightToeBase") - _w(wpos("RightLeg") - wpos("RightFoot"), wpos("RightToeBase") - wpos("RightFoot")):+.0f}° (+ = angezogen)',
            f'Schuh rechts: tiefster Punkt {float(R_[:, 2].min()) * 100:.1f} cm über der Matte, höchster {(float(R_[:, 2].max()) - Hr.z) * 100:+.1f} cm gegen das Hüftgelenk (soll darunter)',
            f'Standbein (links): Knie {wk(wpos("LeftUpLeg"), wpos("LeftLeg"), wpos("LeftFoot")):.0f}°, Sohle {kr_sohle_glatt(1) * 100:.1f} cm, Ferse {w6a_ferse_hoehe(1) * 100:.1f} cm über der Matte',
            f'Rumpf {math.degrees(math.atan2(-sp_.y, sp_.z)) - w6a_rumpf_ruhe():+.0f}° gegen den aufrechten Stand (vor +), Becken {kipp:+.0f}° gegen die Ruhehaltung (vor + = Richtung Hohlkreuz), Becken quer {math.degrees(math.atan2(wpos("LeftUpLeg").z - Hr.z, wpos("LeftUpLeg").x - Hr.x)):+.1f}°',
            f'Linke Hand: Handgelenk {g_["Handgelenk links"]:.0f}°, Ellbogen {g_["Ellbogen Beugung links"]:.0f}°, Mitte {(kr_hand_mitte("Left").z - wpos("LeftArm").z) * 100:+.0f} cm gegen die Schulterhöhe; rechte Hand: Handgelenk {g_["Handgelenk rechts"]:.0f}°, Ellbogen {g_["Ellbogen Beugung rechts"]:.0f}°']
def w6a_ruhe_kipp():
    """Neigung der Beckenhochachse in der Ruhehaltung (Grad, vor +)"""
    b_ = rig.data.bones['mixamorig:Hips']; v = b_.matrix_local.to_3x3() @ (b_.matrix_local.to_3x3().inverted() @ Vector((0, 0, 1))); return math.degrees(math.atan2(-v.y, v.z))
EXS['legswing'] = dict(wand_ebene=True, pose=legswing, griff_kontakt=lambda: w6a_haende(), kopf_linie=True, keys=((1, 0), (10, 1), (28, -1), (46, 1), (64, -1), (73, 0)), perframe=True, wurzel=True,
                       cam=V(-1, -.5, .1), zone=None, blatt=(1, 10, 28), bilder={'start': 0, 'mitte': 1, 'vorn': 1}, messwerte=w6a_mw_legswing,
                       flaechen=[('Hand links', HAND('Left'), 'wand', 'an', .05)])
