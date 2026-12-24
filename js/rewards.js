// The things a streak unlocks. All of them live inside the app, mostly in the 3D room.
// What is unlocked follows from the cleaning log, so a missed night never takes anything away.
import { state, bestStreak, cleanNights } from './store.js';

export const REWARDS = [
  { id: 'plant', days: 3, icon: '🪴', name: 'A plant for your room', text: 'It grows a little with every night you log, and never shrinks.' },
  { id: 'calm', days: 7, icon: '🏅', name: 'Calm badge and heatmap colors', text: 'Pick new colors for your squares.' },
  { id: 'pet', days: 14, icon: '🐾', name: 'A pet', text: 'It moves into your room and naps when the room is tidy.' },
  { id: 'styles', days: 21, icon: '🎨', name: 'Room styles', text: 'Wall colors, rugs and string lights.' },
  { id: 'night', days: 30, icon: '🌃', name: 'Night mode', text: 'Glowing lamps and a window with a view.' },
  { id: 'mystery', days: 45, icon: '🦆', name: 'A robot vacuum with a captain', text: 'It cleans your floor all day, with a duck in charge.', secret: true },
  { id: 'trophies', days: 60, icon: '🏆', name: 'Gold trophy shelf', text: 'It shows every badge you have earned.' },
];

// Opening the app with ?preview in the address shows everything unlocked, without changing the streak.
export const preview = new URLSearchParams(location.search).has('preview');

export const has = (id) => preview || bestStreak() >= REWARDS.find((r) => r.id === id).days;
export const nextReward = () => REWARDS.find((r) => !has(r.id));
export const unseen = () => (preview ? [] : REWARDS.filter((r) => has(r.id) && !state.seenRewards.includes(r.id)));
// A locked surprise stays a surprise.
export const shown = (r) => (r.secret && !has(r.id) ? { ...r, icon: '❔', name: 'A mystery', text: 'You find out when you get there.' } : r);

// ----- choices that come with a reward. The first option is the one used until someone picks. -----
export const OPTIONS = {
  colors: { reward: 'calm', label: 'Heatmap colors', list: [['forest', 'Forest', '#2F6B57'], ['ocean', 'Ocean', '#1F5F8B'], ['sunset', 'Sunset', '#B8433A'], ['berry', 'Berry', '#7A3B78']] },
  pet: { reward: 'pet', label: 'Pet', list: [['cat', 'Cat', '#D9924E'], ['dog', 'Dog', '#C9A06A'], ['none', 'No pet']] },
  wall: { reward: 'styles', label: 'Walls', list: [['cream', 'Cream', '#F3EFE7'], ['sage', 'Sage', '#B5CBB2'], ['sky', 'Sky', '#A9C6DF'], ['blush', 'Blush', '#E9BFB4'], ['navy', 'Navy', '#40557A']] },
  rug: { reward: 'styles', label: 'Rug', list: [['round', 'Round', '#D98E73'], ['stripes', 'Stripes', '#6E93B8'], ['forest', 'Green', '#55776A'], ['none', 'No rug']] },
  lights: { reward: 'styles', label: 'String lights', list: [['on', 'On'], ['off', 'Off']] },
  night: { reward: 'night', label: 'Night mode', list: [['evening', 'After 7 PM'], ['on', 'Always'], ['off', 'Off']] },
  view: { reward: 'night', label: 'Night window', list: [['city', 'City lights'], ['moon', 'Moon and trees']] },
};
export const pick = (key) => (OPTIONS[key].list.find(([v]) => v === state.look[key]) || OPTIONS[key].list[0])[0];
const colorOf = (key) => OPTIONS[key].list.find(([v]) => v === pick(key))[2];

const isEvening = (h = new Date().getHours()) => h >= 19 || h < 6;

// What the 3D view should add to a room.
export function decor() {
  const styles = has('styles');
  return {
    plant: has('plant') ? (preview ? Math.max(40, cleanNights()) : cleanNights()) : 0,
    pet: has('pet') && pick('pet') !== 'none' ? { kind: pick('pet'), name: state.look.petName || '' } : null,
    wall: styles ? colorOf('wall') : null,
    rug: styles && pick('rug') !== 'none' ? { kind: pick('rug'), color: colorOf('rug') } : null,
    lights: styles && pick('lights') === 'on',
    night: has('night') && (pick('night') === 'on' || (pick('night') === 'evening' && isEvening())) ? pick('view') : null, // what the window shows
    vacuum: has('mystery'),
    trophies: has('trophies') ? REWARDS.filter((r) => has(r.id)).length : 0,
  };
}
