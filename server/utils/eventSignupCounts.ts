type SignupCounts = {
  plusOneAdults: number | null;
  plusOneKids: number | null;
};

function countGuests(signup: SignupCounts): number {
  return (signup.plusOneAdults ?? 0) + (signup.plusOneKids ?? 0);
}

export function obscureSignupCounts<T extends SignupCounts>(signup: T) {
  const { plusOneAdults, plusOneKids, ...details } = signup;
  return { ...details, totalGuests: countGuests({ plusOneAdults, plusOneKids }) };
}

export function countEventAttendees(signups: readonly SignupCounts[]): number {
  return signups.reduce((total, signup) => total + 1 + countGuests(signup), 0);
}
