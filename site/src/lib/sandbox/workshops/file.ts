import { defaults, type Scenario, type Values } from './core';
export interface Exercise {
  format: 'netwaypoint';
  kind: 'workshop';
  version: 1;
  lesson: string;
  values: Values;
  baseline: Values;
  notes: string;
}
export function createExercise(lesson: string, model: Scenario): Exercise {
  return {
    format: 'netwaypoint',
    kind: 'workshop',
    version: 1,
    lesson,
    values: defaults(model),
    baseline: defaults(model),
    notes: '',
  };
}
export function readExercise(raw: unknown, lesson: string, model: Scenario): Exercise {
  const file = raw as Partial<Exercise> | null;
  if (file?.format !== 'netwaypoint' || file.kind !== 'workshop' || file.version !== 1)
    throw new Error('Choose a focused exercise .nwp file. For an editable network, first switch to Free practice.');
  if (file.lesson !== lesson) throw new Error('Switch to the original exercise before opening this copy.');
  if (typeof file.notes !== 'string' || file.notes.length > 4000) throw new Error('Invalid notes.');
  const validate = (values?: Values) => {
    // Older PTL-0017 saves already had the completed workstation subnet.
    if (
      lesson === 'PTL-0017' &&
      values &&
      typeof values === 'object' &&
      !Array.isArray(values) &&
      !Object.hasOwn(values, 'subnet')
    )
      values = { ...values, subnet: '192.168.10.0/24' };
    if (
      !values ||
      typeof values !== 'object' ||
      Array.isArray(values) ||
      Object.keys(values).length !== Object.keys(model.fields).length ||
      Object.entries(model.fields).some(([key, f]) => !Object.hasOwn(values, key) || !f.options.includes(values[key]))
    )
      throw new Error('Unsupported exercise settings.');
    return values;
  };
  return {
    ...createExercise(lesson, model),
    values: validate(file.values),
    baseline: validate(file.baseline),
    notes: file.notes,
  };
}
