# Welle 6b (Türrahmen, Stuhl): doorpec (Brust im Türrahmen), seatfig4 (Gesäß im Sitzen). Gerüst aus Schritt 1 (Grundlage):
# Haltungen nur grob bzw. als Platzhalter, noch nicht fachlich ausgearbeitet. Wird am Ende von kraft_teil.py eingebunden; wer an
# Welle 6b arbeitet, ändert nur diese Datei. Alle Namen mit Präfix w6b_ (gemeinsamer Namensraum mit allen Teilen).
# Fachvorgaben: Relentless/claude/fachvorgaben-mobilitaet-videos.md, „Allgemein“ und „Welle 6“.
# Hilfen aus kraft_teil.py: kr_tuerrahmen, kr_stuhl, kr_hand_an_flaeche, kr_stand_grund, kr_fuss / kr_bein / kr_rumpf;
# Messung „Abstand zur senkrechten Fläche“ über cfg['flaechen'] (mess_teil.py), Auflage auf dem Sitz über cfg['auflage'].

# ---------------- doorpec: Brust im Türrahmen (rechter Arm) ----------------
# Person steht bei y ≈ 0 vor der Öffnung und geht nach −Y hindurch; Wandfläche zur Person bei P['doorpec']['wand'] (kr_tuerrahmen),
# Zarge davor. Der rechte Ellbogen liegt fest an der Zarge (Mitte der Zarge, Unterarm senkrecht nach oben, Handfläche am Rahmen);
# Oberarm waagerecht, im Start in einer Ebene mit dem Körper (die Person wird dazu im Raum verschoben, w6b_dp_kalib).
# Ablauf: rechter Fuß tritt schritt nach vorn (in der ersten Hälfte), der aufrechte Rumpf schiebt sich gleichzeitig vor nach vorn; das
# Schulterblatt geht dabei zurück und nach unten (retr, tief: Drehung des Schlüsselbeins), der Rumpf dreht dreh Grad vom Rahmen weg.
_w6b_d = lambda k, d: float(next((a.split('=')[1] for a in args if a.startswith(k + '=')), d))
P['doorpec'] = {'wand': -.06, 'breite': .88, 'zarge': .07, 'vor_z': .015, 'fx': .1, 'schritt': _w6b_d('w6dsch', .32), 'vor': _w6b_d('w6dvor', .10),
                'retr': _w6b_d('w6dretr', 14.0), 'tief': _w6b_d('w6dtief', 2.0), 'dreh': _w6b_d('w6ddreh', 0.0), 'ell_z': _w6b_d('w6dez', .04), 'knie': 4.0, 'hub': .05, 'nacken': _w6b_d('w6dnk', 10.0)}
KR_GERAET['doorpec'] = kr_tuerrahmen(P['doorpec']['wand'], breite=P['doorpec']['breite'], zarge=P['doorpec']['zarge'], vor=P['doorpec']['vor_z'])
def w6b_dp_flaeche():
    """Vorderfläche der rechten Zarge (zur Person): y-Lage und x-Mitte"""
    q = P['doorpec']; return q['wand'] + q['vor_z'], -q['breite'] / 2 - q['zarge'] / 2
def w6b_dp_stand(cx, y0, t):
    """Stand bei (cx, y0); rechter Fuß tritt vor, Becken schiebt sich vor; ohne Arme. Gibt die Fußlagen zurück."""
    q = P['doorpec']; reset(); kr_ruhe(); r = KR_RUHE['Left']
    us = sm(min(1.0, t / .5)); ur = sm(t); q['_ur'] = ur
    fl_ = kr_fuss('Left', cx + q['fx'], y0, 0); fr_ = kr_fuss('Right', cx - q['fx'], y0 - q['schritt'] * us, q['hub'] * math.sin(math.pi * us))
    H = Vector((cx + r['h'].x + q.get('_dx', 0.0), fl_['A'].y - q['vor'] * ur, 9.0))     # linkes Hüftgelenk über dem Fußgelenk, dann vor
    for fu, hx in ((fl_, H.x), (fr_, H.x - 2 * r['h'].x)):     # Höhe: beide Beine erreichen den Boden mit höchstens knie Grad Beugung
        A = fu['A']; hd = math.hypot(A.x - hx, A.y - H.y); L = kr_beinlaenge(fu['side'], q['knie']); H.z = min(H.z, A.z + math.sqrt(max(0, L * L - hd * hd)))
    kr_rumpf(kr_becken_ueber(fl_['A'], H, 'Left'), 0, 0); kr_huefte_setzen(H, 'Left')
    d_ = q['dreh'] * ur
    for n_, w_ in (('Spine', .3), ('Spine1', .35), ('Spine2', .35)): twist(n_, d_ * w_, (0, 0, 1))     # vom Rahmen weg (nach links)
    kr_bein(fl_); kr_bein(fr_)
    return fl_, fr_
def w6b_dp_schulter(ur):
    """Schulterblatt zurück und nach unten (Drehung des rechten Schlüsselbeins um die Hoch- bzw. Längsachse)"""
    q = P['doorpec']; twist('RightShoulder', -q['retr'] * ur, (0, 0, 1)); twist('RightShoulder', -q['tief'] * ur, (0, 1, 0))
def w6b_dp_kalib():
    """Lage der Person: rechter Ellbogen an der Zarge, Oberarm waagerecht seitlich in der Körperebene (Start)"""
    q = P['doorpec']
    if '_cx' in q: return
    yf, xm = w6b_dp_flaeche(); q['_cx'], q['_y0'], q['_dx'] = 0.0, 0.0, 0.0; w6b_dp_stand(0, 0, 0)
    S = wpos('RightArm'); q['_la'] = (wpos('RightForeArm') - S).length; q['_lf'] = (wpos('RightHand') - wpos('RightForeArm')).length
    q['_E'] = Vector((xm, yf + .035, S.z - q['ell_z']))
    for _ in range(4):     # Abstand Unterarm–Zarge messen und den Ellbogen so legen, dass der Unterarm anliegt
        E = q['_E']; dz = S.z - E.z; q['_cx'] = E.x + math.sqrt(q['_la'] ** 2 - dz * dz) - S.x; q['_y0'] = E.y - S.y
        w6b_dp_stand(q['_cx'], q['_y0'], 0); w6b_dp_arm(); g_ = kr_flaechen_abstand(['RightForeArm'], 'tuer_zarge_r', .3)
        if abs(g_ - .002) < .001: break
        q['_E'] = E - Vector((0, g_ - .002, 0))
    q['_H0'] = wpos('Hips'); H0 = q['_H0']
    for _ in range(4):     # auch in der Endstellung (anders gedrehter Unterarm) liegt der Unterarm an, ohne in der Zarge zu stecken
        doorpec(1); g1 = kr_flaechen_abstand(['RightForeArm'], 'tuer_zarge_r', .3)
        if abs(g1 + .003) < .001: break     # Endstellung 0,3 cm eingedrückt, dann liegt der Unterarm im Start etwa 0,6 cm davor
        q['_E'] = q['_E'] - Vector((0, g1 + .003, 0)); E = q['_E']; dz = S.z - E.z; q['_cx'] = E.x + math.sqrt(q['_la'] ** 2 - dz * dz) - S.x; q['_y0'] = E.y - S.y
    w6b_dp_stand(q['_cx'], q['_y0'], 0); w6b_dp_arm(); q['_H0'] = wpos('Hips'); q['_sch0'] = (wpos('RightArm') - wpos('Spine2')).dot(_ach('Spine2', (0, -1, 0))); print('W6B doorpec Lage', round(q['_cx'], 3), round(q['_y0'], 3), 'Ellbogen', [round(c, 3) for c in q['_E']], 'Oberarm', round(q['_la'], 3), 'Unterarm', round(q['_lf'], 3))
def w6b_dp_arm():
    """rechter Arm: Oberarm zum festen Ellbogen, Unterarm senkrecht nach oben, Handfläche flach an der Zarge"""
    q = P['doorpec']; E = q['_E']; yf, xm = w6b_dp_flaeche()
    aim('RightArm', E - wpos('RightArm')); roll_to('RightArm', (0, 0, 1))
    aim('RightForeArm', (0, 0, 1)); roll_to('RightForeArm', (-1, 0, 0))
    for _ in range(4):     # Unterarm (nicht das Handgelenk) so drehen, dass der Handrücken zur Person zeigt: sonst schnürt sich das Handgelenk ein
        aim('RightHand', (0, 0, 1)); d_, ac_, ru_ = kr_handachsen('Right'); ax_ = (wpos('RightHand') - wpos('RightForeArm')).normalized()
        a_ = ru_ - ax_ * ru_.dot(ax_); z_ = Vector((0, 1, 0)) - ax_ * ax_.y
        if a_.length < 1e-4: break
        a_.normalize(); z_.normalize(); w_ = math.degrees(math.atan2(ax_.dot(a_.cross(z_)), a_.dot(z_)))
        if abs(w_) < 1: break
        twist('RightForeArm', w_, ax_)
    best = None
    for k_ in range(-60, 61, 3):      # Handgelenk leicht gebeugt bzw. gestreckt, bis die geschlossene Handfläche an der Zarge liegt
        aim('RightHand', Vector((0, -k_ / 100, 1))); kr_handruecken('Right', (0, 1, 0)); w6b_dp_hand_zu()
        g_ = kr_flaechen_abstand(HAND('Right'), 'tuer_zarge_r', .05)
        if best is None or abs(g_ - .002) < best[0]: best = (abs(g_ - .002), k_)
    aim('RightHand', Vector((0, -best[1] / 100, 1))); kr_handruecken('Right', (0, 1, 0))
def w6b_dp_hand_zu():
    """Stützhand flach, Finger geschlossen; hängende linke Hand locker, Finger leicht gebeugt und beieinander"""
    kr_haende_flach(('Right',)); w6a_finger_zu('Right')
    for f in ('Index', 'Middle', 'Ring', 'Pinky'):
        for i, w_ in ((1, 14), (2, 18), (3, 10)):
            pb = B(f'LeftHand{f}{i}'); pb.rotation_mode = 'XYZ'; pb.rotation_euler = (0, 0, math.radians(w_)); pb.rotation_mode = 'QUATERNION'
    bpy.context.view_layer.update(); w6a_finger_zu('Left', .3)
def doorpec(ph):
    q = P['doorpec']; t = max(0, min(1, ph)); w6b_dp_kalib()
    for _ in range(4):     # Rumpf seitlich nachführen: Abstand Schulter–Ellbogen bleibt die Oberarmlänge
        w6b_dp_stand(q['_cx'], q['_y0'], t); w6b_dp_schulter(q['_ur']); S = wpos('RightArm'); E = q['_E']
        dh = math.sqrt(max(0, q['_la'] ** 2 - (S.z - E.z) ** 2)); v = Vector((S.x - E.x, S.y - E.y)); f_ = dh - v.length
        if abs(f_) < .001: break
        q['_dx'] = q.get('_dx', 0.0) + f_ * v.normalized().x
    w6b_dp_arm(); kr_arme_haengen(('Left',)); kr_kopf(0)
    ax = _ach('Spine2', (1, 0, 0)); twist('Neck', -q['nacken'] * q['_ur'], ax); twist('Head', q['nacken'] * q['_ur'], ax)     # Kopf mit dem Schulterblatt leicht zurück, Blick bleibt waagerecht
def w6b_mw_doorpec():
    q = P['doorpec']; S, E, W = wpos('RightArm'), wpos('RightForeArm'), wpos('RightHand'); a = E - S
    f = _ach('Spine2', (0, -1, 0)); l = _ach('Spine2', (-1, 0, 0)); fh = Vector((f.x, f.y, 0)).normalized(); lh = Vector((l.x, l.y, 0)).normalized()
    hinter = math.degrees(math.atan2(-a.dot(fh), Vector((a.x, a.y, 0)).dot(lh)))
    sp = wpos('Spine2') - wpos('Hips'); h = lambda n: rig.data.bones['mixamorig:' + n].head_local; s0 = h('Spine2') - h('Hips')
    neig = math.degrees(math.atan2(-sp.y, sp.z)) - math.degrees(math.atan2(-s0.y, s0.z))
    dreh = math.degrees(math.atan2(fh.x, -fh.y)); H0 = q.get('_H0', wpos('Hips')); Hd = wpos('Hips') - H0
    sch = (S - wpos('Spine2')).dot(f)
    return [f'Rechter Arm: Ellbogen {180 - _w(S - E, W - E):.0f}°, Oberarm {math.degrees(math.asin(max(-1, min(1, a.z / a.length)))):+.0f}° gegen die Waagerechte (Abspreizen {90 + math.degrees(math.asin(max(-1, min(1, a.z / a.length)))):.0f}°), {hinter:+.0f}° hinter der Körperebene (Brustkorb), Unterarm {_w(W - E, Vector((0, 0, 1))):.0f}° gegen die Senkrechte, Ellbogen {(E.z - S.z) * 100:+.1f} cm gegen die Schulter',
            f'Rumpf: {Hd.y * -100:.1f} cm nach vorn verschoben (Becken gegen Start), Neigung {neig:+.0f}° (gegen aufrecht), Drehung {dreh:+.0f}° (+ = vom Rahmen weg), Schultergelenk {sch * 100:+.1f} cm vor dem Brustkorb (Mitte; Start {q.get("_sch0", sch) * 100:+.1f} cm)',
            f'Rechter Fuß {(wpos("LeftFoot").y - wpos("RightFoot").y) * 100:.0f} cm vor dem linken, Sohlen {kr_sohle_glatt(1) * 100:.1f} / {kr_sohle_glatt(-1) * 100:.1f} cm über der Matte; Schultergelenk {(w6b_dp_flaeche()[0] - S.y) * 100:+.1f} cm vor der Zargenfläche']
# Kamera von hinten, 20° nach links gedreht, 17° von oben (Vorgabe schräg vorn links: dort steht die Zarge immer vor dem Unterarm,
# der an der Zargenfläche zur Person liegt). Die Kamera blickt fast senkrecht auf die Ebene von Ober- und Unterarm: 90/90 und Unterarm
# an der Zarge sind ablesbar. Verglichen mit „schräg oben 45° direkt hinter der Figur“ (Unterarm verkürzt), Korrekturrunde 1:
# review/probe/dp_a_hinten.jpg und dp_b_oben.jpg. Brust und Schritt zeigt die 180°-Ansicht im Prüfpaket.
# grenzen: „Arm nach hinten“ misst den Winkel zur Rumpf-Senkrechten, sobald der Oberarm hinter der Brustebene liegt (gedacht für
# Streckung mit hängendem Arm); bei 90° Abspreizen sind das immer etwa 90°. Der Winkel hinter der Körperebene steht als Messwert im Protokoll.
EXS['doorpec'] = dict(pose=doorpec, grenzen={'Arm nach hinten': 100}, wand_ebene=True, griff_kontakt=w6b_dp_hand_zu, kopf_linie=True, keys=((1, 0), (72, 1), (144, 1), (192, 0)), perframe=True, wurzel=True,
                      cam=V(.34, .94, .31), zone=None, blatt=(1, 36, 108), bilder={'start': 0, 'mitte': .5, 'ende': 1}, messwerte=w6b_mw_doorpec,
                      flaechen=[('Unterarm rechts', ['RightForeArm'], 'tuer_zarge_r', 'an', .3), ('Hand rechts', HAND('Right'), 'tuer_zarge_r', 'an', .05)])

# ---------------- seatfig4: Gesäß im Sitzen (rechter Knöchel auf linkem Knie) ----------------
# Stuhl 45 cm, Gesäß auf der vorderen Sitzhälfte (Hüftgelenk sitz_y hinter der Vorderkante). Die Sitzhöhe des Beckens wird je Bild
# gesucht, bis das Gesäß soll_sitz tief im Polster liegt (w6b_sitzen). Linker Fuß flach, Schienbein senkrecht, Knie etwa 90°.
# Rechter Unterschenkel liegt knapp über dem Knöchel (dc vor dem Fußgelenk) auf dem linken Oberschenkel ueber vor dem Kniegelenk;
# Auflagehöhe aus den gemessenen Halbmessern beider Beine (w6b_halbmesser). Rechtes Knie sinkt nach außen (pol), Fuß in
# Neutralstellung (OSG osg, 0° = Fuß rechtwinklig zum Schienbein). Rumpf aus der Hüfte von rumpf0 auf rumpf1 Grad nach vorn
# (gegen die aufrechte Ruhehaltung, Becken kippt voll mit: gerader Rücken). Hände liegen auf dem rechten Knie bzw. Knöchel; die rechte
# gleitet beim Neigen hand_gleit weiter zum Knie (sonst knickt das Handgelenk über 85° ab).
_w6b_a = lambda k, d: float(next((a.split('=')[1] for a in args if a.startswith(k + '=')), d))
P['seatfig4'] = {'sitz_y': _w6b_a('w6bsy', .12), 'soll_sitz': -.003, 'soll_bein': _w6b_a('w6bsb', -.006), 'rumpf0': 0.0, 'rumpf1': _w6b_a('w6bru', 30.0), 'ueber': _w6b_a('w6bue', .09),
                 'dc': _w6b_a('w6bdc', .08), 'osg': 0.0, 'pol': tuple(float(x) for x in next((a.split('=')[1] for a in args if a.startswith('w6bpol=')), '-1,-.2,-.2').split(',')),
                 'druck': .006, 'hz': .065, 'hand_r': _w6b_a('w6bhr', .16), 'hand_l': _w6b_a('w6bhl', .07), 'hand_gleit': _w6b_a('w6bhg', .05), 'hand_druck': _w6b_a('w6bhdr', .006), 'hand_dreh': _w6b_a('w6bhd', -15.0), 'arm_pol': tuple(float(x) for x in next((a.split('=')[1] for a in args if a.startswith('w6bap=')), '-1,.4,.3').split(',')), 'kopf_vor': _w6b_a('w6bkv', -15.0), 'kopf_dreh': _w6b_a('w6bkd', -12.0), 'kv': _w6b_a('w6bkv', .35)}
KR_GERAET['seatfig4'] = kr_stuhl(0, 0)
def w6b_osg(): return _ruhe('RightLeg', 'RightFoot', 'RightToeBase') - _w(wpos('RightLeg') - wpos('RightFoot'), wpos('RightToeBase') - wpos('RightFoot'))
def w6b_oben_n():
    """Oberseite des linken Oberschenkels: Richtung senkrecht zur Knochenachse, möglichst nach oben"""
    d_ = (wpos('LeftLeg') - wpos('LeftUpLeg')).normalized(); n_ = Vector((0, 0, 1)) - d_ * d_.z; return n_.normalized()
def w6b_halbmesser(knochen, P0, d_, n_, breit=.02):
    """Ausdehnung der Netzpunkte (Körper und Hose, Gewicht > 0,5) des Knochens im Querschnitt bei P0 (Achse d_) in Richtung n_ (m)"""
    m = 0.0
    for ob in (bm, shirt):
        if not ob: continue
        mk = _kr_gruppe(ob, [knochen], .5)
        if mk is None or not mk.any(): continue
        Q = _welt(ob)[mk] - np.array(P0); s_ = Q @ np.array(d_); Q = Q[np.abs(s_) < breit]
        if len(Q): m = max(m, float((Q @ np.array(n_)).max()))
    return m
def w6b_kontakt():
    """Auflagepunkt der rechten Schienbeinachse über dem linken Oberschenkel"""
    q = P['seatfig4']; H_ = wpos('LeftUpLeg'); K_ = wpos('LeftLeg'); d_ = (K_ - H_).normalized(); A0 = K_ - d_ * q['ueber']
    return A0 + w6b_oben_n() * q['_auf'], A0, d_
def w6b_rechtes_bein():
    """rechtes Bein: Schienbein durch den Auflagepunkt, Fußgelenk dc dahinter, Knie nach pol; Fuß neutral, Schienbein vorn-oben"""
    q = P['seatfig4']; pol = Vector(q['pol']); C, A0, d_ = w6b_kontakt(); s = Vector((1, -.1, 0)).normalized()
    for _ in range(8):
        T = C + s * q['dc']; ik2('RightUpLeg', 'RightLeg', T, pol); s = (T - wpos('RightLeg')).normalized()
    tt = (wpos('RightLeg') - wpos('RightUpLeg')).normalized(); roll_to('RightUpLeg', pol - tt * pol.dot(tt))
    aim('RightLeg', T - wpos('RightLeg')); ss = (T - wpos('RightLeg')).normalized()
    kv = Vector((0, -1, q['kv'])); kv = kv - ss * kv.dot(ss); kv.normalize(); roll_to('RightLeg', kv)     # Schienbeinvorderseite nach vorn-oben
    ax_ = ss.cross(kv).normalized(); best = None
    for th_ in range(-40, 41, 2):     # Fuß in die Neutralstellung (Zehen vorn-oben), Messwert OSG = osg
        f_ = Matrix.Rotation(math.radians(th_), 3, ax_) @ kv; aim('RightFoot', f_); aim('RightToeBase', f_)
        if best is None or abs(w6b_osg() - q['osg']) < best[0]: best = (abs(w6b_osg() - q['osg']), f_)
    aim('RightFoot', best[1]); aim('RightToeBase', best[1])
def w6b_koerper(Hz, ru):
    """Becken, Rumpf und Beine bei Hüftgelenkshöhe Hz über dem Sitz (ohne Hände)"""
    q = P['seatfig4']; reset(); kr_ruhe(); r = KR_RUHE['Left']
    H = Vector((r['h'].x, q['sitz_y'], .45 + Hz))
    A = Vector((r['h'].x + .02, 0, r['a'].z - r['b'].z)); kz = A.z + r['l2']; A.y = H.y - math.sqrt(max(0, r['l1'] ** 2 - (H.z - kz) ** 2))     # Schienbein senkrecht
    fl_ = kr_fuss('Left', A.x, A.y, 0, 5, 0, 'knoechel')
    kr_rumpf(kr_becken_ueber(fl_['A'], H, 'Left'), ru, ru); kr_huefte_setzen(H, 'Left')
    kr_bein(fl_, pole=(0, -1, .2))
    if '_auf' not in q:      # Auflagehöhe: Oberseite linker Oberschenkel + Unterseite rechter Unterschenkel, etwas eingedrückt
        q['_auf'] = .11; w6b_rechtes_bein()
        for _ in range(2):
            C, A0, d_ = w6b_kontakt(); n_ = w6b_oben_n(); ro = w6b_halbmesser('LeftUpLeg', A0, d_, n_)
            S0 = wpos('RightLeg'); ss = (wpos('RightFoot') - S0).normalized(); Cs = S0 + ss * ss.dot(C - S0); nu = -n_ + ss * n_.dot(ss)
            ru_ = w6b_halbmesser('RightLeg', Cs, ss, nu.normalized())
            q['_auf'] = ro + ru_ - q['druck']; q['_ro'], q['_ru'] = ro, ru_; w6b_rechtes_bein()
        print('W6B Auflage: Oberschenkel oben', round(q['_ro'], 3), 'Unterschenkel unten', round(q['_ru'], 3), '→ Achsabstand', round(q['_auf'], 3))
    w6b_rechtes_bein()
    cl_ = _f4_fuss_im_bein(); q['_dc_add'] = 0.0; dc0 = q['dc']
    while cl_ < .006 and q['dc'] < dc0 + .06:     # Schuh nie im linken Bein: Fußgelenk so weit hinter die Auflage wie nötig
        q['dc'] += .005; w6b_rechtes_bein(); cl_ = _f4_fuss_im_bein()
    q['_dc'] = q['dc']; q['dc'] = dc0
def w6b_sitzen(ru):
    """Sitzhöhe suchen: Gesäß liegt soll_sitz tief im Polster (Weichteile geben nach); beim Vorneigen rollt das Becken nach vorn,
    dann tragen die Oberschenkel an der Vorderkante (höchstens soll_bein tief) und das Gesäß liegt knapp darüber"""
    q = P['seatfig4']; Hz = q.get('_hz', q['hz'])
    for _ in range(6):     # tiefster Sitzteil bestimmt die Höhe: Gesäß soll_sitz, Oberschenkel höchstens soll_bein im Polster
        w6b_koerper(Hz, ru); g_ = min(kr_luecke('stuhl', ['Hips']) - q['soll_sitz'], min(kr_luecke('stuhl', [s_ + 'UpLeg']) for s_ in ('Left', 'Right')) - q['soll_bein'])
        if abs(g_) < .0008: break
        Hz -= g_
    q['_hz'] = Hz; return Hz
def w6b_tiefster(groups):
    """tiefster Punkt der Knochengruppen über der Sitzfläche (Weltlage) und Lage relativ zum Hüftgelenk der Seite (Prüfhilfe)"""
    g = kr_geraet('stuhl'); x0, x1, y0, y1, z0, z1 = g['b']; best = None
    for ob in MESHES:
        mk = _kr_gruppe(ob, groups, .3)
        if mk is None or not mk.any(): continue
        P_ = _welt(ob)[mk]; s = (P_[:, 0] >= x0) & (P_[:, 0] <= x1) & (P_[:, 1] >= y0) & (P_[:, 1] <= y1) & (P_[:, 2] > z0)
        if s.any():
            i = int(np.argmin(P_[s, 2])); p = P_[s][i]
            if best is None or p[2] < best[2]: best = p
    return best
def seatfig4(ph):
    q = P['seatfig4']; t = max(0, min(1, ph)); ru = q['rumpf0'] + (q['rumpf1'] - q['rumpf0']) * t
    w6b_sitzen(ru)
    if any(a == 'w6bdbg=1' for a in args): print('W6B tief', round(ph, 2), {k: [round(float(c), 3) for c in w6b_tiefster(g)] for k, g in (('Gesäß', ['Hips']), ('OS rechts', ['RightUpLeg']), ('OS links', ['LeftUpLeg']))}, 'Hüfte r', [round(c, 3) for c in wpos('RightUpLeg')])
    Kr = wpos('RightLeg'); tr = (Kr - wpos('RightUpLeg')).normalized(); nk = Vector((0, 0, 1)) - tr * tr.z; nk.normalize()
    nk = Matrix.Rotation(math.radians(q['hand_dreh']), 3, tr) @ nk; # Auflagefläche nach außen gedreht (Oberseite außen am Knie): Handgelenk bleibt unter 85°
    Pk = Kr - tr * (q['hand_r'] - q['hand_gleit'] * t); hk = w6b_halbmesser('RightUpLeg', Pk, tr, nk)      # rechte Hand auf dem Oberschenkel knapp vor dem Knie (Oberfläche gemessen)
    hk -= q['hand_druck']; kr_hand_an_flaeche('Right', Pk + nk * hk, (Pk + nk * hk, nk), finger=tr, pole=q['arm_pol'])     # Finger flach längs des Oberschenkels zum Knie
    Ar = wpos('RightFoot'); ss = (Ar - Kr).normalized(); ns = Vector((0, -.4, 1)) - ss * ss.dot(Vector((0, -.4, 1))); ns.normalize()
    Pa = Ar - ss * q['hand_l']; ha = w6b_halbmesser('RightLeg', Pa, ss, ns)        # linke Hand auf dem rechten Unterschenkel über dem Knöchel
    kr_hand_an_flaeche('Left', Pa + ns * ha, (Pa + ns * ha, ns), finger=Vector((-.2, -1, -.2)), pole=(.8, .3, -.6))
    kr_kopf(q['kopf_vor'] * t, hals=.6)     # Kopf in Verlängerung des Rumpfs: Blick gegen die aufrechte Ruhehaltung, Nacken lang
    if q['kopf_dreh']: ax_ = _ach('Spine2', (0, 0, 1)); twist('Neck', q['kopf_dreh'] * .5, ax_); twist('Head', q['kopf_dreh'] * .5, ax_)
def w6b_sf4_haende():
    kr_haende_flach()
    for s_ in ('Left', 'Right'): w6a_finger_zu(s_)
def w6b_hand_luecke(side, knochen):
    """kleinster Abstand (m) der Handfläche (Handpunkte bis 5 cm um die Mitte der Handfläche) zur Oberfläche (Flächen, nicht nur
    Netzpunkte) von Haut und Hose der Knochen"""
    from mathutils.bvhtree import BVHTree
    M_ = np.array(kr_hand_mitte(side)); H_ = _kr_punkte([side + 'Hand'], .05); H_ = H_[np.linalg.norm(H_ - M_, axis=1) < .05]; m = 9.0
    for ob in (bm, shirt):
        if not ob: continue
        mk = _kr_gruppe(ob, knochen, .3)
        if mk is None or not mk.any(): continue
        W_ = _welt(ob); polys = [list(p_.vertices) for p_ in ob.data.polygons if all(mk[v] for v in p_.vertices)]
        if not polys: continue
        bvh = BVHTree.FromPolygons([Vector(v) for v in W_], polys)
        for p_ in H_:
            r_ = bvh.find_nearest(Vector(p_))
            if r_[0] is not None: m = min(m, r_[3])
    return m
def w6b_rumpf():
    """Rumpfneigung gegen die aufrechte Ruhehaltung (Linie Becken → Brustkorb, Grad, + = nach vorn)"""
    h = lambda n: rig.data.bones['mixamorig:' + n].head_local; s0 = h('Spine2') - h('Hips'); sp = wpos('Spine2') - wpos('Hips')
    return math.degrees(math.atan2(-sp.y, sp.z)) - math.degrees(math.atan2(-s0.y, s0.z))
def w6b_mw_seatfig4():
    def wk(a_, b_, c_): return _w(b_ - a_, c_ - b_)
    Hl, Kl, Al = wpos('LeftUpLeg'), wpos('LeftLeg'), wpos('LeftFoot'); Hr, Kr, Ar = wpos('RightUpLeg'), wpos('RightLeg'), wpos('RightFoot')
    pf, pd, pl = _ach('Hips', (0, -1, 0)), _ach('Hips', (0, 0, -1)), _ach('Hips', (-1, 0, 0)); tr = (Kr - Hr).normalized()
    sch = (wpos('LeftArm') + wpos('RightArm')) / 2 - (Hl + Hr) / 2
    C, A0, d_ = w6b_kontakt(); S0 = Kr; ss = (Ar - Kr).normalized(); Cs = S0 + ss * max(0, min((Ar - Kr).length, ss.dot(C - S0)))
    z_ = [f'Rumpf {w6b_rumpf():+.0f}° aus der Hüfte nach vorn (gegen aufrecht; Linie Hüfte–Schulter {math.degrees(math.atan2(-sch.y, sch.z)):+.0f}° gegen die Senkrechte), Hüfte links {math.degrees(math.atan2((Kl - Hl).normalized().dot(pf), (Kl - Hl).normalized().dot(pd))):.0f}° gebeugt (Beckenbezug), Knie links {wk(Hl, Kl, Al):.0f}°, Knie rechts {wk(Hr, Kr, Ar):.0f}°, OSG rechts {w6b_osg():+.0f}° (+ = angezogen)',
            f'Rechte Hüfte im Beckenbezug: vorn {tr.dot(pf):+.2f}, unten {tr.dot(pd):+.2f}, außen {tr.dot(pl):+.2f} → Beugung (Ebene des Beckens) {math.degrees(math.atan2(tr.dot(pf), tr.dot(pd))):.0f}°, Abspreizen {math.degrees(math.asin(max(-1, min(1, tr.dot(pl))))):.0f}°, Winkel zur Becken-Senkrechten {math.degrees(math.acos(max(-1, min(1, tr.dot(pd))))):.0f}°; rechtes Knie {(Kr.z - Hr.z) * 100:+.0f} cm über dem Hüftgelenk, {(Hr.x - Kr.x) * 100:.0f} cm außen',
            f'Über der Sitzfläche (− = im Sitz): Gesäß/Becken {kr_luecke("stuhl", ["Hips"]) * 100:+.1f} cm, Oberschenkel links {kr_luecke("stuhl", ["LeftUpLeg"]) * 100:+.1f} cm, rechts {kr_luecke("stuhl", ["RightUpLeg"]) * 100:+.1f} cm, Sohle links {kr_sohle_glatt(1) * 100:.1f} cm über der Matte, Hüftgelenk {(Hl.z - .45) * 100:.1f} cm über dem Sitz, {Hl.y * 100:.0f} cm hinter der Vorderkante',
            f'Rechter Unterschenkel liegt {(Cs - Ar).length * 100:.0f} cm vor dem Fußgelenk auf dem linken Oberschenkel, {(A0 - Kl).length * 100:.0f} cm vor dem Kniegelenk; Achsabstand {(Cs - A0).length * 100:.1f} cm (Halbmesser oben {P["seatfig4"].get("_ro", 0) * 100:.1f} + unten {P["seatfig4"].get("_ru", 0) * 100:.1f} cm), Schuh rechts zum linken Bein {_f4_fuss_im_bein() * 100:+.1f} cm (− = im Bein)']
    hr, hl = w6b_hand_luecke('Right', ['RightUpLeg', 'RightLeg']), w6b_hand_luecke('Left', ['RightLeg', 'RightFoot'])
    z_ += [f'Handflächen: rechte {hr * 100:.1f} cm vom rechten Knie/Oberschenkel, linke {hl * 100:.1f} cm vom rechten Unterschenkel (soll aufliegen)']
    z_ += [f'HINWEIS Hand {n_}: {g_ * 100:.1f} cm Lücke (soll aufliegen, über 1 cm)' for n_, g_ in (('rechts', hr), ('links', hl)) if g_ > .01]
    return z_
EXS['seatfig4'] = dict(pose=seatfig4, griff_kontakt=w6b_sf4_haende, kopf_linie=True, keys=((1, 0), (12, 0), (84, 1), (156, 1), (204, 0), (216, 0)), perframe=True, wurzel=True,
                       cam=V(-.71, -.71, .27), zone=None, blatt=(1, 48, 120), bilder={'start': 0, 'mitte': .5, 'ende': 1}, auflage=('stuhl',), messwerte=w6b_mw_seatfig4)
