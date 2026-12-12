import {
  ArrowUpDown, Car, Check, CornerDownRight, DoorOpen, Droplet, Dumbbell, Fence, Flame, PlugZap, Route, Shield,
  Snowflake, Sunset, Trees, Umbrella, Warehouse, Waves, Zap, type LucideIcon,
} from 'lucide-react-native';

const ICONS: Record<string, LucideIcon> = {
  parking: Car, garage: Warehouse, balcony: Fence, terrace: Umbrella, garden: Trees, security: Shield,
  elevator: ArrowUpDown, basement: DoorOpen, servant: DoorOpen, corner: CornerDownRight, 'west-open': Sunset,
  'road-facing': Route, 'central-ac': Snowflake, heating: Flame, pool: Waves, gym: Dumbbell, ev: PlugZap,
  electricity: Zap, gas: Flame, water: Droplet,
};

export const amenityIcon = (id: string) => ICONS[id] ?? Check;
