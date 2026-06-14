import type { DslNode } from './ast';

const TOKEN_REGEX = /"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|[a-zA-Z_][a-zA-Z0-9_.]*|\d+(?:\.\d+)?|>=|<=|!=|==|&&|\|\||[()!]/g;

function tokenize(input: string): string[] {
  const tokens: string[] = [];
  let match: RegExpExecArray | null;
  const re = new RegExp(TOKEN_REGEX.source, 'g');
  let last = 0;
  while ((match = re.exec(input)) !== null) {
    if (match.index > last) {
      const gap = input.slice(last, match.index).trim();
      if (gap.length > 0) {
        throw new Error(`Unexpected characters: ${gap}`);
      }
    }
    tokens.push(match[0]);
    last = re.lastIndex;
  }
  if (last < input.length && input.slice(last).trim().length > 0) {
    throw new Error('Unexpected trailing input');
  }
  return tokens;
}

export class PolicyDslParser {
  private tokens: string[] = [];
  private pos = 0;

  parse(input: string): DslNode {
    this.tokens = tokenize(input.trim());
    this.pos = 0;
    const node = this.parseOr();
    if (this.pos < this.tokens.length) {
      throw new Error('Unexpected tokens after expression');
    }
    return node;
  }

  private peek(): string | undefined {
    return this.tokens[this.pos];
  }

  private consume(expected?: string): string {
    const t = this.tokens[this.pos];
    if (!t || (expected && t !== expected)) {
      throw new Error(expected ? `Expected ${expected}` : 'Unexpected end');
    }
    this.pos += 1;
    return t;
  }

  private parseOr(): DslNode {
    let left = this.parseAnd();
    while (this.peek() === '||') {
      this.consume('||');
      left = { type: 'binary', op: 'or', left, right: this.parseAnd() };
    }
    return left;
  }

  private parseAnd(): DslNode {
    let left = this.parseEquality();
    while (this.peek() === '&&') {
      this.consume('&&');
      left = { type: 'binary', op: 'and', left, right: this.parseEquality() };
    }
    return left;
  }

  private parseEquality(): DslNode {
    let left = this.parseComparison();
    const op = this.peek();
    if (op === '==' || op === '!=') {
      this.consume(op);
      const mapped = op === '==' ? 'eq' : 'neq';
      return { type: 'binary', op: mapped, left, right: this.parseComparison() };
    }
    return left;
  }

  private parseComparison(): DslNode {
    let left = this.parseUnary();
    const op = this.peek();
    if (op === '>' || op === '>=' || op === '<' || op === '<=') {
      this.consume(op);
      const mapped = op === '>' ? 'gt' : op === '>=' ? 'gte' : op === '<' ? 'lt' : 'lte';
      return { type: 'binary', op: mapped, left, right: this.parseUnary() };
    }
    return left;
  }

  private parseUnary(): DslNode {
    if (this.peek() === '!') {
      this.consume('!');
      return { type: 'unary', op: 'not', operand: this.parseUnary() };
    }
    return this.parsePrimary();
  }

  private parsePrimary(): DslNode {
    const t = this.peek();
    if (t === '(') {
      this.consume('(');
      const inner = this.parseOr();
      this.consume(')');
      return inner;
    }
    if (!t) {
      throw new Error('Unexpected end of expression');
    }
    if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) {
      this.consume();
      const raw = t.slice(1, -1);
      if (raw === 'true' || raw === 'false') {
        return { type: 'literal', value: raw === 'true' };
      }
      if (!Number.isNaN(Number(raw))) {
        return { type: 'literal', value: Number(raw) };
      }
      return { type: 'literal', value: raw };
    }
    if (/^\d/.test(t)) {
      this.consume();
      return { type: 'literal', value: Number(t) };
    }
    this.consume();
    return { type: 'identifier', path: t.split('.') };
  }
}
