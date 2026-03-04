/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as auth from "../auth.js";
import type * as customProperties from "../customProperties.js";
import type * as dashboard from "../dashboard.js";
import type * as financial from "../financial.js";
import type * as globalTasks from "../globalTasks.js";
import type * as hours from "../hours.js";
import type * as http from "../http.js";
import type * as learnings from "../learnings.js";
import type * as meetings from "../meetings.js";
import type * as messages from "../messages.js";
import type * as notifications from "../notifications.js";
import type * as profiles from "../profiles.js";
import type * as projectTasks from "../projectTasks.js";
import type * as projects from "../projects.js";
import type * as taskComments from "../taskComments.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  auth: typeof auth;
  customProperties: typeof customProperties;
  dashboard: typeof dashboard;
  financial: typeof financial;
  globalTasks: typeof globalTasks;
  hours: typeof hours;
  http: typeof http;
  learnings: typeof learnings;
  meetings: typeof meetings;
  messages: typeof messages;
  notifications: typeof notifications;
  profiles: typeof profiles;
  projectTasks: typeof projectTasks;
  projects: typeof projects;
  taskComments: typeof taskComments;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
