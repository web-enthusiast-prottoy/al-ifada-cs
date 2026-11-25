import { cache } from "react";
import { getAuthenticatedUser } from "@/lib/auth";

export const getAdminSession = cache(() => getAuthenticatedUser());
