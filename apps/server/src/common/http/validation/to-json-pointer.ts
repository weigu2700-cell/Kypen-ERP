type PathSegment = PropertyKey | { readonly key: PropertyKey };

export function toJsonPointer(
  pathSegments: ReadonlyArray<PathSegment> | undefined,
): string {
  if (pathSegments === undefined || pathSegments.length === 0) {
    return '';
  }

  const segments: string[] = [];

  for (const segment of pathSegments) {
    const key = typeof segment === 'object' ? segment.key : segment;

    if (typeof key === 'symbol') {
      return '';
    }

    segments.push(key.toString().replaceAll('~', '~0').replaceAll('/', '~1'));
  }

  return `/${segments.join('/')}`;
}
