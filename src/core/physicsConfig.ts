/**
 * Centralized Movement, Gravity, Two-Stage Sprint, Fixed Timestep, and Camera Configuration.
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
  /** Controlled Stage-1 base max run speed (px/s) — ~41% slower than original 465 px/s for precise platforming */
  BASE_MAX_RUN_SPEED: 275,
  /** Stage-2 turbo sprint top speed (px/s) built smoothly during sustained directional runs */
  SPRINT_MAX_SPEED: 375,
  /** Continuous run hold time (seconds) before Stage-2 sprint begins ramping up */
  SPRINT_DELAY_SECONDS: 0.6,
  /** Duration (seconds) to smoothly ramp from BASE_MAX_RUN_SPEED to SPRINT_MAX_SPEED */
  SPRINT_RAMP_SECONDS: 0.65,
  /** Decay rate (seconds) for sprint charge when releasing input or turning */
  SPRINT_DECAY_RATE: 3.5,

  /** Horizontal ground acceleration (px/s²) — lowered for fine micro-adjustments on ledges */
  GROUND_ACCEL: 1380,
  /** Horizontal ground deceleration / friction (px/s²) — increased for crisp, non-slippery stops */
  GROUND_DECEL: 2850,
  /** Turnaround skid deceleration (px/s²) when reversing direction on ground */
  GROUND_SKID_DECEL: 4200,
  /** Crouch slide friction (px/s²) so crouching stops cleanly without sliding off platforms */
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

  /** Vertical spring upward velocity (px/s) — reaches ~7.9 tiles for upper canopy routes */
  SPRING_UP_VY: -1160,
  /** Diagonal spring horizontal launch velocity (px/s) — cleanly clears Crystal Canyon */
  SPRING_DIAG_VX: 580,
  /** Diagonal spring vertical launch velocity (px/s) */
  SPRING_DIAG_VY: -1020,
} as const;

export const CAMERA_CONFIG = {
  /**
   * Logical vertical viewport height (px).
   * Increased ~18% from 528 -> 624 to zoom out for wider field of view on iPhone landscape screens.
   */
  TARGET_LOGICAL_HEIGHT: 624,
  /** Horizontal deadzone half-width around the player (px); total deadzone = 92px */
  DEADZONE_HALF_WIDTH: 46,
  /** Vertical deadzone above focus anchor (px) so small hops don't bob the camera */
  DEADZONE_UP: 44,
  /** Vertical deadzone below focus anchor (px) */
  DEADZONE_DOWN: 54,

  /** Subtle base horizontal look-ahead distance in facing direction (px) */
  LOOK_AHEAD_BASE: 42,
  /** Additional look-ahead distance smoothly added only while sprinting fast (px) */
  LOOK_AHEAD_SPRINT_EXTRA: 56,
  /** Brief grace delay (seconds) after changing facing direction before look-ahead shifts */
  LOOK_AHEAD_TURN_DELAY: 0.22,
  /** Look-ahead interpolation rate (lower = smoother, gradual transition without snapping) */
  LOOK_AHEAD_SMOOTH: 2.1,

  /** Soft horizontal camera follow smoothing factor (1/s) */
  FOLLOW_SMOOTH_X: 4.6,
  /** Soft vertical camera follow smoothing factor (1/s) */
  FOLLOW_SMOOTH_Y: 3.4,

  /** Slight downward camera offset when crouching (px) */
  CROUCH_PEEK_OFFSET: 32,
  /** Crouch vertical offset smoothing factor */
  CROUCH_SMOOTH: 2.8,
  /** Vertical player framing anchor ratio (0.5 = center, >0.5 places player slightly lower for sky visibility) */
  VERTICAL_ANCHOR_RATIO: 0.56,
} as const;
