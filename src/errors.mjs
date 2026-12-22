export class ClinicError extends Error {
  constructor(code, status = 400) {
    super(code);
    this.code = code;
    this.status = status;
  }
}
export const fail = (code, status) => {
  throw new ClinicError(code, status);
};
export function permit(actor, allowed) {
  if (!actor || !allowed.includes(actor.role)) fail("forbidden", 403);
}
