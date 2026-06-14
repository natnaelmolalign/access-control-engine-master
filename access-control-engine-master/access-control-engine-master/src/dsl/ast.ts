export type DslNode =
  | { type: 'literal'; value: string | number | boolean }
  | { type: 'identifier'; path: string[] }
  | { type: 'binary'; op: 'and' | 'or' | 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte'; left: DslNode; right: DslNode }
  | { type: 'unary'; op: 'not'; operand: DslNode };
