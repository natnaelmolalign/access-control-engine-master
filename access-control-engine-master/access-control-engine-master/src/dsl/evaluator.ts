import type { AttributeContext } from '../types/advanced';
import type { DslNode } from './ast';
import { PolicyDslParser } from './parser';

export class PolicyDslEvaluator {
  private readonly parser = new PolicyDslParser();

  evaluate(expression: string, attributes: AttributeContext): boolean {
    const ast = this.parser.parse(expression);
    return Boolean(this.evalNode(ast, attributes));
  }

  private resolvePath(path: string[], attributes: AttributeContext): unknown {
    const [root, ...rest] = path;
    const bag =
      root === 'user' ? attributes.user : root === 'resource' ? attributes.resource : root === 'env' ? attributes.environment : null;
    if (!bag) {
      return undefined;
    }
    let current: unknown = bag;
    for (const segment of rest.length > 0 ? rest : path.slice(1)) {
      if (current === null || typeof current !== 'object') {
        return undefined;
      }
      current = (current as Record<string, unknown>)[segment];
    }
    if (rest.length === 0 && path.length === 1) {
      return bag[path[0]];
    }
    return current;
  }

  private evalNode(node: DslNode, attributes: AttributeContext): unknown {
    switch (node.type) {
      case 'literal':
        return node.value;
      case 'identifier':
        return this.resolvePath(node.path, attributes);
      case 'unary':
        return !this.evalNode(node.operand, attributes);
      case 'binary': {
        const left = this.evalNode(node.left, attributes);
        const right = this.evalNode(node.right, attributes);
        switch (node.op) {
          case 'and':
            return Boolean(left) && Boolean(right);
          case 'or':
            return Boolean(left) || Boolean(right);
          case 'eq':
            return left === right;
          case 'neq':
            return left !== right;
          case 'gt':
            return Number(left) > Number(right);
          case 'gte':
            return Number(left) >= Number(right);
          case 'lt':
            return Number(left) < Number(right);
          case 'lte':
            return Number(left) <= Number(right);
          default:
            return false;
        }
      }
      default:
        return false;
    }
  }
}
