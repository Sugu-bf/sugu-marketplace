import {
  Monitor,
  Shirt,
  UtensilsCrossed,
  Leaf,
  SprayCan,
  Home,
  Factory,
  BookOpen,
  Bath,
  Cross,
  Tag,
  type AppIcon,
} from "@/components/icons";

/**
 * Maps icon name strings to their component references.
 * Used to render dynamic sector icons from data (mocks / API).
 */
const iconMap: Record<string, AppIcon> = {
  Monitor,
  Shirt,
  UtensilsCrossed,
  Leaf,
  SprayCan,
  Home,
  Factory,
  BookOpen,
  Bath,
  Cross,
};

/**
 * Resolve an icon name string to a component.
 * Falls back to `Tag` icon if the name is unknown.
 */
export function getSectorIcon(name?: string): AppIcon {
  if (!name) return Tag;
  return iconMap[name] ?? Tag;
}
