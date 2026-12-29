export const catalog = Object.freeze({
  items: [
    { id: 'heal', hotkey: '1', price: 9, durationSec: 0, effect: '+35% Max HP' },
    { id: 'extra_stings', hotkey: '2', price: 11, durationSec: 60, effect: '+1 sting target' },
    { id: 'speed', hotkey: '3', price: 7, durationSec: 60, effect: '+10% swim speed' },
    { id: 'radar', hotkey: '4', price: 5, durationSec: 30, effect: '5 nearest enemies' },
    { id: 'magnet', hotkey: '5', price: 13, durationSec: 30, effect: 'Inverted pull radius' },
  ],
  skins: [
    { id: 'skin_cyan_default', name: 'Abyssal Cyan', price: 0, primaryHex: '#00f0ff', emissiveHex: '#0088aa' },
    { id: 'skin_solar_gold', name: 'Solar Crown', price: 25, primaryHex: '#ffd54f', emissiveHex: '#ff8f00' },
    { id: 'skin_void_violet', name: 'Void Orchid', price: 20, primaryHex: '#c77dff', emissiveHex: '#7b2cbf' },
  ],
  trails: [
    { id: 'trail_none', name: 'Default Current', price: 0, colorHex: '#00f0ff' },
    { id: 'trail_aurora', name: 'Aurora Ribbon', price: 18, colorHex: '#64ffda' },
    { id: 'trail_ember', name: 'Thermal Spark', price: 22, colorHex: '#ff7043' },
  ],
});
export default catalog;
