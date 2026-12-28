/** The only door to a game portal. Swap `mock` for a CrazyGames version later; nothing else has to change. */
export interface Platform { name: string; /** Resolves true when the player watched to the end. */ rewardedAd(why: string): Promise<boolean> }
/** Shows a clearly labelled stand-in, without loading anything from outside. */
export const mock = (show: (why: string) => Promise<boolean>): Platform => ({ name: 'mock', rewardedAd: show });
