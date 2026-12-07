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
 *
 * Current photo: IMG_7467, a wide shot placed in the middle of a 2:1 canvas with
 * blurred filler above and below. Values below were estimated from that image
 * (R = -90) and still need a visual check in index.html?debug=1.
 */
window.ROOM_CONFIG = {
  // The 4-digit exit code. Must match the digits of the clues below, in clue order.
  code: '7391',

  // Rotates the panorama so the starting view is the part of the photo you want.
  // -90 puts the centre of the image straight ahead.
  skyRotationY: -90,

  // Intro / story panel (on the hand-painted "Shelter Escape House" sign).
  intro: { yaw: 4, pitch: -2, distance: 4 },

  // Arrow hinting where the exit is (pointing at the wooden door on the right).
  arrow: { yaw: -62, pitch: 0, distance: 4 },

  // The locked exit door: padlock hotspot on the door's left edge, label above it, outline corners.
  padlock: { yaw: -62.2, pitch: -11, distance: 5 },
  exitLabel: { yaw: -62.2, pitch: 4, distance: 5 },
  doorOutline: [
    { yaw: -61.7, pitch: 37 },
    { yaw: -132, pitch: 37 },
    { yaw: -132, pitch: -6 },
    { yaw: -61.7, pitch: -6 }
  ],
  doorOutlineDistance: 5,

  // Keypad pops up between the player and the door.
  keypad: { yaw: -112, pitch: 2, distance: 2.4 },

  // Success panel.
  success: { yaw: -120.5, pitch: 6, distance: 3.2 },

  // The four hidden clues (sticky notes). "label" tells the order.
  clues: [
    { digit: '7', label: '1/4', yaw: 104.4, pitch: -15.5, distance: 5, roll: -8 },   // low on the left wooden door
    { digit: '3', label: '2/4', yaw: -13.4, pitch: 30, distance: 5, roll: 12 },     // on the ceiling, next to the hanging lamp
    { digit: '9', label: '3/4', yaw: 153.7, pitch: -15.5, distance: 5, roll: 6 },   // on the black curtain by the pumpkin figure
    { digit: '1', label: '4/4', yaw: 16.6, pitch: -31.3, distance: 3.2, roll: -15 } // on the wall below the sign
  ]
};
