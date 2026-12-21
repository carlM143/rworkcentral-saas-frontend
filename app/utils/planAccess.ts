/** True when the tenant's plan blocks this privilege (`module:name`). */
export const isPlanDenied = (
  denied: readonly string[] | undefined,
  module: string,
  name: string,
): boolean => Array.isArray(denied) && denied.includes(`${module}:${name}`)

/** True when the plan includes the module; no plan list (null/undefined) = everything. */
export const planIncludes = (
  planModules: readonly string[] | null | undefined,
  module: string,
): boolean => !Array.isArray(planModules) || planModules.includes(module)

/** Plan module an employee-portal path needs beyond Employee Portal, or null. */
export const employeePlanModuleForPath = (path: string): string | null => {
  const clean = path.replace(/\/+$/, '')
  return clean === '/employee/evaluations' || clean.startsWith('/employee/evaluations/') ? 'Evaluations' : null
}
