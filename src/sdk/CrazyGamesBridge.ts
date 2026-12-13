/**
 * CrazyGames SDK v3 Bridge with safe local/offline fallback.
 * Strictly handles gameplayStart/Stop, happytime, rewarded & midgame ads,
 * and automatic audio mute + simulation freeze during ad playback.
 */

interface CrazyGamesSDKv3 {
  init?: () => Promise<void>;
  environment?: string;
  game?: {
    gameplayStart?: () => void;
    gameplayStop?: () => void;
    happytime?: () => void;
    loadingStart?: () => void;
    loadingStop?: () => void;
  };
  data?: {
    getItem?: (key: string) => string | null;
    setItem?: (key: string, value: string) => void;
    removeItem?: (key: string) => void;
  };
  ad?: {
    requestAd?: (
      type: 'midgame' | 'rewarded',
      callbacks: {
        adStarted?: () => void;
        adFinished?: () => void;
        adError?: (error: unknown) => void;
      }
    ) => void;
  };
}

declare global {
  interface Window {
    CrazyGames?: {
      SDK?: CrazyGamesSDKv3;
    };
  }
}

export class CrazyGamesBridge {
  private sdkReady = false;
  private initPromise: Promise<void> | null = null;
  private isGameplayActive = false;
  private onPauseForAd: () => void;
  private onResumeFromAd: () => void;
  private adInProgress = false;

  constructor(onPauseForAd: () => void, onResumeFromAd: () => void) {
    this.onPauseForAd = onPauseForAd;
    this.onResumeFromAd = onResumeFromAd;
  }

  public init(): Promise<void> {
    if (this.initPromise) return this.initPromise;
    this.initPromise = new Promise<void>((resolve) => {
      const tryInit = async () => {
        try {
          const sdk = window.CrazyGames?.SDK;
          if (sdk && typeof sdk.init === 'function') {
            await sdk.init();
            this.sdkReady = true;
          }
        } catch {
          // Safe fallback outside CrazyGames environment
        }
        resolve();
      };

      if (window.CrazyGames?.SDK) {
        void tryInit();
      } else {
        // Wait briefly for async script tag if present
        const script = document.querySelector<HTMLScriptElement>('script[src*="crazygames-sdk-v3"]');
        if (script) {
          let done = false;
          const finish = () => {
            if (done) return;
            done = true;
            void tryInit();
          };
          script.addEventListener('load', finish, { once: true });
          script.addEventListener('error', () => {
            if (!done) {
              done = true;
              resolve();
            }
          }, { once: true });
          window.setTimeout(finish, 2500);
        } else {
          resolve();
        }
      }
    });
    return this.initPromise;
  }

  private getSDK(): CrazyGamesSDKv3 | null {
    if (!this.sdkReady) return null;
    return window.CrazyGames?.SDK ?? null;
  }

  public loadingStart(): void {
    try {
      this.getSDK()?.game?.loadingStart?.();
    } catch {
      // Ignore outside CrazyGames
    }
  }

  public loadingStop(): void {
    try {
      this.getSDK()?.game?.loadingStop?.();
    } catch {
      // Ignore outside CrazyGames
    }
  }

  public gameplayStart(): void {
    if (this.isGameplayActive) return;
    this.isGameplayActive = true;
    try {
      this.getSDK()?.game?.gameplayStart?.();
    } catch {
      // Ignore outside CrazyGames
    }
  }

  public gameplayStop(): void {
    if (!this.isGameplayActive) return;
    this.isGameplayActive = false;
    try {
      this.getSDK()?.game?.gameplayStop?.();
    } catch {
      // Ignore outside CrazyGames
    }
  }

  private lastHappytimeMs = 0;

  public happytime(): void {
    const now = Date.now();
    if (now - this.lastHappytimeMs < 2500) return;
    this.lastHappytimeMs = now;
    try {
      this.getSDK()?.game?.happytime?.();
    } catch {
      // Ignore outside CrazyGames
    }
  }

  public cloudGetItem(key: string): string | null {
    try {
      const sdk = this.getSDK();
      if (sdk?.data?.getItem) {
        return sdk.data.getItem(key) ?? null;
      }
    } catch {
      // Fallback to localStorage handled by caller
    }
    return null;
  }

  public cloudSetItem(key: string, value: string): void {
    try {
      const sdk = this.getSDK();
      if (sdk?.data?.setItem) {
        sdk.data.setItem(key, value);
      }
    } catch {
      // Safe local fallback
    }
  }

  public requestRewardedAd(onReward: () => void, onFail?: () => void): void {
    if (this.adInProgress) return;
    const sdk = this.getSDK();
    const env = sdk?.environment;

    // Outside CrazyGames (local dev/standalone preview), simulate a crisp short opt-in transition
    if (!sdk?.ad?.requestAd || env === 'disabled' || env === 'local' || !env) {
      this.adInProgress = true;
      this.onPauseForAd();
      window.setTimeout(() => {
        this.adInProgress = false;
        this.onResumeFromAd();
        onReward();
      }, 320);
      return;
    }

    this.adInProgress = true;
    let settled = false;
    const finish = (granted: boolean) => {
      if (settled) return;
      settled = true;
      this.adInProgress = false;
      this.onResumeFromAd();
      if (granted) onReward();
      else onFail?.();
    };

    try {
      sdk.ad.requestAd('rewarded', {
        adStarted: () => {
          this.onPauseForAd();
        },
        adFinished: () => {
          finish(true);
        },
        adError: () => {
          finish(false);
        },
      });
    } catch {
      finish(false);
    }
  }

  public requestMidgameAd(onComplete: () => void): void {
    if (this.adInProgress) {
      onComplete();
      return;
    }
    const sdk = this.getSDK();
    const env = sdk?.environment;
    if (!sdk?.ad?.requestAd || env === 'disabled' || env === 'local' || !env) {
      onComplete();
      return;
    }

    this.adInProgress = true;
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      this.adInProgress = false;
      this.onResumeFromAd();
      onComplete();
    };

    try {
      sdk.ad.requestAd('midgame', {
        adStarted: () => {
          this.onPauseForAd();
        },
        adFinished: () => {
          finish();
        },
        adError: () => {
          finish();
        },
      });
    } catch {
      finish();
    }
  }
}
