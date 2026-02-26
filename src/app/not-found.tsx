import { BirdErrorScene } from "@/components/shared/bird-error-scene";

/**
 * Root 404 page — shown when no route matches.
 * Features a flock of confused birds searching for the lost page.
 */
export default function NotFound() {
  return <BirdErrorScene sceneKey="404" />;
}
