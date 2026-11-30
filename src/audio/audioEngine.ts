export class MicrophoneError extends Error {}

/** Software gain applied to the mic signal before analysis. */
export const INPUT_GAIN = 10;

/** Owns the shared AudioContext and the microphone analyser used for pitch detection. */
export class AudioEngine {
  private constructor(
    readonly context: AudioContext,
    readonly analyser: AnalyserNode,
    private readonly stream: MediaStream,
  ) {}

  /** Must be called from a user gesture (tap) so mobile browsers allow audio + mic. */
  static async start(): Promise<AudioEngine> {
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      throw new MicrophoneError(
        'Microphone access needs a secure connection. Open the app via https:// (npm run dev:phone) or http://localhost.',
      );
    }
    // Create the context synchronously inside the gesture (required on iOS).
    const context = new AudioContext();
    try {
      void context.resume();
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
      const analyser = context.createAnalyser();
      analyser.fftSize = 4096;
      analyser.smoothingTimeConstant = 0;
      // Echo cancellation / noise suppression / auto gain are off (they mangle sustained notes),
      // which leaves laptop and phone mics very quiet — so boost the signal in software.
      const boost = context.createGain();
      boost.gain.value = INPUT_GAIN;
      context.createMediaStreamSource(stream).connect(boost);
      boost.connect(analyser);
      await context.resume();
      return new AudioEngine(context, analyser, stream);
    } catch (err) {
      void context.close();
      throw new MicrophoneError(describeMicError(err));
    }
  }

  stop(): void {
    this.stream.getTracks().forEach((t) => t.stop());
    void this.context.close();
  }
}

function describeMicError(err: unknown): string {
  const name = err instanceof DOMException ? err.name : '';
  if (name === 'NotAllowedError' || name === 'SecurityError')
    return 'Microphone permission was denied. Allow microphone access in your browser settings and try again.';
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'No microphone was found on this device.';
  if (name === 'NotReadableError') return 'The microphone is in use by another app.';
  return `Could not start the microphone${err instanceof Error ? `: ${err.message}` : '.'}`;
}
