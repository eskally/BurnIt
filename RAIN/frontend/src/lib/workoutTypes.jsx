import { Bike, Footprints, Mountain, Zap } from 'lucide-react';

export const WORKOUT_TYPES = {
  run: { label: 'Tek', Icon: Zap, color: '#FF7A3D' },
  walk: { label: 'Hoja', Icon: Footprints, color: '#3DDC97' },
  hike: { label: 'Pohod', Icon: Mountain, color: '#F5C84C' },
  cycle: { label: 'Kolesarjenje', Icon: Bike, color: '#4C9BFF' },
};

export const typeOf = (t) => WORKOUT_TYPES[t] || WORKOUT_TYPES.run;

export function TypeIcon({ type, size = 44 }) {
  const { Icon, color } = typeOf(type);
  return (
    <div className="type-icon" style={{ width: size, height: size, background: `${color}1f`, color }}>
      <Icon size={size * 0.45} strokeWidth={2.2} />
    </div>
  );
}
