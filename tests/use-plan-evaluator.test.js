// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { expect, it } from 'vitest';
import { usePlanEvaluator } from '../src/building-plan/use-plan-evaluator.js';

const schemaNamed = (name) => ({ form: { name, elements: [] } });

it('one evaluator serves the entries of a form while its schema and options stay', () => {
  const schema = schemaNamed('Building');
  const helpers = {};
  // The host's options are a new object at each render, with the same in them.
  const { result, rerender } = renderHook((props) => usePlanEvaluator(...props), {
    initialProps: [schema, { helpers, onOperations: () => {} }],
  });
  const first = result.current();
  expect(result.current()).toBe(first);
  rerender([schema, { helpers, onOperations: () => {} }]);
  expect(result.current()).toBe(first);
  rerender([schema, { helpers: { double: (value) => value * 2 } }]);
  const withHelper = result.current();
  expect(withHelper).not.toBe(first);
  rerender([schemaNamed('Another'), { helpers }]);
  expect(result.current()).not.toBe(withHelper);
});

it('nothing is made before an entry of the plan opens', () => {
  const schema = {
    get form() {
      throw new Error('read');
    },
  };
  const { result } = renderHook(() => usePlanEvaluator(schema));
  expect(() => result.current()).toThrow('read');
});
