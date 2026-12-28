(() => {
  'use strict';

  const SD = (window.SnowDay = window.SnowDay || {});

  SD.CONFIG = {
    STEP: 4,
    MIN_RADIUS: 8,
    MAX_RADIUS: 52,
    GRAVITY: 1260,
    SHATTER_SPEED: 1120,
    WALL_SHATTER_SPEED: 1150,
    BALL_SHATTER_SPEED: 920,
    SNOWMAN_BREAK_SPEED: 460,
    SNOWMAN_SHATTER_SPEED: 960,
    COLLISION_ITERATIONS: 4,
    SNOW_SINK_RATIO: 0.82,
    MAX_TIERS: 5,
    MAX_TREES: 2,
    STORAGE_KEY: 'snowy-day-state-v1',
    SNOW_LEVELS: [
      { label: 'Snow: No snow', count: 0, deposit: 0, speedScale: 0.9, windAmp: 6 },
      { label: 'Snow: Light', count: 75, deposit: 0.95, speedScale: 0.88, windAmp: 12 },
      { label: 'Snow: Normal', count: 190, deposit: 1.35, speedScale: 1.0, windAmp: 20 },
      { label: 'Snow: Blizzard', count: 420, deposit: 1.85, speedScale: 1.38, windAmp: 58 }
    ],
    SKY_MODES: [
      { key: 'plain', label: 'Sky: Plain' },
      { key: 'day', label: 'Sky: Day' },
      { key: 'dusk', label: 'Sky: Dusk' },
      { key: 'moon', label: 'Sky: Moon & clouds' }
    ],
    HATS: [
      'none',
      'bucket',
      'tophat',
      'beanie',
      'santa',
      'earmuffs',
      'ushanka',
      'elf',
      'antlers',
      'crown',
      'beret'
    ],
    HAT_COLORS: [
      '#c95b5b',
      '#8a3242',
      '#5c7da3',
      '#2c4268',
      '#2f7d64',
      '#76b8a5',
      '#c99442',
      '#8d7ab5',
      '#d9879c',
      '#455260'
    ],
    SCARF_OPTIONS: [
      null,
      '#c95b5b',
      '#8a3242',
      '#5c7da3',
      '#2c4268',
      '#2f7d64',
      '#76b8a5',
      '#c99442',
      '#8d7ab5',
      '#d9879c',
      '#455260'
    ],
    BUTTON_COLORS: ['#394654', '#c95b5b', '#5c7da3', '#2f7d64', '#c99442', '#d9879c', '#8c6849'],
    NOSES: ['carrot', 'long', 'coal', 'pinecone', 'icicle', 'none'],
    FACES: ['smile', 'happy', 'glasses', 'shades', 'serious', 'surprised'],
    ARMS: ['twigs', 'up', 'mittens', 'broom', 'lantern', 'none']
  };

  SD.state = {
    width: window.innerWidth,
    height: window.innerHeight,
    dpr: Math.min(window.devicePixelRatio || 1, 2),
    tool: 'hand', // 'hand' | 'shovel'
    skyMode: 'plain', // 'plain' | 'day' | 'dusk' | 'moon'
    snowLevel: 2, // 0: No snow, 1: Light, 2: Normal, 3: Blizzard
    time: 0,
    wind: 0,
    cursor: { x: -1000, y: -1000, active: false },

    // Heightmap (starts completely empty)
    cols: 0,
    heights: new Float32Array(0),

    flakes: [],
    particles: [],
    balls: [],
    stacks: [],
    trees: [],
    nextId: 1,

    selectedStackId: null,
    styleOpen: false,
    defaultStyle: {
      hat: 'beanie',
      hatColor: '#c95b5b',
      scarf: '#c95b5b',
      buttonColor: '#394654',
      nose: 'carrot',
      face: 'smile',
      arms: 'twigs'
    },

    pointer: {
      active: false,
      id: null,
      mode: null, // 'roll' | 'drag' | 'pull-tier' | 'drag-stack'
      ball: null,
      x: 0,
      y: 0,
      startX: 0,
      startY: 0,
      pullStack: null,
      pullIndex: -1,
      dragStack: null,
      lastX: 0,
      lastY: 0,
      offsetX: 0,
      offsetY: 0,
      history: [],
      lastTapTime: 0,
      lastTapX: 0,
      lastTapY: 0
    },

    shovel: {
      visible: false,
      active: false,
      pointerId: null,
      x: 0,
      y: 0,
      lastX: 0,
      lastY: 0,
      tilt: 0,
      load: 0,
      maxLoad: 2100,
      history: []
    },

    windTool: {
      active: false,
      pointerId: null,
      x: 0,
      y: 0,
      lastX: 0,
      lastY: 0,
      vx: 0,
      vy: 0,
      streakTimer: 0,
      streaks: []
    }
  };

  SD.pickRandom = function pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  };

  SD.createRandomStyle = function createRandomStyle() {
    return {
      hat: SD.pickRandom(SD.CONFIG.HATS),
      hatColor: SD.pickRandom(SD.CONFIG.HAT_COLORS),
      scarf: SD.pickRandom(SD.CONFIG.SCARF_OPTIONS),
      buttonColor: SD.pickRandom(SD.CONFIG.BUTTON_COLORS),
      nose: SD.pickRandom(SD.CONFIG.NOSES),
      face: SD.pickRandom(SD.CONFIG.FACES),
      arms: SD.pickRandom(SD.CONFIG.ARMS)
    };
  };
})();
