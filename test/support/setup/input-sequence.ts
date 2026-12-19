import { beforeEach } from "vitest";

let userSequence = 0;
let objectIdSequence = 0;

beforeEach(() => {
  userSequence = 0;
  objectIdSequence = 0;
});

const nextUserSequence = () => ++userSequence;
const nextObjectId = () => (++objectIdSequence).toString(16).padStart(24, "0");

export { nextUserSequence, nextObjectId };
