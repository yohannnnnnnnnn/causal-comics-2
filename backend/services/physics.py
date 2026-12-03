from math import cos, radians, sin


def calculate_projectile(
    initial_velocity: float,
    angle_degrees: float,
    gravity: float,
) -> dict:
    """Calculate ideal projectile motion without air resistance."""

    if initial_velocity < 0:
        raise ValueError("Initial velocity cannot be negative.")

    if not 0 <= angle_degrees <= 90:
        raise ValueError("Angle must be between 0 and 90 degrees.")

    if gravity <= 0:
        raise ValueError("Gravity must be greater than zero.")

    angle = radians(angle_degrees)

    horizontal_velocity = initial_velocity * cos(angle)
    initial_vertical_velocity = initial_velocity * sin(angle)

    flight_time = (2 * initial_vertical_velocity) / gravity

    maximum_height = (
        initial_vertical_velocity ** 2
    ) / (2 * gravity)

    horizontal_range = horizontal_velocity * flight_time

    return {
        "initial_velocity": initial_velocity,
        "angle_degrees": angle_degrees,
        "gravity": gravity,
        "horizontal_velocity": round(horizontal_velocity, 4),
        "initial_vertical_velocity": round(
            initial_vertical_velocity, 4
        ),
        "flight_time": round(flight_time, 4),
        "time_to_apex": round(flight_time / 2, 4),
        "maximum_height": round(maximum_height, 4),
        "horizontal_range": round(horizontal_range, 4),
        "vertical_velocity_at_apex": 0.0,
    }