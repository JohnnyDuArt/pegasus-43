// Settings copied from "Web Platform Slow 4G Mobile Check Profile" (lighthouse_settings + watched_elements).
// Every test in this folder imports them from here, so each run uses exactly the same phone and network.

export const DEFAULT_URL = 'https://johnnyduart.github.io/pegasus-43/';

export const lighthouseSettings = {
  formFactor: 'mobile',
  throttlingMethod: 'simulate',
  throttling: {
    rttMs: 150,
    throughputKbps: 1638.4,
    requestLatencyMs: 562.5,        // rttMs x 3.75, used when the real browser is slowed
    downloadThroughputKbps: 1474.56, // throughputKbps x 0.9
    uploadThroughputKbps: 675,
    cpuSlowdownMultiplier: 4,
  },
  screenEmulation: { width: 375, height: 812, deviceScaleFactor: 3, mobile: true, disabled: false },
};

export const watchedElements = {
  sizeGrid: '[data-testid="size-grid"]',
  sizeButton: '[data-testid="size-button"]',
  sizeButtonSoldOut: '[data-testid="size-button-sold-out"]',
  mainPhoto: '[data-testid="main-photo"]',
  price: '[data-testid="price"]',
};
