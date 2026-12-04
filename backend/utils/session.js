// Sign-in tokens and the "sign out other devices" switch.
//
// Each account has a tokenVersion number. Every token carries the number it was issued with (tv). Raising the
// number on the account (sign out other devices, change or reset the password) makes every older token invalid
// at once, on every device, while a fresh token with the new number keeps the current device signed in.

import jwt from "jsonwebtoken";

/** A signed login token for this person. */
export const signUserToken = (user, expiresIn = "7h") =>
  jwt.sign({ userId: user._id, tv: user.tokenVersion || 0 }, process.env.JWT_SECRET, { expiresIn });

/**
 * Was this token issued before the account's sessions were last cleared?
 * Tokens from before this feature have no tv, which counts as 0, so nobody is signed out when it is switched on.
 */
export const tokenIsCurrent = (decoded, user) => (decoded?.tv ?? 0) === (user?.tokenVersion ?? 0);
