# Welle 7b (Halbkniestand, Ausfallschritt): hipflex, lungetw, wgs. Eingebunden am Ende von kraft_teil.py; Präfix w7b_.
# Fachvorgaben: Relentless/claude/fachvorgaben-mobilitaet-videos.md, „Allgemein“ und „Welle 5“.
def w7b_args(name):
    """Prüfhilfe: Werte von P[name] überschreiben, z. B. w7b=streck1:10,dreh:50 (gilt für alle Übungen dieser Datei)"""
    for a_ in args:
        if a_.startswith('w7b='):
            for kv in a_[4:].split(','):
                k_, v_ = kv.split(':')
                if k_ in P[name]: P[name][k_] = float(v_)

# ---------------- lungetw: Ausfallschritt mit Rotation (rechtes Bein vorn, Drehung nach rechts) ----------------
# Ausfallschritt unten wie revlunge (dort links vorn), Seiten getauscht: rechter Fuß flach vorn (Ballen bei y = 0, genau unter dem
# Hüftgelenk, gerade nach vorn: Knie über dem Fuß), Knie knie1,
# Schienbein schien1; Hüftgelenk aus dem festen rechten Fuß. Linkes Bein hinten auf dem Ballen (Ferse hoch), Oberschenkel streck1
# hinter der Senkrechten: streck1 wird so gesucht, dass das hintere Knie (Haut) knie_soll über der Matte bleibt (w7b_lt_kalib).
# Die Beine stehen die ganze Zeit still, das Becken zeigt nach vorn. Nur der Brustkorb dreht nach rechts (Spine 20 %, Spine1 35 %,
# Spine2 45 % um die Rumpfachse); Hals und Kopf drehen mit. Der Drehwinkel wird so eingestellt, dass die Schulterlinie am Ende
# dreh Grad gegen die Beckenlinie gedreht ist. Arme gestreckt auf Schulterhöhe vor dem Brustbein, Handflächen aneinander: Die
# Hände liegen flach an der Mittelebene des Brustkorbs (kr_hand_an_flaeche, Ebene durch die Schultermitte, Normale nach links),
# der Abstand nach vorn wird so gesucht, dass die Ellbogen streck_arm Grad gebeugt sind (gestreckt, nicht überstreckt).
P['lungetw'] = {'fx': .1, 'fx_v': .107, 'aussen': 0.0, 'knie1': 94.5, 'schien1': -1.0, 'streck1': 10.0, 'az': .15, 'fuss': 98.0, 'knie_soll': .068,
                'rumpf': 3.0, 'dreh': 50.0, 'hand_dz': 0.0, 'streck_arm': 5.0, 'blick': -3.0, 'finger_auf': .05, 'druck': .004}
w7b_args('lungetw')
def w7b_lt_beine():
    """Becken, Rumpf (noch ohne Drehung) und Beine in der Ausfallschritt-Stellung unten"""
    q = P['lungetw']; reset(); kr_ruhe()
    fr_ = kr_fuss('Right', -q['fx_v'], 0, .003, q['aussen']); H1 = kr_huefte_aus_bein(fr_, q['knie1'], q['schien1'])
    kr_rumpf(kr_becken_ueber(fr_['A'], H1, 'Right'), q['rumpf']); kr_huefte_setzen(H1, 'Right')
    kr_bein(fr_, pole=(0, -1, 1))     # Oberschenkel fast waagerecht: Pol vorn-oben, sonst dreht die Kniescheibe nach unten
    ik2('LeftUpLeg', 'LeftLeg', q['A1'], (0, -1, 0)); aim('LeftFoot', V(0, -math.cos(math.radians(q['fuss'])), -math.sin(math.radians(q['fuss'])))); aim('LeftToeBase', V(0, -1, 0))
    return H1
def w7b_lt_geometrie():
    """hinteres Fußgelenk aus streck1 (Oberschenkel hinter der Senkrechten) und az (Höhe des Fußgelenks, Fuß steil auf dem Ballen: Fußknochen fuss Grad gegen die Waagerechte, über 90 = Zehen hinter dem Fußgelenk)"""
    q = P['lungetw']; kr_ruhe(); r = KR_RUHE['Right']; l1, l2 = KR_RUHE['Left']['l1'], KR_RUHE['Left']['l2']
    fr_ = kr_fuss('Right', -q['fx_v'], 0, .003, q['aussen']); H1 = kr_huefte_aus_bein(fr_, q['knie1'], q['schien1']); b_ = math.radians(q['streck1'])
    HL = H1 + (KR_RUHE['Left']['h'] - r['h']); K_ = HL + Vector((0, l1 * math.sin(b_), -l1 * math.cos(b_))); K_.x = q['fx']
    ay = K_.y + math.sqrt(max(0, l2 ** 2 - (q['az'] - K_.z) ** 2)); q['A1'] = Vector((q['fx'], ay, q['az']))
def w7b_lt_kalib():
    """streck1 so suchen, dass das hintere Knie knie_soll über der Matte bleibt; Ballen und Zehen hinten auf der Matte;
    Drehung des Brustkorbs und Abstand der Hände nach vorn einstellen"""
    q = P['lungetw']
    if '_ok' in q: return
    lo, hi = 0.0, 30.0
    for _ in range(9):     # Bisektion ab streck1 0 (Oberschenkel senkrecht, Knie am tiefsten): größeres streck1 → Knie weiter hinten und höher
        q['streck1'] = (lo + hi) / 2; w7b_lt_geometrie()
        for _ in range(4):     # Ballen und Zehen auf der Matte
            w7b_lt_beine(); g_ = kr_sohle_glatt(1)
            if abs(g_ - .002) < .0015: break
            q['A1'] = q['A1'] - Vector((0, 0, g_ - .002))
        k_ = lowg(['LeftLeg'], .3)
        if abs(k_ - q['knie_soll']) < .002: break
        if k_ > q['knie_soll']: hi = q['streck1']
        else: lo = q['streck1']
    if any(a_ == 'w7bdbg=1' for a_ in args): print('W7B dbg Hüfte r/l', [round(c, 3) for c in wpos('RightUpLeg')], [round(c, 3) for c in wpos('LeftUpLeg')], 'Knie l', [round(c, 3) for c in wpos('LeftLeg')], 'Knie r', [round(c, 3) for c in wpos('RightLeg')], 'Fuß r', [round(c, 3) for c in wpos('RightFoot')])
    print('W7B lungetw streck1', round(q['streck1'], 1), 'hinteres Knie', round(k_, 3), 'Fußgelenk hinten', [round(c, 3) for c in q['A1']])
    q['_fd'] = 1.0; q['_D'] = .55; q['_dx'] = 0.0; q['_ok'] = True
    for _ in range(3):     # Drehwinkel: Schulterlinie gegen Beckenlinie am Ende genau dreh
        w7b_lt_rumpf(1); m_ = w7b_lt_schulterdreh()
        if abs(m_ - q['dreh']) < .3: break
        q['_fd'] *= q['dreh'] / max(1.0, m_)
    def ell_(D_):      # Ellbogenbeugung (Mittel beider Arme) bei D_ m Abstand der Handmitte vor der Schultermitte
        q['_D'] = D_; w7b_lt_rumpf(0); w7b_lt_arme()
        return sum(180 - _w(wpos(s_ + 'Arm') - wpos(s_ + 'ForeArm'), wpos(s_ + 'Hand') - wpos(s_ + 'ForeArm')) for s_ in ('Left', 'Right')) / 2
    lo, hi = .38, None; D_ = lo
    while D_ < .6:     # von innen (Arm sicher erreichbar) nach außen, bis die Ellbogen streck_arm Grad gebeugt sind, dann halbieren
        if ell_(D_) < q['streck_arm']: hi = D_; break
        lo = D_; D_ += .01
    if hi is not None:
        for _ in range(7):
            m_ = (lo + hi) / 2
            if ell_(m_) < q['streck_arm']: hi = m_
            else: lo = m_
    q['_D'] = lo
    for _ in range(6):     # beide Ellbogen gleich: Hände um Bruchteile eines Zentimeters zur Seite des stärker gebeugten Arms hin verschieben
        e_ = {s_: 180 - _w(wpos(s_ + 'Arm') - wpos(s_ + 'ForeArm'), wpos(s_ + 'Hand') - wpos(s_ + 'ForeArm')) for s_ in ('Left', 'Right')}
        if abs(e_['Left'] - e_['Right']) < 1: break
        q['_dx'] -= (e_['Left'] - e_['Right']) * .00025; ell_(q['_D'])
    print('W7B lungetw Drehfaktor', round(q['_fd'], 3), 'Hände vor der Schultermitte', round(q['_D'], 3), 'm, seitlich', round(q['_dx'] * 1000, 1), 'mm')
def w7b_lt_achse():
    return (wpos('Neck') - wpos('Spine')).normalized()
def w7b_lt_rumpf(t):
    """Beine und Becken stehen, der Brustkorb dreht um die Rumpfachse nach rechts (Hals und Kopf drehen mit)"""
    q = P['lungetw']; w7b_lt_beine(); ax_ = w7b_lt_achse(); d_ = -q['dreh'] * q.get('_fd', 1.0) * t     # − um die Hochachse = nach rechts
    for n_, w_ in (('Spine', .2), ('Spine1', .35), ('Spine2', .45)): twist(n_, d_ * w_, ax_)
def w7b_lt_ebene():
    """Mittelebene des Brustkorbs: Schultermitte, waagerechte Richtungen nach vorn und nach links"""
    f = _ach('Spine2', (0, -1, 0)); fh = Vector((f.x, f.y, 0)).normalized(); lh = Vector((-fh.y, fh.x, 0))     # links der Person = vorn um 90° gegen den Uhrzeigersinn
    return (wpos('LeftArm') + wpos('RightArm')) / 2, fh, lh
def w7b_lt_arme():
    """Arme gestreckt auf Schulterhöhe nach vorn, Handflächen aneinander in der Mittelebene des Brustkorbs, Finger nach vorn"""
    q = P['lungetw']; M_, fh, lh = w7b_lt_ebene(); Z = M_ + fh * q['_D'] + lh * q.get('_dx', 0.0) + Vector((0, 0, q['hand_dz']))
    fi = (fh + Vector((0, 0, q['finger_auf']))).normalized()
    for s_, sx in (('Right', -1), ('Left', 1)):
        r_ = kr_hand_an_flaeche(s_, Z, (Z, lh * sx), finger=fi, pole=lh * (sx * .25) + Vector((0, 0, -1)), abstand=.0015 - q['druck'])
        if any(a_ == 'w7bdbg=1' for a_ in args): print('W7B dbg Hand', s_, [round(c, 4) for c in r_], 'Schulter–Hand', round((wpos(s_ + 'Hand') - wpos(s_ + 'Arm')).length, 4), 'Mitte', [round(c, 3) for c in kr_hand_mitte(s_) - Z], 'Arm', round((wpos(s_ + 'ForeArm') - wpos(s_ + 'Arm')).length, 4), round((wpos(s_ + 'Hand') - wpos(s_ + 'ForeArm')).length, 4))
def lungetw(ph):
    q = P['lungetw']; t = max(0.0, min(1.0, ph)); w7b_lt_kalib()
    w7b_lt_rumpf(t); w7b_lt_arme(); kr_kopf(q['blick'])
def w7b_lt_haende():
    kr_haende_flach()
    for s_ in ('Left', 'Right'): w6a_finger_zu(s_)
def w7b_lt_schulterdreh():
    """Schulterlinie gegen Beckenlinie (Grad, + = nach rechts gedreht), waagerecht gemessen"""
    s_ = wpos('LeftArm') - wpos('RightArm'); b_ = wpos('LeftUpLeg') - wpos('RightUpLeg')
    return -math.degrees(math.atan2(b_.x * s_.y - b_.y * s_.x, b_.x * s_.x + b_.y * s_.y))
def w7b_hand_spalt(P0, lh):
    """Handflächen: Abstand der linken und der rechten Hand (ohne Daumen) zur Ebene (P0, lh), Summe = Spalt (− = ineinander);
    Daumen: wie weit sie über die Ebene in die andere Hand reichen (m, > 0 = darüber)"""
    gl = kr_hand_ebenenabstand('Left', P0, lh); gr = kr_hand_ebenenabstand('Right', P0, -lh)
    dl = _kr_punkte([f'LeftHandThumb{i}' for i in (1, 2, 3)], .5); dr = _kr_punkte([f'RightHandThumb{i}' for i in (1, 2, 3)], .5)
    ul = float(-((dl - np.array(P0)) @ np.array(lh)).min()) if len(dl) else 0.0; ur = float(((dr - np.array(P0)) @ np.array(lh)).max()) if len(dr) else 0.0
    return gl, gr, ul, ur
def w7b_mw_lungetw():
    def wk(a_, b_, c_): return _w(b_ - a_, c_ - b_)
    hl, kl, al = wpos('LeftUpLeg'), wpos('LeftLeg'), wpos('LeftFoot'); hr, kr_, ar = wpos('RightUpLeg'), wpos('RightLeg'), wpos('RightFoot')
    pf, pd = _ach('Hips', (0, -1, 0)), _ach('Hips', (0, 0, -1)); cu = _ach('Spine2', (0, 0, 1)); sp = wpos('Spine2') - wpos('Hips')
    tl = (kl - hl).normalized(); hst = math.degrees(math.atan2(-tl.dot(pf), tl.dot(pd))); tr = (kr_ - hr).normalized(); hbe = math.degrees(math.atan2(tr.dot(pf), tr.dot(pd)))
    zr = wpos('RightToeBase'); fm = (ar + zr) / 2; fv = Vector((zr.x - ar.x, zr.y - ar.y, 0)).normalized(); fq = Vector((-fv.y, fv.x, 0))
    bd = math.degrees(math.atan2(hl.y - hr.y, hl.x - hr.x))
    hf, cf = _ach('Head', (0, -1, 0)), _ach('Spine2', (0, -1, 0)); kd = lambda a_, b_: math.degrees(math.atan2(a_.x * b_.y - a_.y * b_.x, a_.x * b_.x + a_.y * b_.y))
    M_, fh, lh = w7b_lt_ebene(); hm = (kr_hand_mitte('Left') + kr_hand_mitte('Right')) / 2
    gl, gr, ul, ur = w7b_hand_spalt(hm, lh)
    z_ = [f'Vorn (rechts): Knie {wk(hr, kr_, ar):.0f}° (Soll 85–95), Schienbein {math.degrees(math.atan2(ar.y - kr_.y, kr_.z - ar.z)):+.0f}° vor der Senkrechten, Hüfte {hbe:.0f}° gebeugt (Beckenbezug); Knie über dem Fuß: Kniegelenk {(kr_ - fm).dot(fq) * 100:+.1f} cm seitlich der Fußlängsachse (+ = innen), {(kr_ - ar).dot(fv) * 100:+.1f} cm vor dem Fußgelenk',
          f'Hinten (links): Knie (Haut) {lowg(["LeftLeg"], .3) * 100:.1f} cm über der Matte (Soll 3–8), Knie {wk(hl, kl, al):.0f}°, Hüfte {hst:.0f}° gestreckt (Beckenbezug), Schuh {kr_sohle_glatt(1) * 100:.1f} cm über der Matte; Sohle vorn {kr_sohle_glatt(-1) * 100:.1f} cm; Schrittlänge Fußgelenk {(al.y - ar.y) * 100:.0f} cm, Spurbreite {abs(al.x - ar.x) * 100:.0f} cm',
          f'Rumpf {w6b_rumpf():+.0f}° gegen aufrecht (Ruhehaltung, vor +; Linie Becken–Brustkorb {math.degrees(math.atan2(-sp.y, sp.z)):+.0f}° gegen die Senkrechte), Becken quer {math.degrees(math.atan2(hl.z - hr.z, hl.x - hr.x)):+.1f}°, Becken gedreht {bd:+.1f}° (0 = nach vorn), Schulterlinie gegen Becken {w7b_lt_schulterdreh():+.0f}° nach rechts (Soll Ende 40–60), Kopf gegen Brustkorb {kd(cf, hf):+.0f}° (um die Hochachse; + = weiter nach links)']
    for s_, nm in (('Right', 'rechts'), ('Left', 'links')):
        S, E, W = wpos(s_ + 'Arm'), wpos(s_ + 'ForeArm'), wpos(s_ + 'Hand')
        z_ += [f'Arm {nm}: Schulter {_w(E - S, -cu):.0f}° gebeugt (Oberarm gegen die Rumpfachse, Soll 90), Ellbogen {180 - _w(S - E, W - E):.0f}°, Handmitte {(kr_hand_mitte(s_).z - S.z) * 100:+.1f} cm gegen die Schulterhöhe']
    z_ += [f'Hände: Mitte {(hm - M_).dot(lh) * 100:+.1f} cm seitlich der Brustbeinmitte (+ = links), {(hm - M_).dot(fh) * 100:.0f} cm davor; Handflächen links {gl * 100:+.1f} / rechts {gr * 100:+.1f} cm zur gemeinsamen Mittelebene (Spalt {(gl + gr) * 100:+.1f} cm, − = ineinander), Daumen reichen {ul * 100:+.1f} / {ur * 100:+.1f} cm über die Mittelebene']
    if gl + gr > .008: z_ += [f'HINWEIS Hände: Handflächen {(gl + gr) * 100:.1f} cm auseinander (sollen aneinander liegen)']
    if gl + gr < -.006: z_ += [f'HINWEIS Hände: Handflächen {-(gl + gr) * 100:.1f} cm ineinander']
    return z_
# Kamera schräg vorn von links 45°, 17° von oben (Abweichung von der Fachvorgabe „von rechts“, Prüfrunde 1): Von rechts zeigten am Ende
# Brust und Arme genau in die Kamera und der vordere Oberschenkel auf sie; von links bleiben Arme, Kniewinkel und hinteres Knie lesbar.
EXS['lungetw'] = dict(pose=lungetw, griff_kontakt=w7b_lt_haende, kopf_linie=True, keys=KR_KEYS, perframe=True, wurzel=True,
                      cam=V(.707, -.707, .306), zone=None, blatt=(1, 36, 72), bilder={'start': 0, 'mitte': .5, 'ende': 1}, messwerte=w7b_mw_lungetw)

# ---------------- hipflex: Hüftbeuger im Kniestand (linkes Knie unten, linker Arm hoch) ----------------
# Linkes Knie liegt fest auf der Matte (Kniegelenk bei K_L, Höhe so, dass die Haut gerade aufliegt), Unterschenkel liegt nach hinten,
# Fußrücken auf der Matte. Linkes Hüftgelenk auf einem Kreis um das Knie: Oberschenkel im Start senkrecht, am Ende so weit vor, dass
# das Hüftgelenk vor cm nach vorn wandert. Becken kipp Grad aufgerichtet (nach hinten gekippt), Rumpf senkrecht (kr_wirbel).
# Rechter Fuß flach vorn, im Start Schienbein senkrecht (Lage aus dem Hüftgelenk berechnet); am Ende folgt das Knie dem Becken.
# Hände an den Hüften (kr_hand_an_flaeche an der seitlichen Beckenfläche); der linke Arm hebt mit dem Vorschieben gestreckt
# nach vorn-oben bis schulter Grad Beugung (Oberarm gegen die Rumpfachse; 162: aus der Kamera schräg von hinten ohne Kerbe;
# rein seitlich wuchs der Arm der Figur ab etwa 155° aus dem Halsausschnitt), das Schlüsselbein hebt sich dabei um hebe Grad.
P['hipflex'] = {'fx': .1, 'vor': .085, 'kipp': 5.0, 'schulter': 162.0, 'hebe': 20.0, 'seit': 2.0, 'zwischen': 70.0, 'zwischen_seit': 25.0, 'streck_bis': .4, 'aussen': .06, 'hub': .08, 'knie_auf': .001, 'fuss_auf': .002, 'hand_h': .09, 'hand_vor': -.035,
                'hand_druck': .006, 'blick': 0.0, 'fuss_w': 12.0, 'schien_l': 2.0}
w7b_args('hipflex')
def w7b_hf_links(t):
    """Becken, Rumpf und linkes Bein (Kniestand) für die Phase t; gibt das linke Hüftgelenk zurück"""
    q = P['hipflex']; reset(); kr_ruhe(); l1 = KR_RUHE['Left']['l1']; K = q['_K']
    a_ = math.asin(min(.9, q['vor'] / l1)) * t; H = K + Vector((0, -l1 * math.sin(a_), l1 * math.cos(a_)))
    kr_rumpf(kr_becken_ueber(K, H, 'Left'), 0, -q['kipp']); kr_huefte_setzen(H, 'Left')
    aim('LeftUpLeg', K - wpos('LeftUpLeg')); roll_to('LeftUpLeg', (0, -1, 0))
    b_ = math.radians(q['_b']); aim('LeftLeg', Vector((0, math.cos(b_), -math.sin(b_)))); roll_to('LeftLeg', (0, 0, -1))     # Schienbein liegt, Vorderseite zur Matte
    fw = math.radians(q['fuss_w']); aim('LeftFoot', Vector((0, math.cos(fw), -math.sin(fw)))); aim('LeftToeBase', Vector((0, 1, 0)))
    return H
def w7b_hf_rechts():
    q = P['hipflex']; fr_ = kr_fuss('Right', q['_A'].x, q['_A'].y, 0, 0, 0, 'knoechel'); kr_bein(fr_, pole=(0, -1, 1))
def w7b_hf_kalib():
    q = P['hipflex']
    if '_K' in q: return
    kr_ruhe(); q['_K'] = Vector((KR_RUHE['Left']['h'].x, 0, .05)); q['_b'] = q['schien_l']
    for _ in range(10):     # Knie und Schienbein liegen auf (Haut knie_auf über der Matte), Fußrücken bzw. Schuh liegt auf (Fuß streckt sich)
        w7b_hf_links(0); gk = lowg(['LeftLeg'], .3); gs = kr_sohle_glatt(1)
        if abs(gk - q['knie_auf']) < .001 and abs(gs - q['fuss_auf']) < .0015: break
        q['_K'] = q['_K'] - Vector((0, 0, gk - q['knie_auf'])); q['fuss_w'] += math.degrees((gs - q['fuss_auf']) / .15)
    HR = wpos('RightUpLeg'); r = KR_RUHE['Right']; az = r['a'].z - r['b'].z; dz = az + r['l2'] - HR.z
    q['_A'] = Vector((HR.x, HR.y - math.sqrt(max(0, r['l1'] ** 2 - dz * dz)), az))      # Schienbein im Start senkrecht
    q['_H0'] = wpos('Hips').copy(); q['_HL0'] = wpos('LeftUpLeg').copy()
    print('W7B hipflex Knie', [round(c, 3) for c in q['_K']], 'Fuß', round(q['fuss_w'], 1), 'Knie-Haut', round(gk, 4), 'Schuh', round(gs, 4), 'Fußgelenk rechts', [round(c, 3) for c in q['_A']])
def w7b_hf_hand_huefte(side):
    """Hand flach seitlich ans Becken (Beckenkamm), Finger nach vorn-unten, Ellbogen nach außen-hinten"""
    q = P['hipflex']; sx = 1 if side == 'Left' else -1
    up, fw, la = _ach('Hips', (0, 0, 1)), _ach('Hips', (0, -1, 0)), _ach('Hips', (sx, 0, 0))
    P0 = wpos(side + 'UpLeg') + up * q['hand_h'] + fw * q['hand_vor']; h_ = w6b_halbmesser('Hips', P0 - la * (P0 - wpos('Hips')).dot(la), up, la, .02)
    Z = P0 - la * (P0 - wpos('Hips')).dot(la) + la * (h_ - q['hand_druck'])
    kr_hand_an_flaeche(side, Z, (Z, la), finger=(fw - up * .4).normalized(), pole=(la + Vector((0, 1, 0)) * .6).normalized())
def w7b_hf_arm_hoch(w):
    """linker Arm aus der Lage an der Hüfte nach vorn-oben (Anteil w). Bis w = streck_bis fährt das Handgelenk auf einer Geraden von
    der Hüfte nach vorn-oben-außen zum Punkt des gestreckten Arms bei zwischen Grad Beugung (zwischen_seit nach außen), Ellbogen
    nach außen-hinten: Die Hand löst sich nach oben von der Hüfte und bleibt über Hüfthöhe, weit vom vorderen Oberschenkel.
    Danach gestreckt weiter bis schulter Grad Beugung, seit Grad abgespreizt. Das Schlüsselbein hebt sich mit (hebe Grad)."""
    q = P['hipflex']
    if w <= 0: return
    cu, cf, cl = _ach('Spine2', (0, 0, 1)), _ach('Spine2', (0, -1, 0)), _ach('Spine2', (1, 0, 0))
    W0 = wpos('LeftHand').copy(); hd0, ac0, hr0 = kr_handachsen('Left')
    if q['hebe']:
        z0 = wpos('LeftArm').z; twist('LeftShoulder', q['hebe'] * sm(w), cf)
        if wpos('LeftArm').z < z0: twist('LeftShoulder', -2 * q['hebe'] * sm(w), cf)
    def rich(th, lat):
        tr, lr = math.radians(th), math.radians(lat); v = (-cu * math.cos(tr) + cf * math.sin(tr)) * math.cos(lr) + cl * math.sin(lr); return v.normalized()
    S = wpos('LeftArm'); La = (wpos('LeftForeArm') - S).length; Lf = (wpos('LeftHand') - wpos('LeftForeArm')).length
    wb = q['streck_bis']
    if w < wb:
        w1 = sm(w / wb); W1 = S + rich(q['zwischen'], q['zwischen_seit']) * (La + Lf) * .995
        T = W0.lerp(W1, w1) + (cl * q['aussen'] + cu * q['hub']) * math.sin(math.pi * w1)
        ik2('LeftArm', 'LeftForeArm', T, (cl * .7 + Vector((0, 0, -1)) * .5 + Vector((0, 1, 0)) * .4).normalized())
        f = (wpos('LeftHand') - wpos('LeftForeArm')).normalized()
        hr = cl - f * cl.dot(f); w3 = sm(min(1.0, w1 * 2.5)); hd = (hd0 * (1 - w3) + f * w3).normalized(); hr = (hr0 * (1 - w3) + hr.normalized() * w3)
    else:
        w2 = sm((w - wb) / (1 - wb)); u = rich(q['zwischen'] + (q['schulter'] - q['zwischen']) * w2, q['zwischen_seit'] + (q['seit'] - q['zwischen_seit']) * w2)
        aim('LeftArm', u); aim('LeftForeArm', u); hd = u; hr = cl - u * cl.dot(u)
    aim('LeftHand', hd); kr_handruecken('Left', hr)     # Handfläche zum Kopf (Handrücken nach außen)
    if w >= wb:     # Handgelenk gerade: Mittelhand (Handgelenk → Mittelfinger-Grundgelenk) in Verlängerung des Unterarms
        fa = (wpos('LeftHand') - wpos('LeftForeArm')).normalized()
        for _ in range(3):
            m_ = (wpos('LeftHandMiddle1') - wpos('LeftHand')).normalized(); ax_ = m_.cross(fa)
            if ax_.length < 1e-4: break
            twist('LeftHand', math.degrees(math.asin(min(1, ax_.length))) * w2, ax_.normalized())
def hipflex(ph):
    q = P['hipflex']; t = max(0.0, min(1.0, ph)); w7b_hf_kalib()
    w7b_hf_links(t); w7b_hf_rechts()
    w7b_hf_hand_huefte('Left'); w7b_hf_hand_huefte('Right'); w7b_hf_arm_hoch(t); kr_kopf(q['blick'])
def w7b_finger_eng(side):
    """Finger locker geschlossen: leicht gebeugt (wie relax_hands), in der Handebene parallel (w6a_finger_zu), dann Zeige-, Ring- und
    Kleinfinger zum Nachbarn hin, bis die Fingerspitzen etwa eine Fingerbreite auseinander liegen (sonst klaffen Lücken)"""
    for f in ('Index', 'Middle', 'Ring', 'Pinky'):
        for i in (1, 2, 3):
            pb = B(f'{side}Hand{f}{i}'); pb.rotation_mode = 'XYZ'; c = math.radians((2, 4, 3)[i - 1] * FK)
            pb.rotation_euler = (0, 0, c) if FAX == 'z' else (c, 0, 0) if FAX == 'x' else (0, c, 0); pb.rotation_mode = 'QUATERNION'
    bpy.context.view_layer.update(); w6a_finger_zu(side, 0.0)
    H_ = wpos(side + 'Hand'); n = (wpos(side + 'HandIndex1') - H_).cross(wpos(side + 'HandPinky1') - H_).normalized()
    for f, nb, soll in (('Index', 'Middle', .019), ('Ring', 'Middle', .018), ('Pinky', 'Ring', .017)):
        d_ = lambda: (wpos(f'{side}Hand{f}3', True) - wpos(f'{side}Hand{nb}3', True)).length
        g0 = d_(); twist(f'{side}Hand{f}1', 1.0, n); sg = 1.0 if d_() < g0 else -1.0; twist(f'{side}Hand{f}1', -1.0, n)
        for _ in range(25):     # Richtung einmal bestimmen, dann gradweise bis zur Sollbreite (kein Pendeln)
            g0 = d_()
            if g0 <= soll: break
            twist(f'{side}Hand{f}1', sg, n)
            if d_() > g0: twist(f'{side}Hand{f}1', -sg, n); break
    for _ in range(16):     # Daumen an die Hand: Daumenspitze zum Zeigefinger-Grundgelenk hin, bis 2 cm
        d_ = lambda: (wpos(f'{side}HandThumb3', True) - wpos(f'{side}HandIndex1')).length; g0 = d_()
        if g0 <= .02: break
        twist(f'{side}HandThumb1', 2.0, n)
        if d_() > g0: twist(f'{side}HandThumb1', -4.0, n)
def w7b_hf_haende():
    for s_ in ('Left', 'Right'): w7b_finger_eng(s_)
    if any(a_ == 'w7bdbg=1' for a_ in args):
        print('W7B dbg Spitzen', {f: round((wpos(f'LeftHand{f}3', True) - wpos('LeftHandMiddle3', True)).length * 100, 1) for f in ('Index', 'Ring', 'Pinky')})
def w7b_mw_hipflex():
    def wk(a_, b_, c_): return _w(b_ - a_, c_ - b_)
    q = P['hipflex']; hl, kl, al = wpos('LeftUpLeg'), wpos('LeftLeg'), wpos('LeftFoot'); hr, kr_, ar = wpos('RightUpLeg'), wpos('RightLeg'), wpos('RightFoot')
    pf, pd = _ach('Hips', (0, -1, 0)), _ach('Hips', (0, 0, -1)); cu, cf, cl = _ach('Spine2', (0, 0, 1)), _ach('Spine2', (0, -1, 0)), _ach('Spine2', (1, 0, 0))
    hw = lambda tt: math.degrees(math.atan2(tt.dot(pf), tt.dot(pd)))
    h = lambda n: rig.data.bones['mixamorig:' + n].head_local; pr = h('Spine') - h('Hips'); pn = wpos('Spine') - wpos('Hips')
    kipp = math.degrees(math.atan2(pn.y, pn.z)) - math.degrees(math.atan2(pr.y, pr.z))      # Becken nach hinten gekippt (+), gegen die Ruhehaltung
    S, E, W = wpos('LeftArm'), wpos('LeftForeArm'), wpos('LeftHand'); u = (E - S).normalized()
    seit = math.degrees(math.asin(max(-1, min(1, u.dot(cl)))))
    zr = wpos('RightToeBase'); hr_l = w6b_hand_luecke('Right', ['Hips', 'Spine'])
    z_ = [f'Vorn (rechts): Knie {wk(hr, kr_, ar):.0f}° (Start Soll 90), Hüfte {hw((kr_ - hr).normalized()):.0f}° gebeugt (Beckenbezug, Start Soll 90), Schienbein {math.degrees(math.atan2(ar.y - kr_.y, kr_.z - ar.z)):+.0f}° vor der Senkrechten (Start 0, Ende Soll 10–20), Knie {(ar.y - kr_.y) * 100 - (ar.y - zr.y) * 100:+.1f} cm vor (+) dem Ballen, Sohle {kr_sohle_glatt(-1) * 100:.1f} cm über der Matte',
          f'Hinten (links): Hüfte {hw((kl - hl).normalized()):+.0f}° (− = gestreckt, Ende Soll −10 bis −15), Knie und Schienbein (Haut) {lowg(["LeftLeg"], .3) * 100:+.1f} cm über der Matte (soll aufliegen, nicht einsinken), Schuh {kr_sohle_glatt(1) * 100:+.1f} cm, Oberschenkel {math.degrees(math.atan2(kl.y - hl.y, hl.z - kl.z)):+.0f}° gegen die Senkrechte (+ = Hüfte vor dem Knie)',
          f'Becken {(q["_H0"].y - wpos("Hips").y) * 100:.1f} cm nach vorn (Hüftgelenk {(q["_HL0"].y - hl.y) * 100:.1f} cm; Ende Soll 8–12), {kipp:+.0f}° aufgerichtet (gegen Ruhehaltung, Soll 5–10), Rumpf {w6b_rumpf():+.0f}° gegen aufrecht (vor +), Becken quer {math.degrees(math.atan2(hl.z - hr.z, hl.x - hr.x)):+.1f}°, gedreht {math.degrees(math.atan2(hl.y - hr.y, hl.x - hr.x)):+.1f}°',
          f'Linker Arm: Schulter {_w(u, -cu):.0f}° gebeugt (Ende Soll 160–170), {seit:+.0f}° zur Seite (+ = nach außen), Ellbogen {180 - _w(S - E, W - E):.0f}°; rechte Hand {hr_l * 100:.1f} cm von der Hüfte (soll anliegen)']
    if hr_l > .01: z_ += [f'HINWEIS rechte Hand: {hr_l * 100:.1f} cm Lücke zur Hüfte']
    return z_
# Kamera schräg von hinten links, 25° gegen die reine Seitenansicht gedreht, 6,5° von oben (Prüfrunde 3, Planer und
# Trainingswissenschaftler; bei 35° waren Rückenlinie und Becken vor dem Knie kaum lesbar): Arm seitlich am Kopf, Becken vor dem
# Knie, hinterer Oberschenkel hinter der Senkrechten und Rückenlinie (Hohlkreuz oder gerade) lesbar.
EXS['hipflex'] = dict(pose=hipflex, griff_kontakt=w7b_hf_haende, kopf_linie=True, keys=((1, 0), (72, 1), (144, 1), (192, 0)), perframe=True, wurzel=True,
                      cam=V(.906, .423, .114), zone=None, blatt=(1, 36, 108), bilder={'start': 0, 'mitte': .5, 'ende': 1}, messwerte=w7b_mw_hipflex)

# ---------------- wgs: World's Greatest Stretch (rechter Fuß vorn, linke Hand bleibt am Boden, rechter Arm dreht auf) ----------------
# Rechter Fuß flach vorn (Ballen bei y = 0), Knie knie, Schienbein schien; Hüftgelenk aus dem festen Fuß (kr_huefte_aus_bein).
# Becken kipp Grad nach vorn gekippt und gier Grad nach links gedreht, Wirbelsäule neutral, rumpf Grad aus der Senkrechten nach vorn
# und zusätzlich seit Grad nach links (der Brustkorb liegt innen neben dem rechten Knie). rumpf wird so gesucht, dass der linke
# Stützarm mit der Hand unter der Schulter fast gestreckt ist (Ellbogen arm Grad). Linkes Bein hinten gestreckt (Knie knie_h Grad),
# Ballen auf der Matte, Ferse hoch. Beide Hände flach auf der Matte unter den Schultern, Finger nach vorn.
# Aufdrehen: Spine, Spine1 und Spine2 drehen um die Gerade Beckenmitte → linkes Schultergelenk (alle um dieselbe Gerade: die
# Stützschulter bleibt stehen), zusammen dreh Grad; der rechte Arm schwenkt gestreckt um dieselbe Gerade weiter nach oben und
# endet in der Verlängerung des Stützarms. Der Kopf dreht mit und blickt zur oberen Hand.
P['wgs'] = {'fx': .1, 'aussen': 5.0, 'knie': 104.0, 'schien': 22.0, 'kipp': 45.0, 'gier': 10.0, 'seit': 14.0, 'rumpf': 75.0, 'arm': 3.0,
            'knie_h': 13.0, 'fuss_h': 60.0, 'hand_y': -.13, 'kopf_hoch': 35.0, 'fx_h': .1, 'dreh': 62.0, 'anteile': (.25, .35, .4), 'kopf_extra': 80.0, 'pol_knie': -.25}
w7b_args('wgs')
def w7b_um_gerade(name, deg, P0, d):
    """Knochen um die Weltgerade durch P0 mit Richtung d drehen (Kinder folgen)"""
    pb = B(name); bpy.context.view_layer.update(); W = rig.matrix_world @ pb.matrix
    R = Matrix.Translation(P0) @ Matrix.Rotation(math.radians(deg), 4, Vector(d).normalized()) @ Matrix.Translation(-Vector(P0))
    pb.matrix = rig.matrix_world.inverted() @ (R @ W); bpy.context.view_layer.update()
def w7b_wg_koerper():
    """Becken, Rumpf (ohne Aufdrehen) und Beine"""
    q = P['wgs']; reset(); kr_ruhe()
    fr_ = kr_fuss('Right', -q['fx'], 0, .003, q['aussen']); HR = kr_huefte_aus_bein(fr_, q['knie'], q['schien'])
    rig.rotation_euler = (0, 0, 0); rig.location = (0, 0, 0); bpy.context.view_layer.update()
    rig.location = kr_becken_ueber(fr_['A'], HR, 'Right') - wpos('Hips'); bpy.context.view_layer.update()
    twist('Hips', q['kipp'], (1, 0, 0)); twist('Hips', q['gier'], (0, 0, 1))
    kr_wirbel(Matrix.Rotation(math.radians(q['gier'] + q['seit']), 3, 'Z') @ Matrix.Rotation(math.radians(q['rumpf']), 3, 'X'))
    kr_huefte_setzen(HR, 'Right')
    kr_bein(fr_, pole=(q['pol_knie'], -1, .3))
    if '_A1' not in q: return
    ik2('LeftUpLeg', 'LeftLeg', q['_A1'], (0, -1, -.3)); fw = math.radians(q['fuss_h'])
    aim('LeftFoot', Vector((0, -math.cos(fw), -math.sin(fw)))); aim('LeftToeBase', Vector((0, -1, 0)))
def w7b_wg_hinten():
    """hinteres Fußgelenk: gestrecktes Bein (knie_h) vom linken Hüftgelenk nach hinten-unten, Ballen auf der Matte"""
    q = P['wgs']; HL = wpos('LeftUpLeg'); L = kr_beinlaenge('Left', q['knie_h']); az = q.get('_az', .14)
    dz = HL.z - az; q['_A1'] = Vector((HL.x + (q['fx_h'] - KR_RUHE['Left']['h'].x), HL.y + math.sqrt(max(0, L * L - dz * dz - (q['fx_h'] - KR_RUHE['Left']['h'].x) ** 2)), az))
def w7b_wg_haende_boden(sides=('Left', 'Right')):
    """Hände flach auf der Matte, Mitte der Handfläche hand_y hinter der Schulter (Arm leicht nach vorn geneigt, Handgelenk unter 85°);
    die Stützhand bleibt nach dem Kalibrieren fest an ihrem Platz"""
    q = P['wgs']
    for s_ in sides:
        S = wpos(s_ + 'Arm'); Z = q.get('_Z' + s_, Vector((S.x, S.y + q['hand_y'], 0)))
        kr_hand_an_flaeche(s_, Z, (Z, Vector((0, 0, 1))), finger=(0, -1, 0), pole=(1 if s_ == 'Left' else -1, .3, 0))
def w7b_wg_ellbogen(s_):
    return 180 - _w(wpos(s_ + 'Arm') - wpos(s_ + 'ForeArm'), wpos(s_ + 'Hand') - wpos(s_ + 'ForeArm'))
def w7b_wg_kalib():
    q = P['wgs']
    if '_ok' in q: return
    q['_ok'] = True; lo, hi = 60.0, 125.0
    for _ in range(10):     # Rumpfneigung: Stützarm mit der Hand unter der Schulter fast gestreckt (größere Neigung → Schulter tiefer → Ellbogen beugt)
        q['rumpf'] = (lo + hi) / 2; q.pop('_A1', None); w7b_wg_koerper(); w7b_wg_hinten()
        for _ in range(4):     # Ballen hinten auf der Matte
            w7b_wg_koerper(); g_ = kr_sohle_glatt(1)
            if abs(g_ - .002) < .0015: break
            q['_az'] = q.get('_az', .14) - (g_ - .002); w7b_wg_hinten()
        w7b_wg_haende_boden(('Left',)); e_ = w7b_wg_ellbogen('Left')
        if abs(e_ - q['arm']) < .7: break
        if e_ > q['arm']: hi = q['rumpf']
        else: lo = q['rumpf']
    q['_fd'] = 1.0
    for _ in range(3):     # Aufdrehen: Brustkorb gegen Becken am Ende genau dreh (gemessen wie im Protokoll)
        wgs(1); m_ = w7b_wg_brustdreh()
        if abs(m_ - q['dreh']) < .5: break
        q['_fd'] *= q['dreh'] / max(5.0, m_)
    print('W7B wgs Drehfaktor', round(q['_fd'], 3))
    print('W7B wgs Rumpf', round(q['rumpf'], 1), 'Ellbogen links', round(e_, 1), 'Fußgelenk hinten', [round(c, 3) for c in q['_A1']])
    w7b_wg_koerper(); w7b_wg_haende_boden(('Left',)); S = wpos('LeftArm'); q['_ZLeft'] = Vector((S.x, S.y + q['hand_y'], 0))
    q['_H0'] = wpos('Hips').copy(); q['_HR0'] = wpos('RightUpLeg').copy(); q['_HL0'] = wpos('LeftUpLeg').copy()
def w7b_wg_achse():
    M_ = (wpos('LeftUpLeg') + wpos('RightUpLeg')) / 2; return M_, (wpos('LeftArm') - M_).normalized()
def w7b_wg_kopf(w):
    """Kopf dreht mit dem Brustkorb (Kind der Wirbelsäule) und dazu um die Halsachse zur oberen Hand hin, höchstens kopf_extra Grad
    (Anteil w): Drehsinn und Winkel werden am Blick (Gesicht → rechte Hand) gesucht, je zur Hälfte Hals und Kopf"""
    q = P['wgs']
    if w <= 0: return
    ax = (wpos('Head') - wpos('Neck')).normalized(); n0 = B('Neck').matrix.copy(); h0 = B('Head').matrix.copy()
    def setz(g):
        B('Neck').matrix = n0; bpy.context.view_layer.update(); B('Head').matrix = h0; bpy.context.view_layer.update()
        if g: twist('Neck', g / 2, ax); twist('Head', g / 2, ax)
        return _w(_ach('Head', (0, -1, 0)), wpos('RightHand') - wpos('Head'))
    best = min(range(-int(q['kopf_extra']), int(q['kopf_extra']) + 1, 3), key=setz)
    if any(a_ == 'w7bdbg=1' for a_ in args) and w > .99: print('W7B dbg Kopf', {g: round(setz(g)) for g in range(-90, 91, 30)}, 'best', best)
    setz(best * w)
def wgs(ph):
    q = P['wgs']; t = max(0.0, min(1.0, ph)); w7b_wg_kalib(); w7b_wg_koerper()
    w7b_wg_haende_boden(('Right',))      # Start: rechte Hand am Boden (Richtungen merken)
    hd0, ac0, hr0 = kr_handachsen('Right'); u0 = (wpos('RightForeArm') - wpos('RightArm')).normalized(); W0z = wpos('RightHand').z
    P0, d = w7b_wg_achse(); S0 = wpos('LeftArm').copy()
    w7b_wg_haende_boden(('Left',))
    links = ['LeftArm', 'LeftForeArm', 'LeftHand'] + [f'LeftHand{f}{i}' for f in ('Index', 'Middle', 'Ring', 'Pinky', 'Thumb') for i in (1, 2, 3)]
    Wl = {n_: (rig.matrix_world @ B(n_).matrix).copy() for n_ in links}
    a = q['dreh'] * q.get('_fd', 1.0) * t
    for n_, k_ in zip(('Spine', 'Spine1', 'Spine2'), q['anteile']): w7b_um_gerade(n_, a * k_, P0, d)
    Mi = rig.matrix_world.inverted()
    for n_ in links: B(n_).matrix = Mi @ Wl[n_]; bpy.context.view_layer.update()     # Stützarm bleibt, wie er war (die Schulter liegt auf der Drehachse)
    q['_d'] = d
    ax_ = _ach('Spine2', (1, 0, 0)); twist('Neck', -q['kopf_hoch'] * .5, ax_); twist('Head', -q['kopf_hoch'] * .5, ax_)     # Kopf in Verlängerung des Rumpfs
    if t > 0:
        ziel = (wpos('LeftArm') - wpos('LeftHand')).normalized()     # Verlängerung des Stützarms
        # Schwenk um dieselbe Gerade: Winkel, bei dem der Arm dem Ziel am nächsten kommt
        u_dreh = lambda phi: Matrix.Rotation(math.radians(phi), 3, d) @ u0
        best = max(range(0, 361, 2), key=lambda phi: u_dreh(phi).dot(ziel)); re_ = (wpos('RightArm') - wpos('LeftArm')).normalized()
        tief = lambda Ph: min(u_dreh(Ph * k_ / 10).z for k_ in range(11))
        Phi = best if tief(best) >= tief(best - 360) else best - 360     # Schwenkrichtung, bei der die Hand höher bleibt (nicht durch die Matte)
        u = u_dreh(Phi * t); u = (u + (ziel - u_dreh(Phi)) * t).normalized()
        L_ = (wpos('RightHand') - wpos('RightArm')).length; S_ = wpos('RightArm'); hmin = W0z + .04 * sm(t / .15)
        if S_.z + u.z * L_ < hmin:     # Hand hebt sich zuerst von der Matte (nie hindurch)
            uz = (hmin - S_.z) / L_; uh = Vector((u.x, u.y, 0)).normalized(); u = (uh * math.sqrt(max(0, 1 - uz * uz)) + Vector((0, 0, uz))).normalized()
        aim('RightArm', u); aim('RightForeArm', u)
        cf = _ach('Spine2', (0, -1, 0)); hr1 = -cf - u * (-cf).dot(u)
        hd = (hd0 * (1 - t) + u * t).normalized(); hr = hr0 * (1 - t) + hr1.normalized() * t
        aim('RightHand', hd); kr_handruecken('Right', hr)
    w7b_wg_kopf(t)
def w7b_wg_haende():
    kr_haende_flach(('Left',)); w6a_finger_zu('Left')
    t = P['wgs'].get('_t', 0)
    w7b_finger_eng('Right')
def w7b_wg_brustdreh():
    """Schulterlinie gegen Beckenlinie, gemessen senkrecht zur Rumpfachse (Beckenmitte → Schultermitte), + = rechts nach oben"""
    M_ = (wpos('LeftUpLeg') + wpos('RightUpLeg')) / 2; ax = ((wpos('LeftArm') + wpos('RightArm')) / 2 - M_).normalized()
    s_ = wpos('RightArm') - wpos('LeftArm'); b_ = wpos('RightUpLeg') - wpos('LeftUpLeg'); s_ -= ax * s_.dot(ax); b_ -= ax * b_.dot(ax)
    return math.degrees(math.atan2(ax.dot(b_.cross(s_)), b_.dot(s_)))
def w7b_mw_wgs():
    def wk(a_, b_, c_): return _w(b_ - a_, c_ - b_)
    q = P['wgs']; hl, kl, al = wpos('LeftUpLeg'), wpos('LeftLeg'), wpos('LeftFoot'); hr, kr_, ar = wpos('RightUpLeg'), wpos('RightLeg'), wpos('RightFoot')
    pf, pd = _ach('Hips', (0, -1, 0)), _ach('Hips', (0, 0, -1)); hw = lambda tt: math.degrees(math.atan2(tt.dot(pf), tt.dot(pd)))
    SL, SR, HLd, HRd = wpos('LeftArm'), wpos('RightArm'), wpos('LeftHand'), wpos('RightHand')
    ua = (wpos('RightForeArm') - SR).normalized(); st = (SL - HLd).normalized()
    bl = lambda p_: math.degrees(math.atan2(p_.y, p_.x))
    f = _ach('Head', (0, -1, 0)); zk = (HRd - wpos('Head')).normalized()
    z_ = [f'Vorn (rechts): Knie {wk(hr, kr_, ar):.0f}° (Soll 100–115), Schienbein {math.degrees(math.atan2(ar.y - kr_.y, kr_.z - ar.z)):+.0f}° (Soll 15–25), Hüfte {hw((kr_ - hr).normalized()):.0f}° gebeugt (Beckenbezug, Soll ≤125), Sohle {kr_sohle_glatt(-1) * 100:.1f} cm über der Matte; Knie {(kr_.x - ar.x) * 100:+.1f} cm seitlich des Fußgelenks (− = außen)',
          f'Hinten (links): Knie {wk(hl, kl, al):.0f}° (Soll 0–15), Hüfte {hw((kl - hl).normalized()):+.0f}° (− = gestreckt, Soll 0 bis −10), Schuh {kr_sohle_glatt(1) * 100:.1f} cm, Ferse (Fußgelenk) {al.z * 100:.0f} cm hoch, Knie (Haut) {lowg(["LeftLeg"], .3) * 100:.0f} cm über der Matte',
          f'Becken: Höhe {(wpos("Hips").z - q["_H0"].z) * 100:+.1f} cm gegen Start, gedreht {bl(hr - hl) - bl(q["_HR0"] - q["_HL0"]):+.0f}° gegen Start (Soll ≤15), Brustkorb gegen Becken {w7b_wg_brustdreh():+.0f}° (+ = rechts nach oben, Soll Ende 45–70), Rumpfneigung {q["rumpf"]:.0f}° aus der Senkrechten',
          f'Stützarm links: Ellbogen {w7b_wg_ellbogen("Left"):.0f}°, Schulter {math.hypot(SL.x - HLd.x, SL.y - HLd.y) * 100:.1f} cm neben der Senkrechten über dem Handgelenk, Hand {lowg(HAND("Left"), .3) * 100:+.1f} cm über der Matte; Hände innen: links {(HLd.x - ar.x) * 100:+.0f} cm, rechts {(HRd.x - ar.x) * 100:+.0f} cm neben dem rechten Fußgelenk (+ = innen)',
          f'Rechter Arm: {_w(ua, Vector((0, 0, 1))):.0f}° gegen die Senkrechte, {_w(ua, st):.0f}° gegen die Verlängerung des Stützarms, Ellbogen {w7b_wg_ellbogen("Right"):.0f}°, Hand {lowg(HAND("Right"), .3) * 100:+.1f} cm über der Matte; Blick {_w(f, zk):.0f}° neben der rechten Hand']
    return z_
EXS['wgs'] = dict(pose=wgs, griff_kontakt=w7b_wg_haende, kopf_linie=True, keys=((1, 0), (24, 0), (72, 1), (96, 1), (144, 0)), perframe=True, wurzel=True,
                  cam=V(-.669, -.743, .53), zone=None, blatt=(1, 48, 84), bilder={'start': 0, 'mitte': .5, 'ende': 1}, messwerte=w7b_mw_wgs)
