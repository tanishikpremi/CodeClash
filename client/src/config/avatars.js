export const AVATARS = [
  { id: 'cyber-fox', label: 'Cyber Fox', emoji: '🦊', bg: 'from-cyan-500 to-blue-600' },
  { id: 'neon-ninja', label: 'Neon Ninja', emoji: '🥷', bg: 'from-violet-500 to-fuchsia-600' },
  { id: 'byte-bot', label: 'Byte Bot', emoji: '🤖', bg: 'from-emerald-500 to-teal-600' },
  { id: 'pixel-dragon', label: 'Pixel Dragon', emoji: '🐉', bg: 'from-amber-500 to-orange-600' },
  { id: 'quantum-cat', label: 'Quantum Cat', emoji: '🐱', bg: 'from-pink-500 to-rose-600' },
  { id: 'grid-wolf', label: 'Grid Wolf', emoji: '🐺', bg: 'from-slate-500 to-cyan-600' },
  { id: 'plasma-owl', label: 'Plasma Owl', emoji: '🦉', bg: 'from-indigo-500 to-purple-600' },
  { id: 'turbo-shark', label: 'Turbo Shark', emoji: '🦈', bg: 'from-sky-500 to-indigo-600' },
];

export function getAvatar(id) {
  return AVATARS.find((a) => a.id === id) || AVATARS[0];
}
