"""Grounded leg placement for the rigid Blender explorer rigs."""

from math import acos, cos, pi, sin

from mathutils import Euler, Matrix, Vector


def ease(phase):
    phase = min(1, max(0, phase))
    return phase * phase * (3 - 2 * phase)


def ankle_pitch(step, support, running):
    """Roll from heel strike through flat support and push off from the forefoot."""
    strike, push_off = (-.065, .57) if running else (-.225, .43)
    if step >= support:
        return push_off + (strike - push_off) * ease((step - support) / ((1 - support) * .78))
    stance = step / support
    return strike * (1 - ease(stance / .25)) + push_off * ease((stance - .54) / .46)


def pelvis_pose(pivots, rotation, shift):
    """Move the pelvis and turn the old floor-level root about the hip joints."""
    body = pivots['body']
    center = Vector((0, 0, pivots['leg_left'].location.z))
    body.rotation_euler = rotation
    body.location = Vector(shift) + center - body.rotation_euler.to_quaternion() @ center


def place_foot(pivots, label, rise, reach, pitch):
    """Place the rolling sole in scene space and solve the two links back to the hip."""
    body = pivots['body']
    thigh, knee, ankle = (pivots[f'{part}_{label}'] for part in ('leg', 'foot', 'ankle'))
    pelvis = body.rotation_euler.to_quaternion()
    upper_length = knee.location.length
    lower_length = ankle.location.length
    ankle_height = thigh.location.z - upper_length - lower_length
    foot_yaw = .045 if thigh.location.x > 0 else -.045
    foot_rotation = Euler((pitch, 0, foot_yaw)).to_quaternion()
    contact_y = -.05 - (.165 if pitch > 0 else -.165)
    contact = foot_rotation @ Vector((0, contact_y, -ankle_height))
    target = Vector((thigh.location.x, -reach + contact_y - contact.y, rise - contact.z))
    hip = body.location + pelvis @ thigh.location
    local_ankle = pelvis.inverted() @ (target - hip)
    distance = min(upper_length + lower_length - .001,
                   max(abs(upper_length - lower_length) + .001, local_ankle.length))
    knee_bend = pi - acos((upper_length ** 2 + lower_length ** 2 - distance ** 2) / (2 * upper_length * lower_length))
    thigh_angle = acos((upper_length ** 2 + distance ** 2 - lower_length ** 2) / (2 * upper_length * distance))

    down = local_ankle.normalized()
    right = Vector((0, -1, 0)).cross(down).normalized()
    forward = down.cross(right)
    up_thigh = -(down * cos(thigh_angle) + forward * sin(thigh_angle))
    back_thigh = up_thigh.cross(right)
    thigh_rotation = Matrix((right, back_thigh, up_thigh)).transposed().to_quaternion()
    knee.rotation_euler.x = knee_bend
    thigh.rotation_euler = thigh_rotation.to_euler()
    shin_rotation = pelvis @ thigh_rotation @ knee.rotation_euler.to_quaternion()
    ankle.rotation_euler = (shin_rotation.inverted() @ foot_rotation).to_euler()
