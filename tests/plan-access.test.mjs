import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isPlanDenied, planIncludes, employeePlanModuleForPath } from '../app/utils/planAccess.ts'

test('denied key blocks', () => assert.equal(isPlanDenied(['payroll:payroll_groups.view'], 'payroll', 'payroll_groups.view'), true))
test('other key passes', () => assert.equal(isPlanDenied(['payroll:payroll_groups.view'], 'employees', 'directory.view'), false))
test('missing list passes', () => assert.equal(isPlanDenied(undefined, 'payroll', 'x'), false))

test('planIncludes: null/undefined plan allows all', () => {
  assert.equal(planIncludes(null, 'Evaluations'), true)
  assert.equal(planIncludes(undefined, 'Evaluations'), true)
})
test('planIncludes: array without module blocks', () => assert.equal(planIncludes(['Employees'], 'Evaluations'), false))
test('planIncludes: array with module passes', () => assert.equal(planIncludes(['Employees', 'Evaluations'], 'Evaluations'), true))
test('employee evaluations paths need Evaluations', () => {
  assert.equal(employeePlanModuleForPath('/employee/evaluations'), 'Evaluations')
  assert.equal(employeePlanModuleForPath('/employee/evaluations/12/'), 'Evaluations')
  assert.equal(employeePlanModuleForPath('/employee/payslips'), null)
})
