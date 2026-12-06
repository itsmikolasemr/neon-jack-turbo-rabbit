/**
 * Centralized Movement, Gravity, Helicopter Ears, Fixed Timestep, and Camera Configuration.
 * All pacing and game-feel values live here so tuning for iPhone & desktop is effortless.
 */

export const TIMESTEP_CONFIG = {
  /** Fixed simulation frequency (Hz) — identical speed on 60Hz, 120Hz ProMotion, and 144Hz displays */
  FIXED_HZ: 60,
  /** Fixed physics delta time in seconds (1/60s) */
  FIXED_DT: 1 / 60,
  /** Maximum frame delta clamp (seconds) to prevent physics tunneling after pauses/hitches */
  MAX_FRAME_DT: 0.05,
  /** Hard cap on simulation sub-steps per animation frame */
  MAX_STEPS_PER_FRAME: 3,
} as const;

export const MOVEMENT_CONFIG = {
  /** Controlled Stage-1 base max run speed (px/s) for precise platforming */
  BASE_MAX_RUN_SPEED: 275,
  /** Stage-2 turbo sprint top speed (px/s) built smoothly during sustained directional runs */
  SPRINT_MAX_SPEED: 375,
  /** Continuous run hold time (seconds) before Stage-2 sprint begins ramping up */
  SPRINT_DELAY_SECONDS: 0.6,
  /** Duration (seconds) to smoothly ramp from BASE_MAX_RUN_SPEED to SPRINT_MAX_SPEED */
  SPRINT_RAMP_SECONDS: 0.65,
  /** Decay rate (seconds) for sprint charge when releasing input or turning */
  SPRINT_DECAY_RATE: 3.5,

  /** Horizontal ground acceleration (px/s²) */
  GROUND_ACCEL: 1380,
  /** Horizontal ground deceleration / friction (px/s²) */
  GROUND_DECEL: 2850,
  /** Turnaround skid deceleration (px/s²) when reversing direction on ground */
  GROUND_SKID_DECEL: 4200,
  /** Crouch slide friction (px/s²) */
  CROUCH_FRICTION: 1900,

  /** Mid-air horizontal acceleration (px/s²) */
  AIR_ACCEL: 1080,
  /** Mid-air horizontal drag when releasing left/right (px/s²) */
  AIR_DECEL: 560,

  /** Downhill slope momentum assist (px/s²) */
  SLOPE_DOWN_ACCEL: 190,
  /** Uphill slope speed resistance (px/s²) */
  SLOPE_UP_DRAG: 60,

  /** Max horizontal speed allowed during turbo boost pads & diagonal spring launches (px/s) */
  BOOST_MAX_SPEED: 540,
  /** Boost pad launch horizontal speed (px/s) */
  BOOST_PAD_SPEED: 500,
} as const;

export const JUMP_CONFIG = {
  /** Base upward gravity (px/s²) */
  GRAVITY: 1780,
  /** Extra gravity multiplier while falling for crisp, readable landings */
  FALL_GRAVITY_MULTIPLIER: 1.14,
  /** Terminal fall speed clamp (px/s) */
  MAX_FALL_SPEED: 820,

  /** Primary jump upward launch velocity (px/s) — reaches ~3.6 tiles cleanly */
  JUMP_VELOCITY: -785,
  /** Upward velocity cut multiplier when releasing jump early (variable jump height) */
  JUMP_CUT_MULTIPLIER: 0.48,
  /** Forgiveness window (seconds) to still jump just after walking off a ledge */
  COYOTE_TIME: 0.1,
  /** Input buffer window (seconds) to trigger jump immediately upon landing */
  JUMP_BUFFER_TIME: 0.12,

  /** Vertical spring upward velocity (px/s) */
  SPRING_UP_VY: -1160,
  /** Diagonal spring horizontal launch velocity (px/s) */
  SPRING_DIAG_VX: 580,
  /** Diagonal spring vertical launch velocity (px/s) */
  SPRING_DIAG_VY: -1020,
} as const;

export const HELICOPTER_CONFIG = {
  /** Upward double-jump hop impulse when Helicopter Ears activate (px/s); immediately halts falling */
  LIFT_VELOCITY: -435,
  /** Maximum sustained glide duration while holding JUMP (seconds) */
  MAX_GLIDE_DURATION: 1.8,
  /** Gravity during initial brief upward lift before settling into hover glide (px/s²) */
  LIFT_GRAVITY: 1380,
  /** Heavily reduced gravity while gliding downward with spinning ears (px/s²) */
  GLIDE_GRAVITY: 380,
  /** Slow, floaty terminal descent speed while gliding (px/s) */
  GLIDE_MAX_FALL_SPEED: 110,
  /** Responsive horizontal steering acceleration while helicopter gliding (px/s²) */
  GLIDE_AIR_ACCEL: 1350,
  /** Comfortable horizontal glide speed cap (px/s) */
  GLIDE_MAX_SPEED: 295,
  /** Ear rotor spin animation speed (rad/s) */
  SPIN_SPEED: 42,
} as const;

export const CAMERA_CONFIG = {
  /**
   * Logical vertical viewport height (px).
   * Zoomed out ~18% from 528 -> 624 for wider sightlines in iPhone landscape mode.
   */
  TARGET_LOGICAL_HEIGHT: 624,

  /** Horizontal deadzone half-width around the player (px); total deadzone = 104px */
  DEADZONE_HALF_WIDTH: 52,

  /** Heavily smoothed velocity filter rate (1/s) — eliminates turnaround camera whip completely */
  VELOCITY_SMOOTH_RATE: 1.75,
  /** Maximum horizontal velocity-based look-ahead bias (px) — strictly 0 when standing or turning */
  MAX_LOOK_AHEAD: 68,

  /** Calm horizontal camera smoothing factor (1/s) */
  FOLLOW_SMOOTH_X: 4.2,
  /** Hard horizontal camera speed clamp (px/s) so viewport can never whip or jerk abruptly */
  MAX_CAMERA_SPEED_X: 450,

  /** Calm vertical camera follow rate when grounded on a platform (1/s) */
  FOLLOW_GROUND_Y: 4.0,
  /** Gentle vertical camera follow rate when airborne beyond vertical deadzone (1/s) */
  FOLLOW_AIR_Y: 2.6,
  /** Stronger vertical follow rate when falling rapidly so pits/platforms stay readable (1/s) */
  FOLLOW_FAST_FALL_Y: 6.2,
  /** Downward velocity threshold (px/s) considered a fast fall for vertical camera tracking */
  FAST_FALL_THRESHOLD: 440,
  /** Airborne upward deadzone (px) so normal jumps do not bob the camera vertically */
  AIR_DEADZONE_UP: 118,
  /** Airborne downward deadzone (px) before vertical tracking kicks in */
  AIR_DEADZONE_DOWN: 72,
  /** Hard vertical camera speed clamp (px/s) */
  MAX_CAMERA_SPEED_Y: 480,

  /** Slight downward camera offset when crouching (px) */
  CROUCH_PEEK_OFFSET: 30,
  /** Crouch vertical offset smoothing factor */
  CROUCH_SMOOTH: 2.6,
  /** Vertical player framing anchor ratio */
  VERTICAL_ANCHOR_RATIO: 0.57,
} as const;
