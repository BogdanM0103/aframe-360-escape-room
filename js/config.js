/*
 * ROOM CONFIG: the ONLY file that depends on the panorama photo.
 *
 * Every spot is { yaw, pitch, distance } in degrees/metres, seen from the camera:
 *   yaw   = 0 straight ahead at start, +90 = left, -90 = right, ±180 = behind
 *   pitch = 0 horizon, +90 = straight up, -90 = straight down
 *
 * To re-place things on a new photo: open index.html?debug=1, look at the target,
 * read yaw/pitch from the overlay (or press P to log it), paste it here.
 *
 * If you prefer reading coordinates from the image file itself (u = x / width,
 * v = y / height), the conversion with sky rotation R is:
 *   yaw = R + 270 - 360 * u      pitch = 90 - 180 * v
 */
window.ROOM_CONFIG = {
  // The 4-digit exit code. Must match the digits of the clues below, in clue order.
  code: '7391',

  // Rotates the panorama so the starting view is the part of the photo you want.
  // -90 puts the centre of the image straight ahead.
  skyRotationY: -90,

  // Intro / story panel (back wall, above the projector screen).
  intro: { yaw: 0, pitch: 8, distance: 4 },

  // Arrow hinting where the exit is (to the right of the intro panel).
  arrow: { yaw: -38, pitch: 2, distance: 4 },

  // The locked exit door: padlock hotspot, label above it, outline corners.
  padlock: { yaw: -156.6, pitch: 0, distance: 5 },
  exitLabel: { yaw: -156.6, pitch: 17, distance: 5 },
  doorOutline: [
    { yaw: -149.4, pitch: 12.2 },
    { yaw: -164.7, pitch: 12.2 },
    { yaw: -164.7, pitch: -11.2 },
    { yaw: -149.4, pitch: -11.2 }
  ],
  doorOutlineDistance: 5,

  // Keypad pops up between the player and the door.
  keypad: { yaw: -156.6, pitch: 2, distance: 2.4 },

  // Success panel.
  success: { yaw: -156.6, pitch: 6, distance: 3.2 },

  // The four hidden clues (sticky notes). "label" tells the order.
  clues: [
    { digit: '7', label: '1/4', yaw: 91.8, pitch: 7, distance: 5, roll: -8 },     // on the middle window
    { digit: '3', label: '2/4', yaw: 14.4, pitch: 61, distance: 5, roll: 12 },    // ceiling, next to a light
    { digit: '9', label: '3/4', yaw: -118.8, pitch: 9, distance: 5, roll: 6 },    // on the big TV screen
    { digit: '1', label: '4/4', yaw: 34.2, pitch: -48, distance: 3.2, roll: -15 } // on the table's cable cover
  ]
};
