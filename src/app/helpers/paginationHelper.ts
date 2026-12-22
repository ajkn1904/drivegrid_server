export interface IPaginationOptions {
  page?: string | number;
  limit?: string | number;
  sortBy?: string;
  sortOrder?: string;
}

export interface IPaginationResult {
  page: number;
  limit: number;
  skip: number;
  sortBy: string;
  sortOrder: "asc" | "desc";
}

const MAX_LIMIT = 100;

const calculatePagination = (
  options: IPaginationOptions,
  allowedSortFields: readonly string[] = ["createdAt"]
): IPaginationResult => {
  const rawPage = Number(options.page);
  const rawLimit = Number(options.limit);

  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
  const limit =
    Number.isFinite(rawLimit) && rawLimit >= 1
      ? Math.min(Math.floor(rawLimit), MAX_LIMIT)
      : 10;
  const skip = (page - 1) * limit;

  const sortBy =
    options.sortBy && allowedSortFields.includes(options.sortBy)
      ? options.sortBy
      : "createdAt";
  const sortOrder: "asc" | "desc" = options.sortOrder === "asc" ? "asc" : "desc";

  return { page, limit, skip, sortBy, sortOrder };
};

export const paginationHelper = {
  calculatePagination,
};
