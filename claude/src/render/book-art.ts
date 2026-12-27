import { Rectangle } from 'pixi.js';
import { LIP_PROBLEMS, type ProblemId, TONGUE_PROBLEMS } from '../core/content';
import { Game, type GameState } from '../core/game';
import { spotBox } from '../core/geometry';
import { GUISES, GUISE_IDS, type GuiseId } from '../core/guises';
import { PHOTO_FRAME, type Snap } from './gallery';
import { PatientView } from './patient';

type Picture = ReturnType<Snap>;

/** Lets a patient settle into a pose and takes a picture of it. */
function portrait(state: GameState, frame: Rectangle, snap: Snap): Picture {
  const view = new PatientView(state.patient.look);
  for (let i = 0; i < 40; i++) view.update(state, state.time + i * 0.05, 0.05);
  const picture = snap(view.view, frame);
  view.view.destroy({ children: true });
  return picture;
}

export function guisePicture(guise: GuiseId, snap: Snap): Picture {
  const state = new Game(11 + GUISE_IDS.indexOf(guise), { guise }).state as GameState;
  Object.assign(state, { obstacle: null, greetings: [], phase: 'party', partyAt: -20, time: 5 });
  Object.assign(state.patient, { mouthOpen: 0.35, mouthWanted: true, fear: 0 });
  for (const tooth of state.teeth) tooth.healed = tooth.problem !== null;
  return portrait(state, PHOTO_FRAME, snap);
}

/** The sick spot from close by, as the child sees it in the game. */
export function problemPicture(problem: ProblemId, snap: Snap): Picture {
  const guise = GUISE_IDS.find((id) => GUISES[id].problems.includes(problem));
  const state = new Game(5, { problems: [problem], ...(guise && { guise }) }).state as GameState;
  const spot = state.teeth.findIndex((t) => t.problem === problem);
  const tongue = TONGUE_PROBLEMS.includes(problem);
  Object.assign(state, { obstacle: null, greetings: [], phase: 'treat', time: 5 });
  Object.assign(state.patient, { mouthOpen: 1, mouthWanted: true, tongueOut: tongue ? 1 : 0, tongueWanted: tongue, saliva: 0, fear: 0 });
  // Shows the crown broken off, before anything is done about it, and the loose tooth at its most crooked.
  if (problem === 'broken' || problem === 'brokenFang') state.teeth[spot]!.step = 1;
  if (problem === 'wobbly') state.time = 4.65;
  const lips = LIP_PROBLEMS.includes(problem);
  const box = spotBox(spot, 1);
  const [w, h] = tongue ? [580, 440] : lips ? [330, 250] : [240, 182];
  return portrait(state, new Rectangle((lips ? 110 : box.x) - w / 2, (tongue ? 640 : lips ? 740 : box.y) - h / 2, w, h), snap);
}
