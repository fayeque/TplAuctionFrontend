export function playTone(context, frequency, duration, start, volume, destination, waveform) {
  const oscillator = context.createOscillator()
  const gain = context.createGain()
  oscillator.type = waveform
  oscillator.frequency.value = frequency
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(volume, start + Math.min(0.015, duration / 4))
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  oscillator.connect(gain)
  gain.connect(destination)
  oscillator.start(start)
  oscillator.stop(start + duration)
}
