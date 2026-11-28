"""Bake the eight game animation clips for each classic Browsercraft explorer."""

from dataclasses import dataclass
from math import cos, pi, sin, tau

from explorer_gait import ankle_pitch, ease, pelvis_pose, place_foot


SIDES = ((-1, 'left'), (1, 'right'))
DURATIONS = {'Idle': 48, 'Walk': 18, 'Run': 13, 'Jump': 19, 'Work': 9, 'Swim': 24, 'Fly': 30, 'Row': 22}


@dataclass(frozen=True)
class Manner:
    support: float
    reach: float
    lift: float
    swing: float
    sway: float
    offset: float


MANNERS = {
    'runa': Manner(.615, .335, .119, .58, .056, .006),
    'taro': Manner(.635, .355, .108, .65, .061, -.012),
    'mira': Manner(.590, .32, .135, .53, .049, .014),
}


def idle_pose(pivots, manner, phase):
    wave = sin(tau * (phase + manner.offset))
    pelvis_pose(pivots, (.025, manner.sway * wave * .16, 0),
                (manner.sway * wave * .19, 0, -.043 + wave * .009))
    pivots['upper_body'].rotation_euler = (.039 * wave, -.02 * wave, 0)
    pivots['head'].rotation_euler = (-.020 * wave, 0, .078 * sin(tau * phase - .65))
    for side, label in SIDES:
        place_foot(pivots, label, 0, side * manner.offset, 0)
        pivots[f'arm_{label}'].rotation_euler.x += .018 * wave


def stride_pose(pivots, manner, phase, running):
    wave, lead = sin(tau * phase), cos(tau * phase)
    support = manner.support - (.17 if running else 0)
    compression = cos(2 * tau * (phase - (support * .45 if running else 0)))
    roll = manner.sway * wave
    twist = manner.sway * lead * (1.41 if running else .96)
    crouch, bounce = (.128, .043) if running else (.070, .021)
    pelvis_pose(pivots, ((.089 if running else .05), roll * .80, twist),
                (-roll * (.43 if running else .61), 0, -crouch - compression * bounce))
    pivots['upper_body'].rotation_euler = ((.126 if running else .023), -roll * 1.2, -twist * 1.88)
    pivots['head'].rotation_euler = ((-.163 if running else -.051), roll * .24, twist * .62)

    for side, label in SIDES:
        step = (phase + (.5 + manner.offset if side > 0 else 0)) % 1
        swing = max(0, (step - support) / (1 - support))
        travel = 2 * ease(swing) - 1 if swing else 1 - 2 * step / support
        reach = travel * manner.reach * (1.28 if running else 1)
        rise = sin(pi * swing) * manner.lift * (1.51 if running else 1)
        place_foot(pivots, label, rise, reach, ankle_pitch(step, support, running))
        arm, hand = (pivots[f'{part}_{label}'] for part in ('arm', 'hand'))
        arm.rotation_euler.x = travel * manner.swing * (1.38 if running else .86) + .025
        arm.rotation_euler.y -= side * (.025 + .039 * abs(travel))
        hand.rotation_euler.x -= (.48 - travel * .19) if running else (.055 - travel * .07)


def row_pose(pivots, wave):
    """Keep the seat height and oar timing used by the runtime's hand correction."""
    body = pivots['body']
    body.location.z = -.405 + .016 * wave
    body.rotation_euler.x = -.10 + .085 * wave
    for side, label in SIDES:
        pivots[f'leg_{label}'].rotation_euler.x = -1.32
        pivots[f'foot_{label}'].rotation_euler.x = 1.03
        pivots[f'arm_{label}'].rotation_euler = (-.89 + .32 * wave, side * (-.44 - .08 * wave), 0)
        pivots[f'hand_{label}'].rotation_euler.x = -.47 - .22 * wave


def action_pose(pivots, clip, phase):
    lift, wave = sin(pi * phase), sin(tau * phase)
    if clip == 'Row':
        row_pose(pivots, wave)
        return
    body, chest = pivots['body'], pivots['upper_body']
    body.location.z = .011 * wave
    if clip == 'Work':
        windup = ease(phase / .38) * (1 - ease((phase - .38) / .27))
        drive = ease((phase - .35) / .24) * (1 - ease((phase - .59) / .41))
        chest.rotation_euler = (-.11 * windup + .17 * drive, 0, .23 * (windup - drive))
        pivots['arm_right'].rotation_euler.x = -1.48 * windup + .31 * drive
        pivots['hand_right'].rotation_euler.x -= .54 * windup + .11 * drive
        pivots['arm_left'].rotation_euler.x = .26 * drive - .18 * windup
        return
    for side, label in SIDES:
        arm, hand, thigh, knee = (pivots[f'{part}_{label}'] for part in ('arm', 'hand', 'leg', 'foot'))
        if clip == 'Jump':
            body.rotation_euler.x = .18 * lift
            thigh.rotation_euler.x = (-.60 + side * .18) * lift
            knee.rotation_euler.x = .80 * lift
            arm.rotation_euler.x = (-.97 + side * .14) * lift
            hand.rotation_euler.x -= .19 * lift
        elif clip == 'Swim':
            stroke = wave * side
            arm.rotation_euler = (-.94 + .67 * stroke, side * (-.75 - .21 * stroke), 0)
            hand.rotation_euler.x -= .41 * max(0, cos(tau * phase) * side)
            thigh.rotation_euler.x = .26 * stroke
            knee.rotation_euler.x = .26 * max(0, -stroke)
        elif clip == 'Fly':
            arm.rotation_euler.y = side * (-.45 + .085 * wave)
            arm.rotation_euler.x = -.08 + .11 * wave
            thigh.rotation_euler.x = -.11 + side * wave * .07


def cloth_pose(pivots, clip, phase):
    strength = {'Idle': .14, 'Walk': .60, 'Run': 1, 'Jump': .64, 'Work': .48, 'Swim': .44, 'Fly': .58, 'Row': .36}[clip]
    lagged = sin(tau * phase - .64)
    for side, key in ((0, 'cloth'), (-1, 'cloth_left'), (1, 'cloth_right')):
        piece = pivots.get(key)
        if piece is not None:
            piece.rotation_euler = (strength * (.037 + .15 * lagged), strength * side * .039 * lagged,
                                    strength * .073 * cos(tau * phase - .52))


def pose(pivots, name, clip, phase):
    """Apply one frame of a named action to every moving object in the rig."""
    for obj in pivots.values():
        obj.rotation_euler = (0, 0, 0)
    pivots['body'].location = (0, 0, 0)
    for side, label in SIDES:
        pivots[f'arm_{label}'].rotation_euler = (.02, side * -.085, 0)
        pivots[f'hand_{label}'].rotation_euler.x = -.18
    manner = MANNERS[name]
    if clip == 'Idle':
        idle_pose(pivots, manner, phase)
    elif clip in ('Walk', 'Run'):
        stride_pose(pivots, manner, phase, clip == 'Run')
    else:
        action_pose(pivots, clip, phase)
    cloth_pose(pivots, clip, phase)


def animations(scene, pivots, name):
    """Bake named NLA tracks that the GLB exporter combines into the game clips."""
    scene.render.fps = 24
    for clip, duration in DURATIONS.items():
        for frame in range(duration + 1):
            pose(pivots, name, clip, frame / duration)
            for obj in pivots.values():
                obj.keyframe_insert(data_path='rotation_euler', frame=frame + 1)
                if obj is pivots['body']:
                    obj.keyframe_insert(data_path='location', frame=frame + 1)
        for obj in pivots.values():
            data = obj.animation_data
            action = data.action
            action.name = f'{clip} · {obj.name}'
            track = data.nla_tracks.new()
            track.name = clip
            track.strips.new(clip, 1, action)
            track.mute = True
            data.action = None
    pose(pivots, name, 'Idle', 0)
    scene.frame_set(1)
