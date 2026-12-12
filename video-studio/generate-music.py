import math
import os
import struct
import subprocess
import sys
import wave

SAMPLE_RATE = 44100
BAR_SEC = 4.0  # 60 BPM quarter-note feel, calm & modern

# Warm corporate/tech ambient progression: Cmaj9 -> Am9 -> Fmaj9 -> G6/9
PROGRESSION = [
    # (bass_hz, pad_freqs, arp_freqs)
    (65.41,  [130.81, 196.00, 246.94, 293.66, 329.63], [261.63, 329.63, 392.00, 493.88, 587.33, 493.88, 392.00, 329.63]),
    (55.00,  [110.00, 164.81, 196.00, 246.94, 261.63], [220.00, 261.63, 329.63, 392.00, 493.88, 392.00, 329.63, 261.63]),
    (87.31,  [174.61, 220.00, 261.63, 329.63, 392.00], [174.61, 261.63, 329.63, 392.00, 440.00, 392.00, 329.63, 261.63]),
    (98.00,  [196.00, 246.94, 293.66, 329.63, 440.00], [196.00, 293.66, 329.63, 440.00, 493.88, 440.00, 329.63, 293.66]),
]


def synthesize_cycle_wav(out_raw_wav: str):
    """Synthesize a seamless 16-second stereo ambient loop."""
    cycle_sec = BAR_SEC * len(PROGRESSION)
    total_samples = int(cycle_sec * SAMPLE_RATE)
    two_pi = 2.0 * math.pi

    frames = bytearray(total_samples * 4)  # 16-bit stereo

    for i in range(total_samples):
        t = i / SAMPLE_RATE
        bar_idx = int(t // BAR_SEC) % len(PROGRESSION)
        bt = t - bar_idx * BAR_SEC  # time within bar [0, BAR_SEC)
        bass_f, pad_freqs, arp_freqs = PROGRESSION[bar_idx]

        # Smooth crossfade envelope across each bar (zero clicks)
        bar_env = math.sin(math.pi * (bt / BAR_SEC)) ** 0.45

        # Gentle breathing LFO
        lfo = 0.88 + 0.12 * math.sin(two_pi * 0.25 * t)

        # Warm sub-bass
        bass = 0.19 * bar_env * math.sin(two_pi * bass_f * t)

        # Lush detuned stereo pad
        pad_l = 0.0
        pad_r = 0.0
        for k, f in enumerate(pad_freqs):
            detune = 0.28 + 0.07 * k
            w_l = math.sin(two_pi * (f - detune) * t) + 0.12 * math.sin(two_pi * 2.0 * (f - detune) * t)
            w_r = math.sin(two_pi * (f + detune) * t) + 0.12 * math.sin(two_pi * 2.0 * (f + detune) * t)
            pad_l += w_l
            pad_r += w_r
        pad_l = (pad_l / len(pad_freqs)) * 0.34 * bar_env * lfo
        pad_r = (pad_r / len(pad_freqs)) * 0.34 * bar_env * lfo

        # Soft Rhodes / felt-piano arpeggio (8 notes per bar = 0.5s each)
        step_dur = BAR_SEC / len(arp_freqs)
        step_idx = int(bt // step_dur) % len(arp_freqs)
        st = bt - step_idx * step_dur
        af = arp_freqs[step_idx]
        # Smooth attack (18ms) + exponential warm decay
        attack = min(1.0, st / 0.018)
        decay = math.exp(-st * 3.2)
        pluck = attack * decay * (
            math.sin(two_pi * af * t)
            + 0.18 * math.sin(two_pi * 2.0 * af * t) * math.exp(-st * 5.0)
        )
        pan = 0.5 + 0.28 * math.sin(step_idx * 1.1)
        arp_l = pluck * 0.16 * (1.0 - pan * 0.4)
        arp_r = pluck * 0.16 * (0.6 + pan * 0.4)

        left = max(-0.95, min(0.95, bass + pad_l + arp_l))
        right = max(-0.95, min(0.95, bass + pad_r + arp_r))

        struct.pack_into('<hh', frames, i * 4, int(left * 32767), int(right * 32767))

    with wave.open(out_raw_wav, 'wb') as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        wf.writeframes(frames)


def main():
    duration_sec = float(sys.argv[1]) if len(sys.argv) > 1 else 320.0
    studio_dir = os.path.dirname(os.path.abspath(__file__))
    audio_dir = os.path.join(studio_dir, 'audio')
    tmp_dir = os.path.join(studio_dir, '_build_tmp')
    os.makedirs(audio_dir, exist_ok=True)
    os.makedirs(tmp_dir, exist_ok=True)

    raw_loop = os.path.join(tmp_dir, 'ambient_loop_raw.wav')
    out_music = os.path.join(audio_dir, 'background_music.wav')

    synthesize_cycle_wav(raw_loop)

    fade_out_start = max(1.0, duration_sec - 3.5)
    # Warm lowpass + subtle silky reverb + smooth fade in/out
    af = (
        f"lowpass=f=2200,"
        f"aecho=0.8:0.86:55|85:0.25|0.18,"
        f"volume=0.55,"
        f"afade=t=in:st=0:d=2.5,"
        f"afade=t=out:st={fade_out_start:.2f}:d=3.5"
    )
    subprocess.run(
        [
            'ffmpeg', '-y',
            '-stream_loop', '-1',
            '-i', raw_loop,
            '-t', f'{duration_sec:.2f}',
            '-af', af,
            '-ar', '48000',
            '-ac', '2',
            out_music,
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    print(f"Background music generated: {out_music} ({duration_sec:.1f}s)")


if __name__ == '__main__':
    main()
