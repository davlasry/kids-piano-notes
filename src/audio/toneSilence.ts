// Must be imported before 'tone': Tone prints a banner to the console on module load otherwise.
(globalThis as { TONE_SILENCE_LOGGING?: boolean }).TONE_SILENCE_LOGGING = true;
export {};
