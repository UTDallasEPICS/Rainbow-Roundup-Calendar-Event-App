import { obscureSignupCounts } from "./eventSignupCounts";

type Viewer = { id?: string; role?: string } | null | undefined;
type SignupCounts = Parameters<typeof obscureSignupCounts>[0];

export function isUserAdmin(viewer: Viewer): boolean {
  return viewer?.role === "SUPER" || viewer?.role === "ADMIN";
}

export function canViewUserDetails(viewer: Viewer, userId: string): boolean {
  return viewer?.id === userId || isUserAdmin(viewer);
}

export function visibleSignup<T extends SignupCounts & { userId: string }>(signup: T, viewer: Viewer) {
  return canViewUserDetails(viewer, signup.userId) ? signup : obscureSignupCounts(signup);
}

export function profilePictureUrl(profilePic: string): string {
  return /^api\/user\/[^/]+\/profile$/.test(profilePic) ? `/${profilePic}` : profilePic;
}

export function visibleUser<
  T extends { id: string; firstname: string; lastname: string; profilePic: string; SignUps?: SignupCounts[] },
>(user: T, viewer: Viewer) {
  const profilePic = profilePictureUrl(user.profilePic);
  if (canViewUserDetails(viewer, user.id)) return { ...user, profilePic };

  return {
    firstname: user.firstname,
    lastname: user.lastname,
    profilePic,
    ...(user.SignUps && { SignUps: user.SignUps.map(obscureSignupCounts) }),
  };
}

export function visibleSignupWithUser<
  T extends SignupCounts & { userId: string; User: Parameters<typeof visibleUser>[0] },
>(signup: T, viewer: Viewer) {
  const { User, ...details } = signup;
  return { ...visibleSignup(details, viewer), User: visibleUser(User, viewer) };
}
