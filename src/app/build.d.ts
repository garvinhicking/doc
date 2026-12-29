/** Number and time of the build, filled in by Vite. */
declare const __BUILD__: string;

/** The folders in plugins/space, read by scripts/obstacles.ts while building. */
declare module 'virtual:space-obstacles' {
  const obstacles: readonly { readonly id: string; readonly name: string; readonly still: boolean; readonly svg: string; readonly rich: boolean; readonly box: readonly [number, number, number, number]; readonly scale: number }[];
  export default obstacles;
}
