// Ready-made rooms to start from. Sizes and positions are in cm; furniture sizes default to FURNITURE_TYPES.
import { FURNITURE_TYPES, newId } from './store.js';

const spot = (name, ...items) => ({ name, items });

export const ROOM_TEMPLATES = {
  living: { label: 'Living room', w: 400, d: 340, furniture: [
    { type: 'tv', name: 'TV stand', x: 20, y: 0, spots: [spot('Left basket', 'Game controllers', 'Remotes')] },
    { type: 'table', name: 'Coffee table', x: 45, y: 105, spots: [spot('Tray', 'Coasters')] },
    { type: 'couch', name: 'Couch', x: 0, y: 210, spots: [spot('Arm', 'Blanket')] },
    { type: 'shelf', name: 'Bookshelf', x: 290, y: 0, spots: [spot('Shelves', 'Books', 'Games')] },
    { type: 'table', name: 'Entry table', x: 300, y: 295, w: 90, d: 40, h: 80, spots: [spot('Mail tray', 'Mail'), spot('Bowl', 'Keys', 'Wallet')] },
    { type: 'basket', name: 'Drop basket', x: 340, y: 210, spots: [spot('Drop basket', 'Things without a home yet')] },
    { type: 'door', name: 'Door', x: 200, y: 330, spots: [] },
  ] },
  bedroom: { label: 'Bedroom', w: 380, d: 340, furniture: [
    { type: 'bed', name: 'Bed', x: 55, y: 0, spots: [spot('Under the bed', 'Spare sheets')] },
    { type: 'nightstand', name: 'Nightstand', x: 5, y: 0, spots: [spot('Drawer', 'Phone charger')] },
    { type: 'desk', name: 'Desk', x: 250, y: 0, spots: [spot('Top drawer', 'Chargers', 'Cables'), spot('Desk tray', 'Papers to keep')] },
    { type: 'chair', name: 'Desk chair', x: 285, y: 70, spots: [spot('Keep clear')] },
    { type: 'dresser', name: 'Dresser', x: 0, y: 180, w: 50, d: 100, spots: [spot('Top drawers', 'Socks', 'Underwear'), spot('Bottom drawers', 'Clean clothes')] },
    { type: 'basket', name: 'Hamper', x: 130, y: 290, spots: [spot('Hamper', 'Dirty clothes')] },
    { type: 'hook', name: 'Door hook', x: 0, y: 290, w: 10, d: 40, spots: [spot('Hook', 'Wear-again clothes', 'Bag')] },
    { type: 'door', name: 'Door', x: 250, y: 330, spots: [] },
  ] },
  kitchen: { label: 'Kitchen', w: 320, d: 280, furniture: [
    { type: 'fridge', name: 'Fridge', x: 0, y: 0, spots: [spot('Shelves', 'Leftovers'), spot('Door', 'Drinks', 'Sauces')] },
    { type: 'counter', name: 'Counter', x: 75, y: 0, spots: [spot('Counter top (keep clear)'), spot('Drawer', 'Cutlery'), spot('Upper cabinet', 'Plates', 'Cups', 'Glasses')] },
    { type: 'sink', name: 'Sink', x: 170, y: 0, spots: [spot('Drying rack', 'Clean dishes'), spot('Under the sink', 'Dish soap', 'Trash bags')] },
    { type: 'stove', name: 'Stove', x: 235, y: 0, spots: [spot('Oven drawer', 'Pans', 'Baking trays')] },
    { type: 'cabinet', name: 'Pantry', x: 0, y: 190, w: 45, d: 80, spots: [spot('Shelves', 'Snacks', 'Dry food')] },
    { type: 'table', name: 'Kitchen table', x: 130, y: 140, h: 75, spots: [spot('Keep clear')] },
    { type: 'bin', name: 'Trash', x: 280, y: 90, spots: [spot('Bin', 'Trash')] },
    { type: 'bin', name: 'Recycling', x: 280, y: 130, spots: [spot('Bin', 'Recycling')] },
    { type: 'door', name: 'Door', x: 200, y: 270, spots: [] },
  ] },
  bathroom: { label: 'Bathroom', w: 240, d: 220, furniture: [
    { type: 'tub', name: 'Shower', x: 0, y: 0, spots: [spot('Caddy', 'Shampoo', 'Body wash')] },
    { type: 'toilet', name: 'Toilet', x: 190, y: 0, spots: [spot('Next to it', 'Toilet paper')] },
    { type: 'vanity', name: 'Bathroom sink', x: 0, y: 135, w: 50, d: 80, spots: [spot('Cup', 'Toothbrush', 'Toothpaste'), spot('Mirror cabinet', 'Skincare', 'Medicine'), spot('Under the sink', 'Cleaning spray')] },
    { type: 'basket', name: 'Hamper', x: 95, y: 170, spots: [spot('Hamper', 'Dirty clothes', 'Used towels')] },
    { type: 'hook', name: 'Towel hook', x: 0, y: 85, w: 10, d: 40, spots: [spot('Hook', 'Towel')] },
    { type: 'bin', name: 'Bin', x: 200, y: 80, w: 25, d: 25, h: 30, spots: [spot('Bin', 'Trash')] },
    { type: 'door', name: 'Door', x: 230, y: 130, w: 10, d: 80, spots: [] },
  ] },
  closet: { label: 'Closet', w: 260, d: 190, furniture: [
    { type: 'rod', name: 'Clothes rail', x: 40, y: 0, spots: [spot('Rail', 'Jackets', 'Shirts', 'Pants')] },
    { type: 'wallshelf', name: 'Shelf above rail', x: 40, y: 0, w: 130, d: 35, spots: [spot('Shelf', 'Hats', 'Storage box')] },
    { type: 'shelf', name: 'Closet shelf', x: 175, y: 0, w: 80, d: 35, spots: [spot('Top shelf', 'Suitcase', 'Spare blankets'), spot('Shelves', 'Sweaters', 'Jeans'), spot('Bottom shelf', 'Gym bag')] },
    { type: 'shoes', name: 'Shoe rack', x: 0, y: 65, w: 32, d: 75, spots: [spot('Racks', 'Sneakers', 'Boots')] },
    { type: 'basket', name: 'Hamper', x: 205, y: 90, spots: [spot('Hamper', 'Dirty clothes')] },
    { type: 'door', name: 'Door', x: 90, y: 180, spots: [] },
  ] },
};

// Builds fresh room and furniture records, so the same template can be used more than once.
export function fromTemplate(key, takenNames = []) {
  const t = ROOM_TEMPLATES[key];
  const roomId = newId('room');
  let name = t.label;
  for (let n = 2; takenNames.includes(name); n++) name = `${t.label} ${n}`;
  const furniture = t.furniture.map((f) => {
    const size = FURNITURE_TYPES[f.type];
    return { id: newId('f'), roomId, w: size.w, d: size.d, h: size.h, ...(size.up ? { up: size.up } : {}), ...f, spots: f.spots.map((s) => ({ ...s, items: [...s.items] })) };
  });
  return { room: { id: roomId, name, w: t.w, d: t.d }, furniture };
}
