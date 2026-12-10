import Sound from 'react-native-sound';

export type PreviewStreamType = 'notification' | 'alarm';

let activeSound: Sound | null = null;
let activePlaybackId = 0;

export const AudioService = {
  stop(): void {
    activePlaybackId += 1;
    const current = activeSound;
    activeSound = null;
    if (!current) return;

    current.stop(() => current.release());
  },

  playPreview(
    fileName: string,
    streamType: PreviewStreamType,
    onEnded?: (success: boolean) => void
  ): void {
    this.stop();
    const playbackId = activePlaybackId;
    const category = streamType === 'alarm' ? 'Alarm' : 'Playback';

    try {
      Sound.setCategory(category, false);

      const sound = new Sound(fileName, Sound.MAIN_BUNDLE, (error) => {
        if (activePlaybackId !== playbackId) {
          sound.release();
          return;
        }

        if (error) {
          activeSound = null;
          sound.release();
          onEnded?.(false);
          return;
        }

        sound.setVolume(1.0);
        sound.play((success) => {
          if (activePlaybackId === playbackId) {
            activeSound = null;
            onEnded?.(success);
          }
          sound.release();
        });
      });

      activeSound = sound;
    } catch {
      if (activePlaybackId === playbackId) {
        activeSound = null;
      }
      onEnded?.(false);
    }
  },
};
