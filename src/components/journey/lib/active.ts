/** Which part of the story is on screen (0 city, 1 flight, 2 street, 3 room), so hidden scenes can rest. */
export const stage = {
  set: 0,
  /** True while the shaders are still compiling in the background: nothing is drawn until they are ready, since
   *  drawing would make the page wait for them, frozen. */
  compiling: false,
}
