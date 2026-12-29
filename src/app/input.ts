import { LOUPE, LOUPE_RADIUS } from '../core/fine';
import { type Game, isAwayFromTray, neededTool, atGlass } from '../core/game';
import { MIRROR_TABS, MIRROR_VIEWS, TAB_RADIUS } from '../core/mirror';
import { CLOSE_BUTTON } from '../render/games';
import { HELPER_HOME, type HelperId, helperAt } from '../core/assistant';
import { type Surprise, germUnder } from '../core/surprises';
import { TONGUE, TOOTH_COUNT, spotBox, toFace } from '../core/geometry';
import { type GreetingId, greetingAt } from '../core/greetings';
import { isOnObstacle } from '../core/obstacles';
import type { ToolId } from '../core/content';
import { LAMP_RADIUS, type Layout, contains, onTray } from '../render/layout';
import type { Aim } from './options';
import type { Trigger } from './trigger';
import type { Camera } from '../render/camera';
import { type Panel, boxAt, handleAt, movable } from '../render/panels';
import type { RailScroll } from '../render/rail';

import { type SwitchDrag, dimLevel, togglesOnRelease } from './switches';

const TAP_DISTANCE = 14;
const SLOPPY_TAP = 60;
const TAP_MS = 350;
const DOUBLE_TAP_MS = 450;
/** So far a finger on a grip may slip before the panel moves. */
const GRIP_PIXELS = 10;
/** A finger that stays longer on a button beside the work means the work. */
const WORK_MS = 180;
/** So far a finger on the shelf may slip before it scrolls. */
const SCROLL_PIXELS = 14;
/** So far sideways it has to go to pull a tool off the shelf. */
const PULL_PIXELS = 20;
/** Whoever has scrolled already must leave the shelf clearly. */
const LEAVE_PIXELS = 44;

/** Below this height a touch on the upper lamp grabs the hat behind it. */
const HAT_FROM = 95;

type Gesture =
  | { kind: 'lamp'; lamp: number; startX: number; startY: number; offsetX: number; offsetY: number; moved: boolean; byBeam: boolean }
  | { kind: 'switch'; lamp: number; startX: number; startY: number; level: number; drag: SwitchDrag }
  | { kind: 'bib'; startX: number; startY: number; moved: boolean; distance: number }
  | { kind: 'greeting'; id: GreetingId; startX: number; startY: number; lastX: number; lastY: number; distance: number }
  | { kind: 'obstacle'; startX: number; startY: number; distance: number }
  /** Finger on the shelf: up and down scrolls, sideways or a tap takes the tool. */
  | { kind: 'rail'; tool: ToolId | null; sign: boolean; startX: number; startY: number; lastY: number; lastAt: number; scrolling: boolean; touch: boolean; from: number }
  | { kind: 'panel'; panel: Panel; startX: number; startY: number; moved: boolean }
  /** `sign` is set when the finger landed on the sign that puts the tool away. */
  /** `tap` is set while a finger on some button may still mean that one instead of the work beside it. */
  | { kind: 'tool'; touch: boolean; tap?: { x: number; y: number; at: number }; sign?: { x: number; y: number; at: number } };

export interface InputHost {
  game: Game;
  layout(): Layout;
  rail: RailScroll;
  /** Turns places on the screen into places on the patient. */
  camera: Camera;
  /** Where the tip is, seen from a finger at this height of the screen. */
  aim(fingerY: number): Aim;
  trigger: Trigger;
  /** Pixels per scene unit. */
  scale(): number;
  /** The hand moves aside once a finger lets go. */
  onRest(resting: boolean): void;
  /** A panel follows the finger, stays where it is let go, or goes back to its place. */
  carryPanel(panel: Panel, dx: number, dy: number): void;
  dropPanel(): void;
  cancelPanel(): void;
  resetPanel(panel: Panel): void;
  /** The counter was tapped, or the list that belongs to it. */
  onList(): void;
  isOnList(x: number, y: number): boolean;
  /** A finger came down on the open list. */
  onListTap(x: number, y: number): void;
  /** The box that shows its grip. */
  shownGrip: Panel | null;
  /** Shows a switch being pulled or turned; null when released. */
  onSwitch(lamp: number, drag: SwitchDrag | null): void;
  /** Turns the pages of the photo wall. */
  onWallTurn(direction: 1 | -1): void;
  /** The button at the party. */
  onNext(): void;
  onFinish(): void;
  onKeep(): void;
  /** The note was tapped; returns whether it can be read aloud. */
  onNote(): boolean;
  /** Opens or closes a patient file on the wall; returns whether the tap was used. */
  onWallTap(x: number, y: number): boolean;
  /** The fresh photo at the party was tapped. */
  isOnPhoto(x: number, y: number): boolean;
  /** Client pixels to scene coordinates with the origin at the top centre. */
  toScene(x: number, y: number): { x: number; y: number };
}

/** Translates pointer events into game commands. One finger is active at a time. */
export function attachInput(target: HTMLElement, host: InputHost): { follow(): void; tick(now: number): void; press(): void } {
  const { game, trigger } = host;
  let pointer: number | null = null;
  let gesture: Gesture | null = null;
  /** Fingers of the assisting player, apart from the leading one. */
  const assistants = new Map<number, { helper: HelperId; dx: number; dy: number }>();

  /** A second finger on the shelf, while the first one works. */
  let second: (Extract<Gesture, { kind: 'rail' }> & { id: number }) | null = null;

  const grabRail = (e: PointerEvent, x: number, y: number): Extract<Gesture, { kind: 'rail' }> => {
    const layout = host.layout();
    const { active } = game.state.tool;
    const sign = active !== null && ![...layout.slots, ...layout.pins].some((entry) => entry.tool === active) && contains(layout.sign, x, y);
    // A tap on the gliding shelf only stops it.
    const moving = host.rail.grab();
    const tool = moving || sign ? null : layout.slots.find((entry) => contains(entry.rect, x, y))?.tool ?? null;
    return { kind: 'rail', tool, sign, startX: x, startY: y, lastY: y, lastAt: e.timeStamp, scrolling: false, touch: e.pointerType === 'touch', from: host.rail.position };
  };

  /** The last tap on a grip; a second one puts the panel back. */
  let lastGrip: { panel: Panel | null; at: number } = { panel: null, at: 0 };

  /** Where the finger with the tool was last, on the screen. */
  let finger = { x: 0, y: 0 };

  /** Moves the tip to where the finger wants it; a mouse points with the tip itself. */
  const point = (x: number, y: number, touch: boolean, pressed: boolean): void => {
    finger = { x, y };
    const aim = touch ? host.aim(y) : { x: 0, y: 0, lift: 0 };
    game.dispatch({ type: 'pointer', ...host.camera.toWorld({ x: x + aim.x, y: y + aim.y }), lift: (touch && trigger.on && !atGlass(game.state) ? Math.min(1, aim.lift) : aim.lift) / host.camera.zoom, down: pressed && (atGlass(game.state) || trigger.allows(touch)), ...(touch && (!trigger.on || atGlass(game.state)) && { finger: host.camera.toWorld({ x, y }) }) });
  };

  const blocked = (x: number, y: number): boolean => { const layout = host.layout(); return onTray(layout, x, y) || contains(layout.bubble, x, y); };
  /** With a chosen side the finger may well be over the tools while the tip works beside them. */
  const overTray = (x: number, y: number, touch: boolean): boolean => {
    if (game.state.closeup !== null) return false;
    const aim = touch ? host.aim(y) : null;
    const tip = aim !== null && blocked(x + aim.x, y + aim.y);
    if (aim && trigger.on) return tip;
    return blocked(x, y) && (!aim || aim.near || tip);
  };
  /** Without a finger on the patient the tool stays where it was aimed. */
  const leave = (): void => {
    const { tip, active } = game.state.tool;
    const at = host.camera.toScreen(tip);
    game.dispatch({ type: 'pointer', ...tip, ...(trigger.on && { lift: 1 }), down: trigger.alone && active !== null && (game.state.closeup !== null || !blocked(at.x, at.y)) });
  };

  /** With a chosen side: the tip is exactly where the tool in the hand is needed, wherever the finger is. */
  const isAtWork = (x: number, y: number): boolean => {
    const s = game.state;
    const { active } = s.tool;
    const aim = host.aim(y);
    if (aim.near || !active || s.phase !== 'treat' || s.obstacle || !host.layout().lit) return false;
    const tip = host.camera.toWorld({ x: x + aim.x, y: y + aim.y });
    if (s.closeup !== null) return Math.hypot(tip.x - LOUPE.x, tip.y - LOUPE.y) < LOUPE_RADIUS;
    const { mouthOpen, tongueOut, head } = s.patient;
    const face = toFace(tip, head);
    return s.teeth.some((tooth, i) => {
      if (neededTool(tooth) !== active || (i < TOOTH_COUNT && mouthOpen < 1) || (i === TONGUE && tongueOut < 1)) return false;
      const box = spotBox(i, mouthOpen);
      return Math.abs(face.x - box.x) < box.width / 2 + 16 && Math.abs(face.y - box.y) < box.height / 2 + 16;
    });
  };

  /** Buttons that react to a tap while something else goes on. */
  const tapButton = (x: number, y: number): void => {
    const layout = host.layout();
    const s = game.state;
    const { active } = s.tool;
    const order = s.phase === 'treat' && layout.lit ? layout.orders.find((entry) => contains(entry.rect, x, y)) : undefined;
    const slots = s.phase === 'treat' ? [...layout.slots, ...layout.pins] : layout.slots;
    const swap = slots.find((entry) => contains(entry.rect, x, y));
    const away = active !== null && ![...layout.slots, ...layout.pins].some((entry) => entry.tool === active);
    if (away && contains(layout.sign, x, y)) game.dispatch({ type: 'returnTool' });
    else if (swap) swapTool(swap.tool);
    else if (order) game.dispatch({ type: 'order', order: order.order });
    else if (!layout.rail && contains(layout.trayPrev, x, y)) game.dispatch({ type: 'turnTray', direction: -1 });
    else if (!layout.rail && contains(layout.trayNext, x, y)) game.dispatch({ type: 'turnTray', direction: 1 });
    else if (contains(layout.help, x, y)) game.dispatch({ type: 'help' });
  };

  const swapTool = (tool: ToolId): void => {
    const { tip, lift, finger: under, down: pressed } = structuredClone(game.state.tool);
    game.dispatch(game.state.tool.active === tool ? { type: 'returnTool' } : { type: 'takeTool', tool });
    game.dispatch({ type: 'pointer', ...tip, lift, down: pressed && !trigger.on, ...(under && { finger: under }) });
  };

  const down = (e: PointerEvent): void => {
    // A resting thumb must not block the game; a second finger may always press buttons.
    const busy = pointer !== null && gesture !== null;
    const { x, y } = host.toScene(e.clientX, e.clientY);
    const layout = host.layout();
    const s = game.state;
    const world = host.camera.toWorld({ x, y });
    if (atGlass(s) && !s.announcing && !s.wallOpen) {
      // Only the game, the question mark and the way out.
      const { help } = layout;
      if (contains({ x: help.x - 4, y: help.y - 16, w: help.w + 8, h: help.h + 32 }, x, y)) return game.dispatch({ type: 'help' });
      if (Math.hypot(world.x - LOUPE.x - CLOSE_BUTTON.x, world.y - LOUPE.y - CLOSE_BUTTON.y) < CLOSE_BUTTON.r + 14) return game.dispatch({ type: 'closeGame' });
      if (s.mirror) for (const view of MIRROR_VIEWS) if (Math.hypot(world.x - LOUPE.x - MIRROR_TABS[view].x, world.y - LOUPE.y - MIRROR_TABS[view].y) < TAB_RADIUS + 10) return game.dispatch({ type: 'turnMirror', view });
      // A thumb resting beside the glass blocks nobody.
      if (busy || Math.hypot(world.x - LOUPE.x, world.y - LOUPE.y) > LOUPE_RADIUS + 20) return;
      pointer = e.pointerId;
      target.setPointerCapture(e.pointerId);
      gesture = { kind: 'tool', touch: e.pointerType === 'touch' };
      return point(x, y, gesture.touch, true);
    }
    const tools = s.phase === 'treat' ? [...layout.slots, ...layout.pins] : layout.slots;
    // Loose germs can be caught with any finger.
    const germ = s.announcing || s.wallOpen ? -1 : germUnder(s.surprise as Surprise | null, toFace(world, s.patient.head), s.time);
    if (germ >= 0) return game.dispatch({ type: 'tapGerm', germ });
    if (s.phase === 'treat' && layout.lit && !s.announcing && !s.wallOpen && contains(layout.counter, x, y)) return host.onList();
    if (s.phase === 'treat' && layout.lit && !s.announcing && !s.wallOpen && host.isOnList(x, y)) return host.onListTap(x, y);
    if (!busy && e.pointerType === 'touch' && !s.announcing && !s.wallOpen && isAtWork(x, y)) {
      pointer = e.pointerId;
      target.setPointerCapture(e.pointerId);
      host.onRest(false);
      host.shownGrip = null;
      const button = onTray(layout, x, y) || [layout.bubble, layout.caption, ...layout.pins.map((p) => p.rect)].some((rect) => contains(rect, x, y));
      gesture = { kind: 'tool', touch: true, ...(button && { tap: { x, y, at: e.timeStamp } }) };
      if (trigger.alone) point(x, y, true, false);
      return point(x, y, true, !button);
    }
    const loose = s.announcing || s.wallOpen ? [] : movable(s.phase, layout.lit);
    const grip = handleAt(layout, loose.filter((panel) => panel === host.shownGrip), x, y);
    if (grip) {
      if (busy) return;
      pointer = e.pointerId;
      target.setPointerCapture(e.pointerId);
      gesture = { kind: 'panel', panel: grip, startX: x, startY: y, moved: false };
      return;
    }
    // The background of a box brings its grip, everything else sends it away.
    const box = busy ? null : boxAt(layout, x, y, s.tool.active === null);
    host.shownGrip = box && loose.includes(box) ? box : null;
    // Panels may have been put on top of the note or each other.
    const covered = s.phase === 'treat' && (onTray(layout, x, y) || layout.pins.some((p) => contains(p.rect, x, y)) || (layout.lit && contains(layout.bubble, x, y)));
    const onBib = s.phase === 'lights' && !s.bib.worn && contains(layout.bib, x, y);
    const onButton = onTray(layout, x, y) || [...layout.orders, ...layout.pins].some((entry) => contains(entry.rect, x, y));
    const helper = s.phase === 'treat' && !s.announcing && !onButton ? helperAt(s.helpers, world) : null;
    if (helper) {
      // It stays where it was grabbed, so nothing jumps.
      const home = HELPER_HOME[helper];
      assistants.set(e.pointerId, { helper, dx: home.x - world.x, dy: home.y - world.y });
      target.setPointerCapture(e.pointerId);
      return game.dispatch({ type: 'moveHelper', helper, ...home });
    }
    const onNext = s.phase === 'party' && s.canContinue && [layout.next, layout.wall].some((b) => contains(b, x, y));
    if (!covered && !onBib && !onNext && !s.announcing && !s.wallOpen && s.phase !== 'title' && contains(layout.caption, x, y) && host.onNote()) return;
    if (busy) {
      if (gesture?.kind === 'panel') return;
      if (layout.rail && s.phase === 'treat' && onTray(layout, x, y)) {
        if (second || gesture?.kind === 'rail') return;
        second = { ...grabRail(e, x, y), id: e.pointerId };
        target.setPointerCapture(e.pointerId);
        return;
      }
      tapButton(x, y);
      return;
    }
    pointer = e.pointerId;
    target.setPointerCapture(e.pointerId);
    gesture = null;
    host.onRest(false);

    if (s.announcing) return game.dispatch({ type: 'beginTurn' });
    if (s.wallOpen) {
      if (host.onWallTap(x, y)) return;
      if (contains(layout.wallClose, x, y)) return game.dispatch({ type: 'closeWall' });
      if (contains(layout.finish, x, y)) return host.onFinish();
      if (contains(layout.keep, x, y)) return host.onKeep();
      if (contains(layout.wallPrev, x, y)) return host.onWallTurn(-1);
      if (contains(layout.wallNext, x, y)) return host.onWallTurn(1);
      return;
    }
    if (s.phase === 'party') {
      if (contains(layout.wall, x, y) || (!contains(layout.next, x, y) && host.isOnPhoto(x, y))) return game.dispatch({ type: 'openWall' });
      if (contains(layout.next, x, y)) host.onNext();
      return;
    }
    const { help } = layout;
    // Easier to hit than it looks.
    if (contains({ x: help.x - 4, y: help.y - 16, w: help.w + 8, h: help.h + 32 }, x, y)) return game.dispatch({ type: 'help' });
    if (layout.rail && onTray(layout, x, y)) {
      gesture = grabRail(e, x, y);
      return;
    }
    const knob = layout.lit ? -1 : layout.switches.findIndex((r) => contains(r, x, y));
    if (knob >= 0) {
      gesture = { kind: 'switch', lamp: knob, startX: x, startY: y, level: s.lamps[knob]!.level, drag: { dx: 0, dy: 0 } };
      return;
    }
    if (onBib) {
      gesture = { kind: 'bib', startX: x, startY: y, moved: false, distance: 0 };
      return;
    }
    if (contains(layout.trayPrev, x, y)) return game.dispatch({ type: 'turnTray', direction: -1 });
    if (contains(layout.trayNext, x, y)) return game.dispatch({ type: 'turnTray', direction: 1 });
    const touch = e.pointerType === 'touch';
    const slot = tools.find((entry) => contains(entry.rect, x, y));
    if (slot) {
      if (s.tool.active === slot.tool) return game.dispatch({ type: 'returnTool' });
      game.dispatch({ type: 'takeTool', tool: slot.tool });
      point(x, y, touch, false);
      if (s.tool.active === slot.tool) gesture = { kind: 'tool', touch };
      return;
    }
    if (s.phase === 'treat' && layout.lit) {
      const order = layout.orders.find((entry) => contains(entry.rect, x, y));
      if (order) return game.dispatch({ type: 'order', order: order.order });
    }
    if (s.phase === 'treat' && s.obstacle && !(s.obstacle.id === 'longBeard' && s.tool.active) && isOnObstacle(s.obstacle, toFace(world, s.patient.head))) {
      gesture = { kind: 'obstacle', startX: x, startY: y, distance: 0 };
      return;
    }
    // With a tool in the hand only the switches work, otherwise reaching for the hair turns off a lamp.
    const lampAt = s.tool.active || layout.lit ? -1 : layout.lamps.findIndex((l) => Math.hypot(x - l.x, y - l.y) < LAMP_RADIUS);
    // The upper lamp hangs in front of hats; below its shade the hat wins.
    const greeting = s.phase === 'lights' && (lampAt < 0 || (lampAt === 1 && y > HAT_FROM)) ? greetingAt(s.greetings, toFace({ x, y }, s.patient.head), { x, y }) : null;
    if (greeting && (lampAt < 0 || greeting === 'hat')) {
      gesture = { kind: 'greeting', id: greeting, startX: x, startY: y, lastX: x, lastY: y, distance: 0 };
      if (greeting === 'highfive') game.dispatch({ type: 'tapGreeting', greeting });
      return;
    }
    const beamAt = s.phase === 'lights' ? s.lamps.findIndex((l) => l.on && !l.aligned && Math.hypot(x - l.aim.x, y - l.aim.y) < 125) : -1;
    const lamp = lampAt >= 0 ? lampAt : beamAt;
    if (lamp >= 0) {
      const aim = s.lamps[lamp]!.aim;
      gesture = { kind: 'lamp', lamp, startX: x, startY: y, offsetX: lampAt < 0 ? aim.x - x : 0, offsetY: lampAt < 0 ? aim.y - y : 0, moved: false, byBeam: lampAt < 0 };
      return;
    }
    if (s.tool.active) {
      // The finger may rest on the sign while the tip works on tongue or lips above it; only a tap puts the tool away.
      const sign = isAwayFromTray(s) && contains(layout.sign, x, y) ? { x, y, at: e.timeStamp } : undefined;
      gesture = { kind: 'tool', touch, ...(sign && { sign }) };
      // Whoever comes down somewhere else with the button held begins afresh there.
      if (trigger.alone) point(x, y, touch, false);
      point(x, y, touch, true);
    } else game.dispatch({ type: 'examine', ...world });
  };

  /** Moves the shelf, or pulls a tool off it. */
  const moveRail = (g: Extract<Gesture, { kind: 'rail' }>, e: PointerEvent): void => {
    const { x, y } = host.toScene(e.clientX, e.clientY);
    const [dx, dy] = [x - g.startX, y - g.startY];
    const pixels = host.scale();
    // Tools leave the shelf towards the face, whichever side it stands on.
    const { tray } = host.layout();
    const toRight = tray.x + tray.w / 2 < 0;
    const out = toRight ? x - tray.x - tray.w : tray.x - x;
    const side = toRight ? dx : -dx;
    let pulled = g.scrolling && g !== second && out > LEAVE_PIXELS / pixels;
    if (!g.scrolling) {
      if (Math.hypot(dx, dy) < SCROLL_PIXELS / pixels) return;
      if (g.tool && g !== second && side > Math.abs(dy) * 0.9) {
        if (side < PULL_PIXELS / pixels) return;
        pulled = true;
      } else Object.assign(g, { scrolling: true, lastY: y, lastAt: e.timeStamp });
    }
    if (g.tool && pulled) {
      host.rail.undo(g.from);
      if (game.state.tool.active !== g.tool) game.dispatch({ type: 'takeTool', tool: g.tool });
      gesture = game.state.tool.active === g.tool ? { kind: 'tool', touch: g.touch } : null;
      if (gesture) point(x, y, g.touch, false);
      return;
    }
    host.rail.drag(g.lastY - y, (e.timeStamp - g.lastAt) / 1000);
    Object.assign(g, { lastY: y, lastAt: e.timeStamp });
  };

  const move = (e: PointerEvent): void => {
    const assistant = assistants.get(e.pointerId);
    if (assistant) {
      const { x, y } = host.camera.toWorld(host.toScene(e.clientX, e.clientY));
      return game.dispatch({ type: 'moveHelper', helper: assistant.helper, x: x + assistant.dx, y: y + assistant.dy });
    }
    if (second?.id === e.pointerId) return moveRail(second, e);
    if (e.pointerId !== pointer) {
      // A hovering mouse carries the tool without using it.
      if (pointer === null && e.pointerType === 'mouse' && game.state.tool.active) {
        const { x, y } = host.toScene(e.clientX, e.clientY);
        point(x, y, false, false);
      }
      return;
    }
    if (!gesture) return;
    if (gesture.kind === 'rail') return moveRail(gesture, e);
    if (gesture.kind === 'panel') {
      const { x, y } = host.toScene(e.clientX, e.clientY);
      const [dx, dy] = [x - gesture.startX, y - gesture.startY];
      gesture.moved ||= Math.hypot(dx, dy) > GRIP_PIXELS / host.scale();
      if (gesture.moved) host.carryPanel(gesture.panel, dx, dy);
      return;
    }
    const batch = e.getCoalescedEvents?.() ?? [];
    for (const sample of batch.length ? batch : [e]) {
      const { x, y } = host.toScene(sample.clientX, sample.clientY);
      if (gesture.kind === 'tool') {
        if (gesture.tap) {
          if (Math.hypot(x - gesture.tap.x, y - gesture.tap.y) < SCROLL_PIXELS / host.scale()) continue;
          delete gesture.tap;
        }
        point(x, y, gesture.touch, !overTray(x, y, gesture.touch));
      } else if (gesture.kind === 'switch') {
        gesture.drag = { dx: x - gesture.startX, dy: y - gesture.startY };
        host.onSwitch(gesture.lamp, gesture.drag);
        if (game.state.lampModel === 'dimmer' && Math.abs(gesture.drag.dx) > TAP_DISTANCE) {
          game.dispatch({ type: 'dimLamp', lamp: gesture.lamp, level: dimLevel(gesture.level, gesture.drag) });
        }
      } else if (gesture.kind === 'obstacle') {
        const [dx, dy] = [x - gesture.startX, y - gesture.startY];
        gesture.distance = Math.max(gesture.distance, Math.hypot(dx, dy));
        if (gesture.distance > TAP_DISTANCE) game.dispatch({ type: 'pullObstacle', dx: dx / host.camera.zoom, dy: dy / host.camera.zoom });
      } else if (gesture.kind === 'greeting') {
        const { id, startX, startY, lastX, lastY } = gesture;
        gesture.distance += Math.hypot(x - lastX, y - lastY);
        Object.assign(gesture, { lastX: x, lastY: y });
        if (id === 'pat') game.dispatch({ type: 'greet', greeting: id, dx: x - lastX, dy: y - lastY });
        else if (gesture.distance > TAP_DISTANCE) game.dispatch({ type: 'greet', greeting: id, dx: x - startX, dy: y - startY });
      } else if (gesture.kind === 'bib') {
        const { bib } = host.layout();
        const [dx, dy] = [x - gesture.startX, y - gesture.startY];
        gesture.distance = Math.hypot(dx, dy);
        gesture.moved ||= gesture.distance > TAP_DISTANCE;
        if (gesture.moved) game.dispatch({ type: 'moveBib', x: bib.x + bib.w / 2 + dx, y: bib.y + bib.h / 2 + dy });
      } else {
        const [dx, dy] = [x - gesture.startX, y - gesture.startY];
        gesture.moved ||= Math.hypot(dx, dy) > TAP_DISTANCE;
        // The light spot sits right under the finger.
        if (gesture.moved && !game.state.lamps[gesture.lamp]!.aligned) {
          game.dispatch({ type: 'aimLamp', lamp: gesture.lamp, x: clamp(x + gesture.offsetX, 700), y: Math.min(900, Math.max(60, y + gesture.offsetY)) });
        }
      }
    }
  };

  const up = (e: PointerEvent): void => {
    const assistant = assistants.get(e.pointerId);
    if (assistant) {
      assistants.delete(e.pointerId);
      return game.dispatch({ type: 'dropHelper', helper: assistant.helper });
    }
    if (second?.id === e.pointerId) {
      const { tool, sign, scrolling } = second;
      second = null;
      host.rail.release();
      if (scrolling || e.type !== 'pointerup') return;
      if (tool) swapTool(tool);
      else if (sign) game.dispatch({ type: 'returnTool' });
      return;
    }
    if (e.pointerId !== pointer) return;
    pointer = null;
    host.onRest(e.pointerType === 'touch');
    if (gesture?.kind === 'panel') {
      const { panel, moved } = gesture;
      if (e.type !== 'pointerup') host.cancelPanel();
      else if (moved) host.dropPanel();
      else {
        if (lastGrip.panel === panel && e.timeStamp - lastGrip.at < DOUBLE_TAP_MS) host.resetPanel(panel);
        lastGrip = { panel, at: e.timeStamp };
      }
    } else if (gesture?.kind === 'rail') {
      host.rail.release();
      const { tool, sign, scrolling, startX: x, startY, touch } = gesture;
      if (sign && !scrolling && e.type === 'pointerup') game.dispatch({ type: 'returnTool' });
      if (tool && !scrolling && e.type === 'pointerup') {
        if (game.state.tool.active === tool) game.dispatch({ type: 'returnTool' });
        else {
          game.dispatch({ type: 'takeTool', tool });
          point(x, startY, touch, false);
        }
      }
    } else if (gesture?.kind === 'lamp') {
      if (gesture.moved) game.dispatch({ type: 'releaseLamp', lamp: gesture.lamp });
      else if (!gesture.byBeam && e.type === 'pointerup') game.dispatch({ type: 'toggleLamp', lamp: gesture.lamp });
    } else if (gesture?.kind === 'switch') {
      host.onSwitch(gesture.lamp, null);
      if (e.type === 'pointerup' && togglesOnRelease(game.state.lampModel, gesture.drag)) game.dispatch({ type: 'toggleLamp', lamp: gesture.lamp });
    } else if (gesture?.kind === 'obstacle') {
      game.dispatch({ type: 'releaseObstacle' });
      if ((gesture.distance <= SLOPPY_TAP || game.state.obstacle?.id === 'longBeard') && e.type === 'pointerup') game.dispatch({ type: 'tapObstacle' });
    } else if (gesture?.kind === 'greeting') {
      game.dispatch({ type: 'releaseGreeting' });
      if (gesture.distance <= SLOPPY_TAP && e.type === 'pointerup') game.dispatch({ type: 'tapGreeting', greeting: gesture.id });
    } else if (gesture?.kind === 'bib') {
      // A tap that slipped a little still counts.
      game.dispatch(gesture.distance > SLOPPY_TAP || e.type !== 'pointerup' ? { type: 'dropBib' } : { type: 'wearBib' });
    } else if (gesture?.kind === 'tool') {
      leave();
      if (e.type === 'pointerup' && !tapped(gesture) && !atGlass(game.state)) game.dispatch({ type: 'letGo' });
      const { sign, tap } = gesture;
      if (tap && e.type === 'pointerup') tapButton(tap.x, tap.y);
      const { x, y } = host.toScene(e.clientX, e.clientY);
      if (sign && e.type === 'pointerup' && e.timeStamp - sign.at < TAP_MS && Math.hypot(x - sign.x, y - sign.y) <= TAP_DISTANCE * 2) game.dispatch({ type: 'returnTool' });
    }
    gesture = null;
  };

  target.addEventListener('wheel', (e) => {
    const { x, y } = host.toScene(e.clientX, e.clientY);
    if (host.layout().rail && onTray(host.layout(), x, y)) host.rail.push(e.deltaY / host.scale());
  }, { passive: true });
  target.addEventListener('pointerdown', down);
  target.addEventListener('pointermove', move);
  target.addEventListener('pointerup', up);
  target.addEventListener('pointercancel', up);
  // While the camera moves the tip stays under a resting finger.
  return {
    press: () => {
      if (gesture?.kind !== 'tool') { if (game.state.tool.active) leave(); } else if (!gesture.tap) point(finger.x, finger.y, gesture.touch, !overTray(finger.x, finger.y, gesture.touch));
    },
    follow: () => { if (gesture?.kind === 'tool') point(finger.x, finger.y, gesture.touch, game.state.tool.down); },
    tick: (now) => {
      if (gesture?.kind !== 'tool' || !gesture.tap || now - gesture.tap.at < WORK_MS) return;
      delete gesture.tap;
      point(finger.x, finger.y, gesture.touch, true);
    },
  };
}

/** The finger only tapped a button. */
const tapped = (gesture: Extract<Gesture, { kind: 'tool' }>): boolean => gesture.tap !== undefined;
const clamp = (v: number, limit: number): number => Math.min(limit, Math.max(-limit, v));
