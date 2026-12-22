export interface Span {
  start: number;
  length: number;
}

interface Segment {
  generated: number;
  source: number;
  length: number;
}

const FIELDS = 5;

function lineStarts(text: string): number[] {
  const starts = [0];
  for (let index = text.indexOf("\n"); index !== -1; ) {
    starts.push(index + 1);
    index = text.indexOf("\n", index + 1);
  }
  return starts;
}

function lastAtOrBefore(
  segments: Segment[],
  key: "generated" | "source",
  offset: number,
): number {
  let low = 0;
  let high = segments.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (segments[middle][key] <= offset) {
      low = middle + 1;
    } else {
      high = middle;
    }
  }
  return low - 1;
}

export class PositionMap {
  private readonly segments: Segment[] = [];

  constructor(
    private readonly source: string,
    private readonly code: string,
    mappings: number[],
  ) {
    const sourceStarts = lineStarts(source);
    const codeStarts = lineStarts(code);
    for (let index = 0; index < mappings.length; index += FIELDS) {
      this.segments.push({
        generated: codeStarts[mappings[index]] + mappings[index + 1],
        source: sourceStarts[mappings[index + 2]] + mappings[index + 3],
        length: mappings[index + 4],
      });
    }
  }

  toGenerated(offset: number): number {
    const segment = this.segments[
      lastAtOrBefore(this.segments, "source", offset)
    ] as Segment | undefined;
    if (!segment) {
      return offset;
    }
    const inside = offset - segment.source;
    if (inside <= segment.length && !this.isUnchanged(segment)) {
      return segment.generated;
    }
    return Math.min(segment.generated + inside, this.code.length);
  }

  toSource(offset: number): number {
    const index = lastAtOrBefore(this.segments, "generated", offset);
    const segment = this.segments[index] as Segment | undefined;
    if (!segment) {
      return offset;
    }
    const inside = offset - segment.generated;
    if (!this.isUnchanged(segment)) {
      return inside === 0 ? segment.source : segment.source + segment.length;
    }
    return Math.min(segment.source + inside, this.source.length);
  }

  toSourceSpan(span: Span): Span {
    const start = this.toSource(span.start);
    const end = this.toSource(span.start + span.length);
    return { start, length: Math.max(end - start, 0) };
  }

  private isUnchanged({ source, generated, length }: Segment): boolean {
    return (
      this.source.slice(source, source + length) ===
      this.code.slice(generated, generated + length)
    );
  }
}
