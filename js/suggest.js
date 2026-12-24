// Suggests where things go, using common habits and the furniture that is actually in the rooms.
import { state, allItems } from './store.js';
import { ROOM_TEMPLATES } from './templates.js';

// [what the item sounds like, places to try in order as [furniture type, spot name]]. The first matching line wins.
const RULES = [
  [/dirty|laundry|worn|sweaty/, [['basket', 'Hamper']]],
  [/wear.?again|jacket|coat|hoodie|backpack|\bbags?\b|tote|purse|umbrella|\bhats?\b|\bcaps?\b|scarf|belt/, [['hook', 'Hook'], ['rod', 'Rail']]],
  [/shoe|sneaker|boot|sandal|slipper/, [['shoes', 'Racks'], ['shelf', 'Bottom shelf']]],
  [/sock|underwear|boxers|\bbras?\b/, [['dresser', 'Top drawers']]],
  [/dress|suit|blazer|button.?up/, [['rod', 'Rail'], ['dresser', 'Bottom drawers']]],
  [/shirt|tee\b|pants|jeans|shorts|sweater|clothes|pajama|gym wear/, [['dresser', 'Bottom drawers'], ['rod', 'Rail']]],
  [/phone charger/, [['nightstand', 'Drawer'], ['desk', 'Top drawer']]],
  [/controller|remote/, [['tv', 'Left basket'], ['desk', 'Top drawer']]],
  [/charger|cable|cord|adapter|headphone|earbud|airpod|switch|ipad|tablet|kindle|camera|battery|batteries|usb|mouse/, [['desk', 'Top drawer'], ['tv', 'Left basket'], ['nightstand', 'Drawer']]],
  [/laptop|macbook/, [['desk', 'Desk top'], ['shelf', 'Shelves']]],
  [/pens?\b|pencil|marker|scissors|tape|stapler|notebook|sticky/, [['desk', 'Top drawer']]],
  [/\bkeys?\b|wallet|sunglasses|badge|coins?\b/, [['table', 'Bowl'], ['nightstand', 'Drawer'], ['hook', 'Hook']]],
  [/mail|letter|package|bill\b|bills/, [['table', 'Mail tray'], ['desk', 'Desk tray']]],
  [/paper|receipt|document|\bforms?\b|passport/, [['desk', 'Desk tray'], ['table', 'Mail tray']]],
  [/cookbook|book|magazine|board game|puzzle/, [['shelf', 'Shelves'], ['nightstand', 'Drawer']]],
  [/blanket|throw|pillow/, [['couch', 'Arm'], ['ottoman', 'Inside'], ['bed', 'Under the bed']]],
  [/sheet|duvet|comforter|suitcase|luggage/, [['bed', 'Under the bed'], ['shelf', 'Top shelf'], ['cabinet', 'Shelves']]],
  [/tooth|floss|razor|mouthwash/, [['vanity', 'Cup']]],
  [/medicine|pill|vitamin|skincare|lotion|sunscreen|deodorant|cologne|perfume|makeup|\bhair/, [['vanity', 'Mirror cabinet'], ['dresser', 'Top drawers']]],
  [/shampoo|conditioner|body wash|soap bar|loofah/, [['tub', 'Caddy']]],
  [/toilet paper/, [['toilet', 'Next to it']]],
  [/dish ?towel|sponge|dish soap|trash bag|dishwasher/, [['sink', 'Under the sink']]],
  [/towel/, [['hook', 'Hook'], ['shelf', 'Shelves']]],
  [/clean(ing|er)|spray|bleach|wipes|paper towel/, [['sink', 'Under the sink'], ['vanity', 'Under the sink']]],
  [/milk|leftover|cheese|egg|fruit|vegetable|yogurt|juice|soda|beer|sauce/, [['fridge', 'Shelves']]],
  [/snack|cereal|chips|pasta|\brice\b|canned|coffee|\btea\b|spice|protein/, [['cabinet', 'Shelves'], ['counter', 'Upper cabinet']]],
  [/\bpans?\b|\bpots?\b|baking/, [['stove', 'Oven drawer'], ['counter', 'Upper cabinet']]],
  [/fork|spoon|knife|knives|cutlery|silverware/, [['counter', 'Drawer']]],
  [/plate|bowl|cup|mug|glass|dish/, [['counter', 'Upper cabinet'], ['sink', 'Drying rack']]],
  [/recycl|cardboard|\bcans?\b/, [['bin', 'Bin', /recycl/i], ['bin', 'Bin']]],
  [/trash|garbage|wrapper|tissue|junk/, [['bin', 'Bin']]],
];
// Pieces of these types can be very different things, so the spot or the name has to fit too.
const PICKY = { table: /entry|hall|console/i, basket: /hamper|laundry/i };

const spotIndex = (f, name) => f.spots.findIndex((s) => s.name.toLowerCase() === name.toLowerCase());

// Returns { furniture, room, spot } for an item, or null when there is no good guess.
export function suggestHome(item) {
  const rule = RULES.find(([re]) => re.test(item.toLowerCase()));
  if (!rule) return null;
  for (const [type, spot, named] of rule[1]) {
    const pieces = state.furniture.filter((f) => f.type === type && (!named || named.test(f.name)));
    const f = pieces.find((x) => spotIndex(x, spot) >= 0) || pieces.find((x) => !PICKY[type] || PICKY[type].test(x.name));
    if (f) return { furniture: f, spot, room: state.rooms.find((r) => r.id === f.roomId) };
  }
  return null;
}

// Puts an item in a spot, adding the spot if the piece doesn't have it yet.
export function giveHome(s, furnitureId, spot, item) {
  const f = s.furniture.find((x) => x.id === furnitureId);
  if (!f) return;
  const i = spotIndex(f, spot);
  if (i >= 0) f.spots[i].items.push(item); else f.spots.push({ name: spot, items: [item] });
}

// Things that often live on this type of furniture and have no home anywhere yet.
export function ideasFor(f, max = 6) {
  const homed = new Set(allItems().map((x) => x.item.toLowerCase()));
  const pieces = Object.values(ROOM_TEMPLATES).flatMap((t) => t.furniture).filter((p) => p.type === f.type);
  const same = pieces.filter((p) => p.name === f.name), out = [];
  for (const p of same.length ? same : pieces) for (const s of p.spots) for (const item of s.items) {
    if (homed.has(item.toLowerCase())) continue;
    homed.add(item.toLowerCase());
    out.push({ spot: s.name, item });
  }
  return out.slice(0, max);
}
