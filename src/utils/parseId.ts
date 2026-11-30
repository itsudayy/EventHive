import { AppError } from "./AppError";

export const parseId = (rawId: string | string[] | undefined): number => {
  if (typeof rawId !== "string" || !/^\d+$/.test(rawId)) {
    throw new AppError(400, "Invalid ID");
  }
  const id = Number(rawId);
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new AppError(400, "Invalid ID");
  }
  return id;
};
