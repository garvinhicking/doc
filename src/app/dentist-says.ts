import type { Guest } from '../core/game';
import { COMPLAINTS, OBSTACLE_TEXT } from '../render/scene';

/** What somebody for the dentist says, as far as they can speak. */
export const dentistSays = ({ teeth, obstacle }: { readonly teeth: readonly { readonly problem: Guest['teeth'][number]['problem'] }[]; readonly obstacle: { readonly id: keyof typeof OBSTACLE_TEXT } | null }): string =>
  (obstacle ? OBSTACLE_TEXT[obstacle.id].mumble : COMPLAINTS[teeth.find((t) => t.problem)!.problem!]);
